import { StudioLayout } from '../components';
import WorkflowStudio from '../components/dashboard/studio/WorkflowStudio';
import WorkflowProvider from '../context/workflow.context';

const StudioPage = () => {
  return (
    <WorkflowProvider>
      <StudioLayout>
        <WorkflowStudio />
      </StudioLayout>
    </WorkflowProvider>
  );
};

export default StudioPage;
