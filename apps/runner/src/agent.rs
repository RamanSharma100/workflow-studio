use crate::types::{WorkflowStep, WorkflowType};
use std::{thread::sleep, time::Duration};

pub fn execute_workflow(
    step: WorkflowStep,
    agent_id: &str,
    api_url: &str,
    client: &reqwest::Client,
) {
    match step.step_type {
        WorkflowType::Open => {
            if let Some(src) = step.src {
                log_and_run(agent_id, format!("Open {}", src), api_url, client);
                // open chrome for now for linux
                if src == "chrome" {
                    let _ = std::process::Command::new("google-chrome")
                        .arg("--new-window")
                        .arg("https://www.google.com")
                        .spawn();
                } else if src == "firefox" {
                    let _ = std::process::Command::new("firefox")
                        .arg("--new-window")
                        .arg("https://www.mozilla.org")
                        .spawn();
                } else {
                    eprintln!("❌ Unsupported browser: {}", src);
                }
            }
        }
        WorkflowType::Click => {
            if let Some(sel) = step.selector {
                log_and_run(agent_id, format!("Click on {}", sel), api_url, client);
                // todo: click action (headless)
            }
        }
        WorkflowType::Input => {
            if let (Some(sel), Some(val)) = (step.selector, step.value) {
                log_and_run(
                    agent_id,
                    format!("Input '{}' into {}", val, sel),
                    api_url,
                    client,
                );
                // todo: input action
            }
        }
        WorkflowType::Wait => {
            if let Some(t) = step.time {
                log_and_run(agent_id, format!("Wait for {} ms", t), api_url, client);
                sleep(Duration::from_millis(t));
            }
        }
        WorkflowType::Group => {
            if let Some(children) = step.children {
                for child in children {
                    execute_workflow(child, agent_id, api_url, client);
                }
            }
        }
    }
}

fn log_and_run(agent_id: &str, msg: String, api_url: &str, client: &reqwest::Client) {
    println!("🧠 {}", msg);
    let _ = client
        .post(&format!("{}/api/logs", api_url))
        .json(&serde_json::json!({
            "agent_id": agent_id,
            "message": msg
        }))
        .send();
}
