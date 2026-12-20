use open;
use anyhow;
use serde_json;

use clap::Parser;
use serde::{Deserialize, Serialize};
use futures_util::stream::StreamExt;
use reqwest::Client as ReqwestClient;
use eventsource_client::{ClientBuilder, SSE, Client};

mod agent_pool;
mod agent;
mod types;
mod services;
mod config;
mod utils;
mod security;
mod traits;
mod executors;

fn default_api_url() -> String {
    option_env!("WORKFLOW_DEFAULT_API_URL")
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .unwrap_or("http://localhost:4000")
        .to_string()
}

fn default_studio_url() -> String {
    option_env!("WORKFLOW_DEFAULT_STUDIO_URL")
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .unwrap_or("http://localhost:5173")
        .to_string()
}

#[derive(Parser, Debug, Clone)]
#[command(name = "workflow-runner", about = "Workflow Studio Cross-Platform Automation Runner Agent")]
pub struct Args {
    #[arg(long, default_value_t = default_api_url())]
    pub api_url: String,

    #[arg(long)]
    pub studio_url: Option<String>,

    #[arg(default_value = ".")]
    pub path: String,
}

#[derive(Deserialize)]
struct Required {
    runner_temp_id: String,
}
#[derive(Deserialize)]
struct LoginRequired {
    runner_id: String,
}
#[derive(Deserialize, Serialize)]
struct Response {
    runner_id: String,
    token: String,
}

async fn fetch_from_api(api_url: &str, studio_url: &str, runner_id: Option<&str>, token: Option<&str>) -> Result<(String, String), Box<dyn std::error::Error>> {
    let mut stream_url = format!("{}/api/runner/init", api_url);
    if let Some(runner_id) = runner_id {
        stream_url.push_str(&format!("?runner_id={}", runner_id));
    }
    println!("🔌 Connecting to: {}", stream_url);

    let mut builder = ClientBuilder::for_url(&stream_url)?;
    if let Some(token) = token {
        builder = builder.header("Authorization", &format!("Bearer {}", token))?;
    }
    let client = builder.build();
    let mut stream = client.stream();

    let mut waiting_for_auth = false;
    let mut current_runner_id: Option<String> = runner_id.map(|s| s.to_string());

    while let Some(event) = stream.next().await {
        match event {
            Ok(SSE::Event(ev)) => {
                println!("Received event: {:?}", ev);
                if ev.data.is_empty() {
                    continue;
                }
                if ev.event_type == "register_required" {
                    let reg: Required = serde_json::from_str(&ev.data)
                        .expect("Failed to parse register_required event data");
                    let url = format!("{}/oauth?runner_temp_id={}", studio_url, reg.runner_temp_id);
                    println!("==> Please login here: {}", url);
                    let _ = open::that(&url);
                    waiting_for_auth = true;
                }
                if ev.event_type == "login_required" {
                    let reg: LoginRequired = serde_json::from_str(&ev.data)
                        .expect("Failed to parse login_required event data");
                    current_runner_id = Some(reg.runner_id.clone());
                    let url = format!("{}/oauth?runner_id={}", studio_url, reg.runner_id);
                    println!("==> Please login here: {}", url);
                    if let Err(_) = open::that(&url) {
                        println!("⚠️ Could not open browser automatically. Please copy the link above manually.");
                    }
                    println!("⏳ Waiting for authentication to complete...");

                }
                if ev.event_type == "registered" || ev.event_type == "logged_in" {
                    let reg: Response = serde_json::from_str(&ev.data)
                        .expect("Failed to parse registered event data");
                    println!("==> Registered as {}", reg.runner_id);
                    config::Config {
                        runner_id: reg.runner_id.clone(),
                        token: reg.token.clone(),
                        api_url: Some(api_url.to_string()),
                        studio_url: Some(studio_url.to_string()),
                    }
                    .save();
                    return Ok((reg.runner_id, reg.token));
                }
            },
            Err(err) => {
                eprintln!("❌ SSE error: {}", err);
                // If we get an EOF and we were waiting for authentication, retry with the runnerid
                if err.to_string().contains("eof") || err.to_string().contains("EOF") {
                    if waiting_for_auth && current_runner_id.is_some() {
                        println!("🔄 Connection closed during auth, retrying with runner_id...");
                        tokio::time::sleep(std::time::Duration::from_secs(3)).await;
                        return Box::pin(fetch_from_api(api_url, studio_url, current_runner_id.as_deref(), token)).await;
                    } else {
                        println!("🔄 Connection closed, retrying...");
                        tokio::time::sleep(std::time::Duration::from_secs(2)).await;
                        return Box::pin(fetch_from_api(api_url, studio_url, runner_id, token)).await;
                    }
                }
                // For other errors, wait and retry
                tokio::time::sleep(std::time::Duration::from_secs(5)).await;
                println!("🔄 Reconnecting to SSE...");
                return Box::pin(fetch_from_api(api_url, studio_url, current_runner_id.as_deref().or(runner_id), token)).await;
            },
            _ => continue,
        }
    }
    
    // If we reach here, the stream ended without getting a registered/logged_in event
    if waiting_for_auth && current_runner_id.is_some() {
        println!("⚠️ Stream ended during auth, retrying with runner_id...");
        tokio::time::sleep(std::time::Duration::from_secs(3)).await;
        return Box::pin(fetch_from_api(api_url, studio_url, current_runner_id.as_deref(), token)).await;
    } else {
        println!("⚠️ Stream ended unexpectedly, retrying...");
        tokio::time::sleep(std::time::Duration::from_secs(2)).await;
        return Box::pin(fetch_from_api(api_url, studio_url, runner_id, token)).await;
    }
}

