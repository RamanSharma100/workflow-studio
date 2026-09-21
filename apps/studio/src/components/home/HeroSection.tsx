import { motion } from 'framer-motion';
import { FaArrowRight, FaTv, FaPlay } from 'react-icons/fa';
import useAuth from '@/hooks/useAuth';
import { Button } from '@/shared/ui';

export const HeroSection = () => {
  const { user } = useAuth();

  return (
    <section className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 pt-10 sm:pt-16 pb-6 text-center">
      {/* Release Pill */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-3.5 py-1 text-xs font-medium text-violet-300 mb-5 sm:mb-6 backdrop-blur-md">
        <span className="flex h-2 w-2 rounded-full bg-cyan-400 animate-ping flex-shrink-0" />
        <span>✨ Automate your daily computer tasks — 100% free & easy</span>
      </motion.div>

      {/* Main Headline */}
      <motion.h1
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight max-w-4xl mx-auto leading-[1.15] mb-4 sm:mb-6">
        Turn Everyday Repetitive Tasks{' '}
        <span className="bg-gradient-to-r from-violet-400 via-indigo-300 to-cyan-400 bg-clip-text text-transparent">
          into 1-Click AI Magic.
        </span>
      </motion.h1>

      {/* Subtitle */}
      <motion.p
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="text-gray-400 text-sm sm:text-base md:text-lg max-w-2xl mx-auto leading-relaxed mb-6 sm:mb-8">
        Tell AI what you want done in plain English. Workflow Studio builds visual flows that browse websites, track prices, download invoices, fill forms, and operate desktop apps for you.
      </motion.p>

      {/* Action Buttons */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
        className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 sm:gap-3 mb-8 sm:mb-10">
        <Button
          href={user ? '/dashboard' : '/signup'}
          variant="primary"
          className="!px-6 !py-3 !text-xs sm:!text-sm !font-bold !bg-gradient-to-r !from-violet-600 !to-indigo-600 hover:!from-violet-500 hover:!to-indigo-500 !shadow-xl !shadow-violet-600/30 !rounded-xl flex items-center justify-center gap-2 w-full sm:w-auto">
          <span>Start Automating Free</span>
          <FaArrowRight className="w-3 h-3" />
        </Button>

        <Button
          href="/dashboard/remote-control"
          className="!px-6 !py-3 !text-xs sm:!text-sm !font-semibold !bg-cyan-500/10 hover:!bg-cyan-500/20 !border !border-cyan-500/30 !text-cyan-300 !rounded-xl flex items-center justify-center gap-2 w-full sm:w-auto">
          <FaTv className="w-3.5 h-3.5 text-cyan-400" />
          <span>Watch Live Screen Demo</span>
        </Button>

        <a
          href="#how-it-works"
          className="px-5 py-3 rounded-xl border border-white/10 hover:border-white/20 bg-white/[0.03] hover:bg-white/[0.06] text-xs sm:text-sm font-semibold text-gray-300 transition-all flex items-center justify-center gap-2 w-full sm:w-auto">
          <FaPlay className="w-2.5 h-2.5 text-violet-400" />
          <span>How It Works</span>
        </a>
      </motion.div>
    </section>
  );
};
