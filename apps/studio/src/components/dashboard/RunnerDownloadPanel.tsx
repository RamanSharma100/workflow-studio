import clsx from 'clsx';
import { useMemo, useState } from 'react';
import {
  FaApple,
  FaCheckCircle,
  FaDownload,
  FaExternalLinkAlt,
  FaLinux,
  FaShieldAlt,
  FaSync,
  FaWindows,
} from 'react-icons/fa';

import { Button } from '@/shared';

export type RunnerPlatform = 'windows' | 'macos' | 'linux';

interface RunnerDownloadPanelProps {
  onRefresh?: () => void;
  isRefreshing?: boolean;
  runnerCount?: number;
  compact?: boolean;
}

const DEFAULT_RELEASES_BASE_URL =
  'https://github.com/RamanSharma100/workflow-studio/releases/latest/download';

const detectPlatform = (): RunnerPlatform => {
  if (typeof navigator === 'undefined') return 'windows';
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes('mac')) return 'macos';
  if (ua.includes('linux')) return 'linux';
  return 'windows';
};

const getReleasesBaseUrl = () => {
  const configured = import.meta.env.VITE_APP_RUNNER_RELEASES_BASE_URL as
    | string
    | undefined;
  return (configured?.trim() || DEFAULT_RELEASES_BASE_URL).replace(/\/+$/, '');
};

