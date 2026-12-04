#!/usr/bin/env bash
set -euo pipefail

# Build a macOS .pkg installer.
# Usage:
#   ./build-pkg.sh universal <version>
#   ./build-pkg.sh <target> <arch-label> <version>

MODE_OR_TARGET="${1:?Rust target or 'universal' required}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RUNNER_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"
ROOT_DIR="$(cd "$RUNNER_DIR/../.." && pwd)"

STAGE_DIR="$(mktemp -d)"
SCRIPTS_DIR="$(mktemp -d)"
trap 'rm -rf "$STAGE_DIR" "$SCRIPTS_DIR"' EXIT

mkdir -p "$STAGE_DIR/usr/local/bin"
mkdir -p "$STAGE_DIR/Library/LaunchAgents"
mkdir -p "$ROOT_DIR/dist/installers"

if [ "$MODE_OR_TARGET" = "universal" ]; then
  VERSION="${2:-0.1.0}"
  ARM_BIN="$RUNNER_DIR/target/aarch64-apple-darwin/release/workflow-runner"
  X64_BIN="$RUNNER_DIR/target/x86_64-apple-darwin/release/workflow-runner"
  if [ ! -f "$ARM_BIN" ] || [ ! -f "$X64_BIN" ]; then
    echo "Both aarch64-apple-darwin and x86_64-apple-darwin release binaries are required for universal build." >&2
    exit 1
  fi
  lipo -create "$ARM_BIN" "$X64_BIN" -output "$STAGE_DIR/usr/local/bin/workflow-runner"
  OUT_PKG="$ROOT_DIR/dist/installers/workflow-runner-macos.pkg"
else
  ARCH_LABEL="${2:?Arch label required (e.g. arm64 or x64)}"
  VERSION="${3:-0.1.0}"
  BINARY="$RUNNER_DIR/target/$MODE_OR_TARGET/release/workflow-runner"
  if [ ! -f "$BINARY" ]; then
    echo "Binary not found at $BINARY" >&2
    exit 1
  fi
  cp "$BINARY" "$STAGE_DIR/usr/local/bin/workflow-runner"
  OUT_PKG="$ROOT_DIR/dist/installers/workflow-runner-macos-${ARCH_LABEL}.pkg"
fi

chmod 755 "$STAGE_DIR/usr/local/bin/workflow-runner"
cp "$SCRIPT_DIR/com.workflowstudio.runner.plist" "$STAGE_DIR/Library/LaunchAgents/com.workflowstudio.runner.plist"
chmod 644 "$STAGE_DIR/Library/LaunchAgents/com.workflowstudio.runner.plist"

cat <<'EOF' > "$SCRIPTS_DIR/postinstall"
#!/bin/bash
set -e
CURRENT_USER="$(stat -f '%Su' /dev/console || true)"
if [ -n "$CURRENT_USER" ] && [ "$CURRENT_USER" != "root" ]; then
  USER_UID="$(id -u "$CURRENT_USER")"
  launchctl bootout "gui/$USER_UID/com.workflowstudio.runner" 2>/dev/null || true
  launchctl bootstrap "gui/$USER_UID" /Library/LaunchAgents/com.workflowstudio.runner.plist 2>/dev/null || true
fi
exit 0
EOF
chmod 755 "$SCRIPTS_DIR/postinstall"

pkgbuild \
  --root "$STAGE_DIR" \
  --scripts "$SCRIPTS_DIR" \
  --identifier "com.workflowstudio.runner" \
  --version "$VERSION" \
  --install-location "/" \
  "$OUT_PKG"

echo "Built macOS installer: $OUT_PKG"
