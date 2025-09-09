import { FaPlusSquare } from 'react-icons/fa';
import { Button, Edge } from '../../../../shared';
import type { WorkflowStep } from '../../../../models/workflow';
import { FaTrash } from 'react-icons/fa6';
import Node from './Node';

export const NodeTree = ({
  node,
  onAddChild,
  onDeleteChild,
}: {
  node: WorkflowStep;
  onAddChild: (id: string) => void;
  onDeleteChild: (id: string) => void;
}) => {
  return (
    <div className="ml-6 relative">
      {/* Node box */}
      <div className="flex items-center gap-2 py-2 relative">
        <Node {...node} />
        {node.domain !== 'terminal' && node.title !== 'End' && (
          <Button
            variant="outline"
            className="!p-2"
            onClick={() => onAddChild(node.id)}>
            <FaPlusSquare />
          </Button>
        )}
        {!['end', 'start'].includes(node.title?.toLowerCase()) && (
          <Button
            variant="primary"
            className="!p-2 bg-red-500"
            onClick={() => onDeleteChild(node.id)}>
            <FaTrash />
          </Button>
        )}
      </div>

      {/* Edges and Children */}
      <div className="ml-4 border-l-2 border-gray-300 pl-4">
        {node.children?.map((child) => (
          <div key={child.id}>
            {/* Optional: Render visual edge line */}
            <Edge sourceX={0} sourceY={0} targetX={0} targetY={0} />
            <NodeTree
              node={child}
              onAddChild={onAddChild}
              onDeleteChild={onDeleteChild}
            />
          </div>
        ))}
      </div>
    </div>
  );
};
