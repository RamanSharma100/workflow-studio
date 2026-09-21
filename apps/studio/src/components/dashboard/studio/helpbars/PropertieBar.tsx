import { useState, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import useWorkflow from '@/hooks/useWorkflow';
import { TreeArrayHelpers } from '@/utils';
import { Input } from '@/shared';
import {
  FaChevronDown,
  FaChevronRight,
  FaTrash,
  FaCopy,
  FaPlus,
  FaSync,
  FaExclamationTriangle,
} from 'react-icons/fa';
import { WorkflowStepSchema, type WorkflowStep } from '@/models/workflow';
import { v4 as uuidv4 } from 'uuid';
import { WorkflowActions } from '@/models/workflow/actions';
import { WorkflowConfigs } from '@/models/workflow/config';
import WebDomainProperties from './properties/WebProperties';
import OSDomainProperties from './properties/OSProperties';
import UtilityDomainProperties from './properties/UtilityProperties';
import LogicDomainProperties from './properties/LogicProperties';
import clsx from 'clsx';
import PropertyItem from './properties/PropertyItem';
import useAPI from '@/hooks/useAPI';
import useToast from '@/hooks/useToast';
import { WorkflowService } from '@/services/workflow.service';
import type { AgentDTO } from '../agents/schema';

type PropertySectionProps = {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
};

const PropertySection = ({
  title,
  children,
  defaultOpen = true,
}: PropertySectionProps) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="border-b border-border last:border-b-0 overflow-hidden">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between py-2.5 px-4 text-xs font-bold uppercase tracking-wider text-text-muted hover:text-text transition-colors">
        <span>{title}</span>
        {isOpen ? (
          <FaChevronDown className="w-3 h-3" />
        ) : (
          <FaChevronRight className="w-3 h-3" />
        )}
      </button>
      <div
        className={clsx(
          'transition-all duration-200 ease-in-out px-4',
          isOpen
            ? 'max-h-[1000px] pb-4 opacity-100'
            : 'max-h-0 opacity-0 overflow-hidden',
        )}>
        <div className="space-y-3">{children}</div>
      </div>
    </div>
  );
};

