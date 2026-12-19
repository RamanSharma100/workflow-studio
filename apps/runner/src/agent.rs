use crate::services::{OSService, WebService};
use crate::types::{RunReq, RunRes, OrchestratorError, WorkflowStep};
use crate::executors::RealExecutor;
use crate::utils::export::build_export_artifact;

use axum::Json;
use std::future::Future;
use std::pin::Pin;

use serde_json::{
    Value,
    json,
};

struct ExecutionContext<'a> {
    variables: serde_json::Map<String, Value>,
    web_service: &'a WebService,
    os_service: OSService<RealExecutor>,
    http_client: reqwest::Client,
    api_url: String,
    token: String,
    runner_id: String,
    agent_id: String,
    workflow_id: String,
    logs: Vec<Value>,
}

impl<'a> ExecutionContext<'a> {
    fn execute_step<'step>(
        &'step mut self,
        step: &'step WorkflowStep,
    ) -> Pin<Box<dyn Future<Output = Result<Value, OrchestratorError>> + Send + 'step>> {
        Box::pin(async move {
            let mut active_session_id = step.config.get("sessionId")
                .or_else(|| step.config.get("session_id"))
                .and_then(|v| v.as_str())
                .map(|s| s.to_string());

            if active_session_id.is_none() {
                active_session_id = self.web_service.get_any_session_id().await;
            }

            let mut start_screenshot = None;
            if let Some(ref sid) = active_session_id {
                start_screenshot = self.web_service.capture_screenshot(sid).await;
            }

            let start_msg = format!("Executing step {} (domain: {}, action: {})", step.id, step.domain, step.action);
            self.send_log(&start_msg).await;

            if step.domain == "terminal" {
                self.send_status(&step.id, "completed", None, Some("Step reached"), None, None).await;
            } else {
                self.send_status(
                    &step.id,
                    "running",
                    start_screenshot,
                    Some(&start_msg),
                    None,
                    None,
                )
                .await;
            }

            let res: Result<Value, OrchestratorError> = match step.domain.as_str() {
                "web" => {
                    self.web_service.handle_step(step).await
                }
                "os" => {
                    let mut handled = None;
                    if let Some(ref sid) = active_session_id {
                        if step.action == "keyPress" || step.action == "key_press" {
                            let keys = step.config.get("keys").and_then(|v| v.as_array());
                            let selector = step.config.get("selector").and_then(|v| v.as_str());
                            let selector_type = step.config.get("selectorType")
                                .or_else(|| step.config.get("selector_type"))
                                .and_then(|v| v.as_str());
                            if let Some(keys_arr) = keys {
                                if let Ok(res) = self.web_service.web_key_press(sid, selector, selector_type, keys_arr).await {
                                    handled = Some(Ok(res));
                                }
                            }
                        }
                    }
                    if let Some(res) = handled {
                        res
                    } else {
                        self.os_service.handle_step(step).await
                    }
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
                        "setVar" => {
                            let _name = step.config.get("name")
                                .and_then(|v| v.as_str())
                                .ok_or(OrchestratorError::Action("Missing variable name".into()))?;
                            let value = step.config.get("value")
                                .cloned()
                                .unwrap_or(Value::Null);
                            Ok(value)
                        }
                        "assert" => {
                            let expr = step.config.get("expression")
                                .and_then(|v| v.as_str())
                                .ok_or(OrchestratorError::Action("Missing assert expression".into()))?;
                            let msg = step.config.get("message")
                                .and_then(|v| v.as_str())
                                .unwrap_or("Assertion failed");
                            if evaluate_expression(expr, &self.variables) {
                                Ok(json!({ "ok": true }))
                            } else {
                                Err(OrchestratorError::Action(msg.to_string()))
                            }
                        }
                        "exportData" | "export_data" | "exportCsv" | "exportExcel" | "saveFile" | "export" => {
                            let data_var = step.config.get("dataVar")
                                .or_else(|| step.config.get("data_var"))
                                .or_else(|| step.config.get("sourceVar"))
                                .and_then(|v| v.as_str())
                                .unwrap_or("scraped_data");

                            let var_key = data_var.trim().strip_prefix("variables.").unwrap_or(data_var.trim());
                            let data_val = self.variables.get(var_key)
                                .cloned()
                                .unwrap_or(Value::Null);

                            if data_val.is_null() {
                                return Err(OrchestratorError::Action(format!(
                                    "Variable '{}' is empty or not found for export",
                                    var_key
                                )));
                            }

                            let default_fmt = match step.action.as_str() {
                                "exportExcel" => "xls",
                                "exportCsv" => "csv",
                                _ => "csv",
                            };
                            let format = step.config.get("format")
                                .and_then(|v| v.as_str())
                                .unwrap_or(default_fmt);
                            let filename = step.config.get("filename")
                                .and_then(|v| v.as_str())
                                .filter(|s| !s.trim().is_empty())
                                .unwrap_or(var_key);

                            let (artifact, preview_rows) = build_export_artifact(&data_val, filename, format, true)
                                .map_err(OrchestratorError::Action)?;

                            Ok(json!({
                                "ok": true,
                                "artifact": artifact,
                                "data": preview_rows,
                            }))
                        }
                        _ => Err(OrchestratorError::UnknownAction(step.action.clone()))
                    }
                }
                "logic" => {
                    match step.action.as_str() {
                        "if" => {
                            let expr = step.config.get("expression")
                                .and_then(|v| v.as_str())
                                .unwrap_or("true");
                            if evaluate_expression(expr, &self.variables) {
                                if let Some(ref children) = step.children {
                                    for child in children {
                                        self.execute_step(child).await?;
                                    }
                                }
                            }
                            Ok(json!({ "ok": true }))
                        }
                        "loop" => {
                            let loop_type = step.config.get("loopType")
                                .and_then(|v| v.as_str())
                                .unwrap_or("times");
                            match loop_type {
                                "times" => {
                                    let times = step.config.get("times")
                                        .and_then(|v| v.as_u64())
                                        .unwrap_or(1);
                                    for i in 0..times {
                                        self.variables.insert("index".to_string(), json!(i));
                                        if let Some(ref children) = step.children {
                                            for child in children {
                                                self.execute_step(child).await?;
                                            }
                                        }
                                    }
                                }
                                "while" => {
                                    let expr = step.config.get("expression")
                                        .and_then(|v| v.as_str())
                                        .unwrap_or("false");
                                    let mut iterations = 0;
                                    while evaluate_expression(expr, &self.variables) && iterations < 1000 {
                                        iterations += 1;
                                        if let Some(ref children) = step.children {
                                            for child in children {
                                                self.execute_step(child).await?;
                                            }
                                        }
                                    }
                                }
                                "forEach" => {
                                    let iterator_expr = step.config.get("iterator")
                                        .and_then(|v| v.as_str())
                                        .unwrap_or("");
                                    let item_var = step.config.get("itemVar")
                                        .and_then(|v| v.as_str())
                                        .unwrap_or("item");
                                    let list_val = resolve_value(iterator_expr, &self.variables);
                                    if let Value::Array(arr) = list_val {
                                        for item in arr {
                                            self.variables.insert(item_var.to_string(), item.clone());
                                            if let Some(ref children) = step.children {
                                                for child in children {
                                                    self.execute_step(child).await?;
                                                }
                                            }
                                        }
                                    }
                                }
                                _ => return Err(OrchestratorError::UnknownAction(format!("Unsupported loopType: {}", loop_type)))
                            }
                            Ok(json!({ "ok": true }))
                        }
                        _ => Err(OrchestratorError::UnknownAction(step.action.clone()))
                    }
                }
                "terminal" => {
                    Ok(json!({
                        "ok": true,
                        "skipped": true,
                        "reason": "skipped step"
                    }))
                }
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
                active_session_id = self.web_service.get_any_session_id().await;
            }

            match res {
                Ok(v) => {
                    let var_name = step.config.get("saveAs")
                        .or_else(|| step.config.get("save_as"))
                        .or_else(|| {
                            if step.domain == "utility" && step.action == "setVar" {
                                step.config.get("name")
                            } else {
                                None
                            }
                        })
                        .and_then(|x| x.as_str());

                    if let Some(name) = var_name {
                        self.variables.insert(name.to_string(), v.clone());
                    }

                    if active_session_id.is_none() && step.domain == "web" && step.action == "open" {
                        if let Some(sid) = v.get("sessionId").and_then(|s| s.as_str()) {
                            active_session_id = Some(sid.to_string());
                        }
                    }

                    let mut screenshot = None;
                    if let Some(ref sid) = active_session_id {
                        screenshot = self.web_service.capture_screenshot(sid).await;
                    }

                    self.logs.push(json!({
                        "step": step,
                        "response": v
                    }));

                    eprintln!(
                        "Step {:?} completed successfully",
                        step
                    );

                    let comp_msg = format!("Step {} completed successfully", step.id);
                    self.send_log(&comp_msg).await;

                    let mut step_data: Option<Value> = None;
                    let mut step_artifact: Option<Value> = None;

                    if step.domain == "utility"
                        && matches!(
                            step.action.as_str(),
                            "exportData" | "export_data" | "exportCsv" | "exportExcel" | "saveFile" | "export"
                        )
                    {
                        step_artifact = v.get("artifact").cloned();
                        step_data = v.get("data").cloned();
                    } else if step.domain == "web"
                        && (step.action == "scrape" || step.action == "evaluate")
                        && !v.is_null()
                    {
                        let save_key = var_name.unwrap_or("scraped_data");
                        let source_data = if step.action == "scrape" {
                            v.get("value").cloned().unwrap_or_else(|| v.clone())
                        } else {
                            v.clone()
                        };
                        if !source_data.is_null() {
                            if let Ok((artifact, preview_rows)) =
                                build_export_artifact(&source_data, save_key, "csv", false)
                            {
                                step_artifact = Some(artifact);
                                step_data = Some(preview_rows);
                            }
                        }
                    }

                    self.send_status(
                        &step.id,
                        "completed",
                        screenshot,
                        Some(&comp_msg),
                        step_data.as_ref(),
                        step_artifact.as_ref(),
                    )
                    .await;

                    if step.domain != "logic" {
                        if let Some(ref children) = step.children {
                            for child in children {
                                self.execute_step(child).await?;
                            }
                        }
                    }

                    Ok(v)
                }
                Err(e) => {
                    let mut screenshot = None;
                    if let Some(ref sid) = active_session_id {
                        screenshot = self.web_service.capture_screenshot(sid).await;
                    }

                    self.logs.push(json!({
                        "step": step,
                        "error": e.to_string()
                    }));

                    eprintln!(
                        "Step {:?} failed with error: {}",
                        step,
                        e
                    );

                    let fail_msg = format!("Step {} failed with error: {}", step.id, e);
                    self.send_log(&fail_msg).await;

                    self.send_status(
                        &step.id,
                        "failed",
                        screenshot,
                        Some(&fail_msg),
                        None,
                        None,
                    )
                    .await;

                    if step.on_fail.as_deref() == Some("continue") {
                        Ok(json!({ "ok": false, "error": e.to_string() }))
                    } else {
                        Err(e)
                    }
                }
            }
        })
    }

    async fn send_status(
        &self,
        step_id: &str,
        status: &str,
        screenshot: Option<String>,
        message: Option<&str>,
        data: Option<&Value>,
        artifact: Option<&Value>,
    ) {
        let url = format!(
            "{}/api/studio/workflow/status",
            self.api_url
        );

        let mut payload = json!({
            "runner_id": self.runner_id,
            "agent_id": self.agent_id,
            "workflow_id": self.workflow_id,
            "step_id": step_id,
            "status": status,
        });

        if let Some(obj) = payload.as_object_mut() {
            if let Some(msg) = message {
                obj.insert("message".to_string(), json!(msg));
            }
            if let Some(s) = screenshot {
                obj.insert("screenshot".to_string(), json!(s));
            }
            if let Some(d) = data {
                obj.insert("data".to_string(), d.clone());
            }
            if let Some(a) = artifact {
                obj.insert("artifact".to_string(), a.clone());
            }
        }

        match self.http_client
            .post(&url)
            .header(
                "Authorization",
                format!("Bearer {}", self.token),
            )
            .json(&payload)
            .send()
            .await
        {
            Ok(resp) if !resp.status().is_success() => {
                eprintln!("⚠️ Status update rejected ({}) for step {}", resp.status(), step_id);
            }
            Err(err) => {
                eprintln!("⚠️ Failed sending status update for step {}: {}", step_id, err);
            }
            _ => {}
        }
    }

    async fn send_log(&self, message: &str) {
        let url = format!("{}/api/logs", self.api_url);

        let payload = json!({
            "agent_id": self.agent_id,
            "message": message,
        });

        let _ = self.http_client
            .post(url)
            .header("Authorization", format!("Bearer {}", self.token))
            .json(&payload)
            .send()
            .await;
    }
}

