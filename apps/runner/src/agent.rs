use crate::services::{OSService, WebService};
use crate::types::{RunReq, RunRes, OrchestratorError};
use crate::executors::RealExecutor;

use axum::{Json};
use serde_json::{Value, json};

pub async fn execute_workflow(Json(req): Json<RunReq>, api_url: &str, token: &str, agent_id: &str) -> Json<RunRes> {
     let mut logs = vec![];
     let mut web_service = WebService::new();
     let mut os_service = OSService::new(RealExecutor);

     let workflow_id = req.workflow.id.clone();
     eprintln!("Starting workflow execution for ID: {}...", workflow_id);

     for step in req.workflow.steps.iter() {
        println!("Executing step: {:?}", step);
        
        // 🚀 SEND STATUS: RUNNING (Authenticated)
        send_status(api_url, token, agent_id, &workflow_id, &step.id, "running").await;

         let res: Result<Value, OrchestratorError> = match step.domain.as_str() {
            "web" => web_service.handle_step(step).await,
            "os" => os_service.handle_step(step).await,
            _ => {
                eprintln!("Step {:?} failed with error: {}", step, "unsupported domain");
                Ok(json!({"ok": false, "error": "unsupported domain"}))
            }
        };

        match res {
            Ok(v) => {
                logs.push(json!({"step": step, "response": v}));
                eprintln!("Step {:?} completed successfully", step);
                
                // ✅ SEND STATUS: COMPLETED (Authenticated)
                send_status(api_url, token, agent_id, &workflow_id, &step.id, "completed").await;
            },
            Err(e) => {
                logs.push(json!({"step": step, "error": e.to_string()}));
                eprintln!("Step {:?} failed with error: {}", step, e);
                
                // ❌ SEND STATUS: FAILED (Authenticated)
                send_status(api_url, token, agent_id, &workflow_id, &step.id, "failed").await;
                break; // Stop execution on error
            }
        }
     }

     Json(RunRes { ok: true, logs })
}

async fn send_status(api_url: &str, token: &str, agent_id: &str, workflow_id: &str, step_id: &str, status: &str) {
    let client = reqwest::Client::new();
    let url = format!("{}/api/workflow/status", api_url);
    let payload = json!({
        "agent_id": agent_id,
        "workflow_id": workflow_id,
        "step_id": step_id,
        "status": status,
    });
    
    let _ = client.post(url)
        .header("Authorization", format!("Bearer {}", token))
        .json(&payload)
        .send()
        .await;
}