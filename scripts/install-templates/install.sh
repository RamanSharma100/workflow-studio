#!/usr/bin/env bash
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

echo "========================================================="
echo "   🚀 Workflow Studio Runner Agent - Setup & Install"
echo "========================================================="
echo ""

chmod +x ./workflow-runner ./start-runner.sh 2>/dev/null || true

DEFAULT_API_URL="http://localhost:4000"
DEFAULT_STUDIO_URL="http://localhost:5173"

if [ -f ".env" ]; then
    echo "[i] Found existing .env file."
    # source .env safely
    export $(grep -v '^#' .env | xargs -0 2>/dev/null || true)
    [ -n "$WORKFLOW_API_URL" ] && DEFAULT_API_URL="$WORKFLOW_API_URL"
    [ -n "$STUDIO_URL" ] && DEFAULT_STUDIO_URL="$STUDIO_URL"
fi

read -p "API Server URL [$DEFAULT_API_URL]: " API_URL
API_URL=${API_URL:-$DEFAULT_API_URL}

read -p "Studio Web URL [$DEFAULT_STUDIO_URL]: " STUDIO_URL
STUDIO_URL=${STUDIO_URL:-$DEFAULT_STUDIO_URL}

echo ""
echo "[*] Saving environment configuration to .env ..."
cat <<EOF > .env
# Workflow Runner Agent Environment Configuration
WORKFLOW_API_URL=${API_URL}
STUDIO_URL=${STUDIO_URL}
EOF

# User config directory fallback
CONFIG_DIR="$HOME/.config/workflow-studio"
mkdir -p "$CONFIG_DIR"
cat <<EOF > "$CONFIG_DIR/runner.env"
WORKFLOW_API_URL=${API_URL}
STUDIO_URL=${STUDIO_URL}
EOF

echo ""
echo "========================================================="
echo " ✅ Configuration Complete!"
echo " 📡 API URL:    $API_URL"
echo " 🌐 Studio URL: $STUDIO_URL"
echo "========================================================="
echo ""

# Ask to install as background systemd service if on Linux
if command -v systemctl &>/dev/null; then
    read -p "Do you want to install Workflow Runner as a systemd user service (auto-start on boot)? (y/N): " INSTALL_SVC
    if [[ "$INSTALL_SVC" =~ ^[Yy]$ ]]; then
        SVC_DIR="$HOME/.config/systemd/user"
        mkdir -p "$SVC_DIR"
        cat <<EOF > "$SVC_DIR/workflow-runner.service"
[Unit]
Description=Workflow Studio Runner Agent
After=network.target

[Service]
Type=simple
WorkingDirectory=$SCRIPT_DIR
ExecStart=$SCRIPT_DIR/workflow-runner
Restart=always
RestartSec=5
EnvironmentFile=$SCRIPT_DIR/.env

[Install]
WantedBy=default.target
EOF
        systemctl --user daemon-reload
        systemctl --user enable workflow-runner.service
        systemctl --user start workflow-runner.service
        echo "✅ Systemd service installed and started!"
        echo "   Check status with: systemctl --user status workflow-runner.service"
        exit 0
    fi
fi

read -p "Do you want to start the Runner Agent now? (Y/n): " START_NOW
if [[ ! "$START_NOW" =~ ^[Nn]$ ]]; then
    echo "[*] Launching Runner Agent in background..."
    nohup ./workflow-runner > runner.log 2>&1 &
    echo "✅ Runner started in background (PID: $!). Output in runner.log"
else
    echo "[i] You can start the agent anytime by running: ./start-runner.sh or ./workflow-runner"
fi
