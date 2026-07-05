import { useState, useEffect } from 'react';
import useWorkflow from '@/hooks/useWorkflow';
import { FaTv, FaChevronDown, FaChevronUp, FaExpand, FaTimes } from 'react-icons/fa';

const LiveView = () => {
  const { state: { screenshot } } = useWorkflow();
  const [isMinimized, setIsMinimized] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);

  // Draggable state
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  // Initialize position in bottom-right corner
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setPosition({
        x: window.innerWidth - 340,
        y: window.innerHeight - (isMinimized ? 80 : 280),
      });
    }
  }, [isMinimized]);

  // Window mouse move listener for dragging
  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      // Prevent going out of screen bounds
      const nextX = Math.max(10, Math.min(window.innerWidth - 330, e.clientX - dragStart.x));
      const nextY = Math.max(10, Math.min(window.innerHeight - (isMinimized ? 60 : 250), e.clientY - dragStart.y));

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
    // Only allow drag starting from the header
    const target = e.target as HTMLElement;
    if (target.closest('.drag-handle')) {
      setIsDragging(true);
      setDragStart({
        x: e.clientX - position.x,
        y: e.clientY - position.y,
      });
    }
  };

  return (
    <>
      <div
        style={{ left: `${position.x}px`, top: `${position.y}px` }}
        className="fixed z-[45] flex flex-col rounded-2xl border border-gray-200 dark:border-white/10 bg-white/95 dark:bg-gray-900/95 backdrop-blur-xl shadow-2xl transition-shadow duration-300 overflow-hidden w-80 select-none active:shadow-violet-500/10 active:ring-1 active:ring-violet-500/30"
      >
        {/* Header (Drag Handle) */}
        <div
          onMouseDown={handleMouseDown}
          className="drag-handle flex items-center justify-between px-4 py-3 bg-gray-50/50 dark:bg-gray-950/20 border-b border-gray-100 dark:border-gray-800/80 cursor-move"
        >
          <div className="flex items-center gap-2">
            <FaTv className="text-violet-500 w-3.5 h-3.5" />
            <span className="text-xs font-black text-gray-800 dark:text-gray-200 uppercase tracking-wider">
              Live Operating System Stream
            </span>
          </div>
          <div className="flex items-center gap-2" onMouseDown={(e) => e.stopPropagation()}>
            {screenshot && !isMinimized && (
              <button
                onClick={() => setIsZoomed(true)}
                className="text-gray-400 hover:text-violet-500 p-1 hover:bg-gray-100 dark:hover:bg-white/5 rounded-md transition-colors"
                title="Fullscreen Zoom"
              >
                <FaExpand className="w-3 h-3" />
              </button>
            )}
            <button
              onClick={() => setIsMinimized(!isMinimized)}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1 hover:bg-gray-100 dark:hover:bg-white/5 rounded-md transition-colors"
            >
              {isMinimized ? <FaChevronUp className="w-3 h-3" /> : <FaChevronDown className="w-3 h-3" />}
            </button>
          </div>
        </div>

        {/* Body */}
        {!isMinimized && (
          <div className="p-3 bg-white dark:bg-gray-900/50 flex flex-col items-center justify-center min-h-[160px] max-h-[220px]">
            {screenshot ? (
              <div className="w-full h-full flex flex-col justify-center items-center gap-1.5 overflow-hidden">
                <img
                  src={`data:image/png;base64,${screenshot}`}
                  alt="Live Screen"
                  className="max-w-full max-h-[150px] rounded-lg shadow-md object-contain border border-gray-200 dark:border-gray-800 cursor-pointer hover:opacity-95 transition-opacity"
                  onClick={() => setIsZoomed(true)}
                />
                <span className="text-[9px] text-gray-400 dark:text-gray-500 font-bold uppercase tracking-[0.1em] animate-pulse">
                  Live View Active • Click to Zoom
                </span>
              </div>
            ) : (
              <div className="text-center py-4">
                <div className="w-10 h-10 rounded-full bg-violet-100 dark:bg-violet-900/20 flex items-center justify-center mx-auto mb-2 text-violet-500">
                  <FaTv className="w-4 h-4 animate-pulse" />
                </div>
                <p className="text-[11px] font-bold text-gray-600 dark:text-gray-300">
                  No active stream
                </p>
                <p className="text-[9px] text-gray-400 dark:text-gray-500 mt-0.5 max-w-[180px] mx-auto leading-relaxed">
                  Run the workflow to see live browser screenshots.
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
              className="flex items-center gap-2 px-4 py-2 rounded-full border border-white/20 bg-white/10 hover:bg-white/20 text-white font-bold text-xs uppercase tracking-wider transition-colors"
            >
              <FaTimes className="w-3 h-3" />
              Exit Zoom
            </button>
          </div>
          <div className="relative max-w-full max-h-[85vh]">
            <img
              src={`data:image/png;base64,${screenshot}`}
              alt="Fullscreen Screen"
              className="max-w-full max-h-[80vh] rounded-2xl shadow-2xl object-contain border border-white/10"
            />
          </div>
          <span className="text-[10px] text-gray-400 font-bold uppercase tracking-[0.2em] mt-4 animate-pulse">
            Live View (Fullscreen Mode)
          </span>
        </div>
      )}
    </>
  );
};

export default LiveView;
