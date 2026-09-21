import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  WorkflowService,
  type WorkflowData,
} from '@/services/workflow.service';
import useAPI from '@/hooks/useAPI';
import useToast from '@/hooks/useToast';
import { Button, Card } from '@/shared';
import {
  FaServer,
  FaSync,
  FaEdit,
  FaPlus,
  FaTrash,
  FaExclamationTriangle,
  FaTimes,
  FaGlobe,
  FaDesktop,
  FaCogs,
  FaCodeBranch,
  FaTerminal,
  FaFilter,
  FaChartPie,
} from 'react-icons/fa';

const StudioHome = () => {
  const api = useAPI(true);
  const toast = useToast();
  const queryClient = useQueryClient();

  const [workflowToDelete, setWorkflowToDelete] = useState<WorkflowData | null>(null);
  const [selectedNodeType, setSelectedNodeType] = useState<string>('');

  const {
    data: workflows,
    isLoading: workflowsLoading,
    isRefetching: workflowsRefetching,
    refetch,
  } = useQuery<WorkflowData[]>({
    queryKey: ['dashboard-workflows', selectedNodeType],
    queryFn: async () => {
      return await WorkflowService.getAll(api, selectedNodeType);
    },
  });

  const { data: nodeAnalytics } = useQuery<{ type: string; count: number }[]>({
    queryKey: ['node-analytics'],
    queryFn: async () => {
      return await WorkflowService.getNodeAnalytics(api);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return await WorkflowService.delete(api, id);
    },
    onSuccess: () => {
      toast.success('Workflow deleted successfully!');
      queryClient.invalidateQueries({ queryKey: ['dashboard-workflows'] });
      queryClient.invalidateQueries({ queryKey: ['node-analytics'] });
      setWorkflowToDelete(null);
    },
    onError: (error: any) => {
      toast.error(`Failed to delete workflow: ${error.message || 'Unknown error'}`);
    },
  });

  const nodeFilters = [
    { label: 'All Nodes', value: '', icon: FaFilter },
    { label: 'Web Browser', value: 'web', icon: FaGlobe, color: 'text-blue-500 bg-blue-50 dark:bg-blue-900/20' },
    { label: 'OS Desktop', value: 'os', icon: FaDesktop, color: 'text-purple-500 bg-purple-50 dark:bg-purple-900/20' },
    { label: 'Utility', value: 'utility', icon: FaCogs, color: 'text-amber-500 bg-amber-50 dark:bg-amber-900/20' },
    { label: 'Logic', value: 'logic', icon: FaCodeBranch, color: 'text-emerald-500 bg-emerald-50 dark:bg-emerald-900/20' },
    { label: 'Terminal', value: 'terminal', icon: FaTerminal, color: 'text-rose-500 bg-rose-50 dark:bg-rose-900/20' },
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-6">
      <div className="max-w-full mx-auto">
        <div className="mb-6 w-full flex items-center justify-between">
          <div className="flex flex-col">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <FaServer className="text-blue-500" />
              Workflow Studio
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-2">
              Manage, edit, and orchestrate all your relational workflows here.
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
              onClick={() => {
                refetch();
                queryClient.invalidateQueries({ queryKey: ['node-analytics'] });
              }}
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

        {/* Node Analytics Overview */}
        {nodeAnalytics && nodeAnalytics.length > 0 && (
          <div className="mb-6 bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
            <div className="flex items-center gap-2 mb-3 text-sm font-semibold text-gray-700 dark:text-gray-300">
              <FaChartPie className="text-blue-500" />
              Node Usage Breakdown (Indexed Relational Tables)
            </div>
            <div className="flex flex-wrap gap-3">
              {nodeAnalytics.map((item) => (
                <div
                  key={item.type}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gray-100 dark:bg-gray-700/50 text-xs font-medium text-gray-700 dark:text-gray-300">
                  <span className="capitalize font-bold text-blue-600 dark:text-blue-400">
                    {item.type}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 font-bold">
                    {item.count} node{item.count === 1 ? '' : 's'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Filter by Node Type */}
        <div className="mb-6 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mr-2 flex items-center gap-1">
            <FaFilter /> Filter Node:
          </span>
          {nodeFilters.map((f) => {
            const Icon = f.icon;
            const isActive = selectedNodeType === f.value;
            return (
              <button
                key={f.value}
                onClick={() => setSelectedNodeType(f.value)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-sm font-semibold'
                    : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700'
                }`}>
                <Icon className="text-sm" />
                {f.label}
              </button>
            );
          })}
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
                    Get started by building your first automation. Connect tools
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
                      <div className="flex justify-end items-center gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          className="px-2.5 py-1.5 text-xs flex items-center gap-1 border-gray-200 dark:border-gray-700 hover:border-blue-500 hover:text-blue-600 transition-colors"
                          href={`/dashboard/studio/${wf.id}`}
                          title="Edit Workflow">
                          <FaEdit />
                          <span className="hidden sm:inline">Edit</span>
                        </Button>
                        <button
                          type="button"
                          onClick={() => setWorkflowToDelete(wf)}
                          className="px-2.5 py-1.5 text-xs rounded-lg border border-red-200 dark:border-red-900/50 text-red-500 hover:bg-red-500 hover:text-white transition-all flex items-center gap-1"
                          title="Delete Workflow">
                          <FaTrash className="w-3 h-3" />
                          <span className="hidden sm:inline">Delete</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </Card>
              ))
            )}
          </div>
        )}

        {/* DELETE CONFIRMATION MODAL */}
        {workflowToDelete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="w-full max-w-md rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-6 shadow-2xl">
              <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-700">
                <div className="flex items-center gap-2 text-red-500">
                  <FaExclamationTriangle className="w-5 h-5" />
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Delete Workflow
                  </h3>
                </div>
                <button
                  onClick={() => setWorkflowToDelete(null)}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                  <FaTimes />
                </button>
              </div>

              <div className="py-4 space-y-2">
                <p className="text-sm text-gray-700 dark:text-gray-300">
                  Are you sure you want to permanently delete{' '}
                  <strong className="text-gray-900 dark:text-white font-bold">
                    &ldquo;{workflowToDelete.name}&rdquo;
                  </strong>
                  ?
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  This will permanently delete all associated automation nodes, variables, and connection edges. This action cannot be undone.
                </p>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-gray-100 dark:border-gray-700">
                <button
                  type="button"
                  onClick={() => setWorkflowToDelete(null)}
                  disabled={deleteMutation.isPending}
                  className="px-4 py-2 text-xs font-semibold rounded-lg border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => deleteMutation.mutate(workflowToDelete.id)}
                  disabled={deleteMutation.isPending}
                  className="px-4 py-2 text-xs font-bold rounded-lg bg-red-600 hover:bg-red-700 text-white shadow-md shadow-red-600/30 transition-all flex items-center gap-2">
                  {deleteMutation.isPending ? (
                    <>
                      <FaSync className="animate-spin w-3 h-3" />
                      <span>Deleting...</span>
                    </>
                  ) : (
                    <>
                      <FaTrash className="w-3 h-3" />
                      <span>Delete Workflow</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default StudioHome;
