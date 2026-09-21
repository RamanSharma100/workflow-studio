import { memo } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import clsx from 'clsx';
import { motion } from 'framer-motion';
import {
  FaGlobe,
  FaTerminal,
  FaCogs,
  FaPlay,
  FaStop,
  FaChevronRight,
  FaCircleNotch,
  FaCheckCircle,
  FaExclamationCircle,
  FaTrash,
  FaPlus,
  FaCodeBranch,
} from 'react-icons/fa';

import type { WorkflowStep } from '@/models/workflow';
import useWorkflow from '@/hooks/useWorkflow';
import type { Node } from '@xyflow/react';

export type BaseFlowNodeData = WorkflowStep & {
  [key: string]: unknown;
  onAddChild?: (id: string, handle?: string) => void;
  onDeleteChild?: (id: string) => void;
};

export type BaseFlowNodeType = Node<BaseFlowNodeData>;

const getDomainIcon = (domain: string, title?: string, status?: string) => {
  if (status === 'running')
    return <FaCircleNotch className="text-primary-500 animate-spin text-base" />;
  if (status === 'completed')
    return <FaCheckCircle className="text-green-500 text-base" />;
  if (status === 'failed')
    return <FaExclamationCircle className="text-red-500 text-base" />;

  if (title === 'Start') return <FaPlay className="text-green-500 text-sm" />;
  if (title === 'End') return <FaStop className="text-red-500 text-sm" />;

  switch (domain) {
    case 'web':
      return <FaGlobe className="text-violet-500 text-base" />;
    case 'os':
      return <FaTerminal className="text-purple-500 text-base" />;
    case 'utility':
      return <FaCogs className="text-amber-500 text-base" />;
    case 'logic':
      return <FaCodeBranch className="text-cyan-500 text-base" />;
    default:
      return <FaChevronRight className="text-gray-400 text-base" />;
  }
};

const getDomainBadgeColor = (domain: string) => {
  switch (domain) {
    case 'web':
      return 'bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20';
    case 'os':
      return 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20';
    case 'utility':
      return 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20';
    case 'logic':
      return 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20';
    default:
      return 'bg-gray-500/10 text-gray-600 dark:text-gray-400 border-gray-500/20';
  }
};

