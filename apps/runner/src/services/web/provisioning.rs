use crate::types::OrchestratorError;

use std::path::Path;
use tokio::sync::Mutex;
use once_cell::sync::Lazy;
use tokio::process::Command;
use tokio::io::AsyncWriteExt;
use tokio::fs::{create_dir_all, File};

#[cfg(unix)]
use std::fs::Permissions;
#[cfg(unix)]
use std::os::unix::fs::PermissionsExt;
#[cfg(unix)]
use tokio::fs::set_permissions;

const CHROMIUM_REVISION: &str = "124.0.6367.207";

static INSTALL_LOCK: Lazy<Mutex<()>> =
Lazy::new(|| Mutex::new(()));

#[derive(Debug, Clone)]
pub struct PlatformConfig {
    pub chromium_url: String,
    pub chromedriver_url: String,
    pub chrome_binary: String,
    pub driver_binary: String,
}

pub struct ChromiumProvisioner {
    pub base_dir: String,
    pub platform: PlatformConfig,
}

impl ChromiumProvisioner {

    pub fn new(
        base_dir: impl Into<String>,
    ) -> Result<Self, OrchestratorError> {
        let base_dir = base_dir.into();

        let platform = Self::platform_config(&base_dir)?;

        Ok(Self {
            base_dir,
            platform,
        })
    }

    pub fn chrome_binary(&self) -> String {
        self.platform.chrome_binary.clone()
    }

    pub fn driver_binary(&self) -> String {
        self.platform.driver_binary.clone()
    }

    pub async fn ensure_installed(
        &self,
    ) -> Result<(), OrchestratorError> {
        let _guard = INSTALL_LOCK.lock().await;

        let chrome_exists =
            Path::new(&self.chrome_binary()).exists();

        let driver_exists =
            Path::new(&self.driver_binary()).exists();

        if chrome_exists && driver_exists {
            return Ok(());
        }

        self.cleanup_partial_installation().await?;

        create_dir_all(&self.base_dir)
            .await
            .map_err(|e| {
                OrchestratorError::Service(e.to_string())
            })?;

        self.download_chromium().await?;
        self.download_chromedriver().await?;

        Ok(())
    }

    pub async fn cleanup_partial_installation(
        &self,
    ) -> Result<(), OrchestratorError> {
        if Path::new(&self.base_dir).exists() {
            tokio::fs::remove_dir_all(&self.base_dir)
                .await
                .map_err(|e| {
                    OrchestratorError::Service(e.to_string())
                })?;
        }

        Ok(())
    }

    async fn download_chromium(
        &self,
    ) -> Result<(), OrchestratorError> {

        let zip_path = Path::new(&self.base_dir)
            .join(format!("chromium_{}.zip", std::process::id()));

        let chromium_url = &self.platform.chromium_url;

        println!(
            "[Provisioning] Downloading Chromium from: {}",
            chromium_url
        );

        let response = reqwest::get(chromium_url)
        .await
        .map_err(|e| {
            OrchestratorError::Service(e.to_string())
        })?;

        if !response.status().is_success() {
            return Err(
                OrchestratorError::Service(
                    format!(
                        "Failed download: HTTP {}",
                        response.status()
                    ),
                ),
            );
        }

        let mut response = response;

        let mut out = File::create(&zip_path)
            .await
            .map_err(|e| {
                OrchestratorError::Service(e.to_string())
            })?;

        while let Some(chunk) = response
            .chunk()
            .await
            .map_err(|e| {
                OrchestratorError::Service(e.to_string())
            })?
        {
            out.write_all(&chunk)
                .await
                .map_err(|e| {
                    OrchestratorError::Service(e.to_string())
                })?;
        }

        out.flush()
        .await
        .map_err(|e| {
            OrchestratorError::Service(e.to_string())
        })?;

        out.flush()
        .await
        .map_err(|e| {
            OrchestratorError::Service(e.to_string())
        })?;

        drop(out);

        self.extract_zip(&zip_path.to_str().unwrap()).await?;

        self.make_executable(self.chrome_binary())
            .await?;

        Ok(())
    }

    async fn download_chromedriver(
        &self,
    ) -> Result<(), OrchestratorError> {
        let zip_path = Path::new(&self.base_dir)
            .join(format!("chromedriver_{}.zip", std::process::id()));

        let chromedriver_url =
            &self.platform.chromedriver_url;

        println!(
            "[Provisioning] Downloading ChromeDriver from: {}",
            chromedriver_url
        );

        let response = reqwest::get(chromedriver_url)
            .await
            .map_err(|e| {
                OrchestratorError::Service(e.to_string())
            })?;

        if !response.status().is_success() {
            return Err(
                OrchestratorError::Service(
                    format!(
                        "Failed download: HTTP {}",
                        response.status()
                    ),
                ),
            );
        }

        let mut response = response;

        let mut out = File::create(&zip_path)
            .await
            .map_err(|e| {
                OrchestratorError::Service(e.to_string())
            })?;

        while let Some(chunk) = response
            .chunk()
            .await
            .map_err(|e| {
                OrchestratorError::Service(e.to_string())
            })?
        {
            out.write_all(&chunk)
                .await
                .map_err(|e| {
                    OrchestratorError::Service(e.to_string())
                })?;
        }

        out.flush()
        .await
        .map_err(|e| {
            OrchestratorError::Service(e.to_string())
        })?;

        drop(out);

        self.extract_zip(&zip_path.to_str().unwrap()).await?;

        self.normalize_driver_binary().await?;

        self.make_executable(self.driver_binary())
            .await?;

        Ok(())
    }

