use base64::engine::general_purpose::STANDARD;
use once_cell::sync::Lazy;
use serde_json::{json, Value};
use std::collections::HashMap;
use std::time::Duration;
use thirtyfour::prelude::*;
use tokio::sync::Mutex;

use crate::types::{OrchestratorError, WorkflowStep};

struct WebService {
    SESSIONS: Lazy<Mutex<HashMap<String, WebDriver>>>,
    driver: Option<WebDriver>,
}

impl WebService {
    pub fn new() -> Self {
        Self {
            SESSIONS: Lazy::new(|| Mutex::new(HashMap::new())),
            driver: None,
        }
    }

    fn detect_browser(&mut self, browser: &str) -> Option<String> {
        if cfg!(target_os = "windows") {
            match browser {
                "chrome" => Some(r"C:\Program Files\Google\Chrome\Application\chrome.exe".into()),
                "edge" => {
                    Some(r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe".into())
                }
                "firefox" => Some(r"C:\Program Files\Mozilla Firefox\firefox.exe".into()),
                _ => None,
            }
        } else if cfg!(target_os = "macos") {
            match browser {
                "chrome" => {
                    Some("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome".into())
                }
                "edge" => {
                    Some("/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge".into())
                }
                "firefox" => Some("/Applications/Firefox.app/Contents/MacOS/firefox".into()),
                _ => None,
            }
        } else {
            match browser {
                "chrome" => Some("/usr/bin/google-chrome".into()),
                "edge" => Some("/usr/bin/microsoft-edge".into()),
                "firefox" => Some("/usr/bin/firefox".into()),
                _ => None,
            }
        }
    }

    pub async fn get_or_create_driver(&mut self, session_key: &str,
    browser: &str, headless: bool) -> Result<WebDriver, OrchestratorError> {
        let mut guard = self.SESSIONS.lock().await;
        if let Some(driver) = guard.get(session_key) {
            return Ok(driver.clone());
        }

        let mut caps = match browser {
            "chrome" => DesiredCapabilities::chrome(),
            "edge" => DesiredCapabilities::edge(),
            "firefox" => DesiredCapabilities::firefox(),
            _ => return Err(OrchestratorError::Service(format!("Unsupported browser: {}", browser))),
        };

        if headless {
            let _ = caps.add_chrome_arg("--headless");
        }

        // Automatically download and set up the driver using webdriver_manager
        // Note: webdriver_manager currently supports Chrome, Firefox, and Edge

        let driver_path = match browser {
            "chrome" => {
            let driver = webdriver_manager::chrome::ChromeManager::new()
                .download_latest()
                .await
                .map_err(|e| OrchestratorError::Service(format!("Chrome driver download failed: {}", e)))?;
            driver
            }
            "firefox" => {
            let driver = webdriver_manager::firefox::FirefoxManager::new()
                .download_latest()
                .await
                .map_err(|e| OrchestratorError::Service(format!("Firefox driver download failed: {}", e)))?;
            driver
            }
            "edge" => {
            let driver = webdriver_manager::edge::EdgeManager::new()
                .download_latest()
                .await
                .map_err(|e| OrchestratorError::Service(format!("Edge driver download failed: {}", e)))?;
            driver
            }
            _ => return Err(OrchestratorError::Service(format!("Unsupported browser: {}", browser))),
        };

        caps.set_webdriver_path(driver_path);

        let driver = WebDriver::new("http://localhost:4444", caps.clone())
            .await
            .map_err(|e| OrchestratorError::Service(format!("Failed to start WebDriver: {}", e)))?;

        driver.set_implicit_wait_timeout(Duration::from_millis(500)).await.ok();
        guard.insert(session_key.to_string(), driver.clone());
        Ok(driver)
    }

    pub async fn handle_web_step(&mut self, step: &WorkflowStep) -> Result<Value, OrchestratorError> {
        let session_key = "default$23456ygfdfbgfrrt43456trddvb"
        let browser = step.config.get("browser").and_then(|b| b.as_str()).unwrap_or("chrome");

        let headless = step.config.get("headless").and_then(|h| h.as_bool()).unwrap_or(false);

        match step.action.as_str() {
            "open" => {
                self.get_or_create_driver(session_key, browser, headless).await?;

                Ok(json!({"ok": true}))
            },
            "navigate" => {
                let driver = self.get_or_create_driver(session_key, browser, headless).await?;

                let url = step.config.get("url").and_then(|v| v.as_str())
                    .ok_or(OrchestratorError::Action("Missing URL".into()))?;

                driver.goto(url).await.map_err(|e| OrchestratorError::Action(e.to_string()))?;

                Ok(json!({"ok": true}))
            },
            "click" => {
                let driver = self.get_or_create_driver(session_key, browser, headless).await?;

                let selector = step.config.get("selector").and_then(|v| v.as_str())
                    .ok_or(OrchestratorError::Action("Missing selector".into()))?;

                let element = driver.query(By::Css(selector)).first().await
                    .map_err(|e| OrchestratorError::Action(e.to_string()))?;

                element.click().await.map_err(|e| OrchestratorError::Action(e.to_string()))?;

                Ok(json!({"ok": true}))
            },
            "type" => {
                let driver = self.get_or_create_driver(session_key, browser, headless).await?;

                let selector = step.config.get("selector").and_then(|v| v.as_str())
                    .ok_or(OrchestratorError::Action("Missing selector".into()))?;

                let text = step.config.get("text").and_then(|v| v.as_str()).unwrap_or("");

                let clear = step.config.get("clear").and_then(|v| v.as_bool()).unwrap_or(true);

                let element = driver.query(By::Css(selector)).first().await
                    .map_err(|e| OrchestratorError::Action(e.to_string()))?;

                if clear {
                    element.clear().await.map_err(|e| OrchestratorError::Action(e.to_string()))?;
                }

                element.send_keys(text).await.map_err(|e| OrchestratorError::Action(e.to_string()))?;

                Ok(json!({"ok": true}))
            },
            "screenshot" => {
                let driver = self.get_or_create_driver(session_key, browser, headless).await?;

                let bytes = driver.screenshot_as_png().await
                    .map_err(|e| OrchestratorError::Action(e.to_string()))?;

                let b64 = STANDARD.encode(bytes);

                Ok(json!({"ok": true, "base64": b64}))
            },
            "close" => {
                let mut guard = SESSIONS.lock().await;
                if let Some(d) = guard.remove(session_key) {
                    let _ = d.quit().await;
                }
                Ok(json!({"ok": true}))
            },
            _ => Err(OrchestratorError::Action(format!("Unsupported action: {}", step.action))),
        }
    }
}
