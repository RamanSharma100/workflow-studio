import { WorkflowCanvas } from './canvas/WorkflowCanvas';

const WorkflowStudio = () => {
  return (
    <div className="h-full w-full flex flex-col relative overflow-hidden">
      <WorkflowCanvas />
    </div>
  );
};

export default WorkflowStudio;