pub async fn execute_workflow(
    Json(req): Json<RunReq>,
    api_url: &str,
    token: &str,
    runner_id: &str,
    agent_id: &str,
) -> Json<RunRes> {
    let steps_count = req.workflow.steps.len();
    println!("🚀 Starting execute_workflow (total steps: {})", steps_count);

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

    let os_service = OSService::new(RealExecutor);
    let workflow_id = req.workflow.id.clone().unwrap_or_else(|| "default".to_string());

    eprintln!(
        "Starting workflow execution for ID: {}...",
        workflow_id
    );

    let mut variables = serde_json::Map::new();
    if let Some(Value::Object(map)) = req.workflow.variables.clone() {
        variables = map;
    }

    let http_client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(15))
        .build()
        .unwrap_or_else(|_| reqwest::Client::new());

    let mut context = ExecutionContext {
        variables,
        web_service: &web_service,
        os_service,
        http_client,
        api_url: api_url.to_string(),
        token: token.to_string(),
        runner_id: runner_id.to_string(),
        agent_id: agent_id.to_string(),
        workflow_id,
        logs: vec![],
    };

    let mut ok = true;
    let mut final_error: Option<String> = None;
    for step in req.workflow.steps.iter() {
        if let Err(e) = context.execute_step(step).await {
            eprintln!("Execution stopped due to error: {}", e);
            final_error = Some(e.to_string());
            ok = false;
            break;
        }
    }

    let summary_status = if ok { "completed" } else { "failed" };
    let summary_msg = if ok {
        "Workflow execution completed successfully".to_string()
    } else {
        format!("Workflow execution failed: {}", final_error.unwrap_or_else(|| "Unknown error".to_string()))
    };
    context
        .send_status("__workflow__", summary_status, None, Some(&summary_msg), None, None)
        .await;

    Json(RunRes {
        ok,
        logs: context.logs,
    })
}