    async fn extract_zip(
        &self,
        zip_path: &str,
    ) -> Result<(), OrchestratorError> {
        if cfg!(target_os = "windows") {
            Command::new("powershell")
                .arg("-Command")
                .arg(format!(
                    "Expand-Archive -Force '{}' '{}'",
                    zip_path,
                    self.base_dir
                ))
                .status()
                .await
                .map_err(|e| {
                    OrchestratorError::Service(e.to_string())
                })?;
        } else {
            Command::new("unzip")
                .arg("-o")
                .arg(zip_path)
                .arg("-d")
                .arg(&self.base_dir)
                .status()
                .await
                .map_err(|e| {
                    OrchestratorError::Service(e.to_string())
                })?;
        }

        Ok(())
    }

    async fn normalize_driver_binary(
        &self,
    ) -> Result<(), OrchestratorError> {
        let os = std::env::consts::OS;

        let source = match os {
            "linux" => {
                format!(
                    "{}/chromedriver_linux64/chromedriver",
                    self.base_dir
                )
            }

            "macos" => {
                format!(
                    "{}/chromedriver_mac64/chromedriver",
                    self.base_dir
                )
            }

            "windows" => {
                format!(
                    "{}/chromedriver_win32/chromedriver.exe",
                    self.base_dir
                )
            }

            _ => {
                return Err(
                    OrchestratorError::Service(
                        "Unsupported OS".into(),
                    ),
                )
            }
        };

        if Path::new(&source).exists() {
            if cfg!(target_os = "windows") {
                Command::new("cmd")
                    .arg("/C")
                    .arg("move")
                    .arg(&source)
                    .arg(self.driver_binary())
                    .status()
                    .await
                    .map_err(|e| {
                        OrchestratorError::Service(
                            e.to_string(),
                        )
                    })?;
            } else {
                Command::new("mv")
                    .arg(&source)
                    .arg(self.driver_binary())
                    .status()
                    .await
                    .map_err(|e| {
                        OrchestratorError::Service(
                            e.to_string(),
                        )
                    })?;
            }
        }

        Ok(())
    }

    async fn make_executable(
        &self,
        _path: String,
    ) -> Result<(), OrchestratorError> {
        #[cfg(unix)]
        {
            set_permissions(
                path,
                Permissions::from_mode(0o755),
            )
            .await
            .map_err(|e| {
                OrchestratorError::Service(
                    e.to_string(),
                )
            })?;
        }

        Ok(())
    }

    fn platform_config(
        base_dir: &str,
    ) -> Result<PlatformConfig, OrchestratorError> {
        let revision = CHROMIUM_REVISION;

        match (
            std::env::consts::OS,
            std::env::consts::ARCH,
        ) {
            ("linux", "x86_64") => {
                Ok(PlatformConfig {
                    chromium_url: format!(
                        "https://storage.googleapis.com/chromium-browser-snapshots/Linux_x64/{}/chrome-linux.zip",
                        revision
                    ),

                    chromedriver_url: format!(
                        "https://www.googleapis.com/download/storage/v1/b/chromium-browser-snapshots/o/Linux_x64%2F{}%2Fchromedriver_linux64.zip?alt=media",
                        revision
                    ),

                    chrome_binary: format!(
                        "{}/chrome",
                        base_dir
                    ),

                    driver_binary: format!(
                        "{}/chromedriver",
                        base_dir
                    ),
                })
            }

            ("macos", "x86_64") => {
                Ok(PlatformConfig {
                    chromium_url: format!(
                        "https://storage.googleapis.com/chromium-browser-snapshots/Mac/{}/chrome-mac.zip",
                        revision
                    ),

                    chromedriver_url: format!(
                        "https://storage.googleapis.com/chromium-browser-snapshots/Mac/{}/chromedriver_mac64.zip",
                        revision
                    ),

                    chrome_binary: format!(
                        "{}/chrome-mac/Chromium.app/Contents/MacOS/Chromium",
                        base_dir
                    ),

                    driver_binary: format!(
                        "{}/chromedriver",
                        base_dir
                    ),
                })
            }

            ("macos", "aarch64") => {
                Ok(PlatformConfig {
                    chromium_url: format!(
                        "https://storage.googleapis.com/chromium-browser-snapshots/Mac_Arm/{}/chrome-mac.zip",
                        revision
                    ),

                    chromedriver_url: format!(
                        "https://storage.googleapis.com/chromium-browser-snapshots/Mac_Arm/{}/chromedriver_mac64.zip",
                        revision
                    ),

                    chrome_binary: format!(
                        "{}/chrome-mac/Chromium.app/Contents/MacOS/Chromium",
                        base_dir
                    ),

                    driver_binary: format!(
                        "{}/chromedriver",
                        base_dir
                    ),
                })
            }

           ("windows", "x86_64") => {
                Ok(PlatformConfig {
                    chromium_url: format!(
                        "https://storage.googleapis.com/chrome-for-testing-public/{}/win64/chrome-win64.zip",
                        CHROMIUM_REVISION
                    ),

                    chromedriver_url: format!(
                        "https://storage.googleapis.com/chrome-for-testing-public/{}/win64/chromedriver-win64.zip",
                        CHROMIUM_REVISION
                    ),

                    chrome_binary: format!(
                        "{}/chrome-win64/chrome.exe",
                        base_dir
                    ),

                    driver_binary: format!(
                        "{}/chromedriver-win64/chromedriver.exe",
                        base_dir
                    ),
                })
            }
            _ => Err(
                OrchestratorError::Service(
                    format!(
                        "Unsupported platform: {} {}",
                        std::env::consts::OS,
                        std::env::consts::ARCH
                    ),
                ),
            ),
        }
    }
}