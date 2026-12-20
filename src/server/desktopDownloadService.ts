/**
 * KLYRO AI — Desktop Distribution Packaging Service
 * Dynamically builds valid downloadable ZIP launcher/installer bundles for Windows, macOS, and Linux.
 */

import JSZip from 'jszip';

export type DesktopPlatform = 'windows' | 'macos' | 'linux';

export interface DesktopBundleResult {
  fileName: string;
  buffer: Buffer;
}

export function isValidDesktopPlatform(raw: string): raw is DesktopPlatform {
  return raw === 'windows' || raw === 'macos' || raw === 'linux';
}

export async function buildDesktopBundle(
  platform: DesktopPlatform,
  appUrl: string
): Promise<DesktopBundleResult> {
  const safeUrl = /^https?:\/\//i.test(appUrl) ? appUrl.replace(/\/+$/, '') : 'https://klyro.ai';
  const zip = new JSZip();

  if (platform === 'windows') {
    const batScript = `@echo off
title KLYRO AI Desktop
echo Launching KLYRO AI...
where msedge >nul 2>nul
if %errorlevel%==0 (
  start "" msedge --app="${safeUrl}"
  exit /b
)
where chrome >nul 2>nul
if %errorlevel%==0 (
  start "" chrome --app="${safeUrl}"
  exit /b
)
if exist "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe" (
  start "" "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe" --app="${safeUrl}"
  exit /b
)
if exist "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe" (
  start "" "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe" --app="${safeUrl}"
  exit /b
)
start "" "${safeUrl}"
`;

    const psInstall = `$ErrorActionPreference = 'Stop'
$desktop = [Environment]::GetFolderPath('Desktop')
$shortcutPath = Join-Path $desktop 'KLYRO AI.url'
@"
[InternetShortcut]
URL=${safeUrl}
IconIndex=0
"@ | Set-Content -Path $shortcutPath -Encoding ASCII
Write-Host "KLYRO AI Desktop shortcut created at $shortcutPath" -ForegroundColor Green
Write-Host "Tip: Launch Launch-KLYRO-AI.bat for standalone app window mode." -ForegroundColor Cyan
`;

    const urlFile = `[InternetShortcut]\r\nURL=${safeUrl}\r\n`;

    const readme = `KLYRO AI — Windows Desktop Package (v2.4.0)
==============================================
App URL: ${safeUrl}

Quick Start:
1. Extract this ZIP archive to any folder.
2. Double-click "Launch-KLYRO-AI.bat" to open KLYRO AI in standalone desktop app mode (Edge/Chrome).
3. Optional: Right-click "Install-KLYRO-AI.ps1" > "Run with PowerShell" to add a Desktop shortcut.

Tip: In Chrome or Edge, click the Install icon in the address bar for full offline PWA support.
`;

    zip.file('Launch-KLYRO-AI.bat', batScript);
    zip.file('Install-KLYRO-AI.ps1', psInstall);
    zip.file('KLYRO-AI.url', urlFile);
    zip.file('README.txt', readme);

    return {
      fileName: 'KLYRO-AI-v2.4.0-Windows.zip',
      buffer: await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }),
    };
  }

  if (platform === 'macos') {
    const commandScript = `#!/bin/bash
URL="${safeUrl}"
if [ -d "/Applications/Google Chrome.app" ]; then
  open -na "Google Chrome" --args --app="$URL"
elif [ -d "/Applications/Microsoft Edge.app" ]; then
  open -na "Microsoft Edge" --args --app="$URL"
else
  open "$URL"
fi
`;

    const installSh = `#!/bin/bash
set -e
APP_DIR="$HOME/Applications/KLYRO AI.app"
mkdir -p "$APP_DIR/Contents/MacOS"
cat <<'EOF' > "$APP_DIR/Contents/MacOS/klyro-ai"
#!/bin/bash
if [ -d "/Applications/Google Chrome.app" ]; then
  open -na "Google Chrome" --args --app="${safeUrl}"
elif [ -d "/Applications/Microsoft Edge.app" ]; then
  open -na "Microsoft Edge" --args --app="${safeUrl}"
else
  open "${safeUrl}"
fi
EOF
chmod +x "$APP_DIR/Contents/MacOS/klyro-ai"
cat <<'EOF' > "$APP_DIR/Contents/Info.plist"
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleExecutable</key><string>klyro-ai</string>
  <key>CFBundleIdentifier</key><string>com.klyro.ai.desktop</string>
  <key>CFBundleName</key><string>KLYRO AI</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleShortVersionString</key><string>2.4.0</string>
</dict></plist>
EOF
echo "Installed KLYRO AI.app to $HOME/Applications"
`;

    const readme = `KLYRO AI — macOS Desktop Package (v2.4.0)
============================================
App URL: ${safeUrl}

Quick Start (Apple Silicon & Intel):
1. Extract this ZIP archive.
2. Open Terminal inside the extracted folder and run:
   chmod +x "KLYRO AI.command" Install-KLYRO-macOS.sh && ./Install-KLYRO-macOS.sh
3. Launch "KLYRO AI" from ~/Applications or Spotlight!

You can also run "KLYRO AI.command" directly to open immediately.
`;

    zip.file('KLYRO AI.command', commandScript, { unixPermissions: '755' });
    zip.file('Install-KLYRO-macOS.sh', installSh, { unixPermissions: '755' });
    zip.file('README.txt', readme);

    return {
      fileName: 'KLYRO-AI-v2.4.0-macOS-Universal.zip',
      buffer: await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }),
    };
  }

  // Linux bundle
  const desktopEntry = `[Desktop Entry]
Version=1.0
Type=Application
Name=KLYRO AI
Comment=KLYRO AI Intelligent Workspace
Exec=sh -c 'if command -v google-chrome >/dev/null 2>&1; then google-chrome --app=${safeUrl}; elif command -v chromium >/dev/null 2>&1; then chromium --app=${safeUrl}; else xdg-open ${safeUrl}; fi'
Terminal=false
Categories=Network;Utility;Development;
StartupNotify=true
`;

  const installLinux = `#!/usr/bin/env bash
set -e
mkdir -p "$HOME/.local/share/applications"
cp "$(dirname "$0")/klyro-ai.desktop" "$HOME/.local/share/applications/klyro-ai.desktop"
chmod +x "$HOME/.local/share/applications/klyro-ai.desktop"
if command -v update-desktop-database >/dev/null 2>&1; then
  update-desktop-database "$HOME/.local/share/applications" || true
fi
echo "KLYRO AI added to your Linux application menu."
`;

  const readme = `KLYRO AI — Linux Desktop Package (v2.4.0)
============================================
App URL: ${safeUrl}

Quick Start (Ubuntu, Debian, Fedora, Arch):
1. Extract this ZIP archive.
2. Open a terminal in the extracted folder and run:
   chmod +x install-klyro-linux.sh && ./install-klyro-linux.sh
3. Search for "KLYRO AI" in your application launcher and open!
`;

  zip.file('klyro-ai.desktop', desktopEntry);
  zip.file('install-klyro-linux.sh', installLinux, { unixPermissions: '755' });
  zip.file('README.txt', readme);

  return {
    fileName: 'KLYRO-AI-v2.4.0-Linux.zip',
    buffer: await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }),
  };
}