async fn start_signaling_loop(api_url: String, runner_id: String) {
    let rc_service = std::sync::Arc::new(services::RemoteControlService::new(api_url, runner_id));
    rc_service.start();
}

async fn connect_to_sse(
    runner_id: &str,
    token: &str,
    args: &Args,
) -> anyhow::Result<()> {
    let heartbeat_client = ReqwestClient::new();
    let shared_recorder: services::web::recorder::SharedRecorder =
        std::sync::Arc::new(tokio::sync::Mutex::new(None));

    start_signaling_loop(args.api_url.clone(), runner_id.to_string()).await;

    let mut missed_heartbeats = 0usize;
    let mut last_ping = std::time::Instant::now();
    let mut backoff_secs = 2u64;

    loop {
        let stream_url = format!(
            "{}/api/runner/stream?runner_id={}",
            args.api_url,
            runner_id
        );
        println!("🔌 Connecting to: {}", stream_url);

        let client = ClientBuilder::for_url(&stream_url)
                    .unwrap()
                    .header(
                        "Authorization",
                        &format!("Bearer {}", token),
                    )
                    .unwrap()
                    .build();

        let mut stream = client.stream();

        while let Some(event) = stream.next().await {
            match event {
                Ok(SSE::Event(ev)) => {
                    last_ping = std::time::Instant::now();
                    missed_heartbeats = 0;
                    backoff_secs = 2;

                    if ev.event_type == "ping" {
                        println!("🏓 Ping received");

                        let heartbeat_url = format!(
                            "{}/api/runner/heartbeat",
                            args.api_url
                        );

                        let heartbeat_result = heartbeat_client
                            .post(&heartbeat_url)
                            .bearer_auth(token)
                            .json(&serde_json::json!({
                                "runner_id": runner_id
                            }))
                            .send()
                            .await;

                        match heartbeat_result {

                            Ok(response) => {

                                if response.status().is_success() {

                                    missed_heartbeats = 0;

                                    println!("✅ Pong sent");
                                } else {

                                    missed_heartbeats += 1;

                                    eprintln!(
                                        "❌ Heartbeat rejected: {}",
                                        response.status()
                                    );
                                }
                            }

                            Err(err) => {

                                missed_heartbeats += 1;

                                eprintln!(
                                    "❌ Heartbeat failed: {}",
                                    err
                                );
                            }
                        }

                        continue;
                    }

                    let data = ev.data;
                    println!("📩 Received event '{}' (data len: {})", ev.event_type, data.len());

                    if ev.event_type == "record_start" {
                        if let Ok(val) = serde_json::from_str::<serde_json::Value>(&data) {
                            let wf_id = val.get("workflow_id").and_then(|v| v.as_str()).unwrap_or("default").to_string();
                            let start_url = val.get("start_url").and_then(|v| v.as_str()).unwrap_or("https://www.google.com").to_string();
                            services::web::recorder::start_recording(
                                shared_recorder.clone(),
                                args.api_url.clone(),
                                token.to_string(),
                                runner_id.to_string(),
                                wf_id,
                                start_url,
                            )
                            .await;
                        }
                        continue;
                    }

                    if ev.event_type == "record_stop" {
                        let mut guard = shared_recorder.lock().await;
                        if let Some(handle) = guard.take() {
                            handle.stop();
                        }
                        continue;
                    }

                    match serde_json::from_str::<types::RunReq>(&data) {
                        Ok(req_res) => {
                            println!("🚀 Dispatching workflow execution (session: {:?})!", req_res.session_id);
                            agent_pool::dispatch_workflow(
                                req_res,
                                args.api_url.clone(),
                                token.to_string(),
                                runner_id.to_string(),
                            )
                            .await;
                        }
                        Err(e) => {
                            eprintln!("❌ Invalid workflow JSON: {}", e);
                        }
                    }
                }

                Ok(_) => {
                    last_ping = std::time::Instant::now();
                    missed_heartbeats = 0;
                    backoff_secs = 2;
                }

                Err(err) => {

                    missed_heartbeats += 1;

                    eprintln!("❌ SSE error: {}", err);

                    if err
                        .to_string()
                        .contains("401 Unauthorized")
                    {

                        println!(
                            "⚠️ Unauthorized, fetching new token..."
                        );

                        let default_studio = default_studio_url();
                        let effective_studio_url = args.studio_url.as_deref().unwrap_or(&default_studio);
                        match Box::pin(fetch_from_api(
                            &args.api_url,
                            effective_studio_url,
                            Some(runner_id),
                            Some(token),
                        ))
                        .await
                        {

                            Ok((new_agent_id, new_token)) => {
                                if new_agent_id.is_empty()
                                    || new_token.is_empty()
                                {

                                    eprintln!(
                                        "❌ Failed to fetch new token"
                                    );

                                    return Ok(());
                                }

                                println!(
                                    "🔑 New token fetched"
                                );

                                return Box::pin(connect_to_sse(
                                    &new_agent_id,
                                    &new_token,
                                    args,
                                ))
                                .await;
                            }

                            Err(e) => {

                                eprintln!(
                                    "❌ Error fetching new token: {}",
                                    e
                                );

                                return Ok(());
                            }
                        }
                    }

                    break;
                }
            }

            if last_ping.elapsed() > std::time::Duration::from_secs(90) {
                missed_heartbeats += 1;

                eprintln!(
                    "⚠️ Missed heartbeat ({}/3)",
                    missed_heartbeats
                );

                last_ping = std::time::Instant::now();

                if missed_heartbeats >= 3 {

                    eprintln!(
                        "❌ Missed 3 heartbeats. Reconnecting..."
                    );

                    break;
                }
            }
        }

        println!("🔄 Reconnecting to SSE in {} seconds...", backoff_secs);

        tokio::time::sleep(
            std::time::Duration::from_secs(backoff_secs)
        )
        .await;
        backoff_secs = (backoff_secs * 2).min(30);
    }
}

