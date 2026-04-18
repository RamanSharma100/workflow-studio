import { useQuery } from '@tanstack/react-query';
import {
  WorkflowService,
  type WorkflowData,
} from '@/services/workflow.service';
import useAPI from '@/hooks/useAPI';
import { Button, Card } from '@/shared';
import { FaServer, FaSync, FaEdit, FaPlay, FaPlus } from 'react-icons/fa';

const StudioHome = () => {
  const api = useAPI(true);

  const {
    data: workflows,
    isLoading: workflowsLoading,
    isRefetching: workflowsRefetching,
    refetch,
  } = useQuery<WorkflowData[]>({
    queryKey: ['dashboard-workflows'],
    queryFn: async () => {
      return await WorkflowService.getAll(api);
    },
  });

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-6">
      <div className="max-w-full mx-auto">
        <div className="mb-8 w-full flex items-center justify-between">
          <div className="flex flex-col">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <FaServer className="text-blue-500" />
              Workflow Studio
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-2">
              Manage, edit, and orchestrate all your workflows here.
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              href="/dashboard/studio/new"
              variant="primary"
              className="flex items-center gap-2">
              <FaPlus className="mt-0.5" />
              Create New
            </Button>
            <Button
              onClick={() => refetch()}
              variant="outline"
              disabled={workflowsLoading || workflowsRefetching}
              className="flex items-center gap-1"
              title="Refresh Workflows Data">
              <FaSync
                className={
                  workflowsLoading || workflowsRefetching ? 'animate-spin' : ''
                }
              />
            </Button>
          </div>
        </div>

        {workflowsLoading && (
          <div className="text-center py-12">
            <FaSync className="w-8 h-8 text-blue-500 animate-spin mx-auto mb-4" />
            <p className="text-gray-600 dark:text-gray-400">
              Loading workflows...
            </p>
          </div>
        )}

        {workflows && !workflowsLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 hover:shadow-md transition-shadow">
            {workflows.length === 0 ? (
              <div className="col-span-full">
                <div className="p-12 text-center flex flex-col items-center justify-center border-dashed border-2 border-gray-300 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800/30">
                  <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/50 rounded-full flex items-center justify-center mb-4">
                    <FaServer className="w-8 h-8 text-blue-500" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                    No workflows created yet
                  </h3>
                  <p className="text-gray-500 dark:text-gray-400 max-w-sm mb-6">
                    Get started by building your first automation. Poolect tools
                    and execute dynamic tasks!
                  </p>
                  <Button
                    href="/dashboard/studio/new"
                    variant="primary"
                    className="flex items-center gap-2 px-6">
                    <FaPlus className="mt-0.5" />
                    Build Automation
                  </Button>
                </div>
              </div>
            ) : (
              workflows.map((wf) => (
                <Card
                  key={wf.id}
                  className="p-5 flex flex-col justify-between hover:-translate-y-1 transition-transform border border-gray-200 dark:border-gray-800"
                  shadow="medium">
                  <div>
                    <div className="flex items-start justify-between mb-3">
                      <h3 className="text-xl font-bold text-gray-900 dark:text-white truncate pr-2">
                        {wf.name}
                      </h3>
                      <div className="flex-shrink-0">
                        {wf.lastRunStatus === 'success' ? (
                          <div
                            title="Last run successful"
                            className="w-3 h-3 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)] animate-pulse"
                          />
                        ) : wf.lastRunStatus === 'failed' ? (
                          <div
                            title="Last run failed"
                            className="w-3 h-3 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.6)] animate-pulse"
                          />
                        ) : (
                          <div
                            title="Never run"
                            className="w-3 h-3 rounded-full bg-gray-400 dark:bg-gray-600"
                          />
                        )}
                      </div>
                    </div>
                    {wf.description ? (
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-4 line-clamp-2 min-h-[40px]">
                        {wf.description}
                      </p>
                    ) : (
                      <p className="text-sm text-gray-400 dark:text-gray-500 italic mb-4 min-h-[40px]">
                        No description provided.
                      </p>
                    )}
                  </div>

                  <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800">
                    <div className="flex flex-col gap-2 mb-4 bg-gray-50 dark:bg-gray-800/40 p-3 rounded-lg border border-gray-100 dark:border-gray-700/50">
                      <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-2">
                        <FaSync className="text-gray-400" />
                        {wf.lastRunAt
                          ? `Last run: ${new Date(wf.lastRunAt).toLocaleString()}`
                          : 'Never run'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center mt-2">
                      <span className="text-[11px] font-medium text-gray-400 uppercase tracking-wider">
                        Created{' '}
                        {new Date(
                          wf.createdAt || Date.now(),
                        ).toLocaleDateString()}
                      </span>
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="px-3 py-1.5 text-xs flex items-center gap-1.5 border-gray-200 hover:border-blue-500 hover:text-blue-600 transition-colors"
                          href={`/dashboard/studio/${wf.id}`}>
                          <FaEdit />
                          <span className="hidden sm:inline">Edit</span>
                        </Button>
                        <Button
                          variant="primary"
                          size="sm"
                          className="px-3 py-1.5 text-xs flex items-center gap-1.5 bg-green-600 hover:bg-green-700 shadow-sm shadow-green-600/20 transition-all active:scale-95"
                          onClick={() => {}}>
                          <FaPlay />
                          <span className="hidden sm:inline">Run</span>
                        </Button>
                      </div>
                    </div>
                  </div>
                </Card>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default StudioHome;
