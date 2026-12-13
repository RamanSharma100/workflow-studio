import { useEffect, useState, type ReactNode } from 'react';
import { FaMoon, FaSun } from 'react-icons/fa';
import { CONTACT_EMAIL } from '@/lib/constants';

interface AuthShellProps {
  title?: string;
  children: ReactNode;
  centered?: boolean;
}

const resolveActiveTheme = (): 'light' | 'dark' => {
  if (typeof window === 'undefined') return 'light';
  const saved = localStorage.getItem('theme') || 'system';
  if (saved === 'dark' || saved === 'light') return saved;
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
};

const AuthShell = ({ title, children, centered = false }: AuthShellProps) => {
  const [activeTheme, setActiveTheme] = useState<'light' | 'dark'>(
    resolveActiveTheme,
  );

  useEffect(() => {
    const attr = document.documentElement.getAttribute('data-theme');
    if (attr === 'dark' || attr === 'light') {
      setActiveTheme(attr);
    }
  }, []);

  const toggleTheme = () => {
    const next = activeTheme === 'dark' ? 'light' : 'dark';
    setActiveTheme(next);
    localStorage.setItem('theme', next);
    document.documentElement.setAttribute('data-theme', next);
  };

  return (
    <div className="relative flex flex-col items-center justify-center min-h-screen bg-bg text-text px-4 transition-colors">
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={`Switch to ${activeTheme === 'dark' ? 'light' : 'dark'} mode`}
        title={`Switch to ${activeTheme === 'dark' ? 'light' : 'dark'} mode`}
        className="absolute top-5 right-5 inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-border bg-card text-text-muted hover:text-text hover:bg-surface text-xs font-semibold transition-colors cursor-pointer">
        {activeTheme === 'dark' ? (
          <>
            <FaSun className="text-amber-400" />
            <span>Light</span>
          </>
        ) : (
          <>
            <FaMoon className="text-violet-600" />
            <span>Dark</span>
          </>
        )}
      </button>

      {title && <h1 className="text-2xl font-bold mb-6 text-text">{title}</h1>}

      <div
        className={`bg-card border border-border p-8 rounded-xl shadow-md w-full max-w-sm ${
          centered ? 'text-center' : ''
        }`}>
        {children}
      </div>

      <p className="mt-6 text-xs text-text-muted text-center">
        Need help?{' '}
        <a
          href={`mailto:${CONTACT_EMAIL}`}
          className="text-primary hover:underline font-medium">
          {CONTACT_EMAIL}
        </a>
      </p>
    </div>
  );
};

export default AuthShell;
