pub trait CommandExecutor {
    fn execute(&self, app: &str, args: &[String]) -> Result<bool, String>;
}
