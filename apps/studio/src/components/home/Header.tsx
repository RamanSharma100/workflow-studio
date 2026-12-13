import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaBolt, FaGithub, FaTimes, FaBars } from 'react-icons/fa';
import useAuth from '@/hooks/useAuth';
import { GITHUB_REPO_URL } from '@/lib/constants';
import { Button } from '@/shared/ui';

export const Header = () => {
  const { user, signOut } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.08] bg-[#07090e]/85 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Logo */}
        <a href="/" className="flex items-center gap-2.5 group flex-shrink-0">
          <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl bg-gradient-to-tr from-violet-600 via-indigo-600 to-cyan-500 p-0.5 shadow-md shadow-violet-500/20 group-hover:shadow-violet-500/40 transition-shadow">
            <div className="h-full w-full bg-[#0d1017] rounded-[10px] flex items-center justify-center">
              <FaBolt className="text-violet-400 text-xs sm:text-sm" />
            </div>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className="text-sm sm:text-base font-bold tracking-tight text-white">
              Workflow Studio
            </span>
            <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full bg-violet-500/15 text-violet-300 border border-violet-500/30">
              AI Computer Assistant
            </span>
          </div>
        </a>

        {/* Desktop Links */}
        {/* <nav className="hidden lg:flex items-center gap-6 text-xs font-medium text-gray-400">
          <a href="#how-it-works" className="hover:text-white transition-colors">
            How It Works
          </a>
          <a href="#demo" className="hover:text-white transition-colors">
            Live Demo
          </a>
          <a href="#use-cases" className="hover:text-white transition-colors">
            What Is It For?
          </a>
          <a href="#live-screen" className="hover:text-white transition-colors flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 animate-pulse" />
            Live Screen View
          </a>
          <a href="#benefits" className="hover:text-white transition-colors">
            Why Choose Us
          </a>
        </nav> */}

        {/* Right Action Buttons */}
        <div className="hidden sm:flex items-center gap-3">
          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-white/10 hover:border-white/20 bg-white/[0.03] text-xs font-medium text-gray-300 hover:text-white transition-all">
            <FaGithub className="text-sm" />
            <span>GitHub</span>
          </a>

          {user ? (
            <div className="flex items-center gap-3 pl-2 border-l border-white/10">
              <span className="text-xs text-gray-400 max-w-[120px] truncate hidden xl:inline">
                {user.email}
              </span>
              <Button
                href="/dashboard"
                variant="primary"
                className="!px-3.5 !py-1.5 !text-xs !font-semibold !rounded-lg !bg-violet-600 hover:!bg-violet-500 !shadow-md !shadow-violet-600/30">
                Open Studio
              </Button>
              <button
                onClick={signOut}
                className="text-xs text-gray-400 hover:text-red-400 transition-colors">
                Sign Out
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <a
                href="/login"
                className="text-xs font-medium text-gray-300 hover:text-white transition-colors px-2.5 py-1.5">
                Sign In
              </a>
              <Button
                href="/signup"
                variant="primary"
                className="!px-3.5 !py-1.5 !text-xs !font-semibold !rounded-lg !bg-gradient-to-r !from-violet-600 !to-indigo-600 hover:!from-violet-500 hover:!to-indigo-500 !shadow-md !shadow-violet-600/30">
                Try Free
              </Button>
            </div>
          )}
        </div>

        {/* Mobile Menu Toggle */}
        <div className="flex sm:hidden items-center gap-2">
          {user ? (
            <Button
              href="/dashboard"
              variant="primary"
              className="!px-3 !py-1.5 !text-xs !font-semibold !rounded-lg !bg-violet-600">
              Studio
            </Button>
          ) : (
            <Button
              href="/signup"
              variant="primary"
              className="!px-3 !py-1.5 !text-xs !font-semibold !rounded-lg !bg-violet-600">
              Try Free
            </Button>
          )}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="p-2 rounded-lg border border-white/10 bg-white/[0.04] text-gray-300 hover:text-white focus:outline-none"
            aria-label="Toggle Navigation Menu">
            {isMobileMenuOpen ? <FaTimes className="w-4 h-4" /> : <FaBars className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25 }}
            className="sm:hidden border-t border-white/[0.08] bg-[#090c13] px-4 py-4 space-y-3">
            <nav className="flex flex-col space-y-2 text-sm font-medium text-gray-300">
              <a
                href="#how-it-works"
                onClick={() => setIsMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-white/[0.05] transition-colors">
                How It Works
              </a>
              <a
                href="#demo"
                onClick={() => setIsMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-white/[0.05] transition-colors">
                Live Demo
              </a>
              <a
                href="#use-cases"
                onClick={() => setIsMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-white/[0.05] transition-colors">
                What Is It For?
              </a>
              <a
                href="#live-screen"
                onClick={() => setIsMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-white/[0.05] transition-colors flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-cyan-400" />
                Live Screen View
              </a>
              <a
                href="#benefits"
                onClick={() => setIsMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-white/[0.05] transition-colors">
                Why Choose Us
              </a>
            </nav>

            <div className="pt-3 border-t border-white/10 flex flex-col gap-2">
              {user ? (
                <button
                  onClick={() => {
                    signOut();
                    setIsMobileMenuOpen(false);
                  }}
                  className="text-left px-3 py-2 rounded-lg text-xs font-semibold text-red-400 hover:bg-red-500/10">
                  Sign Out ({user.email})
                </button>
              ) : (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <a
                    href="/login"
                    className="text-center py-2 rounded-lg text-xs font-semibold border border-white/10 text-gray-300">
                    Sign In
                  </a>
                  <a
                    href="/signup"
                    className="text-center py-2 rounded-lg text-xs font-semibold bg-violet-600 text-white">
                    Get Started
                  </a>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
