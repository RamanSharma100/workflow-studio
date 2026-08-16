# ⚡ Workflow Studio

<div align="center">

[![React 19](https://img.shields.io/badge/React-19.x-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Go API](https://img.shields.io/badge/Backend-Go_1.22+-00ADD8?style=for-the-badge&logo=go&logoColor=white)](https://golang.org/)
[![Rust Runner](https://img.shields.io/badge/Runner-Rust_2021-DEA584?style=for-the-badge&logo=rust&logoColor=black)](https://www.rust-lang.org/)
[![Vite](https://img.shields.io/badge/Bundler-Vite_7-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![TailwindCSS](https://img.shields.io/badge/Style-Tailwind_4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](https://opensource.org/licenses/MIT)

**Next-Generation Visual Robotic Process Automation (RPA), Multi-Agent Orchestration & Live OS Remote Desktop Platform**

[Features](#-key-features) • [Architecture](#-architecture) • [Quick Start](#-quick-start) • [Live Remote Desktop](#-live-os-remote-desktop) • [Packaging & Distribution](#-packaging-the-runner-agent) • [Workflow Engine](#-supported-workflow-actions) • [Roadmap](#-upcoming-features--roadmap)

</div>

---

## 🌟 Overview

**Workflow Studio** combines the visual node-based workflow builder experience of tools like *n8n* with the native automation power of *Automation Anywhere* and the real-time interactive control of *AnyDesk / TeamViewer*.

It allows developers, automation engineers, and teams to build, schedule, and execute complex multi-step automations across browser environments, native operating system applications, and terminal consoles with real-time live streaming and multi-agent pool concurrency.

---

## ✨ Key Features

- 🎨 **Visual Workflow Canvas**: Intuitive drag-and-drop workflow designer with dynamic node configuration, branching, conditional logic, and live execution tracing.
- 🛡️ **Security-First Architecture**: Strict command execution guards, app allowlists, zero-trust token authentication, and sandboxed runner isolation.
- ✨ **Delightful & Refined UX**: Keyboard-first shortcuts, ultra-smooth 60fps canvas micro-interactions, dark glassmorphic aesthetics, and live tactile execution feedback.
- ⚡ **Ultra-Fast Native Rust Runner**: Lightweight, memory-efficient background runner agent written in Rust for native OS input simulation, clipboard control, and window automation.
- 🌐 **Web & Browser RPA**: Full Chromium browser automation via WebDriver with automatic headless provisioning, DOM selectors, session management, and screenshot capture.
- 🖥️ **Live OS Remote Desktop**: Ultra-low latency (<25ms) live desktop stream with interactive direct mouse, keyboard, and macro controls over WebRTC / WebSocket signaling.
- 🤖 **Multi-Agent Worker Pools**: Attached in-process agent workers execute concurrent workflow jobs with thread-safe resource locks.
- 📡 **Real-Time Reactive Streaming**: Server-Sent Events (SSE) stream live step-by-step execution status, logs, and viewport screenshots directly to the Studio canvas.
- 🧠 **AI Workflow Copilot**: Integrated Google Gemini AI assistant for generating workflow definitions from plain English prompts.
- 📦 **1-Click Standalone Executables**: Built-in cross-platform packaging for Windows (`.exe`), Linux, and macOS with auto-environment discovery.

---

## 🏗️ Architecture

```mermaid
graph TD
    subgraph Frontend ["🖥️ Studio Web App (React 19 + TypeScript + Tailwind)"]
        Canvas["Workflow Canvas"]
        RemoteDesktop["Live OS Remote Desktop"]
        Copilot["Gemini AI Copilot"]
    end

    subgraph Backend ["⚙️ Core API Server (Go + Gorilla Mux + PostgreSQL)"]
        SignalingHub["WebRTC/WebSocket Signaling Hub"]
        SSEBroker["SSE Stream & Status Broker"]
        WorkflowEngine["Workflow Job Router"]
        DB[(PostgreSQL)]
    end

    subgraph Runner ["⚡ Workflow Runner Agent (Rust + Tokio)"]
        AgentPool["Agent Worker Pool"]
        OSAutomation["Native OS Engine (Enigo)"]
        WebAutomation["Chromium WebDriver Engine"]
        ScreenStreamer["Desktop Capture & Streamer (Screenshots/JPEG)"]
    end

    Frontend -->|HTTP / REST API| Backend
    Frontend <-->|WebRTC / WebSocket Signal| SignalingHub
    Backend -->|SSE Job Stream| Runner
    Runner -->|Status & Screenshots| Backend
    Runner <-->|Screen Frames & Input Events| SignalingHub
    SignalingHub <-->|P2P Stream & Direct Control| RemoteDesktop
    Backend --> DB
```

---

## 🚀 Quick Start

### Prerequisites

- **Node.js** (v20+) & **pnpm**
- **Go** (v1.22+)
- **Rust** & **Cargo** (1.75+)
- **PostgreSQL** database

---

### 1. Clone Repository

```bash
git clone https://github.com/RamanSharma100/workflow-studio.git
cd workflow-studio
```

---

### 2. Configure & Start API Server (Go)

```bash
cd apps/api

# Set environment variables (or create .env)
export PORT="4000"
export DATABASE_URL="postgres://user:password@localhost:5432/workflow_studio?sslmode=disable"
export JWT_SECRET="your-secure-jwt-secret"
export GEMINI_API_KEY="your-gemini-api-key"

# Run server
go run .
```

*API runs at `http://localhost:4000`.*

---

### 3. Start Workflow Studio Web App (React)

```bash
cd apps/studio

# Install dependencies
pnpm install

# Start Vite dev server
pnpm dev
```

*Studio opens at `http://localhost:5173`.*

---

### 4. Start the Automation Runner Agent (Rust)

```bash
cd apps/runner

# Run runner connected to API
cargo run -- --api-url=http://localhost:4000
```

*When starting for the first time, your browser will open the registration link to pair the runner with your Studio account.*

---

## 🖥️ Live OS Remote Desktop

Workflow Studio includes an interactive remote desktop stream allowing you to observe automated workflows in real-time or take manual direct OS control.

- **URL**: Navigate to `/remote` (or `/dashboard/remote-control`).
- **Target Selection**: Select any connected runner agent (e.g. `runner_38562`) or enter a custom Runner ID.
- **Modes**:
  - **View Only Mode**: Safely observe screen updates and automation runs without cursor interference.
  - **Direct OS Control Mode**: Forward real mouse moves, clicks, scrolls, and keystrokes directly to the remote OS.
- **Safety Loop Prevention**: Built-in IP and host comparison detects when viewing on the same computer to prevent infinite mirror feedback loops.
- **Emergency Release**: Press **`ESC`** at any time to instantly release mouse control.

---

## 📦 Packaging the Runner Agent

You can package the runner agent into a **standalone executable (`.exe` on Windows, Linux ELF, or macOS binary)** that requires zero pre-installed dependencies and automatically connects to your target environment.

### Packaging Commands

```bash
# 1. Package for local environment (or run 'make package-runner')
node scripts/package-runner.js

# 2. Package pre-configured for your Production Server
node scripts/package-runner.js --api-url="https://api.yourdomain.com" --studio-url="https://app.yourdomain.com"

# 3. Windows PowerShell Release Package (Generates .zip in dist/)
powershell -ExecutionPolicy Bypass -File scripts/package-runner.ps1 -ApiUrl "https://api.yourdomain.com"

# 4. Linux / macOS Package (Generates .tar.gz in dist/)
bash scripts/package-runner.sh "https://api.yourdomain.com" "https://app.yourdomain.com"
```

### Generated Standalone Bundle Structure

```
dist/workflow-runner-windows-x64/
├── workflow-runner.exe     # Standalone binary (0 dependencies required)
├── .env                    # Pre-configured environment URLs
├── install.bat             # 1-Click interactive setup
├── start-runner.bat        # Launcher with auto-restart loop
└── README.txt              # Quick start instructions
```

---

## 🧩 Supported Workflow Actions

Workflow definitions are JSON-based step sequences supporting multi-domain actions:

| Domain | Action | Description | Configuration Keys |
| :--- | :--- | :--- | :--- |
| **`web`** | `navigate` | Open URL in managed browser | `url`, `sessionId` |
| **`web`** | `click` | Click DOM element | `selector`, `selectorType` (`css`, `xpath`, `id`) |
| **`web`** | `type` | Type text into input field | `selector`, `text`, `clearFirst` |
| **`web`** | `extractText` | Scrape text from element | `selector`, `saveAs` |
| **`web`** | `screenshot` | Capture full-page or element screenshot | `saveAs` |
| **`web`** | `keyPress` | Send key sequence to browser element | `selector`, `keys` |
| **`os`** | `open_app` | Launch desktop executable or app | `app`, `args` |
| **`os`** | `focus_window` | Bring window to foreground | `title` |
| **`os`** | `mouse_click` | Click at absolute screen coordinates | `x`, `y`, `button` (`left`, `right`, `middle`) |
| **`os`** | `type_text` | Type string into active window | `text` |
| **`os`** | `key_press` | Press & release keyboard shortcut | `keys` (`["Control", "Shift", "Escape"]`) |
| **`os`** | `run_command` | Execute secure shell command | `command`, `args` |
| **`utility`** | `delay` | Pause execution for millisecond duration | `ms` |
| **`utility`** | `setVar` | Set runtime variable | `name`, `value` |
| **`utility`** | `condition` | Branch based on variable values | `variable`, `operator`, `value` |

---

## 📂 Repository Structure

```
workflow-studio/
├── apps/
│   ├── studio/             # Frontend: React 19, TypeScript, Vite, TailwindCSS
│   │   ├── src/
│   │   │   ├── components/ # Workflow canvas, nodes, sidebar, layout
│   │   │   ├── pages/      # RemoteControlPage, Dashboard, Studio, OAuth
│   │   │   ├── hooks/      # useWebRTCControl, useWorkflowStatusStream
│   │   │   └── context/    # Workflow & UI state stores
│   ├── api/                # Backend: Go REST API, WebSocket & SSE Hub
│   │   ├── internal/
│   │   │   ├── signaling/  # WebRTC/WebSocket P2P signaling hub
│   │   │   ├── runners/    # Runner registration & heartbeat registry
│   │   │   ├── agents/     # Agent metadata & pool repository
│   │   │   ├── studio/     # Studio SSE live status broadcast
│   │   │   └── ai/         # Gemini AI workflow chat handler
│   │   └── routes/         # API HTTP route declarations
│   └── runner/             # Agent: High-performance Rust background worker
│       └── src/
│           ├── services/
│           │   ├── remote_control.rs # WebRTC/WebSocket screen capture & input
│           │   ├── os.rs             # Native OS automation (Enigo)
│           │   └── web/              # Chromium WebDriver orchestration
│           ├── agent.rs              # Workflow step execution engine
│           ├── agent_pool.rs         # In-process worker task manager
│           └── config/               # Multi-location .env & config loader
├── scripts/                # Packaging, installer templates & release scripts
│   ├── install-templates/  # install.bat, start-runner.bat, install.sh
│   ├── package-runner.ps1  # Windows PowerShell build script
│   ├── package-runner.sh   # Linux/macOS Bash build script
│   └── package-runner.js   # Universal Node packaging CLI
├── workflows/              # Example workflows and test automation templates
└── Makefile                # Central build and packaging makefile
```

---

## 🗺️ Upcoming Features & Roadmap

### 🎯 Core Priorities (P0)

- [ ] 🛡️ **Security-First Architecture & Enterprise Hardening**:
  - **Sandboxed Runner Execution**: Isolate terminal scripts and browser sessions within lightweight OS sandboxes / containers to prevent unauthorized system modifications.
  - **Automated Secret Masking**: Automatic regex redaction for API keys, passwords, and tokens in real-time execution logs and SSE streams.
  - **Zero-Trust mTLS & Role-Based Access Control (RBAC)**: Mutual TLS authentication between runners and the API, alongside granular team permissions and immutable audit logs.
  - **Zero-Knowledge Encrypted Vault**: End-to-end encrypted storage for sensitive environment variables and credentials, decrypted strictly in-memory during step execution.
- [ ] ✨ **Refined User Experience & Interactive Polish**:
  - **Global Command Palette (`Cmd + K`)**: Universal fuzzy-search for jumping to workflows, triggering runners, opening remote control, and creating nodes instantly.
  - **Interactive Execution Timeline & Time-Travel Debugger**: Visual timeline scrubber to inspect exact variable state, DOM snapshots, and screenshots at any point in past workflow runs.
  - **Auto-Complete & Smart Connection Snapping**: Context-aware node connection suggestions based on input/output schemas with magnetic bezier snapping.
  - **Desktop Native Companion App**: Lightweight Tauri/Electron menu bar app for quickly triggering local workflows and managing connected runners.

---

### 🚀 Automation & Platform Expansion

- [ ] 👁️ **Computer Vision & OCR Automation**:
  - Integration of lightweight local vision models (YOLO / CLIP) and OCR (Tesseract) to identify and click visual elements when CSS/XPath DOM selectors are unavailable or inside Citrix / remote virtual desktops.
- [ ] 🔄 **Self-Healing Automation Engine**:
  - AI-driven auto-detection and recovery when web selectors break or UI layout coordinates shift, automatically suggesting and applying repairs on the fly.
- [ ] 🔌 **Model Context Protocol (MCP) Server Support**:
  - Native MCP tool endpoints allowing external AI assistants (Claude Desktop, Cursor, ChatGPT, Antigravity) to discover, orchestrate, and trigger Workflow Studio automations as callable tools.
- [ ] 📊 **Runner Fleet Telemetry & Auto-Scaling**:
  - Real-time CPU, memory, GPU metrics, and auto-scaling worker pools across cloud VM clusters (AWS EC2, GCP, Azure, and bare-metal nodes).
- [ ] ⏱️ **Event-Driven Triggers & Webhooks**:
  - Inbound webhook triggers, email inbox listeners, file system watchers, and cron-based background scheduling.
- [ ] 📱 **Mobile Device RPA (Android & iOS)**:
  - Native mobile app automation support via Appium and ADB device bridges for automated multi-device cross-platform workflows.
- [ ] 🏪 **Workflow Studio Marketplace**:
  - Community template hub for 1-click sharing, discovering, and installing pre-built automation recipes and enterprise integrations.

---

## 🤝 Contributing

Contributions, issues, and feature requests are welcome!  
Please read our [**Contributing Guide**](CONTRIBUTING.md) and [**Code of Conduct**](CODE_OF_CONDUCT.md) before submitting a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feat/amazing-feature`)
3. Commit your changes (`git commit -m 'feat: add amazing feature'`)
4. Push to the branch (`git push origin feat/amazing-feature`)
5. Open a Pull Request

---

## 💖 Sponsoring

If Workflow Studio brings value to your workflow or organization, please consider [**Sponsoring the Project**](SPONSORING.md) to support ongoing development, multi-platform CI infrastructure, and security audits!

---

## 🛡️ Security

For vulnerability disclosures and security policies, please review our [**Security Policy**](SECURITY.md).

---

## 📜 Changelog

Detailed release notes and history are available in the [**Changelog**](CHANGELOG.md).

---

## 📄 License

This project is licensed under the MIT License - see the [**LICENSE**](LICENSE) file for details.


