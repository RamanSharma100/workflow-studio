import { memo } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import clsx from 'clsx';
import { motion } from 'framer-motion';
import {
  FaCodeBranch,
  FaSync,
  FaCircleNotch,
  FaCheckCircle,
  FaExclamationCircle,
  FaTrash,
  FaPlus,
} from 'react-icons/fa';

import type { WorkflowStep } from '@/models/workflow';
import useWorkflow from '@/hooks/useWorkflow';
import type { Node } from '@xyflow/react';

export type LogicNodeData = WorkflowStep & {
  [key: string]: unknown;
  onAddChild?: (id: string, handle?: string) => void;
  onDeleteChild?: (id: string) => void;
};

export type LogicFlowNodeType = Node<LogicNodeData>;

export const LogicNode = memo((props: NodeProps<LogicFlowNodeType>) => {
  const { id, data, selected } = props;
  const step = data;
  const {
    title,
    action,
    status = 'idle',
    onAddChild,
    onDeleteChild,
  } = step;

  const { dispatch } = useWorkflow();
  const activeRunning = status === 'running';
  const isIf = action === 'if';
  const isLoop = action === 'loop';

  const handleNodeClick = (e: React.MouseEvent) => {
    e.stopPropagation();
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
      {/* Target handle on top */}
      <Handle
        type="target"
        position={Position.Top}
        className="!w-3 !h-3 !-top-1.5 !bg-white dark:!bg-gray-900 !border-2 !border-cyan-500 hover:!scale-125 transition-transform"
      />

      {/* Main Card */}
      <motion.div
        animate={
          activeRunning
            ? {
                boxShadow: [
                  '0 0 15px rgba(6,182,212,0.4)',
                  '0 0 35px rgba(6,182,212,0.85)',
                  '0 0 15px rgba(6,182,212,0.4)',
                ],
                borderColor: [
                  'rgba(6,182,212,0.7)',
                  'rgba(103,232,249,1)',
                  'rgba(6,182,212,0.7)',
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
          'relative flex flex-col min-w-[280px] max-w-[340px] px-5 py-4 rounded-3xl transition-all duration-200 select-none overflow-hidden',
          'border shadow-lg backdrop-blur-xl',
          activeRunning
            ? 'bg-cyan-500/10 border-cyan-500 ring-2 ring-cyan-500/80'
            : status === 'completed'
              ? 'bg-green-500/10 border-green-500'
              : status === 'failed'
                ? 'bg-red-500/10 border-red-500'
                : selected
                  ? 'bg-cyan-500/10 dark:bg-cyan-500/15 border-cyan-500 dark:border-cyan-400 ring-2 ring-cyan-500/50 shadow-cyan-500/20'
                  : 'bg-white/95 dark:bg-bg/95 border-border hover:border-cyan-400 dark:hover:border-cyan-500/40 hover:shadow-xl',
        )}>
        {/* Background texture */}
        <div className="absolute inset-0 opacity-[0.04] pointer-events-none bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.7)_1px,transparent_1px)] bg-[length:18px_18px]" />

        <div className="flex items-center gap-3.5 relative z-10">
          <div
            className={clsx(
              'w-11 h-11 rounded-2xl flex items-center justify-center transition-all duration-300 shadow-inner flex-shrink-0',
              activeRunning
                ? 'bg-cyan-100 dark:bg-cyan-900/50 animate-spin-slow text-cyan-600'
                : status === 'completed'
                  ? 'bg-green-100 dark:bg-green-900/50 text-green-600'
                  : status === 'failed'
                    ? 'bg-red-100 dark:bg-red-900/50 text-red-600'
                    : selected
                      ? 'bg-cyan-100 dark:bg-cyan-900/40 text-cyan-600'
                      : 'bg-surface border border-border/80 text-cyan-500',
            )}>
            {status === 'running' ? (
              <FaCircleNotch className="animate-spin text-base" />
            ) : status === 'completed' ? (
              <FaCheckCircle className="text-base" />
            ) : status === 'failed' ? (
              <FaExclamationCircle className="text-base" />
            ) : isLoop ? (
              <FaSync className="text-base text-indigo-500" />
            ) : (
              <FaCodeBranch className="text-base text-cyan-500" />
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-1.5 overflow-hidden">
              <h3
                className={clsx(
                  'font-bold truncate text-sm tracking-tight transition-colors',
                  selected ? 'text-cyan-600 dark:text-cyan-400' : 'text-text',
                )}>
                {title}
              </h3>
              {status !== 'idle' && (
                <span
                  className={clsx(
                    'text-[8px] font-black uppercase px-2 py-0.5 rounded-full border leading-none transition-all flex-shrink-0',
                    activeRunning
                      ? 'bg-cyan-500/10 border-cyan-500 text-cyan-500 animate-pulse'
                      : status === 'completed'
                        ? 'bg-green-500/10 border-green-500 text-green-500'
                        : 'bg-red-500/10 border-red-500 text-red-500',
                  )}>
                  {status}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 mt-1">
              <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md border bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20">
                Logic
              </span>
              <span className="text-[10px] text-text-muted font-semibold truncate">
                {isIf ? 'If / Else Condition' : isLoop ? 'Loop Iteration' : action}
              </span>
            </div>
          </div>
        </div>

        {/* Selected side bar */}
        {selected && (
          <div className="absolute right-0 top-0 bottom-0 w-1.5 bg-cyan-500 pointer-events-none" />
        )}
      </motion.div>

      {/* Floating Action Buttons */}
      <div
        className={clsx(
          'nodrag nopan',
          'absolute -right-12 top-1/2 -translate-y-1/2',
          'flex flex-col gap-2 z-40',
          'opacity-90 group-hover:opacity-100 transition-opacity duration-150',
        )}>
        <button
          type="button"
          className="nodrag nopan w-8 h-8 rounded-xl flex items-center justify-center bg-cyan-600 hover:bg-cyan-500 text-white shadow-lg shadow-cyan-600/30 hover:scale-110 active:scale-95 transition-all cursor-pointer border border-cyan-400/40"
          onPointerDown={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={handleAddNext}
          title="Add Next Step (+)">
          <FaPlus className="w-3 h-3 pointer-events-none" />
        </button>

        <button
          type="button"
          className="nodrag nopan w-8 h-8 rounded-xl flex items-center justify-center bg-red-600 hover:bg-red-500 text-white shadow-lg shadow-red-600/30 hover:scale-110 active:scale-95 transition-all cursor-pointer border border-red-400/40"
          onPointerDown={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={handleDelete}
          title="Delete Step">
          <FaTrash className="w-2.5 h-2.5 pointer-events-none" />
        </button>
      </div>

      {/* Multiple Output Handles based on action */}
      {isIf ? (
        <div className="relative flex justify-between px-10 -bottom-1">
          <div className="flex flex-col items-center">
            <Handle
              type="source"
              position={Position.Bottom}
              id="true"
              className="!w-3 !h-3 !relative !transform-none !left-0 !bg-emerald-500 !border-2 !border-white dark:!border-gray-900 hover:!scale-125 transition-transform"
            />
            <span className="text-[9px] font-black uppercase text-emerald-600 dark:text-emerald-400 tracking-wider mt-1">
              True
            </span>
          </div>
          <div className="flex flex-col items-center">
            <Handle
              type="source"
              position={Position.Bottom}
              id="false"
              className="!w-3 !h-3 !relative !transform-none !left-0 !bg-rose-500 !border-2 !border-white dark:!border-gray-900 hover:!scale-125 transition-transform"
            />
            <span className="text-[9px] font-black uppercase text-rose-600 dark:text-rose-400 tracking-wider mt-1">
              False
            </span>
          </div>
        </div>
      ) : isLoop ? (
        <div className="relative flex justify-between px-10 -bottom-1">
          <div className="flex flex-col items-center">
            <Handle
              type="source"
              position={Position.Bottom}
              id="loop-body"
              className="!w-3 !h-3 !relative !transform-none !left-0 !bg-indigo-500 !border-2 !border-white dark:!border-gray-900 hover:!scale-125 transition-transform"
            />
            <span className="text-[9px] font-black uppercase text-indigo-600 dark:text-indigo-400 tracking-wider mt-1">
              Loop Body
            </span>
          </div>
          <div className="flex flex-col items-center">
            <Handle
              type="source"
              position={Position.Bottom}
              id="loop-next"
              className="!w-3 !h-3 !relative !transform-none !left-0 !bg-gray-500 !border-2 !border-white dark:!border-gray-900 hover:!scale-125 transition-transform"
            />
            <span className="text-[9px] font-black uppercase text-text-muted tracking-wider mt-1">
              After Loop
            </span>
          </div>
        </div>
      ) : (
        <Handle
          type="source"
          position={Position.Bottom}
          className="!w-3 !h-3 !-bottom-1.5 !bg-white dark:!bg-gray-900 !border-2 !border-cyan-500 hover:!scale-125 transition-transform"
        />
      )}
    </div>
  );
});

LogicNode.displayName = 'LogicNode';
