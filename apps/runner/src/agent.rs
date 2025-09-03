use crate::services::{OSService, WebService};
use crate::types::{RunReq, RunRes, WorkflowStep, OrchestratorError};

use axum::{Json};
use serde_json::{Value, json};

pub async fn execute_workflow(Json(req): Json<RunReq>) -> Json<RunRes> {
     let mut logs = vec![];
     let mut webService = WebService::new();
     let mut osService = OSService::new();

     eprintln!("Starting workflow execution...");

     for step in req.workflow.steps.iter() {
        println!("Executing step: {:?}", step);
         let res: Result<Value, OrchestratorError> = match step.domain.as_str() {
            "web" => webService.handle_step(step).await,
            "os" => osService.handle_step(step).await,
            _ => {
                eprintln!("Step {:?} failed with error: {}", step, "unsupported domain");
                Ok(json!({"ok": false, "error": "unsupported domain"}))
            }
        };
        match res {
            Ok(v) => {
                logs.push(json!({"step": step, "response": v}));
                eprintln!("Step {:?} completed successfully", step);
            },
            Err(e) => {
                logs.push(json!({"step": step, "error": e.to_string()}));
                eprintln!("Step {:?} failed with error: {}", step, e);
                break; // Stop execution on error
            }
        }
     }

     Json(RunRes { ok: true, logs })
}