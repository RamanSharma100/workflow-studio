import { FaPlusSquare } from 'react-icons/fa';
import { Button, Edge } from '../../../../shared';
import type { WorkflowStep } from '../../../../types/workflow';

export const NodeTree = ({
  node,
  onAddChild,
}: {
  node: WorkflowStep;
  onAddChild: (id: string) => void;
}) => {
  return (
    <div className="ml-6 relative">
      {/* Node box */}
      <div className="flex items-center gap-2 py-2 relative">
        <div className="rounded border px-4 py-2 bg-white shadow min-w-[160px]">
          <div className="flex justify-between items-center">
            <span className="font-medium">{node.title}</span>
          </div>
          <p className="text-xs text-gray-500">{node.type}</p>
        </div>
        {node.type !== 'end' && (
          <Button
            variant="outline"
            className="!p-2"
            onClick={() => onAddChild(node.id)}>
            <FaPlusSquare />
          </Button>
        )}
      </div>

      {/* Edges and Children */}
      <div className="ml-4 border-l-2 border-gray-300 pl-4">
        {node.children?.map((child) => (
          <div key={child.id}>
            {/* Optional: Render visual edge line */}
            <Edge sourceX={0} sourceY={0} targetX={0} targetY={0} />
            <NodeTree node={child} onAddChild={onAddChild} />
          </div>
        ))}
      </div>
    </div>
  );
};
