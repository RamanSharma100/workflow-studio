#!/usr/bin/env bash
set -e

# ==============================================================================
# Cross-Platform Packaging Script for Workflow Runner (Linux & macOS)
# ==============================================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WORKSPACE_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
RUNNER_DIR="$WORKSPACE_ROOT/apps/runner"

API_URL="${1:-http://localhost:4000}"
STUDIO_URL="${2:-http://localhost:5173}"
TARGET="${3:-}"

OS_NAME="$(uname -s | tr '[:upper:]' '[:lower:]')"
ARCH_NAME="$(uname -m)"

if [ -n "$TARGET" ]; then
    DIST_DIR="$WORKSPACE_ROOT/dist/workflow-runner-$TARGET"
else
    DIST_DIR="$WORKSPACE_ROOT/dist/workflow-runner-$OS_NAME-$ARCH_NAME"
fi

echo "========================================================="
echo "  📦 Packaging Workflow Runner for $OS_NAME ($ARCH_NAME)"
echo "  📡 Target API:    $API_URL"
echo "  🌐 Target Studio: $STUDIO_URL"
[ -n "$TARGET" ] && echo "  🎯 Rust Target:   $TARGET"
echo "========================================================="

# 1. Compile Release Binary
echo ""
echo "[*] Compiling optimized release binary..."
cd "$RUNNER_DIR"
if [ -n "$TARGET" ]; then
    cargo build --release --target "$TARGET"
    BINARY_SOURCE="$RUNNER_DIR/target/$TARGET/release/workflow-runner"
else
    cargo build --release
    BINARY_SOURCE="$RUNNER_DIR/target/release/workflow-runner"
fi

if [ ! -f "$BINARY_SOURCE" ]; then
    echo "❌ Error: Release binary not found at $BINARY_SOURCE"
    exit 1
fi

# 2. Create Distribution Directory
echo "[*] Creating distribution directory: $DIST_DIR"
rm -rf "$DIST_DIR"
mkdir -p "$DIST_DIR"

# 3. Copy Binary and Make Executable
cp "$BINARY_SOURCE" "$DIST_DIR/workflow-runner"
chmod +x "$DIST_DIR/workflow-runner"

# 4. Copy Scripts
TEMPLATES_DIR="$WORKSPACE_ROOT/scripts/install-templates"
cp "$TEMPLATES_DIR/install.sh" "$DIST_DIR/"
cp "$TEMPLATES_DIR/start-runner.sh" "$DIST_DIR/"
chmod +x "$DIST_DIR/install.sh" "$DIST_DIR/start-runner.sh"

# 5. Create .env
cat <<EOF > "$DIST_DIR/.env"
# Workflow Runner Agent Environment Configuration
WORKFLOW_API_URL=$API_URL
STUDIO_URL=$STUDIO_URL
EOF

# 6. Create README
cat <<EOF > "$DIST_DIR/README.txt"
=========================================================
  Workflow Studio Runner Agent - Standalone Package
=========================================================

QUICK START:
1. Run './install.sh' to verify configuration and optionally install as a background service.
2. Or run './start-runner.sh' or './workflow-runner' directly.

CONFIGURATION:
- Edit '.env' file to change API / Studio server URLs.
- Or pass via CLI:
    ./workflow-runner --api-url=https://your-api.com
EOF

# 7. Create tar.gz archive
ARCHIVE_PATH="$DIST_DIR.tar.gz"
echo "[*] Creating tar.gz archive: $ARCHIVE_PATH"
tar -czf "$ARCHIVE_PATH" -C "$(dirname "$DIST_DIR")" "$(basename "$DIST_DIR")"

echo ""
echo "🎉 Package successfully generated at: $DIST_DIR"
echo "📦 Archive created: $ARCHIVE_PATH"