fn evaluate_expression(expr: &str, variables: &serde_json::Map<String, Value>) -> bool {
    let expr = expr.trim();
    if expr == "true" {
        return true;
    }
    if expr == "false" || expr.is_empty() {
        return false;
    }

    // Check word operators first (e.g. " contains ", " not_contains ", " includes ")
    let word_ops = [
        (" not_contains ", "not_contains"),
        (" does_not_contain ", "not_contains"),
        (" !contains ", "not_contains"),
        (" contains ", "contains"),
        (" includes ", "contains"),
    ];

    for &(pattern, op) in &word_ops {
        if let Some(idx) = expr.find(pattern) {
            let left_str = expr[..idx].trim();
            let right_str = expr[idx + pattern.len()..].trim();

            let left_val = resolve_value(left_str, variables);
            let right_val = resolve_value(right_str, variables);

            return compare_values(&left_val, op, &right_val);
        }
    }

    // Split by symbol operators
    let operators = [("<=", 2), (">=", 2), ("==", 2), ("!=", 2), ("<", 1), (">", 1)];
    for &(op, len) in &operators {
        if let Some(idx) = expr.find(op) {
            let left_str = expr[..idx].trim();
            let right_str = expr[idx + len..].trim();

            let left_val = resolve_value(left_str, variables);
            let right_val = resolve_value(right_str, variables);

            return compare_values(&left_val, op, &right_val);
        }
    }

    let val = resolve_value(expr, variables);
    match val {
        Value::Bool(b) => b,
        Value::Number(n) => n.as_f64().unwrap_or(0.0) != 0.0,
        Value::String(s) => !s.is_empty() && s != "false",
        Value::Null => false,
        _ => true,
    }
}

fn resolve_value(s: &str, variables: &serde_json::Map<String, Value>) -> Value {
    let s = s.trim();
    if (s.starts_with('"') && s.ends_with('"')) || (s.starts_with('\'') && s.ends_with('\'')) {
        return Value::String(s[1..s.len() - 1].to_string());
    }
    if let Ok(n) = s.parse::<i64>() {
        return Value::Number(n.into());
    }
    if let Ok(f) = s.parse::<f64>() {
        if let Some(n) = serde_json::Number::from_f64(f) {
            return Value::Number(n);
        }
    }
    if s == "true" {
        return Value::Bool(true);
    }
    if s == "false" {
        return Value::Bool(false);
    }
    let raw_var_name = if s.starts_with("variables.") {
        &s["variables.".len()..]
    } else {
        s
    };

    let parts: Vec<&str> = raw_var_name.split('.').collect();
    if parts.is_empty() {
        return Value::Null;
    }

    if let Some(first_val) = variables.get(parts[0]) {
        let mut curr = first_val.clone();
        for &part in &parts[1..] {
            match curr {
                Value::Object(ref map) => {
                    if let Some(next_v) = map.get(part) {
                        curr = next_v.clone();
                    } else {
                        curr = Value::Null;
                        break;
                    }
                }
                Value::Array(ref arr) => {
                    if let Ok(idx) = part.parse::<usize>() {
                        if idx < arr.len() {
                            curr = arr[idx].clone();
                        } else {
                            curr = Value::Null;
                            break;
                        }
                    } else {
                        curr = Value::Null;
                        break;
                    }
                }
                _ => {
                    curr = Value::Null;
                    break;
                }
            }
        }

        if parts.len() == 1 {
            if let Value::Object(ref map) = curr {
                if let Some(v) = map.get("value") {
                    return v.clone();
                }
            }
        }

        return curr;
    }

    if s.starts_with("variables.") {
        return Value::Null;
    }

    Value::String(s.to_string())
}

fn compare_values(left: &Value, op: &str, right: &Value) -> bool {
    match (left, right) {
        (Value::Number(l), Value::Number(r)) => {
            let l_f = l.as_f64().unwrap_or(0.0);
            let r_f = r.as_f64().unwrap_or(0.0);
            match op {
                "<" => l_f < r_f,
                ">" => l_f > r_f,
                "<=" => l_f <= r_f,
                ">=" => l_f >= r_f,
                "==" => (l_f - r_f).abs() < 1e-9,
                "!=" => (l_f - r_f).abs() >= 1e-9,
                "contains" => l_f.to_string().contains(&r_f.to_string()),
                "not_contains" => !l_f.to_string().contains(&r_f.to_string()),
                _ => false,
            }
        }
        (Value::String(l), Value::String(r)) => match op {
            "==" => l == r,
            "!=" => l != r,
            "contains" | "includes" => l.contains(r),
            "not_contains" | "does_not_contain" => !l.contains(r),
            _ => false,
        },
        (Value::Bool(l), Value::Bool(r)) => match op {
            "==" => l == r,
            "!=" => l != r,
            _ => false,
        },
        (l, r) => {
            let l_str = match l {
                Value::String(s) => s.clone(),
                Value::Null => "".to_string(),
                _ => l.to_string(),
            };
            let r_str = match r {
                Value::String(s) => s.clone(),
                Value::Null => "".to_string(),
                _ => r.to_string(),
            };
            match op {
                "==" => l_str == r_str,
                "!=" => l_str != r_str,
                "contains" | "includes" => l_str.contains(&r_str),
                "not_contains" | "does_not_contain" => !l_str.contains(&r_str),
                _ => false,
            }
        }
    }
}