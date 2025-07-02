import type { WorkflowStep } from '../types/workflow';

export const NodeTree = ({
  node,
  onAddChild,
}: {
  node: WorkflowStep;
  onAddChild: (id: string) => void;
}) => {
  return (
    <div
      style={{ marginLeft: 16, borderLeft: '1px solid #ccc', paddingLeft: 8 }}>
      <div>
        📦 <b>{node.type}</b> {node.selector && <span>[{node.selector}]</span>}
        <button style={{ marginLeft: 6 }} onClick={() => onAddChild(node.id)}>
          ➕
        </button>
      </div>
      {node.children?.map((child) => (
        <NodeTree key={child.id} node={child} onAddChild={onAddChild} />
      ))}
    </div>
  );
};
