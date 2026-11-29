import { useState, type FC } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface DownloadAppModalProps {
  onClose: () => void;
}

function triggerFileDownload(filename: string, content: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const DownloadAppModal: FC<DownloadAppModalProps> = ({ onClose }) => {
  const { canNativeInstall, isInstalled, triggerInstall } = usePWAInstall();
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const appUrl = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';

  const handleNativeInstall = async () => {
    const res = await triggerInstall();
    if (res === 'accepted') {
      setStatusMsg('App installed! Launch DEAD TIMBER directly from your Home Screen or Start Menu.');
    } else if (res === 'dismissed') {
      setStatusMsg('Install cancelled. You can install anytime from the menu or download a launcher below.');
    } else {
      setStatusMsg('Use your browser menu ("Install app" / "Add to Home Screen") or download a launcher below.');
    }
  };

  const handleDownloadWindowsBat = () => {
    const bat = [
      '@echo off',
      'title DEAD TIMBER — Standalone Desktop Launcher',
      'echo Launching DEAD TIMBER in standalone desktop app mode...',
      `set "APP_URL=${appUrl}"`,
      'where msedge >nul 2>nul && (start "" msedge --app="%APP_URL%" & exit /b)',
      'where chrome >nul 2>nul && (start "" chrome --app="%APP_URL%" & exit /b)',
      'start "" "%APP_URL%"',
    ].join('\r\n');
    triggerFileDownload('DeadTimber-Windows-Launcher.bat', bat, 'application/x-bat');
    setStatusMsg('Downloaded DeadTimber-Windows-Launcher.bat — double-click on Windows to run standalone!');
  };

  const handleDownloadAndroidTwaConfig = () => {
    const twa = JSON.stringify(
      {
        appName: 'DEAD TIMBER',
        packageId: 'com.deadtimber.foresthorror',
        host: appUrl.replace(/^https?:\/\//, ''),
        startUrl: '/',
        display: 'standalone',
        orientation: 'landscape',
        themeColor: '#06080b',
        backgroundColor: '#06080b',
        iconUrl: `${appUrl}/pwa-512x512.png`,
        maskableIconUrl: `${appUrl}/pwa-maskable-512x512.png`,
        buildInstructions: [
          '1. Install Bubblewrap CLI: npm i -g @bubblewrap/cli',
          '2. Run: bubblewrap init --manifest=' + appUrl + '/manifest.webmanifest',
          '3. Run: bubblewrap build to generate signed app-release-signed.apk',
        ],
      },
      null,
      2,
    );
    triggerFileDownload('DeadTimber-Android-APK-Config.json', twa, 'application/json');
    setStatusMsg('Downloaded DeadTimber-Android-APK-Config.json for Android APK packaging.');
  };

  const handleDownloadPortableHtml = () => {
    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1.0" />
<title>DEAD TIMBER — Portable Launcher</title>
<style>body{margin:0;background:#06080b;color:#f1f5f9;font-family:monospace;display:flex;align-items:center;justify-content:center;height:100vh;text-align:center}a{display:inline-block;margin-top:16px;padding:12px 24px;background:#b91c1c;color:#fff;text-decoration:none;font-weight:bold;border:2px solid #fca5a5}</style>
</head>
<body>
<div>
  <h1>🌲 DEAD TIMBER</h1>
  <p>Launching Pinewood Sector 4...</p>
  <a href="${appUrl}">ENTER THE WOODS</a>
</div>
<script>setTimeout(function(){window.location.href="${appUrl}";},300);</script>
</body>
</html>`;
    triggerFileDownload('DeadTimber-Portable.html', html, 'text/html');
    setStatusMsg('Downloaded DeadTimber-Portable.html shortcut launcher.');
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#04060a]/88 p-4">
      <div className="w-full max-w-lg bg-[#0b1017] border-2 border-[#475569] shadow-[0_18px_48px_rgba(0,0,0,0.95)] p-5 sm:p-6">
        <div className="flex items-center justify-between border-b border-[#1e293b] pb-3 mb-4">
          <div>
            <div className="font-mono-hud text-[11px] tracking-[0.22em] text-[#93c5fd] uppercase">
              STANDALONE INSTALLER
            </div>
            <h2 className="text-2xl font-bold tracking-wider text-[#f8fafc] uppercase">
              📲 DOWNLOAD APP (APK / EXE)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close download modal"
            className="px-3 py-1.5 bg-[#1e293b] hover:bg-[#334155] border border-[#475569] font-mono-hud text-xs text-[#e2e8f0] cursor-pointer"
          >
            CLOSE
          </button>
        </div>

        <div className="space-y-3">
          {/* Android APK / PWA Native Install */}
          <div className="bg-[#06090f] border border-[#1e293b] p-3.5">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="font-mono-hud text-xs font-bold text-[#86efac] tracking-wider uppercase">
                🤖 ANDROID (APK / HOME SCREEN APP)
              </span>
              {isInstalled && (
                <span className="font-mono-hud text-[10px] text-[#34d399]">INSTALLED</span>
              )}
            </div>
            <p className="text-xs text-[#94a3b8] mb-2.5">
              Installs full-screen offline on Android without browser bars, or export the Bubblewrap TWA package config to compile a signed `.apk`.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleNativeInstall}
                className="px-3.5 py-2 bg-[#15803d] hover:bg-[#16a34a] text-[#f8fafc] font-mono-hud text-xs font-bold tracking-wider uppercase border border-[#86efac]/40 cursor-pointer"
              >
                {canNativeInstall ? '📲 INSTALL ANDROID / STANDALONE APP' : '📲 INSTALL VIA BROWSER PWA'}
              </button>
              <button
                type="button"
                onClick={handleDownloadAndroidTwaConfig}
                className="px-3.5 py-2 bg-[#1e293b] hover:bg-[#334155] text-[#e2e8f0] font-mono-hud text-xs font-bold tracking-wider uppercase border border-[#475569] cursor-pointer"
              >
                📦 APK BUILD CONFIG (.JSON)
              </button>
            </div>
          </div>

          {/* Windows Desktop App / Standalone Launcher */}
          <div className="bg-[#06090f] border border-[#1e293b] p-3.5">
            <div className="font-mono-hud text-xs font-bold text-[#93c5fd] tracking-wider uppercase mb-1.5">
              🖥️ WINDOWS / DESKTOP (EXE STANDALONE MODE)
            </div>
            <p className="text-xs text-[#94a3b8] mb-2.5">
              Download a standalone Windows chromeless launcher (`.bat` using Edge/Chrome `--app` mode) or install directly as a native desktop app window.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleDownloadWindowsBat}
                className="px-3.5 py-2 bg-[#1d4ed8] hover:bg-[#2563eb] text-[#f8fafc] font-mono-hud text-xs font-bold tracking-wider uppercase border border-[#93c5fd]/40 cursor-pointer"
              >
                ⬇️ WINDOWS LAUNCHER (.BAT)
              </button>
              <button
                type="button"
                onClick={handleDownloadPortableHtml}
                className="px-3.5 py-2 bg-[#1e293b] hover:bg-[#334155] text-[#e2e8f0] font-mono-hud text-xs font-bold tracking-wider uppercase border border-[#475569] cursor-pointer"
              >
                📄 PORTABLE LAUNCHER (.HTML)
              </button>
            </div>
          </div>
        </div>

        {statusMsg && (
          <div className="mt-3 px-3 py-2 bg-[#0f172a] border border-[#38bdf8]/60 font-mono-hud text-xs text-[#bae6fd]">
            {statusMsg}
          </div>
        )}
      </div>
    </div>
  );
};
