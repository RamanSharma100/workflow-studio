use serde::{Deserialize, Serialize};
use std::{fs, path::PathBuf};

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Config {
    #[serde(alias = "runner_id")]
    pub runner_id: String,
    pub token: String,
    #[serde(default)]
    pub api_url: Option<String>,
    #[serde(default)]
    pub studio_url: Option<String>,
}

impl Config {
    pub fn dir() -> PathBuf {
        let mut path = dirs::config_dir().unwrap_or_else(|| PathBuf::from("."));
        path.push("workflow-studio");
        if !path.exists() {
            let _ = fs::create_dir_all(&path);
        }
        path
    }

    pub fn path() -> PathBuf {
        let mut path = Self::dir();
        path.push("config.json");
        path
    }

    pub fn load() -> Option<Self> {
        let path = Self::path();
        if !path.exists() {
            return None;
        }

        let content = fs::read_to_string(&path).ok()?;
        serde_json::from_str::<Self>(&content).ok()
    }

    pub fn save(&self) {
        let path = Self::path();
        println!("💾 Saving runner config to: {:?}", path);
        if let Ok(content) = serde_json::to_string_pretty(self) {
            let _ = fs::write(&path, content);
        }
    }

    /// Automatically load .env from current directory, exe directory, or config directory
    pub fn init_env() {
        let mut candidates = Vec::new();

        // 1. Current working directory .env
        candidates.push(PathBuf::from(".env"));

        // 2. Executable parent directory .env (important for standalone installed .exe)
        if let Ok(exe_path) = std::env::current_exe() {
            if let Some(parent) = exe_path.parent() {
                candidates.push(parent.join(".env"));
                candidates.push(parent.join("runner.env"));
            }
        }

        // 3. User config directory runner.env
        candidates.push(Self::dir().join("runner.env"));
        candidates.push(Self::dir().join(".env"));

        for candidate in candidates {
            if candidate.exists() && candidate.is_file() {
                if let Ok(content) = fs::read_to_string(&candidate) {
                    println!("📄 Loading environment variables from: {:?}", candidate);
                    for line in content.lines() {
                        let trimmed = line.trim();
                        if trimmed.is_empty() || trimmed.starts_with('#') {
                            continue;
                        }
                        if let Some((key, val)) = trimmed.split_once('=') {
                            let key = key.trim();
                            let val = val.trim().trim_matches('"').trim_matches('\'');
                            if std::env::var(key).is_err() && !key.is_empty() {
                                std::env::set_var(key, val);
                            }
                        }
                    }
                    break;
                }
            }
        }
    }
}
