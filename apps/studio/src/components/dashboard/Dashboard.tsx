import { DashboardService } from '@/services/dashboard.service';
import { ActivityIndicator, Button, Card, StatCard } from '@/shared';
import {
  FaUsers,
  FaUserCheck,
  FaUserClock,
  FaServer,
  FaSync,
} from 'react-icons/fa';
import { LuActivity } from 'react-icons/lu';
import { FaPlus } from 'react-icons/fa';
import useAuth from '@/hooks/useAuth';
import useAPI from '@/hooks/useAPI';
import { useQuery } from '@tanstack/react-query';
import { WorkflowService } from '@/services/workflow.service';
import clsx from 'clsx';

const Dashboard = () => {
  const { user } = useAuth();
  const api = useAPI(true);

  const {
    data: stats,
    isLoading: loading,
    isRefetching,
    refetch,
  } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: async () => {
      return await DashboardService.getStats(api);
    },
  });

  const { data: nodeAnalytics = [] } = useQuery<{ type: string; count: number }[]>({
    queryKey: ['node-analytics'],
    queryFn: async () => await WorkflowService.getNodeAnalytics(api),
  });

  const { data: runners = [], isLoading: runnersLoading } = useQuery<any[]>({
    queryKey: ['runner-list'],
    queryFn: async () => {
      const result = await api.get('/runner/list');
      return Array.isArray(result) ? result : (result?.data ?? []);
    },
  });

  const {
    data: workflows,
    isLoading: workflowsLoading,
    isRefetching: workflowsRefetching,
    refetch: refetchWorkflows,
  } = useQuery({
    queryKey: ['dashboard-workflows'],
    queryFn: async () => await WorkflowService.getAll(api),
    refetchOnWindowFocus: true,
    retry: 1,
  });

  const handleRefetch = () => {
    refetch();
    refetchWorkflows();
  };


  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-6">
      <div className="max-w-full mx-auto">
        {/* Welcome user */}
        <div className="mb-8 w-full flex items-center justify-between">
          <div className="flex flex-col">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              Welcome back, {user?.email || 'User'}!
              <span className="ml-2">👋</span>
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-2">
              Overview of your runner connection, agents, and workflow status
            </p>
          </div>
          <div className="flex gap-1">
            <Button
              href="/dashboard/studio/new"
              variant="primary"
              className="mr-2 flex items-center gap-2">
              <FaPlus className="mt-0.5" />
              Create Workflow
            </Button>
            <Button
              onClick={handleRefetch}
              variant="outline"
              disabled={
                loading ||
                isRefetching ||
                workflowsLoading ||
                workflowsRefetching
              }
              className="flex items-center gap-1"
              title="Refresh Dashboard Data">
              <FaSync
                className={
                  loading ||
                    isRefetching ||
                    workflowsLoading ||
                    workflowsRefetching
                    ? 'animate-spin'
                    : ''
                }
              />
            </Button>
          </div>
        </div>

        {/* Stats Card */}
        <div className="grid grid-cols-5 gap-6 mb-8">
          <StatCard
            title="Execution Agents"
            titleLink={{
              href: '/dashboard/studio/agents',
              label: 'Manage Agents',
            }}
            value={stats?.agents.total || 0}
            icon={<FaUsers className="text-blue-500" />}
            subtitle="All registered execution agents"
            loading={loading}
            className="border-l-4 border-l-blue-500"
          />

          <StatCard
            title="Active Agents"
            value={stats?.agents.online || 0}
            icon={<FaUserCheck className="text-green-500" />}
            subtitle="Active and connected"
            loading={loading}
            className="border-l-4 border-l-green-500"
          />

          <StatCard
            title="Inactive Agents"
            value={(stats?.agents?.total || 0) - (stats?.agents.online || 0)}
            icon={<FaUserClock className="text-orange-500" />}
            subtitle="Inactive or paused"
            loading={loading}
            className="border-l-4 border-l-orange-500"
          />

          <StatCard
            title="Parallel Readiness"
            value={
              stats?.agents.total
                ? `${Math.round(
                  (stats.agents.online / stats.agents.total) * 100,
                )}%`
                : '0%'
            }
            icon={<LuActivity className="text-purple-500" />}
            subtitle="How much of the pool is available"
            loading={loading}
            className="border-l-4 border-l-purple-500"
          />
          <StatCard
            title="Total Workflows"
            titleLink={{
              href: '/dashboard/studio',
              label: 'View Studio',
            }}
            value={workflows?.length ?? 0}
            icon={<FaServer className="text-teal-500" />}
            subtitle="Automations configured"
            loading={workflowsLoading}
            className="border-l-4 border-l-teal-500"
          />
        </div>

        {/* Additional Stats and Charts Section */}
        {stats && !loading && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Agent Status Overview */}
            <Card className="p-6" shadow="medium" rounded="medium">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                <FaServer className="text-gray-500" />
                Execution Pool Overview
              </h2>
              <div className="space-y-4">
                <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <span className="text-gray-700 dark:text-gray-300">
                    Online Agents
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{stats.agents.online}</span>
                    <ActivityIndicator active={true} />
                  </div>
                </div>
                <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <span className="text-gray-700 dark:text-gray-300">
                    Total Agents
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">
                      {stats.agents.total || 0}
                    </span>
                  </div>
                </div>
                {stats.agents.metadata.length > 0 && (
                  <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <span className="text-gray-700 dark:text-gray-300">
                      Recent Activity
                    </span>
                    <span className="text-sm text-gray-500">
                      {stats.agents.logs.length} logs
                    </span>
                  </div>
                )}
              </div>
            </Card>

            {/* Runner Devices Info */}
            <Card className="p-6" shadow="medium" rounded="medium">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                <FaServer className="text-violet-500" />
                Connected Runner Devices
              </h2>
              <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                {runnersLoading ? (
                  <div className="text-center py-6 text-gray-400">Loading runner devices...</div>
                ) : runners.length === 0 ? (
                  <div className="space-y-3 bg-orange-50 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-900/60 p-4 rounded-xl">
                    <div className="text-xs text-orange-600 dark:text-orange-400 font-semibold">
                      No runner devices connected yet. Download and install the runner agent on your machine to execute workflows.
                    </div>
                    <Button
                      href="/dashboard/studio/agents?tab=runners"
                      variant="primary"
                      size="sm"
                      className="inline-flex items-center gap-2">
                      Download &amp; Connect Runner
                    </Button>
                  </div>
                ) : (
                  runners.map((r) => (
                    <div key={r.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700">
                      <div>
                        <div className="font-bold text-sm text-gray-800 dark:text-gray-200">{r.name}</div>
                        <div className="text-xs text-gray-500 mt-0.5">Platform: {r.os?.join(', ') || 'Windows'}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={clsx(
                          "w-2 h-2 rounded-full",
                          r.status === 'online' ? "bg-green-500 animate-pulse" : "bg-gray-400"
                        )} />
                        <span className="text-xs font-bold uppercase text-gray-500">{r.status}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>
        )}

        {/* Node Distribution Analytics Row */}
        {nodeAnalytics && nodeAnalytics.length > 0 && (
          <Card className="p-6 mt-6" shadow="medium" rounded="medium">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                <FaServer className="text-teal-500" />
                Node Type Analytics (Relational Indexing)
              </h2>
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 px-3 py-1 rounded-full">
                Queried from workflow_nodes table
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
              {nodeAnalytics.map((item) => (
                <div
                  key={item.type}
                  className="p-4 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-center">
                  <div className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1">
                    {item.type}
                  </div>
                  <div className="text-2xl font-extrabold text-blue-600 dark:text-blue-400">
                    {item.count}
                  </div>
                  <div className="text-xs text-gray-400 mt-1">
                    active node{item.count === 1 ? '' : 's'}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}


        {/* Loading State */}
        {(loading || workflowsLoading) && (
          <div className="text-center py-12">
            <FaSync className="w-8 h-8 text-blue-500 animate-spin mx-auto mb-4" />
            <p className="text-gray-600 dark:text-gray-400">
              Loading runner and agent data...
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
