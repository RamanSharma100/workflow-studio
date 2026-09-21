import {
  FaShieldAlt,
  FaRobot,
  FaBolt,
  FaLock,
  FaDesktop,
  FaSync,
  FaComments,
} from 'react-icons/fa';

export const BenefitsSection = () => {
  return (
    <section id="benefits" className="relative z-10 py-16 sm:py-20 border-t border-white/[0.08]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-14">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-0.5 text-xs font-medium text-violet-300 mb-3">
            <FaShieldAlt className="w-3 h-3" /> Safe, Simple & Modern
          </div>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-white">
            Why People Love Workflow Studio
          </h2>
          <p className="text-gray-400 mt-2 text-xs sm:text-sm md:text-base">
            Designed to make automation simple and accessible for everyone.
          </p>
        </div>

        <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 text-left">
          <div className="p-5 sm:p-6 rounded-2xl border border-white/[0.08] bg-[#0d1017]/90">
            <div className="w-9 h-9 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-violet-400 mb-3">
              <FaRobot className="w-4 h-4" />
            </div>
            <h4 className="text-sm sm:text-base font-bold text-white mb-1.5">No Technical Experience Needed</h4>
            <p className="text-xs sm:text-sm text-gray-400 leading-relaxed">
              Just describe what you want in plain words or connect simple visual blocks. Anyone can create and run tasks in minutes.
            </p>
          </div>

          <div className="p-5 sm:p-6 rounded-2xl border border-white/[0.08] bg-[#0d1017]/90">
            <div className="w-9 h-9 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 mb-3">
              <FaBolt className="w-4 h-4" />
            </div>
            <h4 className="text-sm sm:text-base font-bold text-white mb-1.5">Fast & Feather-Light</h4>
            <p className="text-xs sm:text-sm text-gray-400 leading-relaxed">
              Built to run smoothly on your computer without slowing down your machine or draining your laptop battery.
            </p>
          </div>

          <div className="p-5 sm:p-6 rounded-2xl border border-white/[0.08] bg-[#0d1017]/90">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-3">
              <FaLock className="w-4 h-4" />
            </div>
            <h4 className="text-sm sm:text-base font-bold text-white mb-1.5">100% Private & Secure</h4>
            <p className="text-xs sm:text-sm text-gray-400 leading-relaxed">
              Your passwords, documents, and personal details stay safe on your own computer. Never shared with outside servers.
            </p>
          </div>

          <div className="p-5 sm:p-6 rounded-2xl border border-white/[0.08] bg-[#0d1017]/90">
            <div className="w-9 h-9 rounded-xl bg-fuchsia-500/10 border border-fuchsia-500/20 flex items-center justify-center text-fuchsia-400 mb-3">
              <FaDesktop className="w-4 h-4" />
            </div>
            <h4 className="text-sm sm:text-base font-bold text-white mb-1.5">Works on Windows, Mac & Linux</h4>
            <p className="text-xs sm:text-sm text-gray-400 leading-relaxed">
              One unified experience regardless of your operating system. Connect your devices together seamlessly.
            </p>
          </div>

          <div className="p-5 sm:p-6 rounded-2xl border border-white/[0.08] bg-[#0d1017]/90">
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 mb-3">
              <FaSync className="w-4 h-4" />
            </div>
            <h4 className="text-sm sm:text-base font-bold text-white mb-1.5">Smart Adapting AI</h4>
            <p className="text-xs sm:text-sm text-gray-400 leading-relaxed">
              If a website changes its layout or button text, the built-in AI automatically detects the update and adapts seamlessly.
            </p>
          </div>

          <div className="p-5 sm:p-6 rounded-2xl border border-white/[0.08] bg-[#0d1017]/90">
            <div className="w-9 h-9 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 mb-3">
              <FaComments className="w-4 h-4" />
            </div>
            <h4 className="text-sm sm:text-base font-bold text-white mb-1.5">Instant AI Chat Copilot</h4>
            <p className="text-xs sm:text-sm text-gray-400 leading-relaxed">
              Need to tweak a flow? Just ask our integrated AI Assistant in chat to add steps, fix mistakes, or send notifications.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
