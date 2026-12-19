use crate::security::guard::Guard;
use crate::traits::executor_trait::CommandExecutor;
use crate::types::{WorkflowStep, OrchestratorError};

use tokio::time::sleep;
use std::time::Duration;
use serde_json::{json, Value};
use enigo::{Enigo, Settings, Mouse, Button, Keyboard, Coordinate, InputResult, Direction, Key};

pub struct OSService<E: CommandExecutor> {
    guard: Guard,
    pub executor: E,
}

impl<E: CommandExecutor> OSService<E> {
    pub fn new(executor: E) -> Self {
        OSService {
            guard: Guard::new(),
            executor,
        }
    }

    fn create_enigo() -> Result<Enigo, OrchestratorError> {
        Enigo::new(&Settings::default())
            .map_err(|e| OrchestratorError::Service(format!("Failed to initialize input controller: {}", e)))
    }

    fn click_with(enigo: &mut Enigo, button: Button) -> InputResult<()> {
        enigo.button(button, Direction::Press)?;
        enigo.button(button, Direction::Release)?;

        Ok(())
    }

    pub async fn handle_step(&mut self, step: &WorkflowStep) -> Result<Value, OrchestratorError> {
        match step.action.as_str() {
            "open" | "open_app" => {
                self.open(step).await
            },
            "focus" | "focus_window" => {
                let title = step.config.get("title")
                    .and_then(|v| v.as_str())
                    .ok_or_else(|| OrchestratorError::InvalidConfig("Missing title field".into()))?;

                let safe_title = title.replace('\'', "");

                if cfg!(target_os = "windows") {
                    let mut cmd = std::process::Command::new("powershell");
                    cmd.arg("-Command")
                       .arg(format!("(New-Object -ComObject WScript.Shell).AppActivate('{}')", safe_title));

                    let output = cmd.output().map_err(|e| OrchestratorError::Service(e.to_string()))?;
                    if output.status.success() {
                        Ok(json!({ "ok": true }))
                    } else {
                        let err_msg = String::from_utf8_lossy(&output.stderr).to_string();
                        Err(OrchestratorError::Service(format!("Focus command failed: {}", err_msg)))
                    }
                } else {
                    Ok(json!({ "ok": true, "message": "focus is only implemented on Windows" }))
                }
            },
            "runCommand" | "run_command" => {
                let command = step.config.get("command")
                    .and_then(|v| v.as_str())
                    .ok_or_else(|| OrchestratorError::InvalidConfig("Missing command field".into()))?;

                let raw_args: Vec<String> = step.config.get("args")
                    .and_then(|v| v.as_array())
                    .map(|a| a.iter().filter_map(|v| v.as_str().map(|s| s.to_string())).collect())
                    .unwrap_or_default();

                self.guard.validate_app(command)
                    .map_err(|e| OrchestratorError::Service(e))?;

                let args = self.guard.validate_args(command, &raw_args)
                    .map_err(|e| OrchestratorError::Service(e))?;

                let success = self.executor.execute(command, &args)
                    .map_err(|e| OrchestratorError::Service(e))?;

                if success {
                    Ok(json!({ "ok": true }))
                } else {
                    Err(OrchestratorError::Service("execution failed".into()))
                }
            },
            "type_text" | "type" => {
                let text = step.config.get("text").and_then(|v| v.as_str()).ok_or_else(|| OrchestratorError::InvalidConfig("Missing text field".into()))?;
                let mut enigo = Self::create_enigo()?;
                let _ = enigo.text(text);
                Ok(json!({"ok": true}))
            },
            "mouse_click" | "click" => {
                let x = step.config.get("x").and_then(|v| v.as_u64()).ok_or_else(|| OrchestratorError::InvalidConfig("Missing x field".into()))?;
                let y = step.config.get("y").and_then(|v| v.as_u64()).ok_or_else(|| OrchestratorError::InvalidConfig("Missing y field".into()))?;
                let button_str = step.config.get("button").and_then(|v| v.as_str()).unwrap_or("left");
                
                let button = match button_str {
                    "right" => Button::Right,
                    "middle" => Button::Middle,
                    _ => Button::Left,
                };
                
                let mut enigo = Self::create_enigo()?;
                let _ = enigo.move_mouse(x as i32, y as i32, Coordinate::Abs);
                let _ = Self::click_with(&mut enigo, button);
                Ok(json!({"ok": true}))
            },
            "keyPress" | "key_press" => {
                let keys = step.config.get("keys")
                    .and_then(|v| v.as_array())
                    .ok_or_else(|| OrchestratorError::InvalidConfig("Missing keys array".into()))?;
                
                let mut enigo_keys = vec![];
                
                for key_val in keys {
                    let key_str = key_val.as_str().ok_or_else(|| OrchestratorError::InvalidConfig("Key must be string".into()))?;
                    let key = match key_str.to_lowercase().as_str() {
                        "control" | "ctrl" => Key::Control,
                        "shift" => Key::Shift,
                        "alt" => Key::Alt,
                        "meta" | "win" | "command" | "cmd" => Key::Meta,
                        "enter" | "return" => Key::Return,
                        "escape" | "esc" => Key::Escape,
                        "tab" => Key::Tab,
                        "backspace" => Key::Backspace,
                        "space" => Key::Space,
                        "up" => Key::UpArrow,
                        "down" => Key::DownArrow,
                        "left" => Key::LeftArrow,
                        "right" => Key::RightArrow,
                        s if s.len() == 1 => Key::Unicode(s.chars().next().unwrap()),
                        _ => return Err(OrchestratorError::InvalidConfig(format!("Unsupported key: {}", key_str))),
                    };
                    enigo_keys.push(key);
                }
                
                {
                    let mut enigo = Self::create_enigo()?;
                    for key in &enigo_keys {
                        let _ = enigo.key(*key, Direction::Press);
                    }
                }
                sleep(Duration::from_millis(50)).await;
                {
                    let mut enigo = Self::create_enigo()?;
                    for key in enigo_keys.iter().rev() {
                        let _ = enigo.key(*key, Direction::Release);
                    }
                }
                Ok(json!({"ok": true}))
            },
            "wait" | "delay" => {
                let ms = step.config.get("ms").and_then(|v| v.as_u64()).ok_or_else(|| OrchestratorError::InvalidConfig("Missing ms field".into()))?;
                sleep(Duration::from_millis(ms)).await;
                Ok(json!({"ok": true}))
            },
            _ => Err(OrchestratorError::UnknownAction(step.action.clone())),
        }
    }

    async fn open(&mut self, step: &WorkflowStep) -> Result<Value, OrchestratorError> {
        let app = step.config.get("app")
            .and_then(|v| v.as_str())
            .ok_or_else(|| OrchestratorError::InvalidConfig("Missing app field".into()))?;

        let raw_args: Vec<String> = step.config.get("args")
            .and_then(|v| v.as_array())
            .map(|a| a.iter().filter_map(|v| v.as_str().map(|s| s.to_string())).collect())
            .unwrap_or_default();

        self.guard.validate_app(app)
            .map_err(|e| OrchestratorError::Service(e))?;

       let args = self.guard
    .validate_args(app, &raw_args)
    .map_err(|e| OrchestratorError::Service(e))?;

       let success = self.executor.execute(app, &args)
        .map_err(|e| OrchestratorError::Service(e))?;

        if success {
            Ok(json!({ "ok": true }))
        } else {
            Err(OrchestratorError::Service("execution failed".into()))
        }
    }
}