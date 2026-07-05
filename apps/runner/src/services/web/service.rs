use base64::engine::general_purpose::STANDARD;
use base64::Engine;

use serde_json::{json, Value};

use std::sync::Arc;

use thirtyfour::prelude::*;

use crate::services::web::capabilities::create_capabilities;
use crate::services::web::provisioning::ChromiumProvisioner;
use crate::services::web::session_manager::SessionManager;

use crate::types::{
    OrchestratorError,
    WorkflowStep,
};

pub struct WebService {
    pub session_manager: Arc<SessionManager>,
    pub provisioner: ChromiumProvisioner,
}

impl WebService {
    pub async fn new() -> Result<Self, OrchestratorError> {
        let browser_dir = std::env::temp_dir()
            .join("workflow-browser");

        let provisioner = ChromiumProvisioner::new(
            browser_dir
                .to_string_lossy()
                .to_string(),
        )?;

        provisioner.ensure_installed().await?;

        Ok(Self {
            session_manager: Arc::new(
                SessionManager::new(),
            ),
            provisioner,
        })
    }

    pub async fn capture_screenshot(&self, session_id: &str) -> Option<String> {
        let driver = self.get_driver(session_id).await.ok()?;
        let bytes = driver.screenshot_as_png().await.ok()?;
        use base64::{engine::general_purpose::STANDARD, Engine as _};
        Some(STANDARD.encode(bytes))
    }

    pub async fn get_any_session_id(&self) -> Option<String> {
        self.session_manager.get_any_session_id().await
    }

    pub async fn get_session_id_or_fallback(
        &self,
        step_session_id: Option<&str>,
    ) -> Result<String, OrchestratorError> {
        if let Some(sid) = step_session_id {
            return Ok(sid.to_string());
        }
        self.session_manager
            .get_any_session_id()
            .await
            .ok_or_else(|| {
                OrchestratorError::Action(
                    "No active browser session found. Make sure to run 'Open Browser' first.".into(),
                )
            })
    }

    async fn create_session(
        &self,
        browser: &str,
        headless: bool,
    ) -> Result<String, OrchestratorError> {
        let chrome_binary =
            if browser == "chrome" {
                Some(
                    self.provisioner
                        .chrome_binary(),
                )
            } else {
                None
            };

        let caps = create_capabilities(
            browser,
            headless,
            chrome_binary.as_deref(),
        )?;

        let session_id = self
            .session_manager
            .create_session(
                caps,
                &self
                    .provisioner
                    .driver_binary(),
            )
            .await?;

        Ok(session_id)
    }

    async fn get_driver(
        &self,
        session_id: &str,
    ) -> Result<WebDriver, OrchestratorError> {
        self.session_manager
            .get_driver(session_id)
            .await
    }

    async fn navigate(
        &self,
        session_id: &str,
        url: &str,
    ) -> Result<Value, OrchestratorError> {
        let driver =
            self.get_driver(session_id).await?;

        driver
            .goto(url)
            .await
            .map_err(|e| {
                OrchestratorError::Action(
                    e.to_string(),
                )
            })?;

        Ok(json!({
            "ok": true
        }))
    }

    async fn click(
        &self,
        session_id: &str,
        selector: &str,
    ) -> Result<Value, OrchestratorError> {
        let driver =
            self.get_driver(session_id).await?;

        let element = driver
            .query(By::Css(selector))
            .first()
            .await
            .map_err(|e| {
                OrchestratorError::Action(
                    e.to_string(),
                )
            })?;

        element
            .click()
            .await
            .map_err(|e| {
                OrchestratorError::Action(
                    e.to_string(),
                )
            })?;

        Ok(json!({
            "ok": true
        }))
    }

    async fn type_text(
        &self,
        session_id: &str,
        selector: &str,
        text: &str,
        clear: bool,
    ) -> Result<Value, OrchestratorError> {
        let driver =
            self.get_driver(session_id).await?;

        let element = driver
            .query(By::Css(selector))
            .first()
            .await
            .map_err(|e| {
                OrchestratorError::Action(
                    e.to_string(),
                )
            })?;

        if clear {
            element
                .clear()
                .await
                .map_err(|e| {
                    OrchestratorError::Action(
                        e.to_string(),
                    )
                })?;
        }

        element.scroll_into_view().await.ok();

        element
            .click()
            .await
            .map_err(|e| {
                OrchestratorError::Action(
                    e.to_string(),
                )
            })?;

        element
            .send_keys(text)
            .await
            .map_err(|e| {
                OrchestratorError::Action(
                    e.to_string(),
                )
            })?;

        Ok(json!({
            "ok": true
        }))
    }

