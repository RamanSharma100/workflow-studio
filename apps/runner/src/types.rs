use serde::{Deserialize, Serialize};
use serde_json::Value;
use thiserror::Error;

#[derive(Debug, Deserialize, Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct WOrkflowStep {
    id: String,
    domain: String,
    action: String,
    app: String,
    config: Value,
}
#[derive(Debug, Deserialize, Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct Workflow {
    id: String,
    name: String,
    steps: Vec<Step>,
}

#[derive(Debug, Deserialize, Serialize)]
struct RunReq {
    workflow: Workflow,
    session_id: Option<String>,
}

#[derive(Debug, Deserialize, Serialize)]
struct RunRes {
    ok: bool,
    logs: Vec<Value>,
}

#[derive(Error, Debug)]
enum OrchestratorError {
    #[error("service error: {0}")]
    Service(String),
}
