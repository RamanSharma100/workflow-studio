use clap::Parser;
use eventsource_client::{ClientBuilder, SSE, Client};
use futures_util::stream::StreamExt;
use serde::{Deserialize, Serialize};
// use std::error::Error; // Removed unused import
use serde_json;

mod agent;
mod types;
mod config;
mod utils;

#[derive(Parser, Debug)]
struct Args {
    #[arg(long, default_value = "http://localhost:8080")]
    api_url: String,
}

#[derive(Deserialize)]
struct Required {
    agent_temp_id: String,
}

#[derive(Deserialize, Serialize)]
struct Response {
    agent_id: String,
    token: String,
}

async fn fetch_from_api(api_url: &str) -> (String, String) {
    let stream_url = &format!("{}/api/agent/init", api_url);
    println!("🔌 Connecting to: {}", stream_url);

    let client = ClientBuilder::for_url(&stream_url)
        .unwrap()
        .build();
    let mut stream = client.stream();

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
                    let api_url = std::env::var("STUDIO_URL").unwrap_or_else(|_| "http://localhost:5173".to_string());
                    let url = format!("{}/oauth?agent_temp_id={}", api_url, reg.agent_temp_id);
                    println!("==> Please login here: {}", url);
                    let _ = open::that(&url);
                }
                if ev.event_type == "registered"{
                    let reg: Response = serde_json::from_str(&ev.data)
                        .expect("Failed to parse registered event data");
                    println!("==> Registered as {}", reg.agent_id);
                    config::Config {
                        agent_id: reg.agent_id.clone(),
                        token: reg.token.clone()
                    }
                    .save();
                    return (reg.agent_id, reg.token);
                }
            },
            Err(err) => {
                eprintln!("❌ SSE error: {}", err);
                // try to reconnect
                tokio::time::sleep(std::time::Duration::from_secs(5)).await;
                println!("🔄 Reconnecting to SSE...");
                return Box::pin(fetch_from_api(api_url)).await;
            },
            _ => continue,
        }
    }
    ("".to_string(), "".to_string())
}

async fn connect_to_sse(agent_id: &str, token: &str, args: &Args) {
    let stream_url = format!("{}/api/agent/stream?agent_id={}", args.api_url, agent_id);

    println!("🔌 Connecting to: {}", stream_url);

    let client = ClientBuilder::for_url(&stream_url)
        .unwrap()
        .header("Authorization", &format!("Bearer {}", token))
        .unwrap()
        .build();

    let http_client = reqwest::Client::new();

    let mut stream = client.stream();

    while let Some(event) = stream.next().await {
        match event {
            Ok(SSE::Event(ev)) => {
                let data = ev.data;
                match serde_json::from_str::<types::WorkflowStep>(&data) {
                    Ok(step) => {
                        agent::execute_workflow(step, agent_id, &args.api_url, &http_client);
                    }
                    Err(e) => eprintln!("❌ Invalid workflow JSON: {}", e),
                }
            }
            Ok(_) => {} // Ignore Comment, Retry, etc.
            Err(err) => {
                eprintln!("❌ SSE error: {}", err);
                tokio::time::sleep(std::time::Duration::from_secs(5)).await;
                println!("🔄 Reconnecting to SSE...");
                Box::pin(connect_to_sse(agent_id, token, args)).await;
            }
        }
    }
}

#[tokio::main]
async fn main() {
    let args = Args::parse();

    let (agent_id, token) = match config::Config::load() {
        Some(cfg) => {
            if cfg.agent_id.is_empty() || cfg.token.is_empty() {
                println!("⚠️ Config found but agent_id or token is empty, fetching from API...");
                fetch_from_api(&args.api_url).await
            } else {
                println!("🔧 Loaded config: {:?}", cfg);
                (cfg.agent_id, cfg.token)
            }
        },
        None => {
            println!("⚠️ No config found, fetching from API...");
            fetch_from_api(&args.api_url).await
        }
    };

    connect_to_sse(&agent_id, &token, &args).await;

}
