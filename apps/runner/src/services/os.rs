use crate::security::guard::Guard;
use crate::traits::executor_trait::CommandExecutor;
use crate::types::{WorkflowStep, OrchestratorError};

use tokio::time::sleep;
use std::time::Duration;
use std::process::Command;
use serde_json::{json, Value};
use enigo::{Enigo, Settings, Mouse, Button, Keyboard, Coordinate, InputResult,Direction};

pub struct OSService<E: CommandExecutor> {
    pub enigo: Enigo,
    guard: Guard,
    pub executor: E,
}

impl<E: CommandExecutor> OSService<E> {
    pub fn new(executor: E) -> Self {
        OSService {
            enigo: Enigo::new(&Settings::default()).expect("Failed to create Enigo"),
            guard: Guard::new(),
            executor,
        }
    }

    fn click(&mut self, button: Button) -> InputResult<()> {
        self.enigo.button(button, Direction::Press)?;
        self.enigo.button(button, Direction::Release)?;

        Ok(())
    }

    pub async fn handle_step(&mut self, step: &WorkflowStep) -> Result<Value, OrchestratorError> {
        match step.action.as_str() {
            action if action.contains("open") => {
                self.open(step).await
            },
            "type_text" => {
                let text = step.config.get("text").and_then(|v| v.as_str()).ok_or_else(|| OrchestratorError::InvalidConfig("Missing text field".into()))?;
                let _ = self.enigo.text(text);
                Ok(json!({"ok": true}))
            },
            "mouse_click" => {
                let x = step.config.get("x").and_then(|v| v.as_u64()).ok_or_else(|| OrchestratorError::InvalidConfig("Missing x field".into()))?;
                let y = step.config.get("y").and_then(|v| v.as_u64()).ok_or_else(|| OrchestratorError::InvalidConfig("Missing y field".into()))?;
                let _ = self.enigo.move_mouse(x as i32, y as i32, Coordinate::Abs);
                let _ = self.click(Button::Left);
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
        let app = step.config.get("app")
            .and_then(|v| v.as_str())
            .ok_or_else(|| OrchestratorError::InvalidConfig("Missing app field".into()))?;

        let raw_args: Vec<String> = step.config.get("args")
            .and_then(|v| v.as_array())
            .map(|a| a.iter().filter_map(|v| v.as_str().map(|s| s.to_string())).collect())
            .unwrap_or_default();

        self.guard.validate_app(app)
            .map_err(|e| OrchestratorError::Service(e))?;

       let args = self.guard
    .validate_args(app, &raw_args)
    .map_err(|e| OrchestratorError::Service(e))?;

       let success = self.executor.execute(app, &args)
        .map_err(|e| OrchestratorError::Service(e))?;

        if success {
            Ok(json!({ "ok": true }))
        } else {
            Err(OrchestratorError::Service("execution failed".into()))
        }
    }
}