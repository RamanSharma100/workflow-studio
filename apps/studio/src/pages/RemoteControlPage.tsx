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
} from 'react-icons/fi';
import { useWebRTCControl } from '../hooks/useWebRTCControl';

export const RemoteControlPage: React.FC = () => {
  const { agentId: paramAgentId } = useParams<{ agentId?: string }>();
  const navigate = useNavigate();

  const [selectedAgentId, setSelectedAgentId] = useState<string>(paramAgentId || 'runner_38562');
  const [isInteractive, setIsInteractive] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);

  const {
    connectionState,
    stats,
    stream,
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
  });

  const getNormalizedCoords = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!viewportRef.current) return { xPercent: 0, yPercent: 0 };
    const rect = viewportRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const xPercent = Math.min(Math.max((x / rect.width) * 100, 0), 100);
    const yPercent = Math.min(Math.max((y / rect.height) * 100, 0), 100);
    return { xPercent, yPercent };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isInteractive) return;
    const { xPercent, yPercent } = getNormalizedCoords(e);
    sendMouseEvent('move', xPercent, yPercent);
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isInteractive) return;
    const { xPercent, yPercent } = getNormalizedCoords(e);
    sendMouseEvent('down', xPercent, yPercent, e.button);
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isInteractive) return;
    const { xPercent, yPercent } = getNormalizedCoords(e);
    sendMouseEvent('up', xPercent, yPercent, e.button);
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!isInteractive) return;
    const { xPercent, yPercent } = getNormalizedCoords(e as any);
    sendMouseEvent('wheel', xPercent, yPercent, 0, e.deltaY);
  };

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (!isInteractive) return;
    sendKeyEvent('keydown', e.key, e.code);
  }, [isInteractive, sendKeyEvent]);

  const handleKeyUp = useCallback((e: KeyboardEvent) => {
    if (!isInteractive) return;
    sendKeyEvent('keyup', e.key, e.code);
  }, [isInteractive, sendKeyEvent]);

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

  return (
    <div
      ref={containerRef}
      className="relative flex flex-col w-screen h-screen bg-[#07090E] text-slate-100 font-sans overflow-hidden select-none"
    >
      {/* Top Floating Glass Control Bar */}
      <header className="z-30 flex items-center justify-between px-6 py-3 bg-[#0E131F]/90 backdrop-blur-md border-b border-slate-800/80 shadow-2xl">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/60 hover:bg-slate-700/80 text-slate-300 text-xs font-medium transition-all"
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

          <div className="relative">
            <select
              value={selectedAgentId}
              onChange={(e) => setSelectedAgentId(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-[#141B2D] border border-slate-700/70 text-cyan-300 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500/50 cursor-pointer"
            >
              <option value="runner_38562">Runner Agent 1 (runner_38562)</option>
              <option value="runner_test_2">Runner Agent 2 (Host PC)</option>
              <option value="runner_cloud_vm">Cloud Automation VM</option>
            </select>
          </div>
        </div>

        {/* Status Badges & Quick OS Actions */}
        <div className="flex items-center gap-3">
          {/* Connection Status Badge */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900/80 border border-slate-800 text-xs font-medium">
            <span
              className={`w-2.5 h-2.5 rounded-full animate-pulse ${
                connectionState === 'connected'
                  ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]'
                  : connectionState === 'connecting' || connectionState === 'signaling'
                  ? 'bg-amber-400'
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
            </div>
          )}

          {/* Interactive Mode Toggle */}
          <button
            onClick={() => setIsInteractive(!isInteractive)}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              isInteractive
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-[0_0_12px_rgba(6,182,212,0.25)]'
                : 'bg-slate-800 text-slate-400 border border-slate-700'
            }`}
          >
            {isInteractive ? (
              <>
                <FiMousePointer className="w-3.5 h-3.5 text-cyan-400" />
                Direct OS Control
              </>
            ) : (
              <>
                <FiEye className="w-3.5 h-3.5 text-slate-400" />
                View Only
              </>
            )}
          </button>

          {/* Quick OS Macros */}
          <div className="hidden lg:flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-900/60 border border-slate-800">
            <button
              onClick={() => sendQuickAction('press_key', { key: 'Return' })}
              title="Send Enter Key"
              className="p-1.5 rounded hover:bg-slate-800 text-slate-300 transition-all"
            >
              <FiCornerDownLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => sendQuickAction('press_key', { key: 'Meta' })}
              title="Press Windows / Super Key"
              className="p-1.5 rounded hover:bg-slate-800 text-slate-300 transition-all"
            >
              <FiCommand className="w-4 h-4" />
            </button>
            <button
              onClick={() => sendQuickAction('capture_screenshot')}
              title="Take OS Desktop Screenshot"
              className="p-1.5 rounded hover:bg-slate-800 text-slate-300 transition-all"
            >
              <FiCamera className="w-4 h-4" />
            </button>
          </div>

          {/* Fullscreen Button */}
          <button
            onClick={toggleFullscreen}
            className="p-2 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-200 transition-all"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <FiMinimize2 className="w-4 h-4" /> : <FiMaximize2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Viewport Container */}
      <main className="relative flex-1 flex items-center justify-center bg-[#05070B] overflow-hidden p-4">
        <div
          ref={viewportRef}
          onMouseMove={handleMouseMove}
          onMouseDown={handleMouseDown}
          onMouseUp={handleMouseUp}
          onWheel={handleWheel}
          className={`relative max-w-full max-h-full aspect-video rounded-xl border border-slate-800/90 shadow-[0_0_50px_rgba(0,0,0,0.8)] overflow-hidden cursor-crosshair bg-black flex items-center justify-center ${
            isInteractive ? 'ring-1 ring-cyan-500/30' : ''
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
          ) : (
            <div className="relative w-full h-full flex flex-col items-center justify-center bg-[#090D16] p-8 text-center">
              {/* Futuristic Glow Background */}
              <div className="absolute inset-0 bg-gradient-to-br from-cyan-900/10 via-transparent to-purple-900/10 pointer-events-none" />

              <div className="relative z-10 flex flex-col items-center max-w-md">
                <div className="w-16 h-16 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center mb-4 text-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.2)]">
                  <FiZap className="w-8 h-8 animate-pulse" />
                </div>

                <h3 className="text-xl font-bold text-slate-100 mb-2">
                  {connectionState === 'idle'
                    ? 'Start Remote OS Control Session'
                    : connectionState === 'connecting' || connectionState === 'signaling'
                    ? 'Connecting WebRTC Session...'
                    : 'Pairing Remote Desktop'}
                </h3>
                <p className="text-xs text-slate-400 mb-6 leading-relaxed">
                  Establish an interactive ultra-low latency (<span className="text-emerald-400 font-mono font-semibold">&lt;50ms</span>) P2P WebRTC stream with target runner agent{' '}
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

          {/* Interactive Overlay Badge */}
          {isInteractive && connectionState === 'connected' && (
            <div className="absolute bottom-4 right-4 z-20 flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0E131F]/90 backdrop-blur border border-cyan-500/40 text-[11px] font-mono text-cyan-300 shadow-xl pointer-events-none">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
              Direct Operating System Control Active
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default RemoteControlPage;
