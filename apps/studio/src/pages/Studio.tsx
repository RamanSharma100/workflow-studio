import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import useAPI from '@/hooks/useAPI';
import { StudioLayout } from '../components';
import WorkflowStudio from '../components/dashboard/studio/WorkflowStudio';
import WorkflowProvider from '../context/workflow.context';
import { WorkflowService } from '@/services/workflow.service';
import useDocumentTitle from '@/hooks/useDocumentTitle';
import { FaSync } from 'react-icons/fa';

const StudioPage = () => {
  const { workflowId } = useParams<{ workflowId: string }>();
  const api = useAPI(true);

  const {
    data: workflow,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['workflow', workflowId],
    queryFn: async () => await WorkflowService.getById(api, workflowId!),
    enabled: !!workflowId,
  });

  useDocumentTitle(
    workflow?.name ? `${workflow.name} - Studio` : 'Workflow Editor',
    workflow?.description || 'Build and execute multi-step web and OS automation graphs.',
  );

  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-bg">
        <FaSync className="w-8 h-8 text-primary-500 animate-spin" />
      </div>
    );
  }

  if (error || !workflow) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center bg-bg">
        <h2 className="text-xl font-bold text-text mb-2">
          Workflow Not Found
        </h2>
        <p className="text-text-muted max-w-sm text-center">
          We couldn't load the workflow. It may have been deleted, or there was
          a network error.
        </p>
      </div>
    );
  }

  return (
    <WorkflowProvider initialWorkflow={workflow}>
      <StudioLayout>
        <WorkflowStudio />
      </StudioLayout>
    </WorkflowProvider>
  );
};

export default StudioPage;
