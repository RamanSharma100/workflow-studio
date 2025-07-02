use clap::Parser;
use eventsource_client::{ClientBuilder, SSE, Client};
use futures_util::stream::StreamExt;
use serde_json;

mod agent;
mod types;

#[derive(Parser)]
struct Args {
    #[arg(long)]
    agent_id: String,
    #[arg(long, default_value = "http://localhost:8080")]
    api_url: String,
}

#[tokio::main]
async fn main() {
    let args = Args::parse();
    let stream_url = format!("{}/api/stream?agent_id={}", args.api_url, args.agent_id);

    println!("🔌 Connecting to: {}", stream_url);

    let client = ClientBuilder::for_url(&stream_url)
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
                        agent::execute_workflow(step, &args.agent_id, &args.api_url, &http_client);
                    }
                    Err(e) => eprintln!("❌ Invalid workflow JSON: {}", e),
                }
            }
            Ok(_) => {} // Ignore Comment, Retry, etc.
            Err(err) => {
                eprintln!("❌ SSE error: {}", err);
                break;
            }
        }
    }
}