    async fn screenshot(
        &self,
        session_id: &str,
    ) -> Result<Value, OrchestratorError> {
        let driver =
            self.get_driver(session_id).await?;

        let bytes = driver
            .screenshot_as_png()
            .await
            .map_err(|e| {
                OrchestratorError::Action(
                    e.to_string(),
                )
            })?;

        Ok(json!({
            "ok": true,
            "base64": STANDARD.encode(bytes)
        }))
    }

    async fn wait_for_selector(
        &self,
        session_id: &str,
        selector: &str,
    ) -> Result<Value, OrchestratorError> {
        let driver =
            self.get_driver(session_id).await?;

        driver
            .query(By::Css(selector))
            .first()
            .await
            .map_err(|e| {
                OrchestratorError::Action(
                    e.to_string(),
                )
            })?;

        Ok(json!({
            "ok": true
        }))
    }

    async fn close_session(
        &self,
        session_id: &str,
    ) -> Result<Value, OrchestratorError> {
        self.session_manager
            .close_session(session_id)
            .await?;

        Ok(json!({
            "ok": true
        }))
    }

    pub async fn handle_step(
        &self,
        step: &WorkflowStep,
    ) -> Result<Value, OrchestratorError> {
        let browser = step
            .config
            .get("browser")
            .and_then(|v| v.as_str())
            .unwrap_or("chrome");

        let headless = step
            .config
            .get("headless")
            .and_then(|v| v.as_bool())
            .unwrap_or(false);

        let session_id = if step.action != "open" {
            let step_session_id = step
                .config
                .get("sessionId")
                .or_else(|| step.config.get("session_id"))
                .and_then(|v| v.as_str());
            Some(self.get_session_id_or_fallback(step_session_id).await?)
        } else {
            None
        };

        match step.action.as_str() {
            "open" => {
                let session_id = self
                    .create_session(
                        browser,
                        headless,
                    )
                    .await?;

               println!(
                    "Created new session: {}",
                    session_id
                );
                
                Ok(json!({
                    "ok": true,
                    "sessionId": session_id
                }))
            }

            "navigate" => {
                let url = step
                    .config
                    .get("url")
                    .and_then(|v| v.as_str())
                    .ok_or(
                        OrchestratorError::Action(
                            "Missing url"
                                .into(),
                        ),
                    )?;

                self.navigate(
                    session_id.as_ref().unwrap(),
                    url,
                )
                .await
            }

            "click" => {
                let selector = step
                    .config
                    .get("selector")
                    .and_then(|v| v.as_str())
                    .ok_or(
                        OrchestratorError::Action(
                            "Missing selector"
                                .into(),
                        ),
                    )?;

                self.click(
                    session_id.as_ref().unwrap(),
                    selector,
                )
                .await
            }

            "type" => {
                let selector = step
                    .config
                    .get("selector")
                    .and_then(|v| v.as_str())
                    .ok_or(
                        OrchestratorError::Action(
                            "Missing selector"
                                .into(),
                        ),
                    )?;

                let text = step
                    .config
                    .get("text")
                    .and_then(|v| v.as_str())
                    .unwrap_or("");

                let clear = step
                    .config
                    .get("clear")
                    .and_then(|v| v.as_bool())
                    .unwrap_or(true);

                self.type_text(
                    session_id.as_ref().unwrap(),
                    selector,
                    text,
                    clear,
                )
                .await
            }

            "waitForSelector" => {
                let selector = step
                    .config
                    .get("selector")
                    .and_then(|v| v.as_str())
                    .ok_or(
                        OrchestratorError::Action(
                            "Missing selector"
                                .into(),
                        ),
                    )?;

                self.wait_for_selector(
                    session_id.as_ref().unwrap(),
                    selector,
                )
                .await
            }

            "screenshot" => {
                self.screenshot(
                    session_id.as_ref().unwrap(),
                )
                .await
            }

            "close" => {
                self.close_session(
                    session_id.as_ref().unwrap(),
                )
                .await
            }

            "evaluate" => {
                let script = step
                    .config
                    .get("script")
                    .and_then(|v| v.as_str())
                    .ok_or(
                        OrchestratorError::Action(
                            "Missing script"
                                .into(),
                        ),
                    )?;

                let args = step
                    .config
                    .get("args")
                    .and_then(|v| v.as_array())
                    .cloned()
                    .unwrap_or_default();

                let driver = self.get_driver(session_id.as_ref().unwrap()).await?;

                let res = driver
                    .execute(script, args)
                    .await
                    .map_err(|e| {
                        OrchestratorError::Action(
                            e.to_string(),
                        )
                    })?;

                Ok(res.json().clone())
            }

            _ => Err(
                OrchestratorError::Action(
                    format!(
                        "Unsupported action: {}",
                        step.action
                    ),
                ),
            ),
        }
    }
}