import { useState, useEffect } from 'react';
import useWorkflow from '@/hooks/useWorkflow';
import { normalizeScreenshotSrc } from '@/utils';
import { FaTv, FaChevronDown, FaChevronUp, FaExpand, FaTimes } from 'react-icons/fa';

const LiveView = () => {
  const {
    state: { screenshot },
  } = useWorkflow();
  const [isMinimized, setIsMinimized] = useState(true);
  const [isClosed, setIsClosed] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);

  // Draggable state
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  // Auto-expand when a live screenshot arrives
  useEffect(() => {
    if (screenshot) {
      setIsClosed(false);
      setIsMinimized(false);
    }
  }, [screenshot]);

  // Listen to toolbar toggle event
  useEffect(() => {
    const handleToggle = () => {
      setIsClosed((prev) => !prev);
      if (isClosed) setIsMinimized(false);
    };
    window.addEventListener('toggle-live-view', handleToggle);
    return () => window.removeEventListener('toggle-live-view', handleToggle);
  }, [isClosed]);

  // Initialize position in bottom-right corner
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setPosition({
        x: window.innerWidth - 320,
        y: window.innerHeight - (isMinimized ? 65 : 260),
      });
    }
  }, [isMinimized]);

  // Window mouse move listener for dragging
  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      const nextX = Math.max(10, Math.min(window.innerWidth - 300, e.clientX - dragStart.x));
      const nextY = Math.max(10, Math.min(window.innerHeight - (isMinimized ? 50 : 240), e.clientY - dragStart.y));
      setPosition({ x: nextX, y: nextY });
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, dragStart, isMinimized]);

  const handleMouseDown = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest('.drag-handle')) {
      setIsDragging(true);
      setDragStart({
        x: e.clientX - position.x,
        y: e.clientY - position.y,
      });
    }
  };

  if (isClosed) return null;

  return (
    <>
      <div
        style={{ left: `${position.x}px`, top: `${position.y}px` }}
        className="fixed z-[45] flex flex-col rounded-2xl border border-border bg-bg/95 backdrop-blur-xl shadow-2xl transition-shadow duration-300 overflow-hidden w-72 select-none active:shadow-violet-500/10 active:ring-1 active:ring-violet-500/30">
        {/* Header (Drag Handle) */}
        <div
          onMouseDown={handleMouseDown}
          className="drag-handle flex items-center justify-between px-3.5 py-2.5 bg-surface/80 border-b border-border cursor-move">
          <div className="flex items-center gap-2 min-w-0">
            <FaTv className="text-violet-400 w-3.5 h-3.5 flex-shrink-0" />
            <span className="text-[11px] font-bold text-text uppercase tracking-wider truncate">
              Live Screen View
            </span>
          </div>
          <div
            className="flex items-center gap-1 flex-shrink-0"
            onMouseDown={(e) => e.stopPropagation()}>
            {screenshot && !isMinimized && (
              <button
                onClick={() => setIsZoomed(true)}
                className="text-text-muted hover:text-violet-400 p-1 hover:bg-surface rounded-md transition-colors"
                title="Fullscreen Zoom">
                <FaExpand className="w-2.5 h-2.5" />
              </button>
            )}
            <button
              onClick={() => setIsMinimized(!isMinimized)}
              className="text-text-muted hover:text-text p-1 hover:bg-surface rounded-md transition-colors"
              title={isMinimized ? 'Expand' : 'Minimize'}>
              {isMinimized ? (
                <FaChevronUp className="w-2.5 h-2.5" />
              ) : (
                <FaChevronDown className="w-2.5 h-2.5" />
              )}
            </button>
            <button
              onClick={() => setIsClosed(true)}
              className="text-text-muted hover:text-red-400 p-1 hover:bg-surface rounded-md transition-colors"
              title="Close Panel">
              <FaTimes className="w-2.5 h-2.5" />
            </button>
          </div>
        </div>

        {/* Body */}
        {!isMinimized && (
          <div className="p-3 bg-surface/30 flex flex-col items-center justify-center min-h-[140px] max-h-[200px]">
            {screenshot ? (
              <div className="w-full h-full flex flex-col justify-center items-center gap-1.5 overflow-hidden">
                <img
                  src={normalizeScreenshotSrc(screenshot)}
                  alt="Live Screen"
                  className="max-w-full max-h-[130px] rounded-lg shadow-md object-contain border border-border cursor-pointer hover:opacity-95 transition-opacity"
                  onClick={() => setIsZoomed(true)}
                />
                <span className="text-[8px] text-text-muted font-bold uppercase tracking-wider animate-pulse">
                  Live View • Click to Zoom
                </span>
              </div>
            ) : (
              <div className="text-center py-3">
                <div className="w-8 h-8 rounded-full bg-violet-500/10 flex items-center justify-center mx-auto mb-1.5 text-violet-400">
                  <FaTv className="w-3.5 h-3.5 animate-pulse" />
                </div>
                <p className="text-[11px] font-bold text-text">No active stream</p>
                <p className="text-[9px] text-text-muted mt-0.5 max-w-[160px] mx-auto leading-relaxed">
                  Run the workflow to see live desktop & browser screenshots.
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* FULLSCREEN ZOOM MODAL */}
      {isZoomed && screenshot && (
        <div className="fixed inset-0 z-[110] flex flex-col items-center justify-center bg-black/90 backdrop-blur-md p-6 transition-all duration-300">
          <div className="absolute top-4 right-4 flex items-center gap-3">
            <button
              onClick={() => setIsZoomed(false)}
              className="flex items-center gap-2 px-4 py-2 rounded-full border border-white/20 bg-white/10 hover:bg-white/20 text-white font-bold text-xs uppercase tracking-wider transition-colors">
              <FaTimes className="w-3 h-3" />
              Exit Zoom
            </button>
          </div>
          <div className="relative max-w-full max-h-[85vh]">
            <img
              src={normalizeScreenshotSrc(screenshot)}
              alt="Fullscreen Screen"
              className="max-w-full max-h-[80vh] rounded-2xl shadow-2xl object-contain border border-white/10"
            />
          </div>
          <span className="text-[10px] text-gray-400 font-bold uppercase tracking-[0.2em] mt-4 animate-pulse">
            Live Screen (Fullscreen View)
          </span>
        </div>
      )}
    </>
  );
};

export default LiveView;
