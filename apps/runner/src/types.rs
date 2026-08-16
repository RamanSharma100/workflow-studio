use serde::{Deserialize, Serialize};
use serde_json::Value;
use thiserror::Error;

#[derive(Debug, Deserialize, Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct WorkflowStep {
    #[serde(default)]
    pub id: String,
    #[serde(default)]
    pub domain: String,
    #[serde(default)]
    pub action: String,
    #[serde(default)]
    pub app: Option<String>,
    #[serde(default)]
    pub config: Value,
    #[serde(default)]
    pub children: Option<Vec<WorkflowStep>>,
    #[serde(default)]
    pub on_fail: Option<String>,
}
#[derive(Debug, Deserialize, Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct Workflow {
    #[serde(default)]
    pub id: Option<String>,
    #[serde(default)]
    pub name: Option<String>,
    #[serde(default)]
    pub steps: Vec<WorkflowStep>,
    #[serde(default)]
    pub variables: Option<Value>,
}

#[derive(Debug, Deserialize, Serialize, Clone)]
pub struct RunReq {
    pub workflow: Workflow,
    pub session_id: Option<String>,
    #[serde(default)]
    pub agent_ids: Vec<String>,
}

#[derive(Debug, Deserialize, Serialize)]
pub struct RunRes {
    pub ok: bool,
    pub logs: Vec<Value>,
}

#[derive(Error, Debug)]
pub enum OrchestratorError {
    #[error("service error: {0}")]
    Service(String),
    #[error("invalid config: {0}")]
    InvalidConfig(String),
    #[error("unknown action: {0}")]
    UnknownAction(String),
    #[error("action error: {0}")]
    Action(String),
}
