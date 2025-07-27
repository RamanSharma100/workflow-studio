import type { WorkflowStep } from '../../../../types/workflow';

type NodeProps = WorkflowStep;

const Node = ({ type, selector }: NodeProps) => {
  return (
    <div className="w-64 my-2 cursor-pointer p-4 rounded-lg bg-white border border-gray-300 flex flex-col items-center">
      <b>{type}</b> {selector && <span>[{selector}]</span>}
    </div>
  );
};

export default Node;
