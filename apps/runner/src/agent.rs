
use crate::services::{OSService, WebService};

// use services::os
// use services::web
use serde_json::{Value, json};
use axum::{Json};
use crate::types::{RunReq, RunRes, WorkflowStep, OrchestratorError};

pub async fn execute_workflow(Json(req): Json<RunReq>) -> Json<RunRes> {
     let mut logs = vec![];

     for step in req.workflow.steps.iter() {
         let log = json!({
             "step": step.id,
             "status": "running"
         });
         logs.push(log);
     }

     Json(RunRes { ok: true, logs })
}