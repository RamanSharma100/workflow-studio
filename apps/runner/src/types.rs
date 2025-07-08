use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum WorkflowType {
    Click,
    Input,
    Wait,
    Group,
}

#[derive(Debug, Deserialize)]
pub struct WorkflowStep {
    pub id: String,
    #[serde(rename = "type")]
    pub step_type: WorkflowType,
    pub selector: Option<String>,
    pub value: Option<String>,
    pub time: Option<u64>,
    pub children: Option<Vec<WorkflowStep>>,
}
