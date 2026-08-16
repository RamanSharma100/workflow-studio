# 🛡️ Security Policy

Workflow Studio takes the security of our platform, automation runners, and user data extremely seriously. We appreciate your efforts to responsibly disclose vulnerabilities to us.

---

## 📦 Supported Versions

Only the latest major version receives active security updates and patches:

| Version | Supported          |
| :--- | :--- |
| `0.2.x` | :white_check_mark: |
| `0.1.x` | :x:                |
| `< 0.1.0` | :x:              |

---

## 🚨 Reporting a Vulnerability

If you discover a security vulnerability within Workflow Studio (including the Go API, React Studio, Rust Runner, or signaling protocols), please follow these steps:

1. **Do NOT publicly disclose the issue** via GitHub Issues, public Discord channels, or social media.
2. **Submit a Private Vulnerability Report**:
   - Open a **[GitHub Security Advisory](https://github.com/RamanSharma100/workflow-studio/security/advisories/new)** directly on this repository.
   - Or send an encrypted email to **`security@workflowstudio.dev`** with details.
3. **Include the following details in your report**:
   - Type of vulnerability (e.g. Remote Code Execution, Privilege Escalation, Signal Spoofing, Secret Leakage).
   - Step-by-step instructions to reproduce the vulnerability.
   - A proof-of-concept (PoC) script or payload if applicable.
   - Impact assessment on runners or the API server.

---

## ⏱️ Response Timeline & SLA

- **Acknowledgment**: Within **24 hours** of receiving the report.
- **Triage & Verification**: Within **48 hours**.
- **Fix & Patch Release**: Within **7 to 14 business days** (or sooner depending on severity).
- **Public Disclosure**: Coordinated with the reporter after the fix is tested and released to users.

---

## 🔒 Security Architecture Highlights

- **Runner Input Guards**: All OS commands and desktop application launches executed by the Rust runner pass through strict validation guards in [`guard.rs`](file:///d:/projects/workflow-studio/apps/runner/src/security/guard.rs).
- **Signaling Hub Isolation**: WebSocket signaling connections require JWT validation and enforce client-to-runner routing boundaries.
- **Zero-Storage of Sensitive Plaintexts**: Credentials and tokens are stored using secure salted hashing algorithms (Argon2 / bcrypt) in PostgreSQL.
