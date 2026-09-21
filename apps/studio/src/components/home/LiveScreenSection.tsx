import { FaTv, FaMousePointer, FaShieldAlt, FaDesktop } from 'react-icons/fa';
import { Button } from '@/shared/ui';

export const LiveScreenSection = () => {
  return (
    <section id="live-screen" className="relative z-10 py-16 sm:py-20 border-t border-white/[0.08] bg-[#07090e]/60">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 sm:gap-12 items-center text-left">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-0.5 text-xs font-medium text-cyan-300 mb-3">
              <FaTv className="w-3 h-3" /> Live Screen Observation
            </div>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-white mb-3 sm:mb-4">
              Watch Your Computer Work Live
            </h2>
            <p className="text-gray-400 text-xs sm:text-sm leading-relaxed mb-5 sm:mb-6">
              Just like a video call for your computer. See exactly what your automations are typing and clicking in real-time. Take manual control of the mouse and keyboard whenever you want.
            </p>

            <div className="space-y-2.5 sm:space-y-3 mb-6">
              <div className="flex items-start gap-3 p-3 rounded-xl border border-white/5 bg-[#0d1017]/80">
                <FaMousePointer className="text-cyan-400 text-sm mt-0.5 flex-shrink-0" />
                <div>
                  <div className="text-xs font-bold text-gray-200">Interactive Control</div>
                  <div className="text-[11px] text-gray-400">Click and type directly into the live view window anytime.</div>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-xl border border-white/5 bg-[#0d1017]/80">
                <FaShieldAlt className="text-emerald-400 text-sm mt-0.5 flex-shrink-0" />
                <div>
                  <div className="text-xs font-bold text-gray-200">Instant Unlock Button</div>
                  <div className="text-[11px] text-gray-400">Press <kbd className="px-1 py-0.5 bg-white/10 rounded text-[10px]">ESC</kbd> anytime to immediately release mouse control.</div>
                </div>
              </div>
            </div>

            <Button
              href="/dashboard/remote-control"
              variant="primary"
              className="!px-5 !py-2.5 !rounded-xl !text-xs !font-bold !bg-cyan-600 hover:!bg-cyan-500 !shadow-lg !shadow-cyan-600/30 flex items-center justify-center gap-2 w-full sm:w-auto">
              <FaTv className="w-3.5 h-3.5" />
              <span>Try Live Screen Control</span>
            </Button>
          </div>

          {/* Remote Desktop Preview */}
          <div className="rounded-2xl border border-white/10 bg-[#0d1017] p-3.5 sm:p-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5 mb-3 text-[11px] sm:text-xs font-sans text-gray-400">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-gray-200 font-bold">My Computer</span>
              </div>
              <div className="flex items-center gap-2 text-[10px] sm:text-[11px] text-cyan-400">
                <span>Ultra-Smooth View</span>
                <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 text-[9px] font-bold uppercase">Live</span>
              </div>
            </div>

            <div className="rounded-xl overflow-hidden border border-white/10 bg-[#06080d] h-[240px] sm:h-[280px] flex flex-col justify-between p-3.5 sm:p-4">
              <div className="text-[9px] sm:text-[10px] text-gray-500 flex justify-between">
                <span>Main Screen</span>
                <span>Secure Live Stream</span>
              </div>
              <div className="flex flex-col items-center justify-center my-auto">
                <FaDesktop className="text-cyan-400 text-2xl sm:text-3xl mb-2 opacity-80" />
                <div className="text-xs font-bold text-gray-300">Live Screen Stream Active</div>
                <div className="text-[10px] text-gray-500 mt-0.5">Running your automated tasks smoothly</div>
              </div>
              <div className="text-[9px] sm:text-[10px] text-gray-500 flex justify-between pt-2 border-t border-white/5">
                <span>Press ESC to release cursor</span>
                <span className="text-emerald-400 font-semibold">● Connected</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
