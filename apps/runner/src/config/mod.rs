use serde::{Deserialize, Serialize};
use std::{fs, path::PathBuf};

use crate::utils::os::OsType;

#[derive(Debug, Serialize, Deserialize)]
pub struct Config {
    pub agent_id: String,
    pub token: String,
}

impl Config {
    pub fn ostype() -> OsType {
        if cfg!(target_os = "linux") {
            OsType::Linux
        } else if cfg!(target_os = "macos") {
            OsType::MacOS
        } else if cfg!(target_os = "windows") {
            OsType::Windows
        } else {
            OsType::Linux
        }
    }

    pub fn home_dir() -> PathBuf {
        let os = Self::ostype();
        if os == OsType::Windows {
            dirs::home_dir().unwrap().join("AppData").join("Local")
        } else {
            dirs::home_dir().unwrap()
        }
    }

    pub fn path() -> PathBuf {
        let mut path = Self::home_dir();
        path.push(".workflow-studio");
        println!("Config directory path: {:?}", path);
        if !path.exists() {
            println!("Creating config directory at: {:?}", path);
            fs::create_dir_all(&path).expect("Failed to create config directory");
        }
        path.push("config.json");
        path
    }

    pub fn load() -> Option<Self> {
        let path = Self::path();
        if path.exists() {
            let content = fs::read_to_string(path).expect("Failed to read config file");
            serde_json::from_str(&content).ok()
        } else {
            None
        }
    }

    pub fn save(&self) {
        let path = Self::path();
        let content = serde_json::to_string(self).expect("Failed to serialize config");
        fs::write(path, content).expect("Failed to write config file");
    }
}
