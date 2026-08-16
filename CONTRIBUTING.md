# 🤝 Contributing to Workflow Studio

Thank you for your interest in contributing to **Workflow Studio**! We welcome contributions from developers, designers, automation enthusiasts, and technical writers of all experience levels.

---

## 📋 Table of Contents

- [Code of Conduct](#-code-of-conduct)
- [How Can I Contribute?](#-how-can-i-contribute)
- [Development Setup](#-development-setup)
  - [Prerequisites](#prerequisites)
  - [1. Backend API (Go)](#1-backend-api-go)
  - [2. Studio Web App (React)](#2-studio-web-app-react)
  - [3. Runner Agent (Rust)](#3-runner-agent-rust)
- [Git Workflow & Commit Guidelines](#-git-workflow--commit-guidelines)
- [Pull Request Process](#-pull-request-process)
- [Coding Standards](#-coding-standards)

---

## 📜 Code of Conduct

This project and everyone participating in it is governed by the [Workflow Studio Code of Conduct](CODE_OF_CONDUCT.md). By participating, you are expected to uphold this code.

---

## 💡 How Can I Contribute?

- **Reporting Bugs**: Open a detailed issue using our [Bug Report Template](.github/ISSUE_TEMPLATE/bug_report.md).
- **Suggesting Features**: Share ideas or use cases using our [Feature Request Template](.github/ISSUE_TEMPLATE/feature_request.md).
- **Submitting Pull Requests**: Fix bugs, optimize algorithms, implement new RPA workflow actions, or add integrations.
- **Improving Documentation**: Fix typos, add usage guides, or write workflow tutorials.

---

## 💻 Development Setup

### Prerequisites

Make sure you have the following installed on your development machine:
- **Node.js** (v20+), **pnpm** (v9+)
- **Go** (v1.22+)
- **Rust** & **Cargo** (1.75+)
- **PostgreSQL** database (v14+)
- **Git**

---

### 1. Backend API (Go)

```bash
cd apps/api

# Configure environment
export PORT="4000"
export DATABASE_URL="postgres://postgres:password@localhost:5432/workflow_studio?sslmode=disable"
export JWT_SECRET="dev-secret-key-12345"
export GEMINI_API_KEY="your-gemini-api-key" # Optional for AI features

# Start the Go server with hot-reload or standard run
go run .
```

---

### 2. Studio Web App (React)

```bash
cd apps/studio

# Install dependencies
pnpm install

# Start Vite dev server with HMR
pnpm dev
```

The frontend will be accessible at `http://localhost:5173`.

---

### 3. Runner Agent (Rust)

```bash
cd apps/runner

# Build and run the runner agent connected to the API
cargo run -- --api-url=http://localhost:4000
```

---

## 🌿 Git Workflow & Commit Guidelines

We follow the [Conventional Commits](https://www.conventionalcommits.org/) specification:

```
<type>(<scope>): <short summary>

[optional body]

[optional footer(s)]
```

### Commit Types:
- `feat`: A new feature (e.g. `feat(runner): add screen capture compression`)
- `fix`: A bug fix (e.g. `fix(studio): prevent context menu on remote canvas`)
- `docs`: Documentation only changes
- `style`: Changes that do not affect the meaning of the code (formatting, linting)
- `refactor`: A code change that neither fixes a bug nor adds a feature
- `perf`: A code change that improves performance
- `test`: Adding missing tests or correcting existing tests
- `chore`: Build process, dependencies, or auxiliary tool changes

---

## 🚀 Pull Request Process

1. **Fork the Repository** on GitHub.
2. **Create a Feature Branch** from `main`:
   ```bash
   git checkout -b feat/your-feature-name
   ```
3. **Make Your Changes**:
   - Ensure all linters and tests pass:
     - React: `cd apps/studio && pnpm run build`
     - Go: `cd apps/api && go vet ./...`
     - Rust: `cd apps/runner && cargo check && cargo test`
4. **Commit with Clear Messages**: Follow conventional commit conventions.
5. **Push to Your Fork**:
   ```bash
   git push origin feat/your-feature-name
   ```
6. **Open a Pull Request**: Submit your PR targeting the `main` branch with a clear description of changes.

---

## 📐 Coding Standards

### React / Frontend (`apps/studio`)
- Write modular, readable TypeScript components with strict types.
- Use **TailwindCSS** utilities and consistent dark-mode glassmorphic theme tokens.
- Handle loading, error, and empty states gracefully.

### Go / Backend (`apps/api`)
- Follow standard Go project structure (`internal/`, `routes/`, `db/`).
- Use idiomatic error handling (`if err != nil`).
- Keep goroutines thread-safe with proper channel synchronization and mutexes.

### Rust / Runner (`apps/runner`)
- Ensure zero unsafe blocks unless interacting directly with OS window APIs.
- Handle error propagation with `anyhow` / `thiserror` and `Result<T, E>`.
- Avoid blocking the Tokio async runtime with CPU-heavy tasks (use `tokio::task::spawn_blocking`).

---

## ❓ Need Help?

Join our community discussions, open an issue, or reach out to the maintainers!
