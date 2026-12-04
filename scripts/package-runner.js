#!/usr/bin/env node

/**
 * Universal Cross-Platform Packaging Script for Workflow Runner
 * Usage:
 *   node scripts/package-runner.js
 *   node scripts/package-runner.js --api-url=https://api.domain.com --studio-url=https://app.domain.com
 *   node scripts/package-runner.js --env=production
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const runnerDir = path.join(rootDir, 'apps', 'runner');
const templatesDir = path.join(rootDir, 'scripts', 'install-templates');

// Parse CLI flags
const args = process.argv.slice(2);
let apiUrl = 'http://localhost:4000';
let studioUrl = 'http://localhost:5173';
let target = null;
let envPreset = null;

args.forEach((arg) => {
  if (arg.startsWith('--api-url=')) {
    apiUrl = arg.split('=')[1];
  } else if (arg.startsWith('--studio-url=')) {
    studioUrl = arg.split('=')[1];
  } else if (arg.startsWith('--target=')) {
    target = arg.split('=')[1];
  } else if (arg.startsWith('--env=')) {
    envPreset = arg.split('=')[1];
  }
});

// Environment presets
if (envPreset === 'production') {
  apiUrl = process.env.PROD_API_URL || apiUrl;
  studioUrl = process.env.PROD_STUDIO_URL || studioUrl;
} else if (envPreset === 'staging') {
  apiUrl = process.env.STAGING_API_URL || apiUrl;
  studioUrl = process.env.STAGING_STUDIO_URL || studioUrl;
}

const isWindows = process.platform === 'win32';
const distFolder = target
  ? `workflow-runner-${target}`
  : `workflow-runner-${process.platform}-${process.arch}`;
const distPath = path.join(rootDir, 'dist', distFolder);

console.log('=========================================================');
console.log(`📦 Packaging Workflow Runner Agent`);
console.log(`💻 Platform:      ${process.platform} (${process.arch})`);
console.log(`📡 API URL:       ${apiUrl}`);
console.log(`🌐 Studio URL:    ${studioUrl}`);
if (target) console.log(`🎯 Cargo Target:  ${target}`);
console.log('=========================================================\n');

// 1. Build with Cargo
console.log('[*] Compiling optimized release binary with Cargo...');
const cargoCmd = target
  ? `cargo build --release --target ${target}`
  : `cargo build --release`;

try {
  execSync(cargoCmd, {
    cwd: runnerDir,
    stdio: 'inherit',
    env: {
      ...process.env,
      WORKFLOW_DEFAULT_API_URL: apiUrl,
      WORKFLOW_DEFAULT_STUDIO_URL: studioUrl,
    },
  });
} catch (err) {
  console.error('❌ Cargo build failed:', err.message);
  process.exit(1);
}

// 2. Locate built executable
const binaryName = isWindows || (target && target.includes('windows')) ? 'workflow-runner.exe' : 'workflow-runner';
const binarySource = target
  ? path.join(runnerDir, 'target', target, 'release', binaryName)
  : path.join(runnerDir, 'target', 'release', binaryName);

if (!fs.existsSync(binarySource)) {
  console.error(`❌ Built binary not found at: ${binarySource}`);
  process.exit(1);
}

// 3. Prepare distribution folder
if (fs.existsSync(distPath)) {
  fs.rmSync(distPath, { recursive: true, force: true });
}
fs.mkdirSync(distPath, { recursive: true });

// 4. Copy binary
const distBinary = path.join(distPath, binaryName);
fs.copyFileSync(binarySource, distBinary);
if (!isWindows) {
  try {
    fs.chmodSync(distBinary, 0o755);
  } catch (e) {}
}

// 5. Copy templates & scripts
if (isWindows || (target && target.includes('windows'))) {
  fs.copyFileSync(path.join(templatesDir, 'install.bat'), path.join(distPath, 'install.bat'));
  fs.copyFileSync(path.join(templatesDir, 'start-runner.bat'), path.join(distPath, 'start-runner.bat'));
} else {
  const installSh = path.join(distPath, 'install.sh');
  const startSh = path.join(distPath, 'start-runner.sh');
  fs.copyFileSync(path.join(templatesDir, 'install.sh'), installSh);
  fs.copyFileSync(path.join(templatesDir, 'start-runner.sh'), startSh);
  try {
    fs.chmodSync(installSh, 0o755);
    fs.chmodSync(startSh, 0o755);
  } catch (e) {}
}

// 6. Generate .env file
const envContent = `# Workflow Runner Agent Environment Configuration
WORKFLOW_API_URL=${apiUrl}
STUDIO_URL=${studioUrl}
`;
fs.writeFileSync(path.join(distPath, '.env'), envContent, 'utf8');

// 7. Generate README
const readmeContent = `=========================================================
  Workflow Studio Runner Agent - Standalone Executable
=========================================================

QUICK START:
1. Run '${isWindows ? 'install.bat' : './install.sh'}' to verify or configure the server URL.
2. Run '${isWindows ? 'start-runner.bat' : './start-runner.sh'}' or '${binaryName}' to start.

CONFIGURATION:
- Edit the '.env' file in this folder to change server URLs:
    WORKFLOW_API_URL=${apiUrl}
    STUDIO_URL=${studioUrl}

- Or pass parameters via command line:
    ${binaryName} --api-url=https://your-api.com
`;
fs.writeFileSync(path.join(distPath, 'README.txt'), readmeContent, 'utf8');

console.log(`\n✅ Standalone runner package generated at:`);
console.log(`   ${distPath}`);
console.log(`\n🎉 Ready for distribution to target machines!`);
