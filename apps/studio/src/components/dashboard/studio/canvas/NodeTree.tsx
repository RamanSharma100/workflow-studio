import { FaPlus, FaTrash } from 'react-icons/fa';
import { useState } from 'react';
import clsx from 'clsx';
import { motion } from 'framer-motion';

import type { WorkflowStep } from '../../../../models/workflow';
import Node from './Node';

export const NodeTree = ({
  node,
  onAddChild,
  onDeleteChild,
  onDropOnNode,
}: {
  node: WorkflowStep;
  onAddChild: (id: string) => void;
  onDeleteChild: (id: string) => void;
  onDropOnNode: (id: string, data: string) => void;
}) => {
  const [isDragOver, setIsDragOver] = useState(false);

  const isTerminal = node.domain === 'terminal';
  const isEnd = node.title === 'End';
  const hasChildren = node.children && node.children.length > 0;
  const isMultiChild = hasChildren && node.children.length > 1;
  const isLoop = node.action === 'loop';
  const isIf = node.action === 'if';

  const isExecuting =
    node.status === 'running' ||
    (node.children && node.children.some((c) => c.status === 'running'));

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (isEnd) return;
    setIsDragOver(true);
  };

  const handleDragLeave = () => setIsDragOver(false);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (isEnd) return;
    const data = e.dataTransfer.getData('text/plain');
    if (data) onDropOnNode(node.id, data);
  };

  return (
    <div className="relative flex flex-col items-center">
      <div
        className="group relative"
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}>
        <div
          className={clsx(
            'relative flex items-center justify-center rounded-2xl transition-all duration-200',
            isDragOver
              ? 'scale-[1.03] bg-violet-50 ring-2 ring-violet-400/50'
              : 'bg-transparent',
          )}>
          <div className="relative z-10 p-3">
            <Node {...node} isRunning={node.status === 'running'} />
          </div>

          {!isEnd && (
            <div
              className={clsx(
                'absolute -right-14 top-1/2 -translate-y-1/2',
                'flex flex-col gap-2',
                'opacity-0 translate-x-2',
                'group-hover:opacity-100 group-hover:translate-x-0',
                'transition-all duration-200',
              )}>
              <button
                className={clsx(
                  'w-9 h-9 rounded-xl flex items-center justify-center',
                  'bg-violet-600 hover:bg-violet-500 text-white',
                  'shadow-md hover:scale-110 active:scale-95',
                  'transition-all duration-200',
                )}
                onClick={() => onAddChild(node.id)}
                title="Add Step">
                <FaPlus className="w-3 h-3" />
              </button>

              {!isTerminal && (
                <button
                  className={clsx(
                    'w-9 h-9 rounded-xl flex items-center justify-center',
                    'bg-red-500 hover:bg-red-400 text-white',
                    'shadow-md hover:scale-110 active:scale-95',
                    'transition-all duration-200',
                  )}
                  onClick={() => onDeleteChild(node.id)}
                  title="Delete Step">
                  <FaTrash className="w-3 h-3" />
                </button>
              )}
            </div>
          )}

          {isDragOver && (
            <div className="absolute -top-8 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-violet-600 text-white text-[10px] font-bold uppercase tracking-widest whitespace-nowrap shadow-lg">
              Drop here
            </div>
          )}
        </div>
      </div>

      {hasChildren ? (
        <div className="flex flex-col items-center w-full">
          <ConnectionLine isExecuting={isExecuting} />

          {isLoop ? (
            <div className="flex flex-col items-center px-10 py-8 rounded-[2.5rem] border-2 border-dashed border-violet-500/35 bg-violet-500/[0.02] dark:bg-violet-400/[0.01] shadow-inner relative min-w-[340px]">
              <div className="absolute -top-3 left-8 px-3 py-0.5 rounded-full bg-violet-600 text-white text-[9px] font-black uppercase tracking-widest shadow-md">
                Loop Body
              </div>
              <NodeTree
                node={node.children[0]}
                onAddChild={onAddChild}
                onDeleteChild={onDeleteChild}
                onDropOnNode={onDropOnNode}
              />
            </div>
          ) : isIf ? (
            node.children.length === 1 ? (
              <div className="flex flex-col items-center px-10 py-8 rounded-[2.5rem] border-2 border-dashed border-emerald-500/35 bg-emerald-500/[0.02] dark:bg-emerald-400/[0.01] shadow-inner relative min-w-[340px]">
                <div className="absolute -top-3 left-8 px-3 py-0.5 rounded-full bg-emerald-600 text-white text-[9px] font-black uppercase tracking-widest shadow-md">
                  IF (True) Branch
                </div>
                <NodeTree
                  node={node.children[0]}
                  onAddChild={onAddChild}
                  onDeleteChild={onDeleteChild}
                  onDropOnNode={onDropOnNode}
                />
              </div>
            ) : (
              <div className="flex flex-row gap-16 items-start">
                <div className="flex flex-col items-center px-8 py-7 rounded-[2.5rem] border-2 border-dashed border-emerald-500/35 bg-emerald-500/[0.02] relative min-w-[300px]">
                  <div className="absolute -top-3 left-6 px-3 py-0.5 rounded-full bg-emerald-600 text-white text-[9px] font-black uppercase tracking-widest shadow-md">
                    IF (True)
                  </div>
                  <NodeTree
                    node={node.children[0]}
                    onAddChild={onAddChild}
                    onDeleteChild={onDeleteChild}
                    onDropOnNode={onDropOnNode}
                  />
                </div>

                <div className="flex flex-col items-center px-8 py-7 rounded-[2.5rem] border-2 border-dashed border-rose-500/35 bg-rose-500/[0.02] relative min-w-[300px]">
                  <div className="absolute -top-3 left-6 px-3 py-0.5 rounded-full bg-rose-600 text-white text-[9px] font-black uppercase tracking-widest shadow-md">
                    ELSE (False)
                  </div>
                  <NodeTree
                    node={node.children[1]}
                    onAddChild={onAddChild}
                    onDeleteChild={onDeleteChild}
                    onDropOnNode={onDropOnNode}
                  />
                </div>
              </div>
            )
          ) : isMultiChild ? (
            <div className="flex flex-col items-center w-full">
              <div className="relative flex items-start justify-center w-full">
                <div
                  className="absolute top-0 h-[2px] bg-gradient-to-r from-violet-500/80 to-indigo-500/80 shadow-[0_0_6px_rgba(139,92,246,0.2)]"
                  style={{
                    left: `calc(50% - ${(node.children.length - 1) * 80}px)`,
                    width: `${(node.children.length - 1) * 160}px`,
                  }}
                />
                <div className="flex flex-row gap-20 items-start">
                  {node.children.map((child: WorkflowStep) => (
                    <div key={child.id} className="flex flex-col items-center">
                      <div className="w-[2px] h-8 bg-gradient-to-b from-violet-500/80 to-indigo-500/80 relative">
                        {isExecuting && (
                          <motion.div
                            className="absolute left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_10px_#38bdf8] z-20"
                            initial={{ y: 0, opacity: 0 }}
                            animate={{ y: 28, opacity: [0, 1, 1, 0] }}
                            transition={{ duration: 1.0, repeat: Infinity, ease: 'linear' }}
                          />
                        )}
                      </div>
                      <NodeTree
                        node={child}
                        onAddChild={onAddChild}
                        onDeleteChild={onDeleteChild}
                        onDropOnNode={onDropOnNode}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <NodeTree
              node={node.children[0]}
              onAddChild={onAddChild}
              onDeleteChild={onDeleteChild}
              onDropOnNode={onDropOnNode}
            />
          )}
        </div>
      ) : (
        !isEnd && <DashedTail isExecuting={isExecuting} />
      )}
    </div>
  );
};

const ConnectionLine = ({ isExecuting }: { isExecuting?: boolean }) => (
  <div className="relative w-full flex justify-center items-center h-14">
    <div className="w-0.5 h-14 bg-gradient-to-b from-violet-500/80 to-indigo-500/80 shadow-[0_0_8px_rgba(139,92,246,0.3)]" />
    {isExecuting && (
      <motion.div
        className="absolute w-2.5 h-2.5 rounded-full bg-cyan-400 shadow-[0_0_12px_#38bdf8] z-20 border border-white"
        initial={{ y: -24, opacity: 0 }}
        animate={{ y: 24, opacity: [0, 1, 1, 0] }}
        transition={{ duration: 1.1, repeat: Infinity, ease: 'linear' }}
      />
    )}
  </div>
);

const DashedTail = ({ isExecuting }: { isExecuting?: boolean }) => (
  <div className="relative w-full flex justify-center items-center h-12">
    <div className="w-0.5 h-12 border-l-2 border-dashed border-violet-400/40" />
    {isExecuting && (
      <motion.div
        className="absolute w-2 h-2 rounded-full bg-indigo-400 shadow-[0_0_10px_#6366f1] z-20"
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 20, opacity: [0, 1, 1, 0] }}
        transition={{ duration: 1.3, repeat: Infinity, ease: 'linear' }}
      />
    )}
  </div>
);
