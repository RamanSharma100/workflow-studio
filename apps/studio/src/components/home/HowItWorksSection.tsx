import { FaMagic } from 'react-icons/fa';

export const HowItWorksSection = () => {
  return (
    <section id="how-it-works" className="relative z-10 py-16 sm:py-20 border-t border-white/[0.08] bg-[#07090e]/60">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-0.5 text-xs font-medium text-violet-300 mb-3">
            <FaMagic className="w-3 h-3" /> Easy 3-Step Setup
          </div>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-white">
            How Workflow Studio Works for You
          </h2>
          <p className="text-gray-400 mt-2 text-xs sm:text-sm md:text-base">
            Automate everyday tasks without needing any technical experience.
          </p>
        </div>

        <div className="grid gap-6 grid-cols-1 md:grid-cols-3 text-left">
          {/* Step 1 */}
          <div className="border border-white/[0.08] bg-[#0d1017]/90 p-6 rounded-2xl backdrop-blur-xl flex flex-col justify-between hover:border-violet-500/30 transition-colors">
            <div>
              <div className="w-10 h-10 rounded-xl bg-violet-500/10 border border-violet-500/25 flex items-center justify-center text-violet-400 mb-4 font-bold text-sm">
                1
              </div>
              <h3 className="text-base sm:text-lg font-bold text-white mb-2">Tell AI What You Need</h3>
              <p className="text-gray-400 text-xs sm:text-sm leading-relaxed">
                Type what you want done in plain words (e.g. &ldquo;Check item prices and send an alert&rdquo;) or click visual building blocks.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-white/[0.06] text-[11px] text-violet-300 font-medium">
              ✨ Powered by Simple AI
            </div>
          </div>

          {/* Step 2 */}
          <div className="border border-white/[0.08] bg-[#0d1017]/90 p-6 rounded-2xl backdrop-blur-xl flex flex-col justify-between hover:border-cyan-500/30 transition-colors">
            <div>
              <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/25 flex items-center justify-center text-cyan-400 mb-4 font-bold text-sm">
                2
              </div>
              <h3 className="text-base sm:text-lg font-bold text-white mb-2">Connects to Your Computer</h3>
              <p className="text-gray-400 text-xs sm:text-sm leading-relaxed">
                A tiny, feather-light app connects in 1 click. It works directly with your favorite websites, files, and desktop applications.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-white/[0.06] text-[11px] text-cyan-300 font-medium">
              ⚡ Fast, Safe & Uses Almost 0 Memory
            </div>
          </div>

          {/* Step 3 */}
          <div className="border border-white/[0.08] bg-[#0d1017]/90 p-6 rounded-2xl backdrop-blur-xl flex flex-col justify-between hover:border-emerald-500/30 transition-colors">
            <div>
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400 mb-4 font-bold text-sm">
                3
              </div>
              <h3 className="text-base sm:text-lg font-bold text-white mb-2">Watch Live or Sit Back</h3>
              <p className="text-gray-400 text-xs sm:text-sm leading-relaxed">
                Watch your computer complete tasks live on screen, take control anytime, or let it work silently in the background.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-white/[0.06] text-[11px] text-emerald-300 font-medium">
              👁️ Live Real-Time Screen View
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
