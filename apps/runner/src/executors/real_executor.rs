use crate::traits::executor_trait::CommandExecutor;
use std::process::Command;

pub struct RealExecutor;

impl CommandExecutor for RealExecutor {
    fn execute(&self, app: &str, args: &[String]) -> Result<bool, String> {
        let status = Command::new(app)
            .args(args)
            .status()
            .map_err(|e| e.to_string())?;

        Ok(status.success())
    }
}
