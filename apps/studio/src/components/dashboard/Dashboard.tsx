import { DashboardService } from '@/services/dashboard.service';
import { ActivityIndicator, Button, Card, StatCard } from '@/shared';
import {
  FaUsers,
  FaUserCheck,
  FaUserClock,
  FaChartLine,
  FaServer,
  FaSync,
  FaExclamationTriangle,
} from 'react-icons/fa';
import { LuActivity } from 'react-icons/lu';
import { FaPlus } from 'react-icons/fa';
import useAuth from '@/hooks/useAuth';
import useAPI from '@/hooks/useAPI';
import { useQuery } from '@tanstack/react-query';
import { WorkflowService } from '@/services/workflow.service';

const Dashboard = () => {
  const { user } = useAuth();

  const {
    data: stats,
    isLoading: loading,
    isRefetching,
    refetch,
  } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: async () => {
      return await DashboardService.getStats();
    },
  });

  const api = useAPI(true);

  const {
    data: workflows,
    isLoading: workflowsLoading,
    isRefetching: workflowsRefetching,
    refetch: refetchWorkflows,
    error: workflowsError,
  } = useQuery({
    queryKey: ['dashboard-workflows'],
    queryFn: async () => await WorkflowService.getAll(api),
    // refetchInterval: 5000,
    // refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
    retry: 1,
  });

  // Log error if workflows fail to load
  if (workflowsError) {
    console.error('❌ Dashboard workflows error:', workflowsError);
  }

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
              Overview of your agents and system status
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
            title="Total Agents"
            titleLink={{
              href: '/dashboard/studio/agents',
              label: 'Manage Agents',
            }}
            value={stats?.agents.total || 0}
            icon={<FaUsers className="text-blue-500" />}
            subtitle="All registered agents"
            loading={loading}
            className="border-l-4 border-l-blue-500"
          />

          <StatCard
            title="Active Agents"
            value={stats?.agents.online || 0}
            icon={<FaUserCheck className="text-green-500" />}
            subtitle="Currently online"
            loading={loading}
            className="border-l-4 border-l-green-500"
          />

          <StatCard
            title="Inactive Agents"
            value={(stats?.agents?.total || 0) - (stats?.agents.online || 0)}
            icon={<FaUserClock className="text-orange-500" />}
            subtitle="Offline or disabled"
            loading={loading}
            className="border-l-4 border-l-orange-500"
          />

          <StatCard
            title="Activity Rate (In Development)"
            value={
              stats?.agents.total
                ? `${Math.round(
                    (stats.agents.online / stats.agents.total) * 100,
                  )}%`
                : '0%'
            }
            icon={<LuActivity className="text-purple-500" />}
            subtitle="Overall availability"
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
                Agent Status Overview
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

            {/* System Health */}
            <Card className="p-6" shadow="medium" rounded="medium">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                <FaChartLine className="text-green-500" />
                System Health
              </h2>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-gray-600 dark:text-gray-400">
                    Agent Distribution (In Development)
                  </span>
                  <div className="w-32 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                    <div
                      className="bg-green-500 h-2 rounded-full transition-all duration-500"
                      style={{
                        width:
                          stats.agents.total > 0
                            ? `${
                                (stats.agents.online / stats.agents.total) * 100
                              }%`
                            : '0%',
                      }}></div>
                  </div>
                </div>

                {stats.agents.total === 0 && (
                  <div className="text-center py-8">
                    <FaExclamationTriangle className="w-12 h-12 text-yellow-500 mx-auto mb-4" />
                    <p className="text-gray-600 dark:text-gray-400">
                      No agents registered yet. Get started by adding your first
                      agent.
                    </p>
                  </div>
                )}

                {stats.agents.inactive > 0 && stats.agents.total > 0 && (
                  <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
                    <div className="flex items-center gap-2 text-yellow-800 dark:text-yellow-200">
                      <FaExclamationTriangle className="w-4 h-4" />
                      <span className="font-medium">Attention Needed</span>
                    </div>
                    <p className="text-yellow-700 dark:text-yellow-300 text-sm mt-1">
                      {stats.agents.inactive} agent(s) are currently inactive
                      and may require attention.
                    </p>
                  </div>
                )}
              </div>
            </Card>
          </div>
        )}

        {/* Loading State */}
        {(loading || workflowsLoading) && (
          <div className="text-center py-12">
            <FaSync className="w-8 h-8 text-blue-500 animate-spin mx-auto mb-4" />
            <p className="text-gray-600 dark:text-gray-400">
              Loading dashboard data...
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
