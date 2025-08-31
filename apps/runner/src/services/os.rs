use crate::utils::os::OsType;
use crate::types::{WorkflowStep, OrchestratorError};

use tokio::time::sleep;
use std::time::Duration;
use std::process::Command;
use serde_json::{json, Value};
use enigo::{Enigo, KeyboardControllable, MouseControllable};

// create class here
pub struct OSService {
    enigo: Enigo,
}

impl OSService {
    pub fn new() -> Self {
        OSService {
            enigo: Enigo::new(),
        }
    }

    pub async fn handle_step(&mut self, step: &WorkflowStep) -> Result<Value, OrchestratorError> {
        match step.action.as_str() {
            action if action.contains("open") => {
                self.open(step).await
            },
            "type_text" => {
                let text = step.config.get("text").and_then(|v| v.as_str()).ok_or_else(|| OrchestratorError::InvalidConfig("Missing text field".into()))?;
                self.enigo.enter_text(text);
                Ok(json!({"ok": true}))
            },
            "mouse_click" => {
                let x = step.config.get("x").and_then(|v| v.as_u64()).ok_or_else(|| OrchestratorError::InvalidConfig("Missing x field".into()))?;
                let y = step.config.get("y").and_then(|v| v.as_u64()).ok_or_else(|| OrchestratorError::InvalidConfig("Missing y field".into()))?;
                self.enigo.mouse_click(x as i32, y as i32);
                Ok(json!({"ok": true}))
            },
            "wait" => {
                let ms = step.config.get("ms").and_then(|v| v.as_u64()).ok_or_else(|| OrchestratorError::InvalidConfig("Missing ms field".into()))?;
                sleep(Duration::from_millis(ms)).await;
                Ok(json!({"ok": true}))
            },
            _ => Err(OrchestratorError::UnknownAction(step.action.clone())),
        }
    }

    async fn open(&mut self, step: &WorkflowStep) -> Result<Value, OrchestratorError> {
        match step.actions.as_str() {
            "open_app" => {                
                let app = step.config.get("app").and_then(|v| v.as_str()).ok_or_else(|| OrchestratorError::InvalidConfig("Missing app field".into()))?;

                let args: Vec<String> = step.config.get("args").and_then(|v| v.as_array()).map(|a| a.iter().filter_map(|v| v.as_str().map(|s| s.into())).collect()).unwrap_or_default();

                let status = Command::new(app)
                    .args(&args)
                    .status()
                    .await
                    .map_err(|e| OrchestratorError::CommandFailed(e.to_string()))?;

                if status.success() {
                    Ok(json!({"ok": true}))
                } else {
                    Err(OrchestratorError::CommandFailed("Failed to open application".into()))
                }
            },
            _ => Err(OrchestratorError::UnknownAction(step.action.clone())),
        }
    }
}