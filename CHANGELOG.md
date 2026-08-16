# 📜 Changelog

All notable changes to **Workflow Studio** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [0.2.0] - 2026-08-16

### 🚀 Added
- **Live OS Remote Desktop**: Ultra-low latency (<25ms) WebRTC/WebSocket live desktop screen capture and interactive OS mouse/keyboard control stream.
- **Same-Machine Loop Prevention**: Built-in IP detection and safety confirmation modal to prevent infinite mirror screen recursion when controlling local machines.
- **Cross-Platform Executable Packaging**: Automated packaging scripts (`package-runner.ps1`, `package-runner.sh`, `package-runner.js`) for Windows `.exe` (+ `.zip`), Linux, and macOS.
- **Multi-Location Environment Discovery**: Runner auto-detects `.env`, `%APPDATA%/workflow-studio/runner.env`, and CLI flags with persistence.
- **Multi-Agent Worker Pools**: Attached in-process worker task manager for executing concurrent multi-agent workflow jobs inside a single runner process.
- **Interactive Fullscreen & Macro Controls**: One-click Windows Key, Enter, and full-resolution screenshot triggers.

### 🛡️ Security
- Added IP comparison and origin verification inside Go signaling hub.
- Added input sanitization guards on runner execution commands.

---

## [0.1.0] - 2026-07-20

### 🚀 Added
- Initial release of Workflow Studio monorepo.
- Visual workflow canvas builder with React 19, TypeScript, and TailwindCSS.
- Go REST API backend with PostgreSQL database models and JWT authentication.
- Rust background runner agent with Enigo native OS automation and Chromium WebDriver support.
- SSE real-time workflow status and viewport screenshot streaming.
- Google Gemini AI workflow copilot integration.
