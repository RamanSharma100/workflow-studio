use crate::traits::executor_trait::CommandExecutor;

pub struct MockExecutor;

impl CommandExecutor for MockExecutor {
    fn execute(&self, _app: &str, _args: &[String]) -> Result<bool, String> {
        Ok(true)
    }
}
