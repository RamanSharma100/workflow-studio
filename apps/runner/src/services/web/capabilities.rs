use crate::types::OrchestratorError;

use thirtyfour::{
    Capabilities, ChromeCapabilities, ChromiumLikeCapabilities, EdgeCapabilities,
    FirefoxCapabilities,
};

pub fn create_capabilities(
    browser: &str,
    headless: bool,
    chrome_binary: Option<&str>,
) -> Result<Capabilities, OrchestratorError> {
    match browser {
        "chrome" => {
            let mut caps = ChromeCapabilities::new();

            caps.add_arg("--no-sandbox")
                .map_err(|e| OrchestratorError::Service(e.to_string()))?;

            caps.add_arg("--disable-dev-shm-usage")
                .map_err(|e| OrchestratorError::Service(e.to_string()))?;

            caps.add_arg("--disable-gpu")
                .map_err(|e| OrchestratorError::Service(e.to_string()))?;

            caps.add_arg("--no-first-run")
                .map_err(|e| OrchestratorError::Service(e.to_string()))?;

            caps.add_arg("--no-default-browser-check")
                .map_err(|e| OrchestratorError::Service(e.to_string()))?;

            caps.add_arg("--disable-features=TriggerSapShowApplicableProfiles")
                .map_err(|e| OrchestratorError::Service(e.to_string()))?;

            caps.add_arg("--profile-directory=Default")
                .map_err(|e| OrchestratorError::Service(e.to_string()))?;

            if headless {
                caps.add_arg("--headless")
                    .map_err(|e| OrchestratorError::Service(e.to_string()))?;
            }

            if let Some(binary) = chrome_binary {
                caps.set_binary(binary)
                    .map_err(|e| OrchestratorError::Service(e.to_string()))?;
            }

            Ok(caps.into())
        }

        "firefox" => {
            let mut caps = FirefoxCapabilities::new();

            if headless {
                caps.add_arg("-headless")
                    .map_err(|e| OrchestratorError::Service(e.to_string()))?;
            }

            Ok(caps.into())
        }

        "edge" => {
            let mut caps = EdgeCapabilities::new();

            if headless {
                caps.add_arg("--headless")
                    .map_err(|e| OrchestratorError::Service(e.to_string()))?;
            }

            Ok(caps.into())
        }

        _ => Err(OrchestratorError::Service(format!(
            "Unsupported browser: {}",
            browser
        ))),
    }
}