export const BaseFlowNode = memo((props: NodeProps<BaseFlowNodeType>) => {
  const { id, data, selected } = props;
  const step = data;
  const {
    title,
    domain,
    action,
    status = 'idle',
    onAddChild,
    onDeleteChild,
  } = step;

  const { dispatch } = useWorkflow();

  const isTerminal = domain === 'terminal';
  const isStart = title === 'Start';
  const isEnd = title === 'End';
  const activeRunning = status === 'running';

  const handleNodeClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isTerminal) return;
    dispatch({
      type: 'SET_SELECTED_STEP',
      payload: id,
    });
  };

  const handleAddNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onAddChild) {
      onAddChild(id);
    } else {
      window.dispatchEvent(
        new CustomEvent('canvas-add-child-node', { detail: { parentId: id } }),
      );
    }
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onDeleteChild) {
      onDeleteChild(id);
    } else {
      window.dispatchEvent(
        new CustomEvent('canvas-delete-node', { detail: { id } }),
      );
    }
  };

  return (
    <div className="relative group cursor-pointer" onClick={handleNodeClick}>
      {/* Target handle on top (all except Start) */}
      {!isStart && (
        <Handle
          type="target"
          position={Position.Top}
          className="!w-3 !h-3 !-top-1.5 !bg-white dark:!bg-gray-900 !border-2 !border-violet-500 hover:!scale-125 transition-transform"
        />
      )}

      {/* Main Node Card */}
      <motion.div
        animate={
          activeRunning
            ? {
                boxShadow: [
                  '0 0 15px rgba(139,92,246,0.4)',
                  '0 0 35px rgba(139,92,246,0.85)',
                  '0 0 15px rgba(139,92,246,0.4)',
                ],
                borderColor: [
                  'rgba(139,92,246,0.7)',
                  'rgba(167,139,250,1)',
                  'rgba(139,92,246,0.7)',
                ],
                scale: [1, 1.015, 1],
              }
            : status === 'completed'
              ? {
                  boxShadow: '0 0 25px rgba(34,197,94,0.3)',
                  borderColor: 'rgba(34,197,94,0.8)',
                }
              : status === 'failed'
                ? {
                    boxShadow: '0 0 25px rgba(239,68,68,0.35)',
                    borderColor: 'rgba(239,68,68,0.8)',
                  }
                : {}
        }
        transition={
          activeRunning
            ? { duration: 1.5, repeat: Infinity, ease: 'easeInOut' }
            : { duration: 0.3 }
        }
        className={clsx(
          'relative flex flex-col min-w-[270px] max-w-[320px] px-5 py-4 rounded-3xl transition-all duration-200 select-none overflow-hidden',
          'border shadow-lg backdrop-blur-xl',
          activeRunning
            ? 'bg-primary-500/10 border-primary-500 ring-2 ring-primary-500/80'
            : status === 'completed'
              ? 'bg-green-500/10 border-green-500'
              : status === 'failed'
                ? 'bg-red-500/10 border-red-500'
                : selected
                  ? 'bg-violet-500/10 dark:bg-violet-500/15 border-violet-500 dark:border-violet-400 ring-2 ring-violet-500/50 shadow-violet-500/20'
                  : 'bg-white/95 dark:bg-bg/95 border-border hover:border-violet-400 dark:hover:border-violet-500/40 hover:shadow-xl',
        )}>
        {/* Glowing border overlay on active run */}
        {activeRunning && (
          <motion.div
            className="absolute -inset-1 rounded-3xl border-2 border-violet-500/60 pointer-events-none"
            animate={{ opacity: [0.3, 0.9, 0.3], scale: [0.99, 1.01, 0.99] }}
            transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
          />
        )}

        {/* Background texture */}
        <div className="absolute inset-0 opacity-[0.04] pointer-events-none bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.7)_1px,transparent_1px)] bg-[length:18px_18px]" />

        <div className="flex items-center gap-3.5 relative z-10">
          <div
            className={clsx(
              'w-11 h-11 rounded-2xl flex items-center justify-center transition-all duration-300 shadow-inner flex-shrink-0',
              activeRunning
                ? 'bg-primary-100 dark:bg-primary-900/50 animate-spin-slow'
                : status === 'completed'
                  ? 'bg-green-100 dark:bg-green-900/50'
                  : status === 'failed'
                    ? 'bg-red-100 dark:bg-red-900/50'
                    : selected
                      ? 'bg-violet-100 dark:bg-violet-900/40'
                      : 'bg-surface border border-border/80',
            )}>
            {getDomainIcon(domain, title, status)}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-1.5 overflow-hidden">
              <h3
                className={clsx(
                  'font-bold truncate text-sm tracking-tight transition-colors',
                  activeRunning
                    ? 'text-primary-600 dark:text-primary-400'
                    : status === 'completed'
                      ? 'text-green-600 dark:text-green-400'
                      : status === 'failed'
                        ? 'text-red-600 dark:text-red-400'
                        : selected
                          ? 'text-violet-600 dark:text-violet-400'
                          : 'text-text',
                )}>
                {title}
              </h3>
              {status !== 'idle' && (
                <span
                  className={clsx(
                    'text-[8px] font-black uppercase px-2 py-0.5 rounded-full border leading-none transition-all flex-shrink-0',
                    activeRunning
                      ? 'bg-primary-500/10 border-primary-500 text-primary-500 animate-pulse'
                      : status === 'completed'
                        ? 'bg-green-500/10 border-green-500 text-green-500'
                        : 'bg-red-500/10 border-red-500 text-red-500',
                  )}>
                  {status}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 mt-1">
              <span
                className={clsx(
                  'text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md border',
                  getDomainBadgeColor(domain),
                )}>
                {domain}
              </span>
              <span className="text-[10px] text-text-muted font-semibold truncate">
                {action !== 'none' ? action : domain}
              </span>
            </div>
          </div>
        </div>

        {/* Selected side bar indicator */}
        {selected && (
          <div className="absolute right-0 top-0 bottom-0 w-1.5 bg-violet-500 pointer-events-none" />
        )}
      </motion.div>

      {/* Floating Action Buttons */}
      {!isEnd && (
        <div
          className={clsx(
            'nodrag nopan',
            'absolute -right-12 top-1/2 -translate-y-1/2',
            'flex flex-col gap-2 z-40',
            'opacity-90 group-hover:opacity-100 transition-opacity duration-150',
          )}>
          <button
            type="button"
            className="nodrag nopan w-8 h-8 rounded-xl flex items-center justify-center bg-violet-600 hover:bg-violet-500 text-white shadow-lg shadow-violet-600/30 hover:scale-110 active:scale-95 transition-all cursor-pointer border border-violet-400/40"
            onPointerDown={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={handleAddNext}
            title="Add Next Step (+)">
            <FaPlus className="w-3 h-3 pointer-events-none" />
          </button>

          {!isTerminal && (
            <button
              type="button"
              className="nodrag nopan w-8 h-8 rounded-xl flex items-center justify-center bg-red-600 hover:bg-red-500 text-white shadow-lg shadow-red-600/30 hover:scale-110 active:scale-95 transition-all cursor-pointer border border-red-400/40"
              onPointerDown={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
              onClick={handleDelete}
              title="Delete Step">
              <FaTrash className="w-2.5 h-2.5 pointer-events-none" />
            </button>
          )}
        </div>
      )}

      {/* Source handle on bottom (all except End) */}
      {!isEnd && (
        <Handle
          type="source"
          position={Position.Bottom}
          className="!w-3 !h-3 !-bottom-1.5 !bg-white dark:!bg-gray-900 !border-2 !border-violet-500 hover:!scale-125 transition-transform"
        />
      )}
    </div>
  );
});

BaseFlowNode.displayName = 'BaseFlowNode';
