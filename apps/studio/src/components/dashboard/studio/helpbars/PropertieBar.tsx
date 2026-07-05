import { useState, useMemo, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import useWorkflow from '@/hooks/useWorkflow';
import { TreeArrayHelpers } from '@/utils';
import { Input } from '@/shared';
import {
  FaChevronDown,
  FaChevronRight,
  FaTrash,
  FaCopy,
  FaInfoCircle,
} from 'react-icons/fa';
import { WorkflowStepSchema, type WorkflowStep } from '@/models/workflow';
import { v4 as uuidv4 } from 'uuid';
import { WorkflowActions } from '@/models/workflow/actions';
import { WorkflowConfigs } from '@/models/workflow/config';
import WebDomainProperties from './properties/WebProperties';
import OSDomainProperties from './properties/OSProperties';
import UtilityDomainProperties from './properties/UtilityProperties';
import clsx from 'clsx';
import PropertyItem from './properties/PropertyItem';
import useAPI from '@/hooks/useAPI';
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
            ? 'max-h-250 pb-4 opacity-100'
            : 'max-h-0 opacity-0 overflow-hidden',
        )}>
        <div className="space-y-3">{children}</div>
      </div>
    </div>
  );
};

const PropertiesBar = () => {
  const api = useAPI(true);
  const {
    state: { selectedStepId, workflow },
    dispatch,
  } = useWorkflow();

  const nodes = workflow.steps;

  const { data: agents = [], isLoading: agentsLoading } = useQuery<AgentDTO[]>({
    queryKey: ['workflow-agent-targets'],
    queryFn: async () => {
      const result = await api.get('/agents');
      return Array.isArray(result) ? result : (result?.data ?? []);
    },
  });

  const selectedNode = useMemo(
    () =>
      selectedStepId
        ? TreeArrayHelpers.findNode<WorkflowStep>(nodes, selectedStepId)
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

      const updatedNodes = TreeArrayHelpers.updateNode<WorkflowStep>(
        nodes,
        selectedNode.id,
        updatedNode,
      );

      dispatch({ type: 'UPDATE_STEP', payload: updatedNodes });
    },
    [selectedNode, nodes, dispatch],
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
    const updatedNodes = TreeArrayHelpers.deleteNode(nodes, selectedNode.id);
    dispatch({ type: 'REMOVE_STEP', payload: updatedNodes });
    dispatch({ type: 'SET_SELECTED_STEP', payload: null });
  };

  const duplicateNode = () => {
    if (!selectedNode) return;
    const newNode: WorkflowStep = WorkflowStepSchema.parse({
      ...selectedNode,
      id: uuidv4(),
      title: `${selectedNode.title || selectedNode.domain} (Copy)`,
      children: [],
    });
    const updatedNodes: WorkflowStep[] = [...nodes, newNode];
    dispatch({ type: 'ADD_STEP', payload: updatedNodes });
    dispatch({ type: 'SET_SELECTED_STEP', payload: newNode.id });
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
        <div className="w-full flex-1 flex flex-col items-center justify-center p-6 text-center">
          <div className="w-14 h-14 bg-surface rounded-full flex items-center justify-center mb-4 border border-border">
            <FaInfoCircle className="w-6 h-6 text-text-muted" />
          </div>
          <h3 className="text-xs font-bold text-text-muted uppercase tracking-widest">
            No Selection
          </h3>
          <p className="text-xs text-text-subtle mt-2 max-w-45 leading-relaxed">
            Select a node to edit its properties and configuration.
          </p>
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
                    const updatedNodes =
                      TreeArrayHelpers.updateNode<WorkflowStep>(
                        nodes,
                        selectedNode.id,
                        updatedNode,
                      );
                    dispatch({ type: 'UPDATE_STEP', payload: updatedNodes });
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