#[tokio::main]
async fn main() {
    // 1. Auto-discover and load .env files from current dir, exe dir, or config dir
    config::Config::init_env();

    let mut args = Args::parse();

    let default_api = default_api_url();
    let default_studio = default_studio_url();

    // 2. Resolve environment variables if CLI flags were not explicitly overridden
    if let Ok(env_api) = std::env::var("WORKFLOW_API_URL")
        .or_else(|_| std::env::var("API_URL"))
        .or_else(|_| std::env::var("API_BASE_URL"))
    {
        if !env_api.trim().is_empty() && args.api_url == default_api {
            args.api_url = env_api.trim().to_string();
        }
    }

    if args.studio_url.is_none() {
        if let Ok(env_studio) = std::env::var("STUDIO_URL").or_else(|_| std::env::var("WORKFLOW_STUDIO_URL")) {
            if !env_studio.trim().is_empty() {
                args.studio_url = Some(env_studio.trim().to_string());
            }
        }
    }

    let effective_studio_url = args.studio_url.clone().unwrap_or_else(|| default_studio.clone());
    if args.studio_url.is_none() {
        args.studio_url = Some(effective_studio_url.clone());
    }

    println!("==================================================");
    println!("🚀 Workflow Runner Agent");
    println!("📡 API Server URL:    {}", args.api_url);
    println!("🌐 Studio Web URL:    {}", effective_studio_url);
    println!("==================================================");

    let (runner_id, token) = match config::Config::load() {
        Some(cfg) => {
            if cfg.runner_id.is_empty() || cfg.token.is_empty() {
                println!("⚠️ Config found but runner_id or token is empty, fetching from API...");
                match Box::pin(fetch_from_api(&args.api_url, &effective_studio_url, None, None)).await {
                    Ok((id, token)) => (id, token),
                    Err(e) => {
                        eprintln!("❌ Error fetching from API: {}", e);
                        return;
                    }
                }
            } else {
                println!("🔧 Loaded config for runner: {}", cfg.runner_id);
                (cfg.runner_id, cfg.token)
            }
        },
        None => {
            println!("⚠️ No saved config found, initializing with API server...");
            match Box::pin(fetch_from_api(&args.api_url, &effective_studio_url, None, None)).await {
                Ok((id, token)) => (id, token),
                Err(e) => {
                    eprintln!("❌ Error fetching from API: {}", e);
                    return;
                }
            }
        }
    };

    let _ = connect_to_sse(&runner_id, &token, &args).await;
}
