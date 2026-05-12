use workflow_runner::services::web::{
    capabilities::create_capabilities,
    provisioning::ChromiumProvisioner,
    session::BrowserSession,
};

#[tokio::test]
async fn should_create_browser_session() {
    let provisioner =
        ChromiumProvisioner::new("/tmp/test-session")
            .unwrap();

    let _ = provisioner.ensure_installed().await;

    let caps = create_capabilities(
        "chrome",
        true,
        Some(
            &provisioner.chrome_binary()
        ),
    )
    .unwrap();

    let session = BrowserSession::new(
        "test-session".into(),
        5555,
        &provisioner.driver_binary(),
        caps,
    )
    .await;

    assert!(session.is_ok());
}

#[tokio::test]
async fn should_close_browser_session() {
    let provisioner =
        ChromiumProvisioner::new("/tmp/test-close")
            .unwrap();

    let _ = provisioner.ensure_installed().await;

    let caps = create_capabilities(
        "chrome",
        true,
        Some(
            &provisioner.chrome_binary()
        ),
    )
    .unwrap();

    let session = BrowserSession::new(
        "close-session".into(),
        5556,
        &provisioner.driver_binary(),
        caps,
    )
    .await
    .unwrap();

    session.close().await;
}