use workflow_runner::services::os::OSService;
use workflow_runner::executors::MockExecutor;
use workflow_runner::security::guard::Guard;
use workflow_runner::types::WorkflowStep;
use serde_json::json;

fn setup() -> OSService<MockExecutor> {
    OSService::new(MockExecutor)
}

#[tokio::test]
async fn test_block_command_injection() {
    let mut service = setup();

    let step = WorkflowStep {
        id: "step".into(),
        app: "os".into(),
        domain: "system".into(),
        action: "open".into(),
        config: json!({
            "app": "ls",
            "args": ["-la; rm -rf /"]
        }),
    };

    let res = service.handle_step(&step).await;

    assert!(res.is_err());
}

#[tokio::test]
async fn test_block_path_traversal() {
    let mut service = setup();

    let step = WorkflowStep {
        id: "step".into(),
        app: "os".into(),
        domain: "system".into(),
        action: "open".into(),
        config: json!({
            "app": "code",
            "args": ["../../etc/passwd"]
        }),
    };

    let res = service.handle_step(&step).await;

    assert!(res.is_err());
}

#[tokio::test]
async fn test_block_file_exfiltration() {
    let mut service = setup();

    let step = WorkflowStep {
        id: "step".into(),
        app: "os".into(),
        domain: "system".into(),
        action: "open".into(),
        config: json!({
            "app": "xdg-open",
            "args": ["file:///etc/passwd"]
        }),
    };

    let res = service.handle_step(&step).await;

    assert!(res.is_err());
}

#[tokio::test]
async fn test_block_unknown_binary() {
    let mut service = setup();

    let step = WorkflowStep {
        id: "step".into(),
        app: "os".into(),
        domain: "system".into(),
        action: "open".into(),
        config: json!({
            "app": "rm",
            "args": ["-rf", "/"]
        }),
    };

    let res = service.handle_step(&step).await;

    assert!(res.is_err());
}

#[tokio::test]
async fn test_allow_safe_command() {
    let mut service = setup();

    let step = WorkflowStep {
        id: "step".into(),
        app: "os".into(),
        domain: "system".into(),
        action: "open".into(),
        config: json!({
            "app": "ls",
            "args": ["-la"]
        }),
    };

    let res = service.handle_step(&step).await;

    assert!(res.is_ok());
}