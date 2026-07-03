use serde::{Deserialize, Serialize};
use std::{fs, path::PathBuf};

#[derive(Debug, Serialize, Deserialize)]
pub struct Config {
    #[serde(alias = "runner_id")]
    pub runner_id: String,
    pub token: String,
}

impl Config {
    pub fn path() -> PathBuf {
        let mut path = dirs::config_dir().unwrap_or(std::env::current_dir().unwrap());

        path.push("workflow-studio");
        println!("📂 Config directory: {:?}", path);

        if !path.exists() {
            println!("📁 Creating config directory...");
            fs::create_dir_all(&path).expect("Failed to create config directory");
        }
        path.push("config.json");
        println!("📄 Config file path: {:?}", path);
        path
    }

    pub fn load() -> Option<Self> {
        let path = Self::path();

        if !path.exists() {
            println!("⚠️ Config file does not exist");
            return None;
        }
        println!("📥 Loading config from {:?}", path);
        let content = match fs::read_to_string(&path) {
            Ok(content) => content,
            Err(err) => {
                eprintln!("❌ Failed to read config: {}", err);
                return None;
            }
        };

        match serde_json::from_str::<Self>(&content) {
            Ok(config) => {
                println!("✅ Config loaded");
                Some(config)
            }
            Err(err) => {
                eprintln!("❌ Failed parsing config: {}", err);
                None
            }
        }
    }

    pub fn save(&self) {
        let path = Self::path();
        println!("💾 Saving config...");
        let content = match serde_json::to_string_pretty(self) {
            Ok(content) => content,

            Err(err) => {
                eprintln!("❌ Failed serializing config: {}", err);
                return;
            }
        };
        match fs::write(&path, content) {
            Ok(_) => {
                println!("✅ Config saved successfully");
            }
            Err(err) => {
                eprintln!("❌ Failed writing config: {}", err);
            }
        }
    }
}
