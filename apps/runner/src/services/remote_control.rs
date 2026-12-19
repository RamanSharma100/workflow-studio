use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use std::time::Duration;
use base64::Engine;
use enigo::{Button, Coordinate, Direction, Enigo, Key, Keyboard, Mouse, Settings};
use futures_util::{SinkExt, StreamExt};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use tokio::sync::{mpsc, Mutex};
use tokio_tungstenite::tungstenite::Message;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SignalPayload {
    pub from: Option<String>,
    pub to: Option<String>,
    #[serde(rename = "type")]
    pub msg_type: String,
    pub sdp: Option<String>,
    pub candidate: Option<Value>,
    pub payload: Option<Value>,
}

pub struct RemoteControlService {
    api_url: String,
    runner_id: String,
}

impl RemoteControlService {
    pub fn new(api_url: String, runner_id: String) -> Self {
        Self { api_url, runner_id }
    }

    pub fn start(self: Arc<Self>) {
        tokio::spawn(async move {
            self.run_loop().await;
        });
    }

    async fn run_loop(&self) {
        let ws_url = format!(
            "{}/api/agent/signal?agent_id={}",
            self.api_url.replace("http://", "ws://").replace("https://", "wss://"),
            self.runner_id
        );

        let mut backoff_secs = 3u64;
        let mut hinted_serverless = false;

        loop {
            println!("🌐 [Remote Control] Connecting runner to signaling hub: {}", ws_url);
            let connect_started = std::time::Instant::now();
            match tokio_tungstenite::connect_async(&ws_url).await {
                Ok((ws_stream, _)) => {
                    println!("✅ [Remote Control] Signaling WebSocket connected for runner {}", self.runner_id);
                    let (mut write, mut read) = ws_stream.split();

                    let (tx, mut rx) = mpsc::channel::<Message>(100);

                    // Writer task + periodic WebSocket ping keepalive
                    let writer_handle = tokio::spawn(async move {
                        let mut ping_interval = tokio::time::interval(Duration::from_secs(25));
                        ping_interval.set_missed_tick_behavior(tokio::time::MissedTickBehavior::Delay);
                        ping_interval.tick().await;

                        loop {
                            tokio::select! {
                                maybe_msg = rx.recv() => {
                                    match maybe_msg {
                                        Some(msg) => {
                                            if let Err(e) = write.send(msg).await {
                                                eprintln!("❌ [Remote Control] WS Send error: {}", e);
                                                break;
                                            }
                                        }
                                        None => break,
                                    }
                                }
                                _ = ping_interval.tick() => {
                                    if let Err(e) = write.send(Message::Ping(Vec::new())).await {
                                        eprintln!("❌ [Remote Control] WS Ping error: {}", e);
                                        break;
                                    }
                                }
                            }
                        }
                    });

                    // Active streaming state
                    let streaming_active = Arc::new(AtomicBool::new(false));
                    let active_target_user = Arc::new(Mutex::new(Option::<String>::None));
                    let enigo_mutex = Arc::new(Mutex::new(
                        Enigo::new(&Settings::default()).ok()
                    ));

                    // Screen streamer background task
                    let stream_active_clone = Arc::clone(&streaming_active);
                    let target_user_clone = Arc::clone(&active_target_user);
                    let tx_clone = tx.clone();

                    let streamer_handle = tokio::spawn(async move {
                        loop {
                            if stream_active_clone.load(Ordering::Relaxed) {
                                let target_user = {
                                    let lock = target_user_clone.lock().await;
                                    lock.clone()
                                };

                                if let Some(target) = target_user {
                                    if let Some((frame_data, width, height)) = capture_desktop_frame() {
                                        let frame_msg = json!({
                                            "to": target,
                                            "type": "desktop_frame",
                                            "payload": {
                                                "image": frame_data,
                                                "width": width,
                                                "height": height,
                                                "timestamp": chrono_now_ms()
                                            }
                                        });

                                        if tx_clone.send(Message::Text(frame_msg.to_string())).await.is_err() {
                                            break;
                                        }
                                    }
                                }
                                // ~25 FPS stream (40ms interval)
                                tokio::time::sleep(Duration::from_millis(40)).await;
                            } else {
                                tokio::time::sleep(Duration::from_millis(100)).await;
                            }
                        }
                    });

                    // Reader loop
                    while let Some(msg_result) = read.next().await {
                        match msg_result {
                            Ok(Message::Text(text)) => {
                                backoff_secs = 3;
                                if let Ok(signal) = serde_json::from_str::<SignalPayload>(&text) {
                                    let sender = signal.from.clone().unwrap_or_default();
                                    match signal.msg_type.as_str() {
                                        "offer" | "start_stream" | "connect" | "candidate" => {
                                            println!("⚡ [Remote Control] Received session signal '{}' from {}", signal.msg_type, sender);
                                            if !sender.is_empty() {
                                                {
                                                    let mut lock = active_target_user.lock().await;
                                                    *lock = Some(sender.clone());
                                                }
                                                streaming_active.store(true, Ordering::Relaxed);

                                                let hostname = std::env::var("COMPUTERNAME")
                                                    .or_else(|_| std::env::var("HOSTNAME"))
                                                    .unwrap_or_else(|_| "Desktop".to_string());
                                                let os_info = std::env::consts::OS;

                                                // Send answer/acknowledgement signal
                                                let answer_msg = json!({
                                                    "to": sender,
                                                    "type": "answer",
                                                    "sdp": signal.sdp.unwrap_or_default(),
                                                    "payload": {
                                                        "status": "connected",
                                                        "runner_id": self.runner_id,
                                                        "hostname": hostname,
                                                        "os": os_info,
                                                    }
                                                });
                                                let _ = tx.send(Message::Text(answer_msg.to_string())).await;
                                            }
                                        }
                                        "stop_stream" | "disconnect" => {
                                            println!("🔌 [Remote Control] Stop streaming requested by {}", sender);
                                            streaming_active.store(false, Ordering::Relaxed);
                                            let mut lock = active_target_user.lock().await;
                                            *lock = None;
                                        }
                                        "input" => {
                                            if let Some(event_payload) = signal.payload {
                                                handle_input_event(&enigo_mutex, event_payload).await;
                                            }
                                        }
                                        "mouse_event" | "key_event" | "system_action" => {
                                            if let Some(event_payload) = signal.payload {
                                                handle_input_event(&enigo_mutex, event_payload).await;
                                            }
                                        }
                                        _ => {
                                            // Other signals (e.g. ping)
                                        }
                                    }
                                }
                            }
                            Ok(Message::Pong(_)) => {
                                backoff_secs = 3;
                            }
                            Ok(Message::Close(_)) => {
                                println!("🔌 [Remote Control] WS closed by server");
                                break;
                            }
                            Err(e) => {
                                eprintln!("❌ [Remote Control] WS read error: {}", e);
                                if !hinted_serverless && self.api_url.contains("vercel.app") && connect_started.elapsed() < Duration::from_secs(5) {
                                    hinted_serverless = true;
                                    eprintln!("ℹ️ [Remote Control] Note: Vercel serverless functions close persistent WebSockets immediately. Deploy apps/api on a Linux server/VPS for stable live remote control.");
                                }
                                break;
                            }
                            _ => {}
                        }
                    }

                    if connect_started.elapsed() >= Duration::from_secs(15) {
                        backoff_secs = 3;
                    }

                    streaming_active.store(false, Ordering::Relaxed);
                    streamer_handle.abort();
                    writer_handle.abort();
                }
                Err(e) => {
                    eprintln!("❌ [Remote Control] Failed to connect to signaling hub: {}", e);
                }
            }

            tokio::time::sleep(Duration::from_secs(backoff_secs)).await;
            backoff_secs = (backoff_secs * 2).min(30);
        }
    }
}

fn chrono_now_ms() -> u128 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap_or_default()
        .as_millis()
}

fn capture_desktop_frame() -> Option<(String, u32, u32)> {
    let screens = screenshots::Screen::all().ok()?;
    let screen = screens.first()?;
    let image = screen.capture().ok()?;

    let width = image.width();
    let height = image.height();
    let raw_rgba = image.as_raw();

    // Encode to JPEG using the image crate
    let mut jpeg_buf = Vec::new();
    let mut encoder = image::codecs::jpeg::JpegEncoder::new_with_quality(&mut jpeg_buf, 70);
    if encoder
        .encode(raw_rgba.as_slice(), width, height, image::ColorType::Rgba8)
        .is_err()
    {
        return None;
    }

    let b64 = base64::engine::general_purpose::STANDARD.encode(&jpeg_buf);
    let data_uri = format!("data:image/jpeg;base64,{}", b64);
    Some((data_uri, width, height))
}

async fn handle_input_event(enigo_mutex: &Arc<Mutex<Option<Enigo>>>, event: Value) {
    let mut lock = enigo_mutex.lock().await;
    let enigo = match lock.as_mut() {
        Some(e) => e,
        None => return,
    };

    let action = event.get("action").and_then(|v| v.as_str()).unwrap_or("");

    // Screen dimensions for mapping normalized coords
    let (screen_w, screen_h) = if let Ok(screens) = screenshots::Screen::all() {
        if let Some(s) = screens.first() {
            (s.display_info.width as f64, s.display_info.height as f64)
        } else {
            (1920.0, 1080.0)
        }
    } else {
        (1920.0, 1080.0)
    };

    match action {
        "mouse_event" => {
            let event_type = event.get("type").and_then(|v| v.as_str()).unwrap_or("");
            let x_pct = event.get("x").and_then(|v| v.as_f64()).unwrap_or(0.0);
            let y_pct = event.get("y").and_then(|v| v.as_f64()).unwrap_or(0.0);
            let button_idx = event.get("button").and_then(|v| v.as_i64()).unwrap_or(0);
            let delta_y = event.get("deltaY").and_then(|v| v.as_f64()).unwrap_or(0.0);

            let abs_x = ((x_pct / 100.0) * screen_w).round() as i32;
            let abs_y = ((y_pct / 100.0) * screen_h).round() as i32;

            let button = match button_idx {
                1 => Button::Middle,
                2 => Button::Right,
                _ => Button::Left,
            };

            match event_type {
                "move" => {
                    let _ = enigo.move_mouse(abs_x, abs_y, Coordinate::Abs);
                }
                "down" => {
                    let _ = enigo.move_mouse(abs_x, abs_y, Coordinate::Abs);
                    let _ = enigo.button(button, Direction::Press);
                }
                "up" => {
                    let _ = enigo.move_mouse(abs_x, abs_y, Coordinate::Abs);
                    let _ = enigo.button(button, Direction::Release);
                }
                "click" => {
                    let _ = enigo.move_mouse(abs_x, abs_y, Coordinate::Abs);
                    let _ = enigo.button(button, Direction::Click);
                }
                "wheel" => {
                    let ticks = if delta_y > 0.0 { -1 } else { 1 };
                    let _ = enigo.scroll(ticks, enigo::Axis::Vertical);
                }
                _ => {}
            }
        }
        "key_event" => {
            let event_type = event.get("type").and_then(|v| v.as_str()).unwrap_or("");
            let key_str = event.get("key").and_then(|v| v.as_str()).unwrap_or("");

            if let Some(key) = parse_key(key_str) {
                match event_type {
                    "keydown" => {
                        let _ = enigo.key(key, Direction::Press);
                    }
                    "keyup" => {
                        let _ = enigo.key(key, Direction::Release);
                    }
                    "keypress" => {
                        let _ = enigo.key(key, Direction::Click);
                    }
                    _ => {}
                }
            } else if key_str.len() == 1 {
                let _ = enigo.text(key_str);
            }
        }
        "system_action" => {
            let command = event.get("command").and_then(|v| v.as_str()).unwrap_or("");
            match command {
                "press_key" => {
                    if let Some(key_str) = event.get("args").and_then(|a| a.get("key")).and_then(|k| k.as_str()) {
                        if let Some(key) = parse_key(key_str) {
                            let _ = enigo.key(key, Direction::Click);
                        }
                    }
                }
                _ => {}
            }
        }
        _ => {}
    }
}

fn parse_key(k: &str) -> Option<Key> {
    match k.to_lowercase().as_str() {
        "enter" | "return" => Some(Key::Return),
        "backspace" => Some(Key::Backspace),
        "escape" | "esc" => Some(Key::Escape),
        "tab" => Some(Key::Tab),
        "space" | " " => Some(Key::Space),
        "control" | "ctrl" => Some(Key::Control),
        "shift" => Some(Key::Shift),
        "alt" => Some(Key::Alt),
        "meta" | "win" | "command" | "super" => Some(Key::Meta),
        "arrowup" | "up" => Some(Key::UpArrow),
        "arrowdown" | "down" => Some(Key::DownArrow),
        "arrowleft" | "left" => Some(Key::LeftArrow),
        "arrowright" | "right" => Some(Key::RightArrow),
        s if s.chars().count() == 1 => Some(Key::Unicode(s.chars().next().unwrap())),
        _ => None,
    }
}