const PropertiesBar = () => {
  const api = useAPI(true);
  const toast = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const {
    state: { selectedStepId, workflow },
    dispatch,
  } = useWorkflow();

  const [isConfirmingDeleteWorkflow, setIsConfirmingDeleteWorkflow] = useState(false);

  const deleteWorkflowMutation = useMutation({
    mutationFn: async () => {
      return await WorkflowService.delete(api, workflow.id);
    },
    onSuccess: () => {
      toast.success('Workflow deleted successfully!');
      queryClient.invalidateQueries({ queryKey: ['dashboard-workflows'] });
      navigate('/dashboard/studio');
    },
    onError: (error: any) => {
      toast.error(`Failed to delete workflow: ${error.message || 'Unknown error'}`);
    },
  });

  const nodes = workflow.steps;

  const { data: agents = [], isLoading: agentsLoading } = useQuery<AgentDTO[]>({
    queryKey: ['workflow-agent-targets'],
    queryFn: async () => {
      const result = await api.get('/agents');
      return Array.isArray(result) ? result : (result?.data ?? []);
    },
  });

  const allAvailableVariables = useMemo(() => {
    const vars = new Set<string>();

    if (workflow?.variables) {
      Object.keys(workflow.variables).forEach((v) => vars.add(v));
    }

    const collectFromSteps = (steps: WorkflowStep[]) => {
      if (!Array.isArray(steps)) return;
      for (const step of steps) {
        if (step?.config) {
          const c = step.config as any;
          if (c.saveAs && typeof c.saveAs === 'string' && c.saveAs.trim() !== '' && c.saveAs !== 'custom') {
            vars.add(c.saveAs.trim());
          }
          if (c.save_as && typeof c.save_as === 'string' && c.save_as.trim() !== '' && c.save_as !== 'custom') {
            vars.add(c.save_as.trim());
          }
          if (c.variableName && typeof c.variableName === 'string' && c.variableName.trim() !== '') {
            vars.add(c.variableName.trim());
          }
          if (step.domain === 'utility' && step.action === 'setVar' && c.name && typeof c.name === 'string' && c.name !== 'custom') {
            vars.add(c.name.trim());
          }
        }
        if (step?.children && Array.isArray(step.children)) {
          collectFromSteps(step.children);
        }
      }
    };

    if (workflow?.steps) {
      collectFromSteps(workflow.steps);
    }

    return Array.from(vars);
  }, [workflow]);

  const selectedNode = useMemo(
    () =>
      selectedStepId
        ? nodes.find((n) => n.id === selectedStepId) ||
          TreeArrayHelpers.findNode<WorkflowStep>(nodes, selectedStepId)
        : null,
    [nodes, selectedStepId],
  );

  const updateNodeProperty = useCallback(
    (property: string, value: any) => {
      if (!selectedNode) return;

      const keys = property.split('.');
      const updatedNode = { ...selectedNode };

      if (keys.length === 1) {
        (updatedNode as any)[keys[0]] = value;
      } else {
        let current: any = updatedNode;
        for (let i = 0; i < keys.length - 1; i++) {
          const key = keys[i];
          current[key] = { ...(current[key] || {}) };
          current = current[key];
        }
        current[keys[keys.length - 1]] = value;
      }

      const updatedNodes = nodes.map((n) =>
        n.id === selectedNode.id ? updatedNode : n,
      );

      dispatch({
        type: 'UPDATE_GRAPH',
        payload: { steps: updatedNodes, edges: workflow.edges || [] },
      });
    },
    [selectedNode, nodes, workflow.edges, dispatch],
  );

  const selectedAgentIds = useMemo(
    () => workflow.settings?.agentIds || [],
    [workflow.settings?.agentIds],
  );

  const toggleAgentTarget = useCallback(
    (agentId: string) => {
      const nextAgentIds = selectedAgentIds.includes(agentId)
        ? []
        : [agentId];

      dispatch({
        type: 'UPDATE_WORKFLOW',
        payload: {
          settings: {
            ...workflow.settings,
            agentIds: nextAgentIds,
            execution: 'sequential',
          },
        },
      });
    },
    [dispatch, selectedAgentIds, workflow.settings],
  );

  const clearTargets = useCallback(() => {
    dispatch({
      type: 'UPDATE_WORKFLOW',
      payload: {
        settings: {
          ...workflow.settings,
          agentIds: [],
          execution: 'sequential',
        },
      },
    });
  }, [dispatch, workflow.settings]);

  const deleteNode = () => {
    if (!selectedNode || selectedNode.domain === 'terminal') return;
    const updatedNodes = nodes.filter((n) => n.id !== selectedNode.id);
    const updatedEdges = (workflow.edges || []).filter(
      (e) => e.source !== selectedNode.id && e.target !== selectedNode.id,
    );
    dispatch({
      type: 'UPDATE_GRAPH',
      payload: { steps: updatedNodes, edges: updatedEdges },
    });
    dispatch({ type: 'SET_SELECTED_STEP', payload: null });
  };

  const duplicateNode = () => {
    if (!selectedNode) return;
    const newId = uuidv4();
    const newNode: WorkflowStep = WorkflowStepSchema.parse({
      ...selectedNode,
      id: newId,
      title: `${selectedNode.title || selectedNode.domain} (Copy)`,
      position: {
        x: (selectedNode.position?.x || 250) + 40,
        y: (selectedNode.position?.y || 50) + 40,
      },
      children: [],
    });
    const updatedNodes: WorkflowStep[] = [...nodes, newNode];
    dispatch({
      type: 'UPDATE_GRAPH',
      payload: { steps: updatedNodes, edges: workflow.edges || [] },
    });
    dispatch({ type: 'SET_SELECTED_STEP', payload: newId });
  };


  return (
    // data-properties-bar on outermost element
    <div
      className="h-full flex flex-col bg-bg border-l border-border transition-all duration-200"
      data-properties-bar>
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-text tracking-tight">
            Execution Targets
          </h2>
          <button
            type="button"
            onClick={clearTargets}
            className="text-[11px] font-bold uppercase tracking-wider text-text-muted hover:text-text">
            Clear
          </button>
        </div>

        <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
          {agentsLoading ? (
            <p className="text-xs text-text-muted">Loading agents...</p>
          ) : agents.length === 0 ? (
            <p className="text-xs text-text-muted">
              No agents available. Create one from the Agents page.
            </p>
          ) : (
            agents.map((agent) => {
              const isSelected = selectedAgentIds.includes(agent.id);
              const disabled =
                agent.status === 'revoked' || agent.enabled === false;

              return (
                <label
                  key={agent.id}
                  className={clsx(
                    'flex items-center justify-between gap-3 rounded-xl border px-3 py-2 text-sm transition-colors cursor-pointer',
                    isSelected
                      ? 'border-violet-400 bg-violet-500/10 text-violet-600 dark:text-violet-400'
                      : 'border-border bg-surface text-text',
                    disabled && 'opacity-50',
                  )}>
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{agent.name}</div>
                    <div className="text-[11px] uppercase tracking-wider text-text-muted">
                      {agent.type || 'standard'}
                    </div>
                  </div>
                  <input
                    type="radio"
                    checked={isSelected}
                    disabled={disabled}
                    onChange={() => toggleAgentTarget(agent.id)}
                    className="h-4 w-4 accent-violet-600 cursor-pointer"
                  />
                </label>
              );
            })
          )}
        </div>

        <div className="mt-3 rounded-xl bg-surface border border-border p-3 text-[11px] text-text-muted leading-relaxed">
          Selected agent target is saved with the workflow. Only one agent target can be selected per workflow task.
        </div>
      </div>

      {!selectedNode ? (
        <div className="flex-1 flex flex-col overflow-y-auto">
          {/* Workflow General Details */}
          <PropertySection title="Workflow Settings" defaultOpen={true}>
            <div className="space-y-4 pt-2">
              <Input
                label="Workflow Name"
                value={workflow.name || ''}
                onChange={(e) =>
                  dispatch({
                    type: 'UPDATE_WORKFLOW',
                    payload: { name: e.target.value },
                  })
                }
                placeholder="Workflow Name"
              />
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-text-muted uppercase tracking-wider">
                  Description
                </label>
                <textarea
                  value={workflow.description || ''}
                  onChange={(e) =>
                    dispatch({
                      type: 'UPDATE_WORKFLOW',
                      payload: { description: e.target.value },
                    })
                  }
                  placeholder="Describe what this workflow does..."
                  className="w-full min-h-20 px-3 py-2 rounded-lg text-sm bg-surface border border-border text-text focus:ring-2 focus:ring-violet-500/20 focus:border-violet-400 outline-none transition-all resize-y"
                />
              </div>
            </div>
          </PropertySection>

          {/* Variables Manager */}
          <PropertySection title="Variables Manager" defaultOpen={true}>
            <div className="space-y-4 pt-2">
              {/* Existing Variables List */}
              <div className="space-y-2">
                <label className="text-[11px] font-bold text-text-muted uppercase tracking-wider block">
                  Defined Variables ({Object.keys(workflow.variables || {}).length})
                </label>
                {Object.keys(workflow.variables || {}).length === 0 ? (
                  <p className="text-xs text-text-subtle italic bg-surface p-3 rounded-xl border border-dashed border-border">
                    No variables defined. Add one below to use in loops, scrapers, or conditionals.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {Object.entries(workflow.variables || {}).map(([key, val]) => (
                      <div
                        key={key}
                        className="flex items-center gap-2 p-2.5 rounded-xl border border-border bg-surface shadow-inner group">
                        <div className="flex-1 min-w-0">
                          <div className="font-mono text-xs font-bold text-violet-600 dark:text-violet-400 truncate">
                            {key}
                          </div>
                          <input
                            type="text"
                            value={val === null || val === undefined ? '' : String(val)}
                            onChange={(e) => {
                              const updatedVars = {
                                ...workflow.variables,
                                [key]: e.target.value,
                              };
                              dispatch({
                                type: 'UPDATE_WORKFLOW',
                                payload: { variables: updatedVars },
                              });
                            }}
                            placeholder="Default value"
                            className="w-full mt-1 px-2 py-1 rounded bg-bg text-xs border border-border outline-none focus:border-violet-400"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const updatedVars = { ...workflow.variables };
                            delete updatedVars[key];
                            dispatch({
                              type: 'UPDATE_WORKFLOW',
                              payload: { variables: updatedVars },
                            });
                          }}
                          className="p-1.5 rounded-lg text-text-muted hover:text-red-500 hover:bg-red-500/10 transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                          title="Delete Variable">
                          <FaTrash className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Add New Variable Form */}
              <div className="p-3.5 rounded-2xl border border-border bg-surface space-y-3">
                <h4 className="text-xs font-bold text-text uppercase tracking-wider">
                  Add New Variable
                </h4>
                <div className="space-y-2">
                  <input
                    type="text"
                    id="new-var-key"
                    placeholder="Variable name (e.g. counter)"
                    className="w-full px-3 py-1.5 rounded-lg text-xs bg-bg border border-border text-text placeholder-text-subtle focus:ring-1 focus:ring-violet-500/20 focus:border-violet-400 outline-none"
                  />
                  <input
                    type="text"
                    id="new-var-val"
                    placeholder="Initial value (e.g. 0)"
                    className="w-full px-3 py-1.5 rounded-lg text-xs bg-bg border border-border text-text placeholder-text-subtle focus:ring-1 focus:ring-violet-500/20 focus:border-violet-400 outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const keyInput = document.getElementById('new-var-key') as HTMLInputElement;
                    const valInput = document.getElementById('new-var-val') as HTMLInputElement;
                    if (!keyInput || !valInput) return;
                    const key = keyInput.value.trim();
                    const val = valInput.value.trim();
                    if (!key) return;
                    
                    // Add variable
                    const updatedVars = {
                      ...(workflow.variables || {}),
                      [key]: val,
                    };
                    dispatch({
                      type: 'UPDATE_WORKFLOW',
                      payload: { variables: updatedVars },
                    });

                    // Clear inputs
                    keyInput.value = '';
                    valInput.value = '';
                  }}
                  className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-bold bg-violet-600 hover:bg-violet-500 text-white shadow-sm active:scale-95 transition-all">
                  <FaPlus className="w-2.5 h-2.5" />
                  Add Variable
                </button>
              </div>
            </div>
          </PropertySection>

          {/* Danger Zone */}
          <PropertySection title="Danger Zone" defaultOpen={false}>
            <div className="p-3.5 rounded-2xl border border-red-500/20 bg-red-500/5 space-y-3 mt-2">
              <div>
                <h4 className="text-xs font-bold text-red-500 flex items-center gap-1.5">
                  <FaExclamationTriangle className="w-3.5 h-3.5" /> Delete Workflow
                </h4>
                <p className="text-[11px] text-text-muted mt-1 leading-relaxed">
                  Permanently delete this entire workflow and all its graph steps. This action cannot be undone.
                </p>
              </div>

              {isConfirmingDeleteWorkflow ? (
                <div className="space-y-2 pt-1">
                  <p className="text-xs font-semibold text-red-400">
                    Are you sure you want to delete &ldquo;{workflow.name}&rdquo;?
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => deleteWorkflowMutation.mutate()}
                      disabled={deleteWorkflowMutation.isPending}
                      className="flex-1 py-1.5 px-3 rounded-lg text-xs font-bold bg-red-600 hover:bg-red-700 text-white transition-colors flex items-center justify-center gap-1.5 shadow-md shadow-red-600/30">
                      {deleteWorkflowMutation.isPending ? (
                        <FaSync className="animate-spin w-3 h-3" />
                      ) : (
                        <FaTrash className="w-2.5 h-2.5" />
                      )}
                      Yes, Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsConfirmingDeleteWorkflow(false)}
                      className="py-1.5 px-3 rounded-lg text-xs font-semibold border border-border bg-surface text-text hover:bg-surface/80 transition-colors">
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsConfirmingDeleteWorkflow(true)}
                  className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold text-red-500 hover:text-white bg-red-500/10 hover:bg-red-600 border border-red-500/20 hover:border-red-600 transition-all">
                  <FaTrash className="w-3 h-3" />
                  Delete Entire Workflow
                </button>
              )}
            </div>
          </PropertySection>
        </div>
      ) : (
        <>
          {/* HEADER */}
          <div className="p-4 border-b border-border">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-text tracking-tight">
                Node Properties
              </h2>
              <div className="flex items-center gap-1">
                <button
                  onClick={duplicateNode}
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-text-muted hover:text-text hover:bg-surface transition-colors"
                  title="Duplicate">
                  <FaCopy className="w-3 h-3" />
                </button>
                <button
                  onClick={deleteNode}
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-text-muted hover:text-red-500 hover:bg-red-500/10 transition-colors"
                  title="Delete">
                  <FaTrash className="w-3 h-3" />
                </button>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-violet-500/15 text-violet-500">
                {selectedNode.domain}
              </span>
              <span className="text-[10px] text-text-muted font-mono">
                {selectedNode.id.split('-')[0]}...
              </span>
            </div>
          </div>

          {/* SECTIONS */}
          <div className="flex-1 overflow-y-auto">
            <PropertySection title="General">
              <Input
                label="Node Title"
                value={selectedNode.title || ''}
                onChange={(e) => updateNodeProperty('title', e.target.value)}
                placeholder="Step Name"
              />

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-text-muted uppercase tracking-wider">
                  Action
                </label>
                <select
                  value={selectedNode.action}
                  onChange={(e) => {
                    const updatedNode = {
                      ...selectedNode,
                      action: e.target.value as any,
                      config: {},
                    };
                    const updatedNodes = nodes.map((n) =>
                      n.id === selectedNode.id ? updatedNode : n,
                    );
                    dispatch({
                      type: 'UPDATE_GRAPH',
                      payload: {
                        steps: updatedNodes,
                        edges: workflow.edges || [],
                      },
                    });
                  }}
                  className="w-full px-3 py-2 rounded-lg text-sm bg-surface border border-border text-text focus:ring-2 focus:ring-violet-500/20 focus:border-violet-400 outline-none transition-all">
                  {WorkflowActions[
                    selectedNode.domain as keyof typeof WorkflowActions
                  ]?.options?.map((action: string) => (
                    <option key={action} value={action}>
                      {action.charAt(0).toUpperCase() + action.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
            </PropertySection>

            {selectedNode.domain !== 'terminal' && (
              <PropertySection title="Configuration">
                {selectedNode.domain === 'web' && (
                  <>
                    <div className="space-y-3 mb-1">
                      <div className="space-y-1.5">
                        <label className="text-[11px] font-bold text-text-muted uppercase tracking-wider">
                          Browser
                        </label>
                        <select
                          value={selectedNode.browser?.name || 'chrome'}
                          onChange={(e) =>
                            updateNodeProperty('browser.name', e.target.value)
                          }
                          className="w-full px-3 py-2 rounded-lg text-sm bg-surface border border-border text-text focus:ring-2 focus:ring-violet-500/20 focus:border-violet-400 outline-none">
                          {WorkflowConfigs.Browser.shape.name.options.map(
                            (browser: string) => (
                              <option key={browser} value={browser}>
                                {browser.charAt(0).toUpperCase() +
                                  browser.slice(1)}
                              </option>
                            ),
                          )}
                        </select>
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={selectedNode.browser?.headless ?? true}
                          onChange={(e) =>
                            updateNodeProperty(
                              'browser.headless',
                              e.target.checked,
                            )
                          }
                          className="form-checkbox h-4 w-4 accent-violet-600"
                        />
                        <label className="text-xs text-text font-medium">
                          Headless Mode (Background)
                        </label>
                      </div>
                    </div>

                    <WebDomainProperties
                      step={selectedNode}
                      onUpdate={updateNodeProperty}
                      variables={allAvailableVariables}
                    />
                  </>
                )}

                {selectedNode.domain === 'os' && (
                  <OSDomainProperties
                    step={selectedNode}
                    onUpdate={updateNodeProperty}
                  />
                )}

                {selectedNode.domain === 'utility' && (
                  <UtilityDomainProperties
                    step={selectedNode}
                    onUpdate={updateNodeProperty}
                    variables={allAvailableVariables}
                  />
                )}

                {selectedNode.domain === 'logic' && (
                  <LogicDomainProperties
                    step={selectedNode}
                    onUpdate={updateNodeProperty}
                    variables={allAvailableVariables}
                  />
                )}

                {selectedNode.domain === 'terminal' && (
                  <PropertyItem
                    label="Step Title"
                    type="text"
                    value={selectedNode.title}
                    onChange={(v) => updateNodeProperty('title', v)}
                    placeholder="Start or End"
                  />
                )}
              </PropertySection>
            )}

            <PropertySection title="Advanced" defaultOpen={false}>
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-text-muted uppercase tracking-wider">
                  Error Handling
                </label>
                <select
                  value={selectedNode.onFail}
                  onChange={(e) => updateNodeProperty('onFail', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg text-sm bg-surface border border-border text-text focus:ring-2 focus:ring-violet-500/20 outline-none transition-colors">
                  <option value="stop">Stop Workflow</option>
                  <option value="continue">Continue with Error</option>
                </select>
              </div>

              <div className="space-y-1.5 pt-1">
                <label className="text-[11px] font-bold text-text-muted uppercase tracking-wider">
                  Technical Details
                </label>
                <div className="p-2 rounded-lg bg-surface border border-border font-mono text-[10px] text-text-muted break-all select-all">
                  ID: {selectedNode.id}
                </div>
              </div>
            </PropertySection>
          </div>
        </>
      )}
    </div>
  );
};

export default PropertiesBar;
