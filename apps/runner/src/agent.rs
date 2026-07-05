use crate::services::{OSService, WebService};
use crate::types::{RunReq, RunRes, OrchestratorError, WorkflowStep};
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

    let mut flattened_steps = vec![];
    fn flatten_steps(steps: &[WorkflowStep], target: &mut Vec<WorkflowStep>) {
        for step in steps {
            target.push(step.clone());
            if let Some(ref children) = step.children {
                flatten_steps(children, target);
            }
        }
    }
    flatten_steps(&req.workflow.steps, &mut flattened_steps);

    for step in flattened_steps.iter() {

        println!(
            "Executing step: {:?}",
            step
        );

        let mut active_session_id = step.config.get("sessionId")
            .or_else(|| step.config.get("session_id"))
            .and_then(|v| v.as_str())
            .map(|s| s.to_string());

        if active_session_id.is_none() {
            active_session_id = web_service.get_any_session_id().await;
        }

        let mut start_screenshot = None;
        if let Some(ref sid) = active_session_id {
            start_screenshot = web_service.capture_screenshot(sid).await;
        }

        let start_msg = format!("Executing step {} (domain: {}, action: {})", step.id, step.domain, step.action);
        send_log(api_url, token, agent_id, &start_msg).await;

        send_status(
            api_url,
            token,
            runner_id,
            agent_id,
            &workflow_id,
            &step.id,
            "running",
            start_screenshot,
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

                "utility" => {
                    match step.action.as_str() {
                        "delay" => {
                            let ms = step.config.get("ms")
                                .and_then(|v| v.as_u64())
                                .unwrap_or(500);
                            tokio::time::sleep(std::time::Duration::from_millis(ms)).await;
                            Ok(json!({ "ok": true }))
                        }
                        _ => Err(OrchestratorError::UnknownAction(step.action.clone()))
                    }
                }

                "terminal" | "logic" => Ok(json!({
                    "ok": true,
                    "skipped": true,
                    "reason": "skipped step"
                })),

                _ => {
                    Err(OrchestratorError::UnknownAction(format!(
                        "unsupported domain: {}",
                        step.domain
                    )))
                }
            };

        let mut active_session_id = step.config.get("sessionId")
            .or_else(|| step.config.get("session_id"))
            .and_then(|v| v.as_str())
            .map(|s| s.to_string());

        if active_session_id.is_none() {
            active_session_id = web_service.get_any_session_id().await;
        }

        match res {

            Ok(ref v) => {
                // If this was an "open" step, extract the newly created session_id from response
                if active_session_id.is_none() && step.domain == "web" && step.action == "open" {
                    if let Some(sid) = v.get("sessionId").and_then(|s| s.as_str()) {
                        active_session_id = Some(sid.to_string());
                    }
                }

                let mut screenshot = None;
                if let Some(ref sid) = active_session_id {
                    screenshot = web_service.capture_screenshot(sid).await;
                }

                logs.push(json!({
                    "step": step,
                    "response": v
                }));

                eprintln!(
                    "Step {:?} completed successfully",
                    step
                );

                let comp_msg = format!("Step {} completed successfully", step.id);
                send_log(api_url, token, agent_id, &comp_msg).await;

                send_status(
                    api_url,
                    token,
                    runner_id,
                    agent_id,
                    &workflow_id,
                    &step.id,
                    "completed",
                    screenshot,
                )
                .await;
            }

            Err(ref e) => {
                let mut screenshot = None;
                if let Some(ref sid) = active_session_id {
                    screenshot = web_service.capture_screenshot(sid).await;
                }

                logs.push(json!({
                    "step": step,
                    "error": e.to_string()
                }));

                eprintln!(
                    "Step {:?} failed with error: {}",
                    step,
                    e
                );

                let fail_msg = format!("Step {} failed with error: {}", step.id, e);
                send_log(api_url, token, agent_id, &fail_msg).await;

                send_status(
                    api_url,
                    token,
                    runner_id,
                    agent_id,
                    &workflow_id,
                    &step.id,
                    "failed",
                    screenshot,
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
    screenshot: Option<String>,
) {

    let client = reqwest::Client::new();

    let url = format!(
        "{}/api/studio/workflow/status",
        api_url
    );

    let mut payload = json!({
        "runner_id": runner_id,
        "agent_id": agent_id,
        "workflow_id": workflow_id,
        "step_id": step_id,
        "status": status,
    });

    if let Some(s) = screenshot {
        if let Some(obj) = payload.as_object_mut() {
            obj.insert("screenshot".to_string(), json!(s));
        }
    }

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

async fn send_log(
    api_url: &str,
    token: &str,
    agent_id: &str,
    message: &str,
) {
    let client = reqwest::Client::new();
    let url = format!("{}/api/logs", api_url);

    let payload = json!({
        "agent_id": agent_id,
        "message": message,
    });

    let _ = client
        .post(url)
        .header("Authorization", format!("Bearer {}", token))
        .json(&payload)
        .send()
        .await;
}