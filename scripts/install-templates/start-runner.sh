#!/usr/bin/env bash
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

echo "========================================================="
echo "   🚀 Starting Workflow Runner Agent"
echo "========================================================="
echo ""

if [ ! -f "./workflow-runner" ]; then
    echo "[X] Error: workflow-runner binary not found in current directory!"
    exit 1
fi

chmod +x ./workflow-runner

while true; do
    ./workflow-runner
    echo ""
    echo "[!] Runner process exited. Restarting in 5 seconds (Press Ctrl+C to stop)..."
    sleep 5
done
