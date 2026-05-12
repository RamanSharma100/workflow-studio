use serde_json::json;

use workflow_runner::services::web::service::WebService;
use workflow_runner::types::WorkflowStep;

#[tokio::test]
async fn should_open_browser() {
    let service =
        WebService::new()
            .await
            .unwrap();

    let step = WorkflowStep {
        id: "step-1".to_string(),
        domain: "web".to_string(),
        app: "browser".to_string(),
        action: "open".to_string(),
        config: serde_json::json!({
            "browser": "chrome"
        }),
    };

    let result =
        service.handle_step(&step).await;

    assert!(result.is_ok());

    let value = result.unwrap();

    assert!(
        value.get("sessionId").is_some()
    );
}

#[tokio::test]
async fn should_navigate_to_url() {
    let service =
        WebService::new()
            .await
            .unwrap();

    let open_step = WorkflowStep {
        id: "open-1".to_string(),
        domain: "web".to_string(),
        app: "browser".to_string(),
        action: "open".to_string(),
        config: serde_json::json!({
            "browser": "chrome",
            "headless": true
        }),
    };

    let open_result =
        service.handle_step(&open_step)
            .await
            .unwrap();

    let session_id =
        open_result["sessionId"]
            .as_str()
            .unwrap();

    let navigate_step = WorkflowStep {
        id: "nav-1".to_string(),
        domain: "web".to_string(),
        app: "browser".to_string(),
        action: "navigate".to_string(),
        config: serde_json::json!({
            "url": "https://google.com",
            "sessionId": session_id
        }),
    };

    let result =
        service.handle_step(&navigate_step)
            .await;

    assert!(result.is_ok());
}

#[tokio::test]
async fn should_take_screenshot() {
    let service =
        WebService::new()
            .await
            .unwrap();

    let open_step = WorkflowStep {
        id: "open-1".to_string(),
        domain: "web".to_string(),
        app: "browser".to_string(),
        action: "open".to_string(),
        config: serde_json::json!({
            "browser": "chrome"
        }),
    };

    let open_result =
        service.handle_step(&open_step)
            .await
            .unwrap();

    let session_id =
        open_result["sessionId"]
            .as_str()
            .unwrap();

    let screenshot_step = WorkflowStep {
        id: "shot-1".to_string(),
        domain: "web".to_string(),
        app: "browser".to_string(),
        action: "screenshot".to_string(),
        config: serde_json::json!({}),
    };

    let result =
        service.handle_step(&screenshot_step)
            .await
            .unwrap();

    assert!(
        result.get("base64").is_some()
    );
}

#[tokio::test]
async fn should_close_browser() {
    let service =
        WebService::new()
            .await
            .unwrap();

    let open_step = WorkflowStep {
        id: "open-1".to_string(),
        domain: "web".to_string(),
        app: "browser".to_string(),
        action: "open".to_string(),
        config: serde_json::json!({
            "browser": "chrome",
            "headless": true
        }),
    };

    let open_result =
        service.handle_step(&open_step)
            .await
            .unwrap();

    let session_id =
        open_result["sessionId"]
            .as_str()
            .unwrap();

    let close_step = WorkflowStep {
        id: "close-1".to_string(),
        domain: "web".to_string(),
        app: "browser".to_string(),
        action: "close".to_string(),
        config: serde_json::json!({}),
    };

    let result =
        service.handle_step(&close_step)
            .await;

    assert!(result.is_ok());
}