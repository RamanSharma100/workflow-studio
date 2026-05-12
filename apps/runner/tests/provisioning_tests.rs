use std::path::Path;

use workflow_runner::services::web::provisioning::ChromiumProvisioner;

#[tokio::test]
async fn should_create_platform_config() {
    let provisioner =
        ChromiumProvisioner::new("/tmp/test-chromium")
            .unwrap();

    assert!(
        !provisioner.platform.chromium_url.is_empty()
    );

    assert!(
        !provisioner.platform.chromedriver_url.is_empty()
    );

    assert!(
        !provisioner.platform.chrome_binary.is_empty()
    );

    assert!(
        !provisioner.platform.driver_binary.is_empty()
    );
}

#[tokio::test]
async fn should_detect_correct_binary_paths() {
    let provisioner =
        ChromiumProvisioner::new("/tmp/test-chromium")
            .unwrap();

    let chrome_binary =
        provisioner.chrome_binary();

    let driver_binary =
        provisioner.driver_binary();

    if cfg!(target_os = "windows") {
        assert!(chrome_binary.ends_with(".exe"));
        assert!(driver_binary.ends_with(".exe"));
    } else {
        assert!(!chrome_binary.ends_with(".exe"));
    }
}

#[tokio::test]
async fn should_cleanup_partial_installation() {
    let dir = "/tmp/test-cleanup";

    tokio::fs::create_dir_all(dir)
        .await
        .unwrap();

    tokio::fs::write(
        format!("{}/dummy.txt", dir),
        "test",
    )
    .await
    .unwrap();

    let provisioner =
        ChromiumProvisioner::new(dir)
            .unwrap();

    provisioner
        .cleanup_partial_installation()
        .await
        .unwrap();

    assert!(!Path::new(dir).exists());
}

#[tokio::test]
async fn should_ensure_installation_directory_exists() {
    let dir = "/tmp/test-install";

    let provisioner =
        ChromiumProvisioner::new(dir)
            .unwrap();

    let _ = provisioner.ensure_installed().await;

    assert!(Path::new(dir).exists());
}