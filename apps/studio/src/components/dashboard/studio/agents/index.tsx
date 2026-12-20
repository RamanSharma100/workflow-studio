import clsx from 'clsx';
import { useMemo, useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FormProvider, useForm } from 'react-hook-form';
import { useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import {
  FaCheckCircle as FaCircleCheck,
  FaDownload,
  FaPlus,
  FaServer,
  FaSpinner,
  FaTrash,
} from 'react-icons/fa';

import useAPI from '@/hooks/useAPI';
import useToast from '@/hooks/useToast';
import { Button, Card, Field, Modal } from '@/shared';
import { RunnerDownloadPanel } from '@/components/dashboard/RunnerDownloadPanel';
import { AgentService } from '@/services/agent.service';
import type { AgentDTO, agentFormSchema } from './schema';

type AgentFormValues = z.infer<typeof agentFormSchema>;

const defaultValues: AgentFormValues = {
  name: '',
  description: '',
  type: 'agent',
  runnerId: '',
};

const formatDate = (value?: string | null) => {
  if (!value) return 'Never';
  return new Date(value).toLocaleString();
};

const Agents = () => {
  const queryClient = useQueryClient();
  const toast = useToast();
  const api = useAPI(true);

  const form = useForm<AgentFormValues>({
    defaultValues,
    mode: 'onSubmit',
  });

  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'runners' ? 'runners' : 'agents';
  const [activeTab, setActiveTab] = useState<'agents' | 'runners'>(initialTab);
  const [downloadModalOpen, setDownloadModalOpen] = useState(false);

  const handleTabChange = (tab: 'agents' | 'runners') => {
    setActiveTab(tab);
    const next = new URLSearchParams(searchParams);
    if (tab === 'runners') {
      next.set('tab', 'runners');
    } else {
      next.delete('tab');
    }
    setSearchParams(next, { replace: true });
  };

  const {
    data: runners = [],
    isLoading: runnersLoading,
    isRefetching: runnersRefetching,
    error: runnersError,
    refetch: refetchRunners,
  } = useQuery<any[]>({
    queryKey: ['runner-list'],
    queryFn: () => AgentService.getRunners(api),
    refetchInterval: activeTab === 'runners' || downloadModalOpen ? 5000 : false,
  });

  const runnerId = form.watch('runnerId');
  useEffect(() => {
    if (runners.length > 0 && !runnerId) {
      form.setValue('runnerId', runners[0].id);
    }
  }, [runners, runnerId, form]);

  const {
    data: agents = [],
    isLoading: agentsLoading,
    isRefetching: agentsRefetching,
    error,
    refetch,
  } = useQuery<AgentDTO[]>({
    queryKey: ['studio-agents'],
    queryFn: () => AgentService.getAll(api),
  });

  const createMutation = useMutation({
    mutationFn: async (values: AgentFormValues) => {
      return await AgentService.create(api, {
        runner_id: values.runnerId,
        name: values.name.trim(),
        description: values.description?.trim() || '',
        type: values.type.trim() || 'standard',
        capabilities: [],
        metadata: {},
      });
    },
    onSuccess: () => {
      form.reset(defaultValues);
      if (runners.length > 0) {
        form.setValue('runnerId', runners[0].id);
      }
      queryClient.invalidateQueries({ queryKey: ['studio-agents'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      toast.success('Agent created and ready for parallel execution.');
    },
    onError: (mutationError: any) => {
      console.error('Failed to create agent:', mutationError);
      toast.error(mutationError?.message || 'Failed to create agent');
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async (agent: AgentDTO) => {
      return await AgentService.toggleStatus(api, agent.id, !agent.enabled);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['studio-agents'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      toast.success('Agent updated.');
    },
    onError: (mutationError: any) => {
      console.error('Failed to update agent:', mutationError);
      toast.error(mutationError?.message || 'Failed to update agent');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (agent: AgentDTO) => {
      return await AgentService.delete(api, agent.id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['studio-agents'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      toast.success('Agent removed.');
    },
    onError: (mutationError: any) => {
      console.error('Failed to delete agent:', mutationError);
      toast.error(mutationError?.message || 'Failed to delete agent');
    },
  });

  const stats = useMemo(() => {
    const active = agents.filter(
      (agent) => agent.enabled && agent.status !== 'revoked',
    ).length;
    const offline = agents.length - active;

    return {
      total: agents.length,
      active,
      offline,
    };
  }, [agents]);

  const onSubmit = async (values: AgentFormValues) => {
    await createMutation.mutateAsync(values);
  };

  const isBusy = agentsLoading || agentsRefetching;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-blue-500/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.2em] text-blue-600 dark:text-blue-300">
              <FaServer />
              Runner-first agent pool
            </div>
            <h1 className="mt-4 text-3xl font-black text-gray-900 dark:text-white sm:text-4xl">
              Create agents that fan out workflow execution in parallel.
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-gray-600 dark:text-gray-400">
              One runner connects first, then you create execution agents here.
              Those agents are stored and loaded through the secure API so the
              page stays correct after refresh.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <Card className="p-4">
              <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500">
                Total
              </div>
              <div className="mt-2 text-2xl font-black text-gray-900 dark:text-white">
                {stats.total}
              </div>
            </Card>
            <Card className="p-4">
              <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500">
                Active
              </div>
              <div className="mt-2 text-2xl font-black text-green-600 dark:text-green-400">
                {stats.active}
              </div>
            </Card>
            <Card className="p-4">
              <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500">
                Offline
              </div>
              <div className="mt-2 text-2xl font-black text-orange-500">
                {stats.offline}
              </div>
            </Card>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex flex-wrap items-center justify-between border-b border-gray-200 dark:border-gray-800 gap-4 mb-4">
          <div className="flex gap-4">
            <button
              onClick={() => handleTabChange('agents')}
              className={clsx(
                'px-4 py-2.5 text-sm font-bold border-b-2 transition-colors -mb-[2px]',
                activeTab === 'agents'
                  ? 'border-violet-600 text-violet-600 dark:text-violet-400 font-extrabold'
                  : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400'
              )}
            >
              Agent Management
            </button>
            <button
              onClick={() => handleTabChange('runners')}
              className={clsx(
                'px-4 py-2.5 text-sm font-bold border-b-2 transition-colors -mb-[2px]',
                activeTab === 'runners'
                  ? 'border-violet-600 text-violet-600 dark:text-violet-400 font-extrabold'
                  : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400'
              )}
            >
              Runner Devices
            </button>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setDownloadModalOpen(true)}
            className="mb-2 flex items-center gap-2">
            <FaDownload className="text-violet-500" />
            Download Runner Agent
          </Button>
        </div>

        {activeTab === 'agents' && (
          <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
            <Card className="p-6" shadow="medium" rounded="xl">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                    Add a new agent
                  </h2>
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    Use comma-separated environments to mark where this agent can
                    run.
                  </p>
                </div>
                <div className="rounded-2xl bg-blue-500/10 p-3 text-blue-600 dark:text-blue-300">
                  <FaPlus />
                </div>
              </div>

              <FormProvider {...form}>
                <form
                  className="mt-6 space-y-5"
                  onSubmit={form.handleSubmit(onSubmit)}>
                  <Field
                    name="name"
                    label="Agent name"
                    placeholder="e.g. Finance Desktop Agent"
                  />

                  <Field
                    name="description"
                    label="Description"
                    type="textarea"
                    placeholder="Short note about what this agent does"
                    rows={3}
                  />

                  <div className="flex flex-col gap-1 px-1">
                    <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                      Agent type
                    </label>
                    <select
                      {...form.register('type')}
                      className="w-full px-3 py-2 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-sm text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-1 focus:ring-violet-500"
                    >
                      <option value="agent">Agent (Standard Branch Worker)</option>
                      <option value="tool">Tool (Functional Utility Worker)</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1 px-1">
                    <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                      Target Runner Device
                    </label>
                    {runnersLoading ? (
                      <div className="text-xs text-gray-400">Loading runners...</div>
                    ) : runners.length === 0 ? (
                      <div className="text-xs text-orange-500 font-semibold bg-orange-50 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-900/60 p-2.5 rounded-xl">
                        No runners connected yet. Please start a runner on your device first.
                      </div>
                    ) : (
                      <select
                        {...form.register('runnerId')}
                        className="w-full px-3 py-2 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-sm text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-1 focus:ring-violet-500"
                      >
                        {runners.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name} ({r.os?.join(', ') || 'unknown OS'}) - {r.status}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div className="rounded-2xl border border-dashed border-blue-200 bg-blue-50/70 p-4 text-sm text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-100">
                    The runner stays connected once. Agents are created and loaded
                    through the API, so refreshes keep the same source of truth.
                  </div>

                  <div className="flex items-center justify-end gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => form.reset(defaultValues)}
                      disabled={createMutation.isPending}>
                      Reset
                    </Button>
                    <Button
                      type="submit"
                      variant="primary"
                      loading={createMutation.isPending}
                      className="flex items-center gap-2">
                      <FaPlus />
                      Create Agent
                    </Button>
                  </div>
                </form>
              </FormProvider>
            </Card>

            <Card className="p-6" shadow="medium" rounded="xl">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                    Execution pool
                  </h2>
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    Active agents are ready to pick up workflow branches in
                    parallel.
                  </p>
                </div>
                <Button
                  variant="outline"
                  onClick={() => refetch()}
                  loading={agentsRefetching}
                  disabled={isBusy}
                  className="flex items-center gap-2">
                  <FaSpinner
                    className={clsx(
                      'text-sm',
                      agentsRefetching && 'animate-spin',
                    )}
                  />
                  Refresh
                </Button>
              </div>

              {error && (
                <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-200">
                  Unable to load agents from the secure API.
                </div>
              )}

              {isBusy ? (
                <div className="mt-6 flex items-center justify-center py-12 text-gray-500 dark:text-gray-400">
                  <FaSpinner className="mr-3 animate-spin" /> Loading agents...
                </div>
              ) : agents.length === 0 ? (
                <div className="mt-6 rounded-3xl border border-dashed border-gray-300 bg-gray-50 p-8 text-center dark:border-gray-700 dark:bg-gray-800/40">
                  <FaCircleCheck className="mx-auto text-4xl text-green-500" />
                  <h3 className="mt-4 text-lg font-bold text-gray-900 dark:text-white">
                    No agents yet
                  </h3>
                  <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                    Add the first agent to start splitting workflow branches
                    across multiple workers.
                  </p>
                </div>
              ) : (
                <div className="mt-6 space-y-4">
                  {agents.map((agent) => {
                    const statusLabel =
                      agent.status || (agent.enabled ? 'online' : 'offline');

                    return (
                      <div
                        key={agent.id}
                        className="rounded-3xl border border-gray-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md dark:border-gray-700 dark:bg-gray-800">
                        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                          <div className="space-y-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                                {agent.name}
                              </h3>
                              <span
                                className={clsx(
                                  'rounded-full px-3 py-1 text-[11px] font-black uppercase tracking-[0.2em]',
                                  agent.enabled && agent.status !== 'revoked'
                                    ? 'bg-green-500/10 text-green-600 dark:text-green-300'
                                    : 'bg-gray-500/10 text-gray-500 dark:text-gray-400',
                                )}>
                                {statusLabel}
                              </span>
                            </div>

                            <div className="flex flex-wrap gap-2">
                              {agent.capabilities?.length ? (
                                agent.capabilities.map((capability, index) => (
                                  <span
                                    key={`${agent.id}-${index}`}
                                    className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-700 dark:bg-gray-700 dark:text-gray-200">
                                    {typeof capability === 'string'
                                      ? capability
                                      : JSON.stringify(capability)}
                                  </span>
                                ))
                              ) : (
                                <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-700 dark:bg-gray-700 dark:text-gray-200">
                                  {agent.type || 'standard'}
                                </span>
                              )}
                            </div>

                            <div className="grid grid-cols-1 gap-3 text-sm text-gray-500 dark:text-gray-400 sm:grid-cols-2">
                              <div>
                                <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-gray-400">
                                  Created
                                </div>
                                <div className="mt-1">
                                  {formatDate(agent.created_at)}
                                </div>
                              </div>
                              <div>
                                <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-gray-400">
                                  Last updated
                                </div>
                                <div className="mt-1">
                                  {formatDate(agent.updated_at)}
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 self-start">
                            <Button
                              variant={agent.enabled ? 'outline' : 'primary'}
                              size="sm"
                              onClick={() => toggleMutation.mutate(agent)}
                              loading={toggleMutation.isPending}
                              className="flex items-center gap-2">
                              {agent.enabled ? 'Pause' : 'Activate'}
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => deleteMutation.mutate(agent)}
                              loading={deleteMutation.isPending}
                              className="flex items-center gap-2">
                              <FaTrash />
                              Delete
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          </div>
        )}

        {activeTab === 'runners' && (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {runnersLoading ? (
              <div className="text-center py-12 col-span-full text-gray-500">
                <FaSpinner className="animate-spin inline mr-2 text-xl" /> Loading runner devices...
              </div>
            ) : runnersError ? (
              <Card className="p-6 col-span-full border border-red-200 bg-red-50/70 dark:border-red-900/60 dark:bg-red-950/30" shadow="medium" rounded="xl">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="text-sm text-red-700 dark:text-red-200">
                    Unable to load runner devices from the API.
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => refetchRunners()}
                    loading={runnersRefetching}
                  >
                    Retry
                  </Button>
                </div>
              </Card>
            ) : runners.length === 0 ? (
              <Card className="p-8 col-span-full border border-dashed border-gray-300 dark:border-gray-700" shadow="medium" rounded="xl">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-11 h-11 rounded-2xl bg-violet-500/10 text-violet-500 flex items-center justify-center shrink-0">
                    <FaServer className="text-xl" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                      Connect your first runner device
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Download and install the Workflow Runner Agent on Windows, macOS, or Linux, then approve it in your browser.
                    </p>
                  </div>
                </div>
                <RunnerDownloadPanel
                  onRefresh={() => refetchRunners()}
                  isRefreshing={runnersRefetching}
                  runnerCount={runners.length}
                />
              </Card>
            ) : (
              runners.map((r) => {
                const isOnline = r.status === 'online';
                const assignedAgents = agents.filter((a) => a.runner_id === r.id);

                return (
                  <Card key={r.id} className="p-6 flex flex-col justify-between" shadow="medium" rounded="xl">
                    <div className="space-y-4">
                      {/* Runner Header */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="text-lg font-black text-gray-900 dark:text-white truncate">
                            {r.name}
                          </h3>
                          <div className="flex items-center gap-2 mt-1.5">
                            <span className={clsx(
                              "w-2 h-2 rounded-full",
                              isOnline ? "bg-green-500 animate-pulse" : "bg-gray-400"
                            )} />
                            <span className="text-xs uppercase tracking-wider font-bold text-gray-500">
                              {r.status}
                            </span>
                          </div>
                        </div>
                        <span className="text-[10px] font-black uppercase bg-violet-100 text-violet-800 px-2 py-0.5 rounded-full whitespace-nowrap">
                          {r.os?.join(', ') || 'Windows'}
                        </span>
                      </div>

                      {/* Device Last Seen */}
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        <span className="font-bold text-gray-400 block uppercase text-[10px] tracking-wider mb-0.5">Last Seen</span>
                        <span>{formatDate(r.last_seen_at)}</span>
                      </div>

                      {/* Assigned Agents */}
                      <div className="space-y-2 border-t border-gray-100 dark:border-gray-800 pt-3">
                        <span className="font-bold text-gray-400 block uppercase text-[10px] tracking-wider mb-1">
                          Active Agents ({assignedAgents.length})
                        </span>
                        {assignedAgents.length === 0 ? (
                          <div className="text-xs italic text-gray-400">
                            No agents bound to this runner.
                          </div>
                        ) : (
                          <div className="space-y-1.5">
                            {assignedAgents.map((agent) => (
                              <div key={agent.id} className="flex items-center justify-between bg-gray-50 dark:bg-gray-900/60 p-2 rounded-xl border border-gray-100 dark:border-gray-800">
                                <span className="text-xs font-semibold text-gray-700 dark:text-gray-200 truncate pr-2">
                                  {agent.name}
                                </span>
                                <span className={clsx(
                                  "text-[10px] px-1.5 py-0.5 rounded-full uppercase tracking-wider font-extrabold whitespace-nowrap",
                                  agent.enabled ? "bg-green-500/10 text-green-600" : "bg-gray-200 text-gray-500"
                                )}>
                                  {agent.type}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </Card>
                );
              })
            )}
          </div>
        )}

        <Card className="p-6" shadow="medium" rounded="xl">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            Parallel execution model
          </h2>
          <p className="mt-2 max-w-4xl text-sm leading-6 text-gray-600 dark:text-gray-400">
            The runner stays connected as the device anchor. Agents are the work
            units you create in Studio, and workflow execution updates the
            canvas step status live so you can see which steps are running,
            completed, or failed.
          </p>
        </Card>
      </div>

      <Modal
        isOpen={downloadModalOpen}
        onClose={() => setDownloadModalOpen(false)}
        title="Download Workflow Runner Agent"
        className="!max-w-2xl">
        <RunnerDownloadPanel
          compact
          onRefresh={() => refetchRunners()}
          isRefreshing={runnersRefetching}
          runnerCount={runners.length}
        />
      </Modal>
    </div>
  );
};

export default Agents;
