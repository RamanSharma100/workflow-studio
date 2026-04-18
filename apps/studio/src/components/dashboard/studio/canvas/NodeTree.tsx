import { FaPlus, FaTrash } from 'react-icons/fa';
import { Button } from '../../../../shared';
import type { WorkflowStep } from '../../../../models/workflow';
import Node from './Node';
import clsx from 'clsx';
import { useState } from 'react';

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

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (isEnd) return; // Cannot drop on End node
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (isEnd) return;

    const data = e.dataTransfer.getData('text/plain');
    if (data) {
      onDropOnNode(node.id, data);
    }
  };

  return (
    <div className="relative flex flex-col items-center">
      {/* Node Container & Drop Zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={clsx(
          'flex items-center gap-4 group relative p-4 rounded-3xl transition-all duration-300',
          isDragOver
            ? 'bg-primary-50/50 dark:bg-primary-900/20 scale-[1.02] ring-2 ring-primary-500/50 ring-dashed'
            : 'bg-transparent',
        )}>
        <Node {...node} />

        {/* Action Buttons Layer */}
        {!isEnd && (
          <div
            className={clsx(
              'flex flex-col gap-2 transition-all duration-300 opacity-0 group-hover:opacity-100',
              'absolute -right-12 top-1/2 -translate-y-1/2',
            )}>
            {!isEnd && (
              <Button
                variant="primary"
                className="!p-2 rounded-full shadow-lg hover:scale-110 transition-transform"
                onClick={() => onAddChild(node.id)}
                title="Add Step">
                <FaPlus className="w-3 h-3" />
              </Button>
            )}
            {!isTerminal && (
              <Button
                variant="danger"
                className="!p-2 rounded-full shadow-lg hover:scale-110 transition-transform bg-red-500 hover:bg-red-600 border-none"
                onClick={() => onDeleteChild(node.id)}
                title="Delete Step">
                <FaTrash className="w-3 h-3 text-white" />
              </Button>
            )}
          </div>
        )}

        {/* Drop Indicator Label */}
        {isDragOver && (
          <div className="absolute -top-8 left-1/2 -translate-x-1/2 px-3 py-1 bg-primary-500 text-white text-[10px] font-black uppercase tracking-[0.2em] rounded-full shadow-xl animate-bounce">
            Add Step Here
          </div>
        )}
      </div>

      {/* Children & Poolection Line */}
      <div className="flex flex-col items-center w-full">
        {node.children && node.children.length > 0 ? (
          <div className="flex flex-col items-center mt-4 w-full">
            <div className="w-0.5 h-12 bg-gradient-to-b from-gray-300 to-primary-200 dark:from-gray-700 dark:to-primary-900/50 mb-0" />
            <div className="flex flex-col gap-8 w-full items-center">
              {node.children.map((child) => (
                <NodeTree
                  key={child.id}
                  node={child}
                  onAddChild={onAddChild}
                  onDeleteChild={onDeleteChild}
                  onDropOnNode={onDropOnNode}
                />
              ))}
            </div>
          </div>
        ) : (
          !isEnd && (
            <div className="w-0.5 h-12 bg-dashed border-l-2 border-gray-200 dark:border-gray-800 my-2 opacity-50" />
          )
        )}
      </div>
    </div>
  );
};
