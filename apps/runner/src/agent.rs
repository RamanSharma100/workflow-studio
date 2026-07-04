use crate::services::{OSService, WebService};
use crate::types::{RunReq, RunRes, OrchestratorError};
use crate::executors::RealExecutor;

use axum::Json;

use serde_json::{
    Value,
    json,
};

pub async fn execute_workflow(
    Json(req): Json<RunReq>,
    api_url: &str,
    token: &str,
    runner_id: &str,
    agent_id: &str,
) -> Json<RunRes> {

    let mut logs = vec![];

    let web_service = match WebService::new().await {
        Ok(service) => service,
        Err(e) => {
            return Json(RunRes {
                ok: false,
                logs: vec![
                    json!({
                        "error": format!(
                            "Failed to initialize WebService: {}",
                            e
                        )
                    })
                ],
            });
        }
    };

    let mut os_service =
        OSService::new(RealExecutor);

    let workflow_id =
        req.workflow.id.clone();

    eprintln!(
        "Starting workflow execution for ID: {}...",
        workflow_id
    );

    for step in req.workflow.steps.iter() {

        println!(
            "Executing step: {:?}",
            step
        );

        send_status(
            api_url,
            token,
            runner_id,
            agent_id,
            &workflow_id,
            &step.id,
            "running",
        )
        .await;

        let res: Result<Value, OrchestratorError> =
            match step.domain.as_str() {

                "web" => {
                    web_service
                        .handle_step(step)
                        .await
                }

                "os" => {
                    os_service
                        .handle_step(step)
                        .await
                }

                _ => {
                    eprintln!(
                        "Step {:?} failed with error: {}",
                        step,
                        "unsupported domain"
                    );

                    Ok(json!({
                        "ok": false,
                        "error": "unsupported domain"
                    }))
                }
            };

        match res {

            Ok(v) => {

                logs.push(json!({
                    "step": step,
                    "response": v
                }));

                eprintln!(
                    "Step {:?} completed successfully",
                    step
                );

                send_status(
                    api_url,
                    token,
                    runner_id,
                    agent_id,
                    &workflow_id,
                    &step.id,
                    "completed",
                )
                .await;
            }

            Err(e) => {

                logs.push(json!({
                    "step": step,
                    "error": e.to_string()
                }));

                eprintln!(
                    "Step {:?} failed with error: {}",
                    step,
                    e
                );

                send_status(
                    api_url,
                    token,
                    runner_id,
                    agent_id,
                    &workflow_id,
                    &step.id,
                    "failed",
                )
                .await;

                break;
            }
        }
    }

    Json(RunRes {
        ok: true,
        logs,
    })
}

async fn send_status(
    api_url: &str,
    token: &str,
    runner_id: &str,
    agent_id: &str,
    workflow_id: &str,
    step_id: &str,
    status: &str,
) {

    let client = reqwest::Client::new();

    let url = format!(
        "{}/api/workflow/status",
        api_url
    );

    let payload = json!({
        "runner_id": runner_id,
        "agent_id": agent_id,
        "workflow_id": workflow_id,
        "step_id": step_id,
        "status": status,
    });

    let _ = client
        .post(url)
        .header(
            "Authorization",
            format!("Bearer {}", token),
        )
        .json(&payload)
        .send()
        .await;
}