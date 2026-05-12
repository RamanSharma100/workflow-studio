use crate::types::OrchestratorError;

use std::time::Duration;

use tokio::process::{Child, Command};

use thirtyfour::{Capabilities, WebDriver};

pub struct BrowserSession {
    pub id: String,
    pub port: u16,
    pub driver: WebDriver,
    pub process: Child,
}

impl BrowserSession {
    pub async fn new(
        id: String,
        port: u16,
        driver_binary: &str,
        caps: Capabilities,
    ) -> Result<Self, OrchestratorError> {
        let mut process = Command::new(driver_binary)
            .arg(format!("--port={}", port))
            .spawn()
            .map_err(|e| {
                OrchestratorError::Service(format!(
                    "Failed to start chromedriver: {}",
                    e
                ))
            })?;

        // Wait for chromedriver server
        let status_url = format!("http://127.0.0.1:{}/status", port);

        let mut ready = false;

        for _ in 0..60 {
            match reqwest::get(&status_url).await {
                Ok(resp) if resp.status().is_success() => {
                    ready = true;
                    break;
                }
                _ => {
                    tokio::time::sleep(Duration::from_millis(500)).await;
                }
            }
        }

        if !ready {
            let _ = process.kill().await;

            return Err(OrchestratorError::Service(
                "ChromeDriver failed to become ready".into(),
            ));
        }

        // Extra wait to avoid "Missing sessionId"
        tokio::time::sleep(Duration::from_secs(2)).await;

        let driver = WebDriver::new(
            &format!("http://127.0.0.1:{}", port),
            caps,
        )
        .await
        .map_err(|e| {
            OrchestratorError::Service(format!(
                "Failed to create webdriver session: {}",
                e
            ))
        })?;

        driver
            .set_implicit_wait_timeout(Duration::from_secs(2))
            .await
            .ok();

        Ok(Self {
            id,
            port,
            driver,
            process,
        })
    }

    pub async fn close(mut self) {
        let _ = self.driver.quit().await;

        let _ = self.process.kill().await;
    }
}