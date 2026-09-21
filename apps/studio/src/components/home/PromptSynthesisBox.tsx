import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaRobot, FaSync, FaMagic } from 'react-icons/fa';
import clsx from 'clsx';
import { PROMPT_SUGGESTIONS } from './constants';

interface PromptSynthesisBoxProps {
  onSynthesize: (prompt: string) => void;
  generationStep: 'idle' | 'analyzing' | 'building' | 'done';
  generationMessage: string;
}

export const PromptSynthesisBox = ({
  onSynthesize,
  generationStep,
  generationMessage,
}: PromptSynthesisBoxProps) => {
  const [customPrompt, setCustomPrompt] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customPrompt.trim()) return;
    onSynthesize(customPrompt);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.4 }}
      className="max-w-2xl mx-auto mb-10 sm:mb-14 px-4 sm:px-0">
      <form
        onSubmit={handleSubmit}
        className="flex flex-col sm:flex-row items-stretch sm:items-center bg-[#0d1017]/95 border border-violet-500/30 focus-within:border-violet-400 rounded-2xl p-2 shadow-2xl shadow-violet-500/10 gap-2 sm:gap-1 transition-all">
        <div className="flex items-center flex-1">
          <div className="pl-2 sm:pl-3 pr-2 text-violet-400 flex-shrink-0">
            <FaRobot className={clsx('w-4 h-4', generationStep !== 'idle' && 'animate-bounce')} />
          </div>
          <input
            type="text"
            value={customPrompt}
            onChange={(e) => setCustomPrompt(e.target.value)}
            placeholder="Ask AI: 'Track item price on Amazon and send me an alert'..."
            className="flex-1 bg-transparent text-xs sm:text-sm text-gray-100 placeholder-gray-500 focus:outline-none px-1.5 py-1.5 sm:py-0 w-full"
          />
        </div>
        <button
          type="submit"
          disabled={generationStep !== 'idle'}
          className="bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-semibold text-xs px-5 py-2.5 rounded-xl transition-all flex items-center justify-center gap-2 flex-shrink-0 shadow-md shadow-violet-600/30 disabled:opacity-50">
          {generationStep !== 'idle' ? (
            <>
              <FaSync className="animate-spin w-3 h-3" />
              <span>Building...</span>
            </>
          ) : (
            <>
              <FaMagic className="w-3 h-3" />
              <span>Build My Flow</span>
            </>
          )}
        </button>
      </form>

      {/* Real-time Synthesis Progress Status Pill */}
      <AnimatePresence>
        {generationStep !== 'idle' && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="mt-2.5 px-4 py-2 rounded-xl bg-violet-950/60 border border-violet-500/40 text-xs font-medium text-violet-200 flex items-center justify-center gap-2 shadow-lg backdrop-blur-md">
            <FaSync className="animate-spin text-violet-400 w-3 h-3 flex-shrink-0" />
            <span className="truncate">{generationMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Interactive Preset Chips */}
      <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
        <span className="text-[11px] text-gray-500 font-medium mr-1 hidden sm:inline">Try these examples:</span>
        {PROMPT_SUGGESTIONS.map((item, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => {
              setCustomPrompt(item.prompt);
              onSynthesize(item.prompt);
            }}
            className="text-[11px] px-2.5 py-1 rounded-lg border border-white/[0.08] bg-white/[0.02] hover:bg-violet-600/15 hover:border-violet-500/30 text-gray-400 hover:text-violet-200 transition-all cursor-pointer">
            {item.label}
          </button>
        ))}
      </div>
    </motion.div>
  );
};
