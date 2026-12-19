import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  FiMonitor,
  FiWifi,
  FiZap,
  FiMaximize2,
  FiMinimize2,
  FiPower,
  FiMousePointer,
  FiEye,
  FiCamera,
  FiCornerDownLeft,
  FiCommand,
  FiChevronLeft,
  FiRefreshCw,
  FiAlertTriangle,
  FiHelpCircle,
  FiX,
  FiCpu,
} from 'react-icons/fi';
import { useWebRTCControl } from '../hooks/useWebRTCControl';
import { API_FALLBACK_URL } from '@/lib/constants';

export const RemoteControlPage: React.FC = () => {
  const { agentId: paramAgentId } = useParams<{ agentId?: string }>();
  const navigate = useNavigate();

  // Try to find stored runner_id or default to param or common default
  const storedRunnerId = typeof window !== 'undefined' ? localStorage.getItem('last_runner_id') : null;
  const initialAgentId = paramAgentId || storedRunnerId || 'runner_38562';

  const [selectedAgentId, setSelectedAgentId] = useState<string>(initialAgentId);
  const [customAgentInput, setCustomAgentInput] = useState<string>('');
  // Default to View Only to avoid instantaneous recursive cursor feedback loop on local PC
  const [isInteractive, setIsInteractive] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [showLoopWarning, setShowLoopWarning] = useState<boolean>(true);
  const [showHelpModal, setShowHelpModal] = useState<boolean>(false);
  const [showControlConfirmModal, setShowControlConfirmModal] = useState<boolean>(false);
  const [clickIndicator, setClickIndicator] = useState<{ x: number; y: number; id: number } | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);

  const {
    connectionState,
    stats,
    stream,
    frameImage,
    dimensions,
    isSameMachine,
    error,
    videoRef,
    connect,
    disconnect,
    sendMouseEvent,
    sendKeyEvent,
    sendQuickAction,
  } = useWebRTCControl({
    agentId: selectedAgentId,
    isInteractive,
    apiUrl:
      (import.meta.env.VITE_APP_BACKEND_URL as string | undefined)?.trim() ||
      API_FALLBACK_URL,
  });

  const isLocalEnvironment = isSameMachine || (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'));

  const getNormalizedCoords = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!viewportRef.current) return { xPercent: 0, yPercent: 0, rawX: 0, rawY: 0 };
    const rect = viewportRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const xPercent = Math.min(Math.max((x / rect.width) * 100, 0), 100);
    const yPercent = Math.min(Math.max((y / rect.height) * 100, 0), 100);
    return { xPercent, yPercent, rawX: x, rawY: y };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isInteractive || connectionState !== 'connected') return;
    const { xPercent, yPercent } = getNormalizedCoords(e);
    sendMouseEvent('move', xPercent, yPercent);
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isInteractive || connectionState !== 'connected') return;
    const { xPercent, yPercent, rawX, rawY } = getNormalizedCoords(e);
    setClickIndicator({ x: rawX, y: rawY, id: Date.now() });
    sendMouseEvent('down', xPercent, yPercent, e.button);
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isInteractive || connectionState !== 'connected') return;
    const { xPercent, yPercent } = getNormalizedCoords(e);
    sendMouseEvent('up', xPercent, yPercent, e.button);
  };

  const handleContextMenu = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isInteractive && connectionState === 'connected') {
      e.preventDefault();
      const { xPercent, yPercent } = getNormalizedCoords(e);
      sendMouseEvent('click', xPercent, yPercent, 2);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!isInteractive || connectionState !== 'connected') return;
    const { xPercent, yPercent } = getNormalizedCoords(e as any);
    sendMouseEvent('wheel', xPercent, yPercent, 0, e.deltaY);
  };

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      // Escape emergency exit from interactive control
      if (isInteractive) {
        setIsInteractive(false);
      }
      return;
    }
    if (!isInteractive || connectionState !== 'connected') return;
    // Prevent default scrolling for navigation keys while actively controlling
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.key)) {
      e.preventDefault();
    }
    sendKeyEvent('keydown', e.key, e.code);
  }, [isInteractive, connectionState, sendKeyEvent]);

  const handleKeyUp = useCallback((e: KeyboardEvent) => {
    if (!isInteractive || connectionState !== 'connected') return;
    sendKeyEvent('keyup', e.key, e.code);
  }, [isInteractive, connectionState, sendKeyEvent]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [handleKeyDown, handleKeyUp]);

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch((err) => console.error(err));
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch((err) => console.error(err));
      setIsFullscreen(false);
    }
  };

  const handleInteractiveToggle = () => {
    if (!isInteractive) {
      // If user is enabling Direct OS Control on the local machine, show a warning modal
      if (isLocalEnvironment) {
        setShowControlConfirmModal(true);
      } else {
        setIsInteractive(true);
      }
    } else {
      setIsInteractive(false);
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative flex flex-col w-screen h-screen bg-[#07090E] text-slate-100 font-sans overflow-hidden select-none"
    >
      {/* Top Control Bar */}
      <header className="z-30 flex items-center justify-between px-6 py-3 bg-[#0E131F]/95 backdrop-blur-md border-b border-slate-800/80 shadow-2xl">
        <div className="flex items-center gap-4">
          <button
            onClick={() => {
              disconnect();
              navigate('/dashboard');
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/60 hover:bg-slate-700/80 text-slate-300 text-xs font-medium transition-all cursor-pointer"
          >
            <FiChevronLeft className="w-4 h-4" />
            Dashboard
          </button>

          <div className="h-5 w-[1px] bg-slate-800" />

          <div className="flex items-center gap-2">
            <FiMonitor className="w-5 h-5 text-cyan-400" />
            <span className="font-semibold text-sm tracking-wide text-slate-100">
              Live OS Remote Desktop
            </span>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={selectedAgentId}
              onChange={(e) => {
                const val = e.target.value;
                setSelectedAgentId(val);
                if (typeof window !== 'undefined') {
                  localStorage.setItem('last_runner_id', val);
                }
              }}
              className="px-3 py-1.5 rounded-lg bg-[#141B2D] border border-slate-700/70 text-cyan-300 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500/50 cursor-pointer"
            >
              <option value="runner_38562">Runner Agent (runner_38562)</option>
              <option value="runner_1">Runner 1 (Default)</option>
              <option value="runner_remote_pc">Remote Laptop / PC</option>
              <option value="runner_cloud_vm">Cloud VM Agent</option>
              {selectedAgentId && !['runner_38562', 'runner_1', 'runner_remote_pc', 'runner_cloud_vm'].includes(selectedAgentId) && (
                <option value={selectedAgentId}>{selectedAgentId}</option>
              )}
            </select>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (customAgentInput.trim()) {
                  setSelectedAgentId(customAgentInput.trim());
                  if (typeof window !== 'undefined') {
                    localStorage.setItem('last_runner_id', customAgentInput.trim());
                  }
                  setCustomAgentInput('');
                }
              }}
              className="flex items-center"
            >
              <input
                type="text"
                placeholder="Custom runner ID..."
                value={customAgentInput}
                onChange={(e) => setCustomAgentInput(e.target.value)}
                className="w-36 px-2.5 py-1 text-xs rounded-lg bg-slate-900/80 border border-slate-700 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
              />
            </form>

            <button
              onClick={() => setShowHelpModal(true)}
              title="How Remote Desktop Works"
              className="p-1.5 rounded-lg bg-slate-800/60 hover:bg-slate-750 text-slate-400 hover:text-cyan-300 transition-all cursor-pointer"
            >
              <FiHelpCircle className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Status Badges, Controls & Disconnect Action */}
        <div className="flex items-center gap-3">
          {/* Connection Status Badge */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900/80 border border-slate-800 text-xs font-medium">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                connectionState === 'connected'
                  ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)] animate-pulse'
                  : connectionState === 'connecting' || connectionState === 'signaling'
                  ? 'bg-amber-400 animate-ping'
                  : 'bg-rose-500'
              }`}
            />
            <span className="capitalize text-slate-300">
              {connectionState === 'connected' ? 'Connected (Live)' : connectionState}
            </span>
          </div>

          {/* Latency & FPS Stats */}
          {connectionState === 'connected' && (
            <div className="hidden md:flex items-center gap-3 px-3 py-1.5 rounded-lg bg-slate-900/60 border border-slate-800/80 text-xs text-slate-300 font-mono">
              <span className="flex items-center gap-1 text-emerald-400">
                <FiWifi className="w-3.5 h-3.5" />
                {stats.rtt} ms
              </span>
              <span className="text-slate-600">|</span>
              <span className="text-cyan-400">{stats.fps} FPS</span>
              <span className="text-slate-600">|</span>
              <span className="text-slate-400">{dimensions.width}×{dimensions.height}</span>
            </div>
          )}

          {/* Interactive Mode Toggle */}
          {connectionState === 'connected' && (
            <button
              onClick={handleInteractiveToggle}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                isInteractive
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/50 shadow-[0_0_12px_rgba(6,182,212,0.25)]'
                  : 'bg-slate-800/80 text-slate-300 border border-slate-700 hover:bg-slate-700'
              }`}
            >
              {isInteractive ? (
                <>
                  <FiMousePointer className="w-3.5 h-3.5 text-cyan-400" />
                  Direct OS Control (Active)
                </>
              ) : (
                <>
                  <FiEye className="w-3.5 h-3.5 text-slate-400" />
                  View Only Mode
                </>
              )}
            </button>
          )}

          {/* Quick OS Macros */}
          {connectionState === 'connected' && isInteractive && (
            <div className="hidden lg:flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-900/60 border border-slate-800">
              <button
                onClick={() => sendQuickAction('press_key', { key: 'Return' })}
                title="Send Enter Key"
                className="p-1.5 rounded hover:bg-slate-800 text-slate-300 transition-all cursor-pointer"
              >
                <FiCornerDownLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => sendQuickAction('press_key', { key: 'Meta' })}
                title="Press Windows / Super Key"
                className="p-1.5 rounded hover:bg-slate-800 text-slate-300 transition-all cursor-pointer"
              >
                <FiCommand className="w-4 h-4" />
              </button>
              <button
                onClick={() => sendQuickAction('capture_screenshot')}
                title="Take OS Desktop Screenshot"
                className="p-1.5 rounded hover:bg-slate-800 text-slate-300 transition-all cursor-pointer"
              >
                <FiCamera className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Stop / Disconnect Button */}
          {connectionState !== 'idle' ? (
            <button
              onClick={disconnect}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 text-xs font-semibold transition-all cursor-pointer"
              title="Stop Stream & Disconnect Session"
            >
              <FiPower className="w-3.5 h-3.5 text-rose-400" />
              Disconnect
            </button>
          ) : (
            <button
              onClick={connect}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold transition-all cursor-pointer shadow-[0_0_12px_rgba(6,182,212,0.3)]"
            >
              <FiMonitor className="w-3.5 h-3.5" />
              Connect
            </button>
          )}

          {/* Fullscreen Button */}
          <button
            onClick={toggleFullscreen}
            className="p-2 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-200 transition-all cursor-pointer"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <FiMinimize2 className="w-4 h-4" /> : <FiMaximize2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Same Machine Infinite Mirror Warning Banner */}
      {connectionState === 'connected' && showLoopWarning && (
        <div className="z-20 flex items-center justify-between px-6 py-2 bg-amber-500/10 border-b border-amber-500/30 text-amber-300 text-xs">
          <div className="flex items-center gap-2.5">
            <FiAlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0" />
            <span>
              <strong>Same Computer Mirror Effect:</strong> You are viewing the screen of the same PC running this browser window (creating an infinity loop). Remote Control is designed to control a <strong>different computer, VM, or secondary display</strong>.
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowHelpModal(true)}
              className="text-cyan-400 underline hover:text-cyan-300 font-semibold cursor-pointer"
            >
              How to control a remote computer?
            </button>
            <button
              onClick={() => setShowLoopWarning(false)}
              className="p-1 hover:bg-amber-500/20 rounded text-amber-400 transition-all cursor-pointer"
            >
              <FiX className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Viewport Container */}
      <main className="relative flex-1 flex items-center justify-center bg-[#05070B] overflow-hidden p-4">
        <div
          ref={viewportRef}
          onMouseMove={handleMouseMove}
          onMouseDown={handleMouseDown}
          onMouseUp={handleMouseUp}
          onContextMenu={handleContextMenu}
          onWheel={handleWheel}
          className={`relative max-w-full max-h-full aspect-video rounded-xl border border-slate-800/90 shadow-[0_0_50px_rgba(0,0,0,0.8)] overflow-hidden bg-black flex items-center justify-center ${
            isInteractive ? 'cursor-crosshair ring-2 ring-cyan-500/50' : 'cursor-default'
          }`}
        >
          {stream ? (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-contain pointer-events-none"
            />
          ) : frameImage ? (
            <img
              src={frameImage}
              alt="Live OS Remote Desktop"
              className="w-full h-full object-contain pointer-events-none select-none"
              draggable={false}
            />
          ) : (
            <div className="relative w-full h-full flex flex-col items-center justify-center bg-[#090D16] p-8 text-center">
              {/* Futuristic Glow Background */}
              <div className="absolute inset-0 bg-gradient-to-br from-cyan-900/10 via-transparent to-purple-900/10 pointer-events-none" />

              <div className="relative z-10 flex flex-col items-center max-w-md">
                <div className="w-16 h-16 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center mb-4 text-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.2)]">
                  {connectionState === 'connecting' || connectionState === 'signaling' ? (
                    <FiRefreshCw className="w-8 h-8 animate-spin text-cyan-400" />
                  ) : (
                    <FiZap className="w-8 h-8 animate-pulse text-cyan-400" />
                  )}
                </div>

                <h3 className="text-xl font-bold text-slate-100 mb-2">
                  {connectionState === 'idle'
                    ? 'Start Remote OS Control Session'
                    : connectionState === 'connecting' || connectionState === 'signaling'
                    ? 'Connecting Remote Desktop Session...'
                    : 'Pairing Remote Desktop'}
                </h3>
                <p className="text-xs text-slate-400 mb-6 leading-relaxed">
                  Establish an interactive ultra-low latency (<span className="text-emerald-400 font-mono font-semibold">&lt;50ms</span>) stream with target runner agent{' '}
                  <span className="text-cyan-400 font-mono font-semibold">{selectedAgentId}</span>.
                </p>

                {error && connectionState === 'error' && (
                  <div className="px-4 py-2 mb-4 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-mono">
                    {error}
                  </div>
                )}

                <div className="flex items-center gap-3">
                  {connectionState === 'idle' || connectionState === 'disconnected' || connectionState === 'error' ? (
                    <button
                      onClick={connect}
                      className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs shadow-[0_0_20px_rgba(6,182,212,0.4)] transition-all cursor-pointer transform hover:scale-105"
                    >
                      <FiMonitor className="w-4 h-4" />
                      Connect Remote Desktop
                    </button>
                  ) : (
                    <button
                      onClick={disconnect}
                      className="flex items-center gap-2 px-5 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 font-bold text-xs transition-all cursor-pointer"
                    >
                      <FiPower className="w-4 h-4" />
                      Cancel Connecting
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Click visual indicator */}
          {clickIndicator && isInteractive && (
            <div
              key={clickIndicator.id}
              style={{ left: clickIndicator.x, top: clickIndicator.y }}
              className="absolute pointer-events-none -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-full border-2 border-cyan-400 bg-cyan-400/30 animate-ping"
            />
          )}

          {/* Interactive Overlay Badge */}
          {connectionState === 'connected' && (
            <div className="absolute bottom-4 right-4 z-20 flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0E131F]/90 backdrop-blur border border-slate-700 text-[11px] font-mono text-slate-300 shadow-xl pointer-events-none">
              {isInteractive ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
                  <span className="text-cyan-300 font-semibold">Direct OS Control Active (Press ESC to release)</span>
                </>
              ) : (
                <>
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  <span>View Only Mode (Safe Stream)</span>
                </>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Control Warning Confirmation Modal */}
      {showControlConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md p-6 rounded-2xl bg-[#0F1422] border border-amber-500/40 shadow-2xl text-slate-100">
            <div className="flex items-center gap-3 mb-4 text-amber-400">
              <FiAlertTriangle className="w-6 h-6" />
              <h3 className="font-bold text-base">Same Computer Control Advisory</h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed mb-4">
              You are running Workflow Studio on the <strong>same machine</strong> as the target runner.
              Enabling <strong>Direct OS Control</strong> will forward your browser mouse movements to your physical desktop, which will move the cursor inside this browser window recursively.
            </p>
            <div className="p-3 mb-5 rounded-lg bg-slate-900/80 border border-slate-800 text-xs text-slate-400">
              💡 <strong>Best Practice:</strong> Keep <strong>View Only Mode</strong> active when viewing on the same PC, or run the runner on a separate laptop, PC, or VM to test full direct remote control.
            </div>
            <div className="flex items-center justify-end gap-3">
              <button
                onClick={() => {
                  setShowControlConfirmModal(false);
                  setIsInteractive(false);
                }}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-all cursor-pointer"
              >
                Stay in View Only
              </button>
              <button
                onClick={() => {
                  setShowControlConfirmModal(false);
                  setIsInteractive(true);
                }}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-all cursor-pointer"
              >
                Enable Direct Control Anyway
              </button>
            </div>
          </div>
        </div>
      )}

      {/* How To Control Remote Machine Modal */}
      {showHelpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg p-6 rounded-2xl bg-[#0F1422] border border-slate-800 shadow-2xl text-slate-100">
            <div className="flex items-center justify-between mb-4 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-cyan-400 font-bold text-base">
                <FiCpu className="w-5 h-5" />
                How Remote OS Desktop Works
              </div>
              <button
                onClick={() => setShowHelpModal(false)}
                className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-all cursor-pointer"
              >
                <FiX className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs text-slate-300 leading-relaxed">
              <p>
                Workflow Studio Remote Desktop connects your web studio to <strong>Workflow Runner</strong> agents running across your network, laptops, cloud VMs, or dedicated automation devices.
              </p>

              <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
                <h4 className="font-semibold text-cyan-300 mb-2">To Control Another Computer:</h4>
                <ol className="list-decimal list-inside space-y-1.5 text-slate-300">
                  <li>Install & run the runner on the remote computer/laptop.</li>
                  <li>
                    Run with your API URL pointing to this server IP:
                    <div className="mt-1 px-2.5 py-1.5 rounded bg-black/60 font-mono text-[11px] text-emerald-400 select-all">
                      cargo run -- --api-url=http://&lt;YOUR_PC_IP&gt;:4000
                    </div>
                  </li>
                  <li>Copy the registered runner ID (e.g. <code className="text-cyan-300">runner_92812</code>) into the agent selector above.</li>
                  <li>Click <strong>Connect</strong> to control that remote computer smoothly without any infinite mirror effect!</li>
                </ol>
              </div>

              <div className="p-3 rounded-lg bg-cyan-950/30 border border-cyan-500/20 text-cyan-300">
                ⚡ <strong>View Only Mode:</strong> When viewing your own local machine, View Only mode allows you to watch automated workflows run without mouse conflicts.
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                onClick={() => setShowHelpModal(false)}
                className="px-5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold transition-all cursor-pointer"
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RemoteControlPage;