export const RunnerDownloadPanel = ({
  onRefresh,
  isRefreshing = false,
  runnerCount = 0,
  compact = false,
}: RunnerDownloadPanelProps) => {
  const detectedOS = useMemo(() => detectPlatform(), []);
  const [selectedOS, setSelectedOS] = useState<RunnerPlatform>(detectedOS);

  const urls = useMemo(() => {
    const base = getReleasesBaseUrl();
    return {
      windows:
        (import.meta.env.VITE_APP_RUNNER_WIN_URL as string | undefined)?.trim() ||
        `${base}/workflow-runner-windows-x64-setup.exe`,
      macosArm:
        (import.meta.env.VITE_APP_RUNNER_MAC_ARM_URL as string | undefined)?.trim() ||
        `${base}/workflow-runner-macos-arm64.pkg`,
      macosIntel:
        (import.meta.env.VITE_APP_RUNNER_MAC_INTEL_URL as string | undefined)?.trim() ||
        `${base}/workflow-runner-macos-x64.pkg`,
      linuxDeb:
        (import.meta.env.VITE_APP_RUNNER_DEB_URL as string | undefined)?.trim() ||
        `${base}/workflow-runner-linux-amd64.deb`,
      releasesPage:
        (import.meta.env.VITE_APP_RUNNER_RELEASES_PAGE_URL as string | undefined)?.trim() ||
        'https://github.com/RamanSharma100/workflow-studio/releases/latest',
    };
  }, []);

  const osOptions: Array<{
    id: RunnerPlatform;
    label: string;
    ext: string;
    icon: React.ReactNode;
  }> = [
    { id: 'windows', label: 'Windows', ext: '.exe', icon: <FaWindows /> },
    { id: 'macos', label: 'macOS', ext: '.pkg', icon: <FaApple /> },
    { id: 'linux', label: 'Linux', ext: '.deb', icon: <FaLinux /> },
  ];

  return (
    <div className={clsx('space-y-6', compact ? 'text-left' : 'text-left')}>
      {/* OS Selector */}
      <div className="flex flex-wrap gap-2">
        {osOptions.map((opt) => {
          const isActive = selectedOS === opt.id;
          const isDetected = detectedOS === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSelectedOS(opt.id)}
              className={clsx(
                'inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold border transition-all cursor-pointer',
                isActive
                  ? 'bg-violet-600 text-white border-violet-600 shadow-sm'
                  : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-violet-400',
              )}>
              <span className="text-base">{opt.icon}</span>
              <span>{opt.label}</span>
              <span
                className={clsx(
                  'text-[10px] font-mono px-1.5 py-0.5 rounded',
                  isActive
                    ? 'bg-white/20 text-white'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-500',
                )}>
                {opt.ext}
              </span>
              {isDetected && (
                <span
                  className={clsx(
                    'text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded-full font-extrabold',
                    isActive
                      ? 'bg-emerald-400/25 text-emerald-100'
                      : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
                  )}>
                  Detected
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Download Action Box */}
      <div className="p-5 rounded-2xl bg-gray-50 dark:bg-gray-900/70 border border-gray-200 dark:border-gray-800 space-y-4">
        {selectedOS === 'windows' && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h4 className="font-bold text-gray-900 dark:text-white">
                Workflow Runner for Windows (x64)
              </h4>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Per-user installer (<code className="font-mono">.exe</code>). Installs to AppData and runs in your desktop session so UI &amp; browser automation works.
              </p>
            </div>
            <a
              href={urls.windows}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-sm whitespace-nowrap transition-colors shadow-sm">
              <FaDownload />
              Download .exe
            </a>
          </div>
        )}

        {selectedOS === 'macos' && (
          <div className="space-y-3">
            <div>
              <h4 className="font-bold text-gray-900 dark:text-white">
                Workflow Runner for macOS
              </h4>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Installs <code className="font-mono">workflow-runner</code> and registers a user LaunchAgent. Choose your Mac processor:
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a
                href={urls.macosArm}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-sm transition-colors shadow-sm">
                <FaDownload />
                Apple Silicon (M1–M4) .pkg
              </a>
              <a
                href={urls.macosIntel}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gray-800 hover:bg-gray-700 text-white font-bold text-sm transition-colors">
                <FaDownload />
                Intel (x64) .pkg
              </a>
            </div>
          </div>
        )}

        {selectedOS === 'linux' && (
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h4 className="font-bold text-gray-900 dark:text-white">
                  Workflow Runner for Debian / Ubuntu (amd64)
                </h4>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Installs <code className="font-mono">workflow-runner</code> and a <code className="font-mono">systemd --user</code> service.
                </p>
              </div>
              <a
                href={urls.linuxDeb}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-sm whitespace-nowrap transition-colors shadow-sm">
                <FaDownload />
                Download .deb
              </a>
            </div>
            <div className="p-3 rounded-xl bg-gray-900 text-gray-100 font-mono text-xs overflow-x-auto">
              sudo apt install ./workflow-runner-linux-amd64.deb &amp;&amp; workflow-runner
            </div>
          </div>
        )}

        <div className="flex items-start gap-2.5 text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 rounded-xl p-3">
          <FaShieldAlt className="mt-0.5 shrink-0" />
          <span>
            {selectedOS === 'windows' &&
              'If Windows SmartScreen appears on early builds, click "More info" → "Run anyway".'}
            {selectedOS === 'macos' &&
              'On macOS, right-click → Open if Gatekeeper prompts, and allow Accessibility & Screen Recording permissions for desktop steps.'}
            {selectedOS === 'linux' &&
              'Run workflow-runner inside your desktop session (X11/Wayland) so browser and GUI automation have display access.'}
          </span>
        </div>
      </div>

      {/* 3-step pairing flow */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="p-3.5 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/40">
          <div className="text-[11px] font-black uppercase tracking-wider text-violet-600 dark:text-violet-400">
            Step 1
          </div>
          <div className="font-bold text-sm text-gray-900 dark:text-white mt-1">
            Install &amp; Launch
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Run the downloaded installer on the machine where workflows should execute.
          </p>
        </div>

        <div className="p-3.5 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/40">
          <div className="text-[11px] font-black uppercase tracking-wider text-violet-600 dark:text-violet-400">
            Step 2
          </div>
          <div className="font-bold text-sm text-gray-900 dark:text-white mt-1">
            Authorize Device
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Your browser opens <code className="font-mono">/oauth</code> automatically. Click <strong>Authorize Runner</strong>.
          </p>
        </div>

        <div className="p-3.5 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/40">
          <div className="text-[11px] font-black uppercase tracking-wider text-violet-600 dark:text-violet-400">
            Step 3
          </div>
          <div className="font-bold text-sm text-gray-900 dark:text-white mt-1">
            Ready to Run
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            This page updates automatically as soon as your device connects.
          </p>
        </div>
      </div>

      {/* Footer actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
          <FaCheckCircle
            className={clsx(
              runnerCount > 0 ? 'text-emerald-500' : 'text-gray-400',
            )}
          />
          <span>
            {runnerCount > 0
              ? `${runnerCount} runner device${runnerCount === 1 ? '' : 's'} connected`
              : 'Waiting for first runner connection...'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={urls.releasesPage}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 px-2.5 py-1.5">
            All releases <FaExternalLinkAlt className="text-[10px]" />
          </a>
          {onRefresh && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onRefresh}
              className="flex items-center gap-2">
              <FaSync className={clsx(isRefreshing && 'animate-spin')} />
              Check connection
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
