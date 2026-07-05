import { useState, useEffect } from 'react';
import { Card, Button } from '@/shared';
import { FaMoon, FaSun, FaDownload, FaDatabase, FaSlidersH, FaBug } from 'react-icons/fa';
import useToast from '@/hooks/useToast';

const SettingsPage = () => {
  const toast = useToast();
  
  // Theme State
  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>(
    (localStorage.getItem('theme') as 'light' | 'dark' | 'system') || 'system'
  );

  // System Settings State
  const [autoDownload, setAutoDownload] = useState<boolean>(
    localStorage.getItem('settings_chromedriver') !== 'false'
  );
  const [retention, setRetention] = useState<string>(
    localStorage.getItem('settings_retention') || '30'
  );
  const [concurrency, setConcurrency] = useState<number>(
    Number(localStorage.getItem('settings_concurrency')) || 3
  );
  const [debugMode, setDebugMode] = useState<boolean>(
    localStorage.getItem('settings_debug') === 'true'
  );

  // Apply Theme immediately on switch change
  const handleThemeChange = (newTheme: 'light' | 'dark' | 'system') => {
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    let activeTheme: 'light' | 'dark' = 'light';
    if (newTheme === 'system') {
      activeTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } else {
      activeTheme = newTheme;
    }
    document.documentElement.setAttribute('data-theme', activeTheme);
  };

  const handleSave = () => {
    localStorage.setItem('settings_chromedriver', String(autoDownload));
    localStorage.setItem('settings_retention', retention);
    localStorage.setItem('settings_concurrency', String(concurrency));
    localStorage.setItem('settings_debug', String(debugMode));

    toast.success('System settings saved successfully!');
  };

  return (
    <div className="min-h-screen bg-bg p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-black text-text">
            System Settings
          </h1>
          <p className="mt-1.5 text-sm text-text-muted">
            Configure application theme, driver provisioning, log retention policies, and execution thresholds.
          </p>
        </div>

        <div className="grid gap-6">
          {/* Appearance Section */}
          <Card className="p-6" shadow="medium" rounded="xl">
            <h2 className="text-lg font-bold text-text mb-4 flex items-center gap-2">
              <FaMoon className="text-violet-500" />
              Appearance &amp; Theme
            </h2>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between p-4 bg-surface rounded-2xl border border-border">
              <div>
                <div className="font-bold text-sm text-text">
                  Select Theme
                </div>
                <div className="text-xs text-text-muted mt-0.5">
                  Choose between Light, Dark, or System Default styling.
                </div>
              </div>
              <div className="flex bg-surface border border-border p-1 rounded-xl gap-1">
                <button
                  type="button"
                  onClick={() => handleThemeChange('light')}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-all ${
                    theme === 'light'
                      ? 'bg-bg text-violet-600 shadow-sm border border-border'
                      : 'text-text-muted hover:text-text'
                  }`}
                >
                  <FaSun />
                  Light
                </button>
                <button
                  type="button"
                  onClick={() => handleThemeChange('dark')}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-all ${
                    theme === 'dark'
                      ? 'bg-bg text-violet-600 shadow-sm border border-border'
                      : 'text-text-muted hover:text-text'
                  }`}
                >
                  <FaMoon />
                  Dark
                </button>
                <button
                  type="button"
                  onClick={() => handleThemeChange('system')}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-all ${
                    theme === 'system'
                      ? 'bg-bg text-violet-600 shadow-sm border border-border'
                      : 'text-text-muted hover:text-text'
                  }`}
                >
                  <FaSlidersH />
                  System Default
                </button>
              </div>
            </div>
          </Card>

          {/* Provisioning Section */}
          <Card className="p-6" shadow="medium" rounded="xl">
            <h2 className="text-lg font-bold text-text mb-4 flex items-center gap-2">
              <FaDownload className="text-blue-500" />
              Driver Provisioning
            </h2>
            <div className="flex items-center justify-between p-4 bg-surface rounded-2xl border border-border">
              <div>
                <div className="font-bold text-sm text-text">
                  ChromeDriver Auto-Download
                </div>
                <div className="text-xs text-text-muted mt-0.5 max-w-lg leading-relaxed">
                  Automatically fetch and upgrade ChromeDriver versions matched to local Chrome versions on execution.
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoDownload}
                  onChange={(e) => setAutoDownload(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-border peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-violet-600"></div>
              </label>
            </div>
          </Card>

          {/* Execution settings */}
          <Card className="p-6" shadow="medium" rounded="xl">
            <h2 className="text-lg font-bold text-text mb-4 flex items-center gap-2">
              <FaSlidersH className="text-teal-500" />
              Execution Thresholds
            </h2>
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-4 bg-surface rounded-2xl border border-border gap-3">
                <div>
                  <div className="font-bold text-sm text-text">
                    Max Agent Concurrency
                  </div>
                  <div className="text-xs text-text-muted mt-0.5">
                    Limit the maximum number of simultaneous agent nodes executing tasks.
                  </div>
                </div>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={concurrency}
                  onChange={(e) => setConcurrency(Math.max(1, Math.min(10, Number(e.target.value))))}
                  className="w-24 px-3 py-1.5 rounded-xl border border-border bg-bg text-sm font-bold text-text focus:outline-none focus:ring-1 focus:ring-violet-500 transition-colors"
                />
              </div>

              <div className="flex items-center justify-between p-4 bg-surface rounded-2xl border border-border">
                <div>
                  <div className="font-bold text-sm text-text">
                    Developer Debug Mode
                  </div>
                  <div className="text-xs text-text-muted mt-0.5">
                    Broadcast exhaustive debugger prints and full rust error stack traces.
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={debugMode}
                    onChange={(e) => setDebugMode(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-border peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-violet-600"></div>
                </label>
              </div>
            </div>
          </Card>

          {/* Database Section */}
          <Card className="p-6" shadow="medium" rounded="xl">
            <h2 className="text-lg font-bold text-text mb-4 flex items-center gap-2">
              <FaDatabase className="text-orange-500" />
              Logs &amp; Database Retention
            </h2>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-4 bg-surface rounded-2xl border border-border gap-3">
              <div>
                <div className="font-bold text-sm text-text">
                  Agent Logs Retention
                </div>
                <div className="text-xs text-text-muted mt-0.5">
                  Select how long agent execution logs are retained before auto-cleanup.
                </div>
              </div>
              <select
                value={retention}
                onChange={(e) => setRetention(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-border bg-bg text-sm font-bold text-text focus:outline-none focus:ring-1 focus:ring-violet-500 transition-colors"
              >
                <option value="7">7 Days</option>
                <option value="30">30 Days</option>
                <option value="365">1 Year</option>
                <option value="indefinite">Indefinitely</option>
              </select>
            </div>
          </Card>

          {/* Action Row */}
          <div className="flex justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="primary"
              onClick={handleSave}
              className="px-8 py-3.5 text-sm font-bold shadow-lg shadow-violet-600/20"
            >
              Save Settings
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
