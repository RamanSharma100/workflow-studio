use base64::engine::general_purpose::STANDARD;
use base64::Engine;
use once_cell::sync::Lazy;
use serde_json::{json, Value};
use std::error::Error;
use std::any::Any;
use std::path::Path;
use std::fs::Permissions;
use std::time::Duration;
use std::collections::HashMap;
use thirtyfour::{WebDriver, DesiredCapabilities, By, FirefoxCapabilities, EdgeCapabilities, ChromeCapabilities, ChromiumLikeCapabilities,Capabilities};
use tokio::sync::Mutex;
use tokio::fs::{create_dir_all, File, set_permissions};
use tokio::process::Command;
use tokio::io::AsyncWriteExt;
use std::os::unix::fs::PermissionsExt;
use thirtyfour::prelude::ElementQueryable;
use futures_util::TryFutureExt;
use crate::types::{OrchestratorError, WorkflowStep};

pub struct WebService {
    pub driver: Option<WebDriver>,
}

static SESSIONS: Lazy<Mutex<HashMap<String, WebDriver>>> = Lazy::new(|| Mutex::new(HashMap::new()));

impl WebService {
    pub fn new() -> Self {
        Self {
            driver: None,
        }
    }

     fn create_capabilities(
        &self,
        browser: &str,
        headless: bool,
    ) -> Result<Box<dyn Any>, Box<dyn Error>> {
        match browser {
            "chrome" => {
                let mut caps = DesiredCapabilities::chrome();
                if headless {
                    caps.add_arg("--headless")?;
                }
                Ok(Box::new(caps))
            },
            "firefox" => {
                let mut caps = DesiredCapabilities::firefox();
                if headless {
                    caps.add_arg("-headless")?;
                }
                Ok(Box::new(caps))
            },
            "edge" => {
                let mut caps = DesiredCapabilities::edge();
                if headless {
                    caps.add_arg("--headless")?;
                }
                Ok(Box::new(caps))
            },
            _ => return Err(Box::new(OrchestratorError::Service(format!("Unsupported browser: {}", browser)))),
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
        let mut guard = SESSIONS.lock().await;
        if let Some(driver) = guard.get(session_key) {
            return Ok(driver.clone());
        }

        // let mut caps = self.create_capabilities(browser, headless)
        //     .map_err(|e| OrchestratorError::Service(e.to_string()))?;

         let caps: Capabilities = match browser {
        "chrome" => {
            let mut chrome_caps = ChromeCapabilities::new();
            if headless {
                chrome_caps.add_arg("--headless").map_err(|e| OrchestratorError::Service(e.to_string()))?;
            }
          
            chrome_caps.into()
        },
        "firefox" => {
            let mut firefox_caps = FirefoxCapabilities::new();
            if headless {
                firefox_caps.add_arg("-headless").map_err(|e| OrchestratorError::Service(e.to_string()))?;
            }
            firefox_caps.into()
        },
        "edge" => {
            let mut edge_caps = EdgeCapabilities::new();
            if headless {
                edge_caps.add_arg("--headless").map_err(|e| OrchestratorError::Service(e.to_string()))?;
            }
            edge_caps.into()
        },
        _ => return Err(OrchestratorError::Service(format!("Unsupported browser: {}", browser))),
    };
        // --- Auto-download chromedriver for Linux/Chrome ---
        if browser == "chrome" && cfg!(target_os = "linux") {
            let chromedriver_path = "/tmp/chromedriver/chromedriver";
            if !Path::new(chromedriver_path).exists() {
                let url = "https://chromedriver.storage.googleapis.com/114.0.5735.90/chromedriver_linux64.zip";
                let out_dir = "/tmp/chromedriver";
                let zip_path = format!("{}/chromedriver.zip", out_dir);
                create_dir_all(out_dir).await.map_err(|e| OrchestratorError::Service(e.to_string()))?;

                let mut resp = reqwest::get(url).await.map_err(|e| OrchestratorError::Service(e.to_string()))?;
                let mut out = File::create(&zip_path).await.map_err(|e| OrchestratorError::Service(e.to_string()))?;
                while let Some(chunk) = resp.chunk().await.map_err(|e| OrchestratorError::Service(e.to_string()))? {
                    out.write_all(&chunk).await.map_err(|e| OrchestratorError::Service(e.to_string()))?;
                }
                // Unzip
                Command::new("unzip").arg(&zip_path).arg("-d").arg(out_dir).status().await.map_err(|e| OrchestratorError::Service(e.to_string()))?;
                set_permissions(chromedriver_path, Permissions::from_mode(0o755)).await.map_err(|e| OrchestratorError::Service(e.to_string()))?;
            }

            Command::new(chromedriver_path)
                .arg("--port=4444")
                .spawn()
                .map_err(|e| OrchestratorError::Service(format!("Failed to start chromedriver: {}", e)))?;
            
            tokio::time::sleep(Duration::from_secs(2)).await;
            
        } else if browser == "chrome" && !cfg!(target_os = "linux") {
            return Err(OrchestratorError::Service("Automatic chromedriver download is only supported on Linux. Please install chromedriver manually and ensure it's in PATH.".into()));
        }

        let driver = WebDriver::new("http://localhost:4444", caps)
            .await
            .map_err(|e| OrchestratorError::Service(format!("Failed to start WebDriver: {}", e)))?;

        driver.set_implicit_wait_timeout(Duration::from_millis(500)).await.ok();
        guard.insert(session_key.to_string(), driver.clone());
        Ok(driver)
    }

    pub async fn handle_web_step(&mut self, step: &WorkflowStep) -> Result<Value, OrchestratorError> {
        let session_key = "default$23456ygfdfbgfrrt43456trddvb";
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
