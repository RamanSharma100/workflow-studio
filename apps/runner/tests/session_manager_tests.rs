use workflow_runner::services::web::{
    capabilities::create_capabilities,
    provisioning::ChromiumProvisioner,
    session_manager::SessionManager,
};

#[tokio::test]
async fn should_create_and_retrieve_session() {
    let provisioner =
        ChromiumProvisioner::new("/tmp/test-manager")
            .unwrap();

    let _ = provisioner.ensure_installed().await;

    let manager = SessionManager::new();

    let caps = create_capabilities(
        "chrome",
        true,
        Some(
            &provisioner.chrome_binary()
        ),
    )
    .unwrap();

    let session_id = manager
        .create_session(
            caps,
            &provisioner.driver_binary(),
        )
        .await
        .unwrap();

    let driver = manager
        .get_driver(&session_id)
        .await;

    assert!(driver.is_ok());
}

#[tokio::test]
async fn should_close_session() {
    let provisioner =
        ChromiumProvisioner::new("/tmp/test-close-manager")
            .unwrap();

    let _ = provisioner.ensure_installed().await;

    let manager = SessionManager::new();

    let caps = create_capabilities(
        "chrome",
        true,
        Some(
            &provisioner.chrome_binary()
        ),
    )
    .unwrap();

    let session_id = manager
        .create_session(
            caps,
            &provisioner.driver_binary(),
        )
        .await
        .unwrap();

    manager
        .close_session(&session_id)
        .await
        .unwrap();

    let result = manager
        .get_driver(&session_id)
        .await;

    assert!(result.is_err());
}