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
use tokio::process::Command as TokioCommand;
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
        &mut self,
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

    async fn recover_session_and_retry<F, Fut, T>(
        &mut self,
        session_key: &str,
        browser: &str,
        headless: bool,
        op: F
    ) -> Result<T, OrchestratorError>
    where
        F: Fn(&WebDriver) -> Fut,
        Fut: std::future::Future<Output = Result<T, OrchestratorError>>,
    {
        let mut guard = SESSIONS.lock().await;
        if guard.remove(session_key).is_some() {
            eprintln!("[WebService] Removed closed session for key: {}", session_key);
        }
        drop(guard); // Release lock before creating driver
        let driver = self.get_or_create_driver(session_key, browser, headless).await?;
        eprintln!("[WebService] Created new WebDriver session after browser was closed.");
        op(&driver).await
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
            
            // Unconditionally add flags to prevent crashes on Linux environments (like missing setuid box permissions)
            chrome_caps.add_arg("--no-sandbox").map_err(|e| OrchestratorError::Service(e.to_string()))?;
            chrome_caps.add_arg("--disable-dev-shm-usage").map_err(|e| OrchestratorError::Service(e.to_string()))?;
            chrome_caps.add_arg("--disable-gpu").map_err(|e| OrchestratorError::Service(e.to_string()))?;
            
            // Explicitly set the binary path so chromedriver knows exactly which downloaded chrome to use
            if cfg!(target_os = "linux") {
                 let _ = chrome_caps.set_binary("/tmp/chromium/chrome");
            }

            if headless {
                chrome_caps.add_arg("--headless").map_err(|e| OrchestratorError::Service(e.to_string()))?;
            }
            eprintln!("{}", serde_json::to_string(&chrome_caps).unwrap());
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
        // --- Auto-download and use bundled Chromium/ChromeDriver for Linux/Chrome ---
        if browser == "chrome" && cfg!(target_os = "linux") {
            use tokio::process::Command as TokioCommand;
            let chromium_dir = "/tmp/chromium";
            let chromium_path = format!("{}/chrome-linux", chromium_dir);
            let chromedriver_path = format!("{}/chromedriver", chromium_dir);
            // Download Chromium if not present
            if !Path::new(&chromium_path).exists() {
                let chromium_url = "https://storage.googleapis.com/chromium-browser-snapshots/Linux_x64/1180014/chrome-linux.zip";
                let zip_path = format!("{}/chrome-linux.zip", chromium_dir);
                create_dir_all(chromium_dir).await.map_err(|e| OrchestratorError::Service(e.to_string()))?;
                let mut resp = reqwest::get(chromium_url).await.map_err(|e| OrchestratorError::Service(e.to_string()))?;
                let mut out = File::create(&zip_path).await.map_err(|e| OrchestratorError::Service(e.to_string()))?;
                while let Some(chunk) = resp.chunk().await.map_err(|e| OrchestratorError::Service(e.to_string()))? {
                    out.write_all(&chunk).await.map_err(|e| OrchestratorError::Service(e.to_string()))?;
                }
                TokioCommand::new("unzip").arg(&zip_path).arg("-d").arg(chromium_dir).status().await.map_err(|e| OrchestratorError::Service(e.to_string()))?;
                // Copy all contents of chrome-linux/ to /tmp/chromium/
                TokioCommand::new("cp").arg("-r").arg(format!("{}/chrome-linux/.", chromium_dir)).arg(chromium_dir).status().await.map_err(|e| OrchestratorError::Service(e.to_string()))?;
                // Ensure the binary is executable
                set_permissions(&chromium_path, Permissions::from_mode(0o755)).await.map_err(|e| OrchestratorError::Service(e.to_string()))?;
            }
            // Download matching ChromeDriver if not present
            if !Path::new(&chromedriver_path).exists() {
                let chromedriver_url = "https://www.googleapis.com/download/storage/v1/b/chromium-browser-snapshots/o/Linux_x64%2F1180014%2Fchromedriver_linux64.zip?generation=1691261732769985&alt=media";
                let zip_path = format!("{}/chromedriver.zip", chromium_dir);
                let mut resp = reqwest::get(chromedriver_url).await.map_err(|e| OrchestratorError::Service(e.to_string()))?;
                let mut out = File::create(&zip_path).await.map_err(|e| OrchestratorError::Service(e.to_string()))?;
                while let Some(chunk) = resp.chunk().await.map_err(|e| OrchestratorError::Service(e.to_string()))? {
                    out.write_all(&chunk).await.map_err(|e| OrchestratorError::Service(e.to_string()))?;
                }
                TokioCommand::new("unzip").arg(&zip_path).arg("-d").arg(chromium_dir).status().await.map_err(|e| OrchestratorError::Service(e.to_string()))?;
                TokioCommand::new("mv").arg(format!("{}/chromedriver_linux64/chromedriver", chromium_dir)).arg(&chromedriver_path).status().await.map_err(|e| OrchestratorError::Service(e.to_string()))?;
                set_permissions(&chromedriver_path, Permissions::from_mode(0o755)).await.map_err(|e| OrchestratorError::Service(e.to_string()))?;
            }
            // Check if ChromeDriver is already running on port 4444
            let port_in_use = std::net::TcpStream::connect("127.0.0.1:4444").is_ok();
            if !port_in_use {
                // Kill any existing chromedriver processes to avoid port conflicts
                let _ = TokioCommand::new("pkill").arg("chromedriver").status().await;
                // Wait a bit to ensure chromedriver processes have exited and port 4444 is free
                tokio::time::sleep(Duration::from_secs(3)).await;
                // Start ChromeDriver with bundled Chromium
                TokioCommand::new(&chromedriver_path)
                    .arg("--port=4444")
                    .spawn()
                    .map_err(|e| OrchestratorError::Service(format!("Failed to start chromedriver: {}", e)))?;
                tokio::time::sleep(Duration::from_secs(2)).await;
            } else {
                eprintln!("ChromeDriver is already running on port 4444, reusing existing instance.");
            }
        
        } else if browser == "chrome" && !cfg!(target_os = "linux") {
            return Err(OrchestratorError::Service("Automatic chromedriver download is only supported on Linux. Please install chromedriver manually and ensure it's in PATH.".into()));
        }

        let driver_result = WebDriver::new("http://localhost:4444", caps).await;
        let driver = match driver_result {
            Ok(d) => d,
            Err(e) => {
                eprintln!("\nChromium failed to start. If you see a crash or timeout, please ensure all required libraries are installed:");
                eprintln!("sudo apt-get install -y libnss3 libx11-6 libxcomposite1 libxcursor1 libxdamage1 libxext6 libxfixes3 libxi6 libxtst6 libglib2.0-0 libgtk-3-0 libpango-1.0-0 libpangocairo-1.0-0 libatk1.0-0 libatspi2.0-0 libcups2 libdbus-1-3 libdrm2 libxrandr2 libgbm1 libasound2 libxinerama1 libxss1 libgconf-2-4 libnspr4");
                return Err(OrchestratorError::Service(format!("Failed to start WebDriver: {}", e)));
            }
        };

        driver.set_implicit_wait_timeout(Duration::from_millis(500)).await.ok();
        guard.insert(session_key.to_string(), driver.clone());
        Ok(driver)
    }

    async fn click_with_retry(&mut self, session_key: &str, browser: &str, headless: bool, selector: String) -> Result<Value, OrchestratorError> {
        let mut driver = match self.get_or_create_driver(session_key, browser, headless).await {
            Ok(d) => d,
            Err(e) => return Err(e),
        };
        let result = async {
            let element = driver.query(By::Css(&selector)).first().await.map_err(|e| OrchestratorError::Action(e.to_string()))?;
            element.click().await.map_err(|e| OrchestratorError::Action(e.to_string()))?;
            Ok::<Value, OrchestratorError>(json!({"ok": true}))
        }.await;
        match result {
            Ok(val) => Ok(val),
            Err(e) => {
                let msg = e.to_string();
                if msg.contains("no such window") || msg.contains("target window already closed") {
                    let mut guard = SESSIONS.lock().await;
                    guard.remove(session_key);
                    drop(guard);
                    driver = self.get_or_create_driver(session_key, browser, headless).await?;
                    let element = driver.query(By::Css(&selector)).first().await.map_err(|e| OrchestratorError::Action(e.to_string()))?;
                    element.click().await.map_err(|e| OrchestratorError::Action(e.to_string()))?;
                    Ok(json!({"ok": true}))
                } else {
                    Err(OrchestratorError::Action(msg))
                }
            }
        }
    }

    async fn type_with_retry(&mut self, session_key: &str, browser: &str, headless: bool, selector: String, text: String, clear: bool) -> Result<Value, OrchestratorError> {
        let mut driver = match self.get_or_create_driver(session_key, browser, headless).await {
            Ok(d) => d,
            Err(e) => return Err(e),
        };
        let result = async {
            let element = driver.query(By::Css(&selector)).first().await.map_err(|e| OrchestratorError::Action(e.to_string()))?;
            if clear {
                element.clear().await.map_err(|e| OrchestratorError::Action(e.to_string()))?;
            }
                element.scroll_into_view().await.ok();
                element.click().await.map_err(|e| OrchestratorError::Action(e.to_string()))?;
                element.send_keys(&text).await.map_err(|e| OrchestratorError::Action(e.to_string()))?;
            Ok::<Value, OrchestratorError>(json!({"ok": true}))
        }.await;
        match result {
            Ok(val) => Ok(val),
            Err(e) => {
                let msg = e.to_string();
                if msg.contains("no such window") || msg.contains("target window already closed") {
                    let mut guard = SESSIONS.lock().await;
                    guard.remove(session_key);
                    drop(guard);
                    driver = self.get_or_create_driver(session_key, browser, headless).await?;
                    let element = driver.query(By::Css(&selector)).first().await.map_err(|e| OrchestratorError::Action(e.to_string()))?;
                    if clear {
                        element.clear().await.map_err(|e| OrchestratorError::Action(e.to_string()))?;
                    }
                    element.send_keys(&text).await.map_err(|e| OrchestratorError::Action(e.to_string()))?;
                    Ok(json!({"ok": true}))
                } else {
                    Err(OrchestratorError::Action(msg))
                }
            }
        }
    }

    async fn screenshot_with_retry(&mut self, session_key: &str, browser: &str, headless: bool) -> Result<Value, OrchestratorError> {
        let mut driver = match self.get_or_create_driver(session_key, browser, headless).await {
            Ok(d) => d,
            Err(e) => return Err(e),
        };
        let result = async {
            let bytes = driver.screenshot_as_png().await.map_err(|e| OrchestratorError::Action(e.to_string()))?;
            Ok::<Value, OrchestratorError>(json!({"ok": true, "base64": STANDARD.encode(bytes)}))
        }.await;
        match result {
            Ok(val) => Ok(val),
            Err(e) => {
                let msg = e.to_string();
                if msg.contains("no such window") || msg.contains("target window already closed") {
                    let mut guard = SESSIONS.lock().await;
                    guard.remove(session_key);
                    drop(guard);
                    driver = self.get_or_create_driver(session_key, browser, headless).await?;
                    let bytes = driver.screenshot_as_png().await.map_err(|e| OrchestratorError::Action(e.to_string()))?;
                    Ok(json!({"ok": true, "base64": STANDARD.encode(bytes)}))
                } else {
                    Err(OrchestratorError::Action(msg))
                }
            }
        }
    }

    async fn navigate_with_retry(&mut self, session_key: &str, browser: &str, headless: bool, url: String) -> Result<Value, OrchestratorError> {
        let mut driver = match self.get_or_create_driver(session_key, browser, headless).await {
            Ok(d) => d,
            Err(e) => return Err(e),
        };
        let result = async {
            driver.goto(&url).await.map_err(|e| OrchestratorError::Action(e.to_string()))?;
            Ok::<Value, OrchestratorError>(json!({"ok": true}))
        }.await;
        match result {
            Ok(val) => Ok(val),
            Err(e) => {
                let msg = e.to_string();
                if msg.contains("no such window") || msg.contains("target window already closed") {
                    let mut guard = SESSIONS.lock().await;
                    guard.remove(session_key);
                    drop(guard);
                    driver = self.get_or_create_driver(session_key, browser, headless).await?;
                    driver.goto(&url).await.map_err(|e| OrchestratorError::Action(e.to_string()))?;
                    Ok(json!({"ok": true}))
                } else {
                    Err(OrchestratorError::Action(msg))
                }
            }
        }
    }

    pub async fn handle_step(&mut self, step: &WorkflowStep) -> Result<Value, OrchestratorError> {
        let session_key = "default$23456ygfdfbgfrrt43456trddvb";
        let browser = step.config.get("browser").and_then(|b| b.as_str()).unwrap_or("chrome");

        // let headless = step.config.get("headless").and_then(|h| h.as_bool()).unwrap_or(false);
        let headless = false;
        match step.action.as_str() {
            "open" => {
                self.get_or_create_driver(session_key, browser, headless).await?;
                Ok(json!({"ok": true}))
            },
            "navigate" => {
                let url = step.config.get("url").and_then(|v| v.as_str())
                    .ok_or(OrchestratorError::Action("Missing URL".into()))?.to_string();
                self.navigate_with_retry(session_key, browser, headless, url).await
            },
            "click" => {
                let selector = step.config.get("selector").and_then(|v| v.as_str())
                    .ok_or(OrchestratorError::Action("Missing selector".into()))?.to_string();
                self.click_with_retry(session_key, browser, headless, selector).await
            },
            "type" => {
                let selector = step.config.get("selector").and_then(|v| v.as_str())
                    .ok_or(OrchestratorError::Action("Missing selector".into()))?.to_string();
                let text = step.config.get("text").and_then(|v| v.as_str()).unwrap_or("").to_string();
                let clear = step.config.get("clear").and_then(|v| v.as_bool()).unwrap_or(true);
                self.type_with_retry(session_key, browser, headless, selector, text, clear).await
            },
            "waitForSelector" => {
                let selector = step.config.get("selector").and_then(|v| v.as_str())
                    .ok_or(OrchestratorError::Action("Missing selector".into()))?.to_string();
                let timeout = step.config.get("timeoutMs").and_then(|v| v.as_u64()).unwrap_or(5000);
                let mut driver = self.get_or_create_driver(session_key, browser, headless).await?;
                let result = async {
                    driver.query(By::Css(&selector)).first().await.map_err(|e| OrchestratorError::Action(e.to_string()))?;
                    Ok::<Value, OrchestratorError>(json!({"ok": true}))
                }.await;
                match result {
                    Ok(val) => Ok(val),
                    Err(e) => {
                        let msg = e.to_string();
                        if msg.contains("no such window") || msg.contains("target window already closed") {
                            let mut guard = SESSIONS.lock().await;
                            guard.remove(session_key);
                            drop(guard);
                            driver = self.get_or_create_driver(session_key, browser, headless).await?;
                            driver.query(By::Css(&selector)).first().await.map_err(|e| OrchestratorError::Action(e.to_string()))?;
                            Ok(json!({"ok": true}))
                        } else {
                            Err(OrchestratorError::Action(msg))
                        }
                    }
                }
            },
            "screenshot" => {
                self.screenshot_with_retry(session_key, browser, headless).await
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
