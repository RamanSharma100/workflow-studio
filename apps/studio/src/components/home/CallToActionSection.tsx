import { FaEnvelope, FaGithub, FaRocket } from 'react-icons/fa';
import useAuth from '@/hooks/useAuth';
import {
  CONTACT_EMAIL,
  GITHUB_REPO_URL,
  WAITLIST_PUBLIC_URL,
} from '@/lib/constants';
import { Button } from '@/shared/ui';

export const CallToActionSection = () => {
  const { user } = useAuth();

  return (
    <>
      <section className="relative z-10 py-14 sm:py-20 border-t border-white/[0.08]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <div className="rounded-3xl border border-violet-500/30 bg-gradient-to-b from-violet-950/30 via-[#0d1017] to-[#07090e] p-7 sm:p-12 shadow-2xl shadow-violet-500/15">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-white mb-3 sm:mb-4">
              Start Saving Hours of Repetitive Work Today
            </h2>
            <p className="text-gray-400 max-w-xl mx-auto text-xs sm:text-sm leading-relaxed mb-6 sm:mb-8">
              Join people and creators who use Workflow Studio to automate web tasks, organize receipts, and run hands-free computer workflows.
            </p>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 sm:gap-3">
              <Button
                href={user ? '/dashboard' : '/signup'}
                variant="primary"
                className="!px-7 !py-3 !text-xs sm:!text-sm !font-bold !bg-gradient-to-r !from-violet-600 !to-indigo-600 hover:!from-violet-500 hover:!to-indigo-500 !shadow-lg !shadow-violet-600/30 !rounded-xl w-full sm:w-auto">
                Get Started Free
              </Button>
              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noreferrer"
                className="px-6 py-3 rounded-xl border border-white/10 hover:border-white/20 bg-white/[0.03] text-xs sm:text-sm font-semibold text-gray-300 transition-all flex items-center justify-center gap-2 w-full sm:w-auto">
                <FaGithub className="text-sm" /> View on GitHub
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="relative z-10 border-t border-white/[0.08] bg-[#05070a] py-6 sm:py-8 text-xs text-gray-400">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div className="flex items-center gap-2 font-medium text-gray-300">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span>Workflow Studio &mdash; AI Computer &amp; Browser Automation</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-5">
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="inline-flex items-center gap-1.5 text-gray-300 hover:text-white transition-colors">
              <FaEnvelope className="text-violet-400 text-xs" />
              <span>{CONTACT_EMAIL}</span>
            </a>
            <a
              href={WAITLIST_PUBLIC_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-gray-400 hover:text-white transition-colors">
              <FaRocket className="text-cyan-400 text-xs" />
              <span>Early Beta Waitlist</span>
            </a>
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-gray-400 hover:text-white transition-colors">
              <FaGithub className="text-xs" />
              <span>GitHub</span>
            </a>
          </div>

          <div className="text-gray-500">
            &copy; 2026 Workflow Studio. All rights reserved.
          </div>
        </div>
      </footer>
    </>
  );
};
