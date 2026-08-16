.PHONY: help build-runner package-runner build-runner-windows build-runner-linux build-runner-mac

help:
	@echo "Workflow Studio Build Targets:"
	@echo "  make package-runner                 - Package runner for current OS"
	@echo "  make package-runner API_URL=...     - Package runner with custom API URL baked in"
	@echo "  make build-runner-windows           - Package runner for Windows (x64)"
	@echo "  make build-runner-linux             - Package runner for Linux (x64)"
	@echo "  make build-runner-mac               - Package runner for macOS (Apple Silicon / Intel)"

API_URL ?= http://localhost:4000
STUDIO_URL ?= http://localhost:5173

package-runner:
	node scripts/package-runner.js --api-url=$(API_URL) --studio-url=$(STUDIO_URL)

build-runner-windows:
	powershell -ExecutionPolicy Bypass -File scripts/package-runner.ps1 -ApiUrl "$(API_URL)" -StudioUrl "$(STUDIO_URL)"

build-runner-linux:
	bash scripts/package-runner.sh "$(API_URL)" "$(STUDIO_URL)" "x86_64-unknown-linux-gnu"

build-runner-mac-arm:
	bash scripts/package-runner.sh "$(API_URL)" "$(STUDIO_URL)" "aarch64-apple-darwin"

build-runner-mac-intel:
	bash scripts/package-runner.sh "$(API_URL)" "$(STUDIO_URL)" "x86_64-apple-darwin"
