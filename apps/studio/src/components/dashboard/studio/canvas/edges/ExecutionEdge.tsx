import { memo } from 'react';
import {
  BaseEdge,
  EdgeLabelRenderer,
  getSmoothStepPath,
  type EdgeProps,
} from '@xyflow/react';
import clsx from 'clsx';
import { motion } from 'framer-motion';
import { FaTimes } from 'react-icons/fa';

export const ExecutionEdge = memo(
  ({
    id,
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    style = {},
    markerEnd,
    label,
    selected,
    data,
  }: EdgeProps) => {
    const [edgePath, labelX, labelY] = getSmoothStepPath({
      sourceX,
      sourceY,
      sourcePosition,
      targetX,
      targetY,
      targetPosition,
      borderRadius: 16,
    });

    const isExecuting = (data as any)?.isExecuting;

    const handleDelete = (e: React.MouseEvent) => {
      e.stopPropagation();
      window.dispatchEvent(
        new CustomEvent('canvas-delete-edge', { detail: { id } }),
      );
    };

    return (
      <>
        <BaseEdge
          id={id}
          path={edgePath}
          markerEnd={markerEnd}
          style={{
            ...style,
            strokeWidth: selected ? 2.5 : 2,
            stroke: isExecuting
              ? '#38bdf8'
              : selected
                ? '#8b5cf6'
                : 'var(--xy-edge-stroke, #a78bfa)',
            strokeDasharray: isExecuting ? '6 6' : undefined,
            transition: 'stroke 0.2s, stroke-width 0.2s',
          }}
        />

        {/* Animated execution pulse flowing down the edge */}
        {isExecuting && (
          <motion.circle
            r="4"
            fill="#38bdf8"
            className="filter drop-shadow-[0_0_8px_#38bdf8]">
            <animateMotion
              dur="1.2s"
              repeatCount="indefinite"
              path={edgePath}
            />
          </motion.circle>
        )}

        {/* Edge label & hover delete button */}
        <EdgeLabelRenderer>
          {(label || selected) && (
            <div
              style={{
                position: 'absolute',
                transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
                pointerEvents: 'all',
              }}
              className="nodrag nopan flex items-center gap-1.5 z-20">
              {label && (
                <span
                  className={clsx(
                    'px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border shadow-md backdrop-blur-md',
                    label === 'True'
                      ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                      : label === 'False'
                        ? 'bg-rose-500/15 border-rose-500/30 text-rose-600 dark:text-rose-400'
                        : 'bg-surface/90 border-border text-text-muted',
                  )}>
                  {label}
                </span>
              )}

              {selected && (
                <button
                  onClick={handleDelete}
                  title="Delete Connection"
                  className="w-5 h-5 rounded-full bg-red-500 hover:bg-red-600 text-white flex items-center justify-center shadow-lg hover:scale-110 active:scale-95 transition-all">
                  <FaTimes className="w-2 h-2" />
                </button>
              )}
            </div>
          )}
        </EdgeLabelRenderer>
      </>
    );
  },
);

ExecutionEdge.displayName = 'ExecutionEdge';
