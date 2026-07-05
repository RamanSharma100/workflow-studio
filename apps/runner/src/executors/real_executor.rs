use crate::traits::executor_trait::CommandExecutor;
use std::process::Command;

pub struct RealExecutor;

impl CommandExecutor for RealExecutor {
    fn execute(&self, app: &str, args: &[String]) -> Result<bool, String> {
        let mut cmd = if cfg!(target_os = "windows") {
            match app {
                "ls" | "dir" => {
                    let mut c = Command::new("cmd");
                    c.arg("/C").arg("dir");
                    c
                }
                "xdg-open" => {
                    let mut c = Command::new("cmd");
                    c.arg("/C").arg("start");
                    c.args(args);
                    c
                }
                "google-chrome" | "google-chrome.exe" | "chrome" | "chrome.exe" => {
                    let mut c = Command::new("cmd");
                    c.arg("/C").arg("start").arg("chrome");
                    c.arg("--no-first-run");
                    c.arg("--no-default-browser-check");
                    c.arg("--disable-features=TriggerSapShowApplicableProfiles");
                    c.arg("--profile-directory=Default");
                    c.args(args);
                    c
                }
                "firefox" | "firefox.exe" => {
                    let mut c = Command::new("cmd");
                    c.arg("/C").arg("start").arg("firefox");
                    c.args(args);
                    c
                }
                _ => {
                    let mut c = Command::new(app);
                    c.args(args);
                    c
                }
            }
        } else {
            let mut c = Command::new(app);
            c.args(args);
            c
        };

        let status = cmd.status().map_err(|e| e.to_string())?;
        Ok(status.success())
    }
}
