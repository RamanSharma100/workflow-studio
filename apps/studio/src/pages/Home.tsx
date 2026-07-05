import { useState } from 'react';
import useAuth from '@/hooks/useAuth';
import { Button } from '@/shared/ui';
import { FaPlay, FaServer, FaCogs, FaTv, FaLock, FaShieldAlt, FaSpinner, FaCheckCircle, FaExpand } from 'react-icons/fa';
import clsx from 'clsx';

const HomePage = () => {
  const { user, signOut } = useAuth();
  const [simStage, setSimStage] = useState<'idle' | 'start' | 'branch' | 'stream' | 'done'>('idle');

  const startSimulation = () => {
    if (simStage !== 'idle') return;
    setSimStage('start');
    setTimeout(() => {
      setSimStage('branch');
      setTimeout(() => {
        setSimStage('stream');
        setTimeout(() => {
          setSimStage('done');
          setTimeout(() => {
            setSimStage('idle');
          }, 3000);
        }, 3000);
      }, 2500);
    }, 1500);
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white font-sans overflow-x-hidden selection:bg-violet-500/30 selection:text-violet-300">
      {/* Decorative Blur Backgrounds */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-violet-600/10 rounded-full blur-[120px] pointer-events-none -translate-y-1/2"></div>
      <div className="absolute top-1/3 right-1/4 w-[600px] h-[600px] bg-blue-600/10 rounded-full blur-[140px] pointer-events-none"></div>

      {/* Navigation Header */}
      <header className="relative border-b border-white/5 bg-gray-950/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-violet-600 to-blue-500 flex items-center justify-center shadow-lg shadow-violet-500/20">
              <FaCogs className="text-white text-sm animate-pulse" />
            </div>
            <span className="text-lg font-black tracking-wider uppercase bg-gradient-to-r from-white to-gray-300 bg-clip-text text-transparent">
              Workflow Studio
            </span>
          </div>

          <div className="flex items-center gap-4">
            {user ? (
              <div className="flex items-center gap-4">
                <span className="text-xs text-gray-400 font-medium hidden md:inline">
                  Signed in as <span className="text-gray-200 font-bold">{user.email}</span>
                </span>
                <Button href="/dashboard" variant="primary" className="shadow-lg shadow-violet-600/25">
                  Go to Dashboard
                </Button>
                <button
                  onClick={signOut}
                  className="text-xs font-bold uppercase tracking-wider text-red-400 hover:text-red-300 transition-colors"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <a href="/login" className="text-sm font-bold hover:text-violet-400 transition-colors px-4 py-2">
                  Sign In
                </a>
                <Button href="/signup" variant="primary" className="shadow-lg shadow-violet-600/25">
                  Get Started Free
                </Button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative max-w-7xl mx-auto px-6 pt-24 pb-20 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/5 px-4 py-2 text-xs font-bold uppercase tracking-wider text-violet-400 mb-8 backdrop-blur-sm animate-fade-in">
          <span className="flex h-2 w-2 rounded-full bg-violet-400 animate-ping"></span>
          Revolutionary Parallel Workflow Automation
        </div>
        <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight max-w-5xl mx-auto leading-[1.1] mb-6">
          Automate operating systems and browsers{' '}
          <span className="bg-gradient-to-r from-violet-400 via-blue-400 to-teal-400 bg-clip-text text-transparent">
            in parallel.
          </span>
        </h1>
        <p className="text-gray-400 text-lg md:text-xl max-w-3xl mx-auto leading-relaxed mb-12">
          Design workflows using our interactive drag-and-drop studio, connect local runner devices, and distribute complex automation branches in parallel across Windows and Linux.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-20">
          <Button href={user ? "/dashboard" : "/signup"} variant="primary" className="px-8 py-4 text-base font-bold shadow-xl shadow-violet-600/30 w-full sm:w-auto">
            Create Your First Workflow
          </Button>
          <a
            href="https://github.com/RamanSharma100/workflow-studio"
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center gap-2 border border-white/10 hover:bg-white/5 transition-colors rounded-2xl px-8 py-3.5 text-sm font-bold w-full sm:w-auto"
          >
            <FaServer className="text-gray-400" />
            Learn about Runner Daemon
          </a>
        </div>

        {/* Studio Canvas Preview Mockup */}
        <div className="relative rounded-3xl border border-white/10 bg-gray-900/60 p-4 shadow-2xl shadow-violet-500/5 backdrop-blur-sm max-w-5xl mx-auto overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/5 pb-3 mb-4">
            <div className="flex gap-2">
              <span className="h-3 w-3 rounded-full bg-red-500/60"></span>
              <span className="h-3 w-3 rounded-full bg-yellow-500/60"></span>
              <span className="h-3 w-3 rounded-full bg-green-500/60"></span>
            </div>
            <div className="text-xs text-gray-500 font-mono">workflow-studio-canvas</div>
            <div className="w-8"></div>
          </div>
          <div className="bg-gray-950/80 rounded-2xl border border-white/5 overflow-hidden h-[450px] flex items-center justify-center relative group">
            {/* Visual Workflow Canvas Placeholder Art */}
            <div className="absolute inset-0 bg-[radial-gradient(#ffffff0a_1px,transparent_1px)] [background-size:24px_24px] pointer-events-none"></div>
            
            <div className="relative flex flex-col gap-6 items-center">
              {/* Start Node */}
              <div className={clsx(
                "flex items-center gap-3 bg-gray-900 border px-5 py-3.5 rounded-2xl shadow-lg transition-all duration-500",
                simStage === 'start' ? 'border-green-500 bg-green-950/20 shadow-green-500/20 scale-105' :
                simStage !== 'idle' ? 'border-green-500/40 opacity-80' : 'border-white/10'
              )}>
                {simStage === 'start' ? (
                  <FaSpinner className="animate-spin text-green-400" />
                ) : simStage !== 'idle' ? (
                  <FaCheckCircle className="text-green-400" />
                ) : (
                  <FaPlay className="text-green-500" />
                )}
                <div className="text-left">
                  <div className="text-xs font-bold uppercase text-gray-500 tracking-wider">Start Node</div>
                  <div className="text-sm font-semibold text-gray-200">Terminal Trigger</div>
                </div>
              </div>
              
              <div className="h-10 w-0.5 bg-gradient-to-b from-violet-500 to-blue-500"></div>
              
              {/* Parallel Brancher */}
              <div className={clsx(
                "flex items-center gap-3 bg-gray-900 border px-5 py-3.5 rounded-2xl shadow-lg transition-all duration-500",
                simStage === 'branch' ? 'border-violet-500 bg-violet-950/30 shadow-violet-500/20 scale-105' :
                ['stream', 'done'].includes(simStage) ? 'border-green-500/40 opacity-80' : 'border-white/10'
              )}>
                {simStage === 'branch' ? (
                  <FaSpinner className="animate-spin text-violet-400" />
                ) : ['stream', 'done'].includes(simStage) ? (
                  <FaCheckCircle className="text-green-400" />
                ) : (
                  <FaServer className="text-violet-400" />
                )}
                <div className="text-left">
                  <div className="text-xs font-bold uppercase text-violet-400 tracking-wider">Parallel brancher</div>
                  <div className="text-sm font-semibold text-gray-200">Dispatch: Chrome Windows & Linux</div>
                </div>
              </div>
              
              <div className="h-10 w-0.5 bg-gradient-to-b from-blue-500 to-teal-500"></div>
              
              {/* Live Stream Node */}
              <div className={clsx(
                "flex items-center gap-3 bg-gray-900 border px-5 py-3.5 rounded-2xl shadow-lg transition-all duration-500",
                simStage === 'stream' ? 'border-teal-500 bg-teal-950/20 shadow-teal-500/20 scale-105' :
                simStage === 'done' ? 'border-green-500 bg-green-950/10' : 'border-white/10'
              )}>
                {simStage === 'stream' ? (
                  <FaSpinner className="animate-spin text-teal-400" />
                ) : simStage === 'done' ? (
                  <FaCheckCircle className="text-green-400" />
                ) : (
                  <FaTv className="text-green-400" />
                )}
                <div className="text-left">
                  <div className="text-xs font-bold uppercase text-teal-400 tracking-wider">Live Stream Webdriver</div>
                  <div className="text-sm font-semibold text-gray-200">Navigate: google.com</div>
                </div>
              </div>
            </div>

            {/* Simulated Live Stream PIP Overlay */}
            {simStage === 'stream' && (
              <div className="absolute bottom-6 right-6 w-64 h-48 rounded-2xl border border-white/15 bg-gray-900 shadow-2xl p-2.5 animate-bounce flex flex-col justify-between select-none">
                <div className="flex items-center justify-between border-b border-white/5 pb-1.5">
                  <div className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-red-500"></span>
                    <span className="h-1.5 w-1.5 rounded-full bg-yellow-500"></span>
                    <span className="h-1.5 w-1.5 rounded-full bg-green-500"></span>
                    <span className="text-[9px] text-gray-400 font-mono">live_stream_capture</span>
                  </div>
                  <FaExpand className="w-2.5 h-2.5 text-gray-500" />
                </div>
                <div className="flex-1 bg-white rounded-lg flex flex-col items-center justify-center p-4 mt-2">
                  <div className="text-blue-600 font-black text-lg tracking-tight mb-1">G<span className="text-red-500">o</span><span className="text-yellow-500">o</span>g<span className="text-green-600">l</span>e</div>
                  <div className="w-full bg-gray-100 border border-gray-200 h-5 rounded-full flex items-center px-3 justify-between">
                    <span className="text-[8px] text-gray-400">Search google.com...</span>
                  </div>
                </div>
              </div>
            )}

            {/* Glowing Hover Play Trigger */}
            <div 
              onClick={startSimulation}
              className={clsx(
                "absolute inset-0 bg-violet-600/5 transition-opacity duration-500 flex items-center justify-center cursor-pointer",
                simStage === 'idle' ? 'opacity-0 group-hover:opacity-100' : 'opacity-0 pointer-events-none'
              )}
            >
              <div className="bg-violet-600 hover:bg-violet-500 text-white font-bold px-6 py-3 rounded-full flex items-center gap-2 shadow-xl shadow-violet-600/40 transform scale-95 hover:scale-100 transition-all">
                <FaPlay /> Run Simulation
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Features Grid */}
      <section className="border-t border-white/5 bg-gray-950/40 py-24 relative">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight">Built for modern orchestration.</h2>
            <p className="text-gray-400 mt-4 leading-relaxed">
              Orchestrate browser sessions, filesystem actions, OS integrations, and utility scripts in a single platform.
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {/* Feature 1 */}
            <div className="border border-white/5 bg-gray-900/30 p-8 rounded-3xl backdrop-blur-sm transition-all hover:border-violet-500/20 hover:-translate-y-1">
              <div className="h-12 w-12 bg-violet-500/10 rounded-2xl flex items-center justify-center text-violet-400 mb-6 border border-violet-500/20">
                <FaCogs />
              </div>
              <h3 className="text-xl font-bold mb-3 text-gray-100">Visual Workflow Studio</h3>
              <p className="text-gray-400 text-sm leading-relaxed">
                Build automations visually on an infinite canvas with support for sequential delays, browser actions, and logic branch flow control.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="border border-white/5 bg-gray-900/30 p-8 rounded-3xl backdrop-blur-sm transition-all hover:border-blue-500/20 hover:-translate-y-1">
              <div className="h-12 w-12 bg-blue-500/10 rounded-2xl flex items-center justify-center text-blue-400 mb-6 border border-blue-500/20">
                <FaServer />
              </div>
              <h3 className="text-xl font-bold mb-3 text-gray-100">Runner-First Parallel Pool</h3>
              <p className="text-gray-400 text-sm leading-relaxed">
                Connect background runner daemons on your local machines and assign tasks to multiple execution agents simultaneously in parallel.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="border border-white/5 bg-gray-900/30 p-8 rounded-3xl backdrop-blur-sm transition-all hover:border-teal-500/20 hover:-translate-y-1">
              <div className="h-12 w-12 bg-teal-500/10 rounded-2xl flex items-center justify-center text-teal-400 mb-6 border border-teal-500/20">
                <FaTv />
              </div>
              <h3 className="text-xl font-bold mb-3 text-gray-100">Live Browser Stream</h3>
              <p className="text-gray-400 text-sm leading-relaxed">
                Monitor active WebDriver window captures inside the studio interface via a draggable, zoomable PIP browser capture player.
              </p>
            </div>

            {/* Feature 4 */}
            <div className="border border-white/5 bg-gray-900/30 p-8 rounded-3xl backdrop-blur-sm transition-all hover:border-yellow-500/20 hover:-translate-y-1">
              <div className="h-12 w-12 bg-yellow-500/10 rounded-2xl flex items-center justify-center text-yellow-400 mb-6 border border-yellow-500/20">
                <FaLock />
              </div>
              <h3 className="text-xl font-bold mb-3 text-gray-100">Secure Database Storage</h3>
              <p className="text-gray-400 text-sm leading-relaxed">
                Never save runner tokens or workflow configurations inside localstorage. Everything is persisted securely in Supabase / PostgreSQL.
              </p>
            </div>

            {/* Feature 5 */}
            <div className="border border-white/5 bg-gray-900/30 p-8 rounded-3xl backdrop-blur-sm transition-all hover:border-green-500/20 hover:-translate-y-1">
              <div className="h-12 w-12 bg-green-500/10 rounded-2xl flex items-center justify-center text-green-400 mb-6 border border-green-500/20">
                <FaShieldAlt />
              </div>
              <h3 className="text-xl font-bold mb-3 text-gray-100">Audit Logs & Telemetry</h3>
              <p className="text-gray-400 text-sm leading-relaxed">
                Track runner heartbeat status, increment workflow execution runs automatically, and store full step execution logs in database table history.
              </p>
            </div>

            {/* Feature 6 */}
            <div className="border border-white/5 bg-gray-900/30 p-8 rounded-3xl backdrop-blur-sm transition-all hover:border-purple-500/20 hover:-translate-y-1">
              <div className="h-12 w-12 bg-purple-500/10 rounded-2xl flex items-center justify-center text-purple-400 mb-6 border border-purple-500/20">
                <FaPlay />
              </div>
              <h3 className="text-xl font-bold mb-3 text-gray-100">Cross-Platform Daemon</h3>
              <p className="text-gray-400 text-sm leading-relaxed">
                Run the ultra-lightweight Rust automation runner binaries seamlessly across Windows OS profiles and Linux shells.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer Call to Action */}
      <footer className="border-t border-white/5 bg-gray-950 py-16 text-center">
        <div className="max-w-7xl mx-auto px-6">
          <h2 className="text-3xl font-extrabold mb-4">Start designing your flows today.</h2>
          <p className="text-gray-400 mb-8 max-w-xl mx-auto text-sm leading-relaxed">
            Create workflows, monitor local execution devices, and fan out automation agents. No credit card required.
          </p>
          <Button href={user ? "/dashboard" : "/signup"} variant="primary" className="px-8 py-3.5 text-sm font-bold shadow-lg shadow-violet-600/20">
            Get Started Free
          </Button>
          <div className="text-xs text-gray-500 mt-12 font-mono">
            &copy; 2026 Workflow Studio Inc. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
};

export default HomePage;
