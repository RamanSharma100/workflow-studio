import { useState } from 'react';
import useWorkflow from '@/hooks/useWorkflow';
import { TreeArrayHelpers } from '@/utils';
import Input from '@/shared/ui/Input';
import {
  FaChevronDown as ChevronDownIcon,
  FaChevronRight as ChevronRightIcon,
  FaTrashAlt as TrashIcon,
  FaCopy as DuplicateIcon,
} from 'react-icons/fa';
import { WorkflowStepSchema, type WorkflowStep } from '@/models/workflow';
import { v4 as uuidv4 } from 'uuid';
import { WorkflowActions } from '@/models/workflow/actions';
import { WorkflowConfigs } from '@/models/workflow/config';
import WebDomainProperties from './properties/WebProperties';
import { Button } from '@/shared';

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
    <div className="border-b border-[var(--color-border)] last:border-b-0">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between py-2 px-0 text-sm font-medium text-[var(--color-text)] hover:text-[var(--color-primary)] transition-colors">
        <span>{title}</span>
        {isOpen ? (
          <ChevronDownIcon className="w-4 h-4" />
        ) : (
          <ChevronRightIcon className="w-4 h-4" />
        )}
      </button>
      {isOpen && <div className="pb-3 space-y-3">{children}</div>}
    </div>
  );
};

const PropertiesBar = () => {
  const {
    state: {
      selectedStepId,
      workflow: { steps: nodes },
    },
    dispatch,
  } = useWorkflow();

  const selectedNode = TreeArrayHelpers.findNode<WorkflowStep>(
    nodes,
    selectedStepId!,
  );

  const handleClick = (event: React.MouseEvent) => {
    event.stopPropagation();
  };

  const updateNodeProperty = (property: string, value: any) => {
    if (!selectedNode) return;

    console.log('Updating property:', property, 'to value:', value);

    let updatedProperty = property;
    let updatedValue = value;

    if (property.includes('.')) {
      const keys = property.split('.');
      updatedProperty = keys[0];
      const originalValue =
        selectedNode[updatedProperty as keyof typeof selectedNode];
      updatedValue =
        typeof originalValue === 'object' && originalValue !== null
          ? { ...originalValue }
          : {};
      let current = updatedValue;

      for (let i = 1; i < keys.length - 1; i++) {
        if (!(keys[i] in current)) {
          current[keys[i]] = {};
        }
        current = current[keys[i]];
      }
      current[keys[keys.length - 1]] = value;

      console.log('Nested property update:', updatedProperty, updatedValue);
    }

    const updatedNodes = TreeArrayHelpers.updateNode<WorkflowStep>(
      nodes,
      selectedNode.id,
      {
        ...selectedNode,
        [updatedProperty]: updatedValue,
      },
    );

    dispatch({ type: 'UPDATE_STEP', payload: updatedNodes });
  };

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
      position: {
        x: (selectedNode.position?.x || 0) + 50,
        y: (selectedNode.position?.y || 0) + 50,
      },
    });

    const updatedNodes: WorkflowStep[] = [...nodes, newNode];
    dispatch({ type: 'ADD_STEP', payload: updatedNodes });
    dispatch({ type: 'SET_SELECTED_STEP', payload: newNode.id });
  };

  if (!selectedNode) {
    return null;
    //   return (
    //     <div
    //       className="h-full p-4 overflow-y-auto bg-[var(--color-bg-secondary)]"
    //       data-properties-bar
    //       onClick={handleClick}>
    //       <div className="flex flex-col items-center justify-center h-full text-center">
    //         <div className="w-16 h-16 bg-[var(--color-border)] rounded-lg flex items-center justify-center mb-4">
    //           <svg
    //             className="w-8 h-8 text-[var(--color-text-muted)]"
    //             fill="none"
    //             stroke="currentColor"
    //             viewBox="0 0 24 24">
    //             <path
    //               strokeLinecap="round"
    //               strokeLinejoin="round"
    //               strokeWidth={2}
    //               d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
    //             />
    //           </svg>
    //         </div>
    //         <h3 className="text-lg font-medium text-[var(--color-text)] mb-2">
    //           No Selection
    //         </h3>
    //         <p className="text-sm text-[var(--color-text-muted)]">
    //           Select a node to view and edit its properties
    //         </p>
    //       </div>
    //     </div>
    //   );
  }

  return (
    <div
      className="h-full overflow-y-auto bg-[var(--color-bg-secondary)]"
      data-properties-bar
      onClick={handleClick}>
      {/* Header */}
      <div className="sticky top-0 z-10 bg-[var(--color-bg-secondary)] border-b border-[var(--color-border)] p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-[var(--color-text)]">
            Properties
          </h2>
          <div className="flex items-center gap-1">
            {selectedNode.domain !== 'terminal' && (
              <>
                <Button
                  onClick={duplicateNode}
                  variant="icon"
                  className="p-1.5 rounded !hover:bg-[var(--color-border)] transition-colors"
                  title="Duplicate">
                  <DuplicateIcon className="w-4 h-4 !text-[var(--color-text-muted)]" />
                </Button>
                <Button
                  onClick={deleteNode}
                  variant="icon"
                  className="p-1.5 rounded !hover:bg-[var(--color-border)] transition-colors"
                  title="Delete">
                  <TrashIcon className="w-4 h-4 text-[var(--color-text-muted)]" />
                </Button>
              </>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-[var(--color-primary)]"></div>
          <span className="text-sm font-medium text-[var(--color-text)] capitalize">
            {selectedNode.domain}{' '}
          </span>
        </div>
      </div>

      {/* Properties Content */}
      <div className="p-4 space-y-4">
        {/* Basic Properties */}
        <PropertySection title="Basic Properties">
          <Input
            label="Title"
            value={selectedNode.title || ''}
            onChange={(e) => updateNodeProperty('title', e.target.value)}
            placeholder="Enter step title..."
          />

          <div className="space-y-2">
            <label className="text-sm font-medium text-[var(--color-text)]">
              Action
            </label>
            <select
              value={selectedNode.action}
              onChange={(e) => updateNodeProperty('type', e.target.value)}
              className="w-full px-3 py-2 border rounded-md bg-transparent text-[var(--color-text)] border-[var(--color-border)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]">
              {WorkflowActions[
                selectedNode.domain as keyof typeof WorkflowActions
              ]?.options?.map((action, index) => (
                <option key={action + '' + index} value={action}>
                  {action.charAt(0).toUpperCase() + action.slice(1)}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-[var(--color-text)]">
              Domain
            </label>
            <select
              value={selectedNode.domain}
              onChange={(e) => updateNodeProperty('domain', e.target.value)}
              className="w-full px-3 py-2 border rounded-md bg-transparent text-[var(--color-text)] border-[var(--color-border)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]">
              {['web', 'os', 'none'].map((domain) => (
                <option key={domain} value={domain}>
                  {domain.charAt(0).toUpperCase() + domain.slice(1)}
                </option>
              ))}
            </select>
          </div>

          {selectedNode.domain === 'web' && (
            <div className="space-y-2">
              <label className="text-sm font-medium text-[var(--color-text)]">
                Browser
              </label>
              <select
                value={selectedNode.browser.name || 'chrome'}
                onChange={(e) =>
                  updateNodeProperty('browser.name', e.target.value)
                }
                className="w-full px-3 py-2 border rounded-md bg-transparent text-[var(--color-text)] border-[var(--color-border)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]">
                {WorkflowConfigs.Browser.shape.name.options.map((browser) => (
                  <option key={browser} value={browser}>
                    {browser.charAt(0).toUpperCase() + browser.slice(1)}
                  </option>
                ))}
              </select>
            </div>
          )}
        </PropertySection>

        {selectedNode.domain !== 'terminal' &&
          !['close', 'open'].includes(selectedNode.action) && (
            <PropertySection title="Configurations">
              {selectedNode.domain === 'web' && (
                <WebDomainProperties step={selectedNode} />
              )}
            </PropertySection>
          )}

        {/* Advanced Properties */}
        <PropertySection title="Advanced" defaultOpen={false}>
          <div className="space-y-2">
            <label className="text-sm font-medium text-[var(--color-text)]">
              Node ID
            </label>
            <input
              value={selectedNode.id}
              readOnly
              className="w-full px-3 py-2 border rounded-md bg-[var(--color-bg)] text-[var(--color-text-muted)] border-[var(--color-border)] cursor-not-allowed"
            />
          </div>

          {selectedNode.parentId && (
            <div className="space-y-2">
              <label className="text-sm font-medium text-[var(--color-text)]">
                Parent ID
              </label>
              <input
                value={selectedNode.parentId}
                readOnly
                className="w-full px-3 py-2 border rounded-md bg-[var(--color-bg)] text-[var(--color-text-muted)] border-[var(--color-border)] cursor-not-allowed"
              />
            </div>
          )}
        </PropertySection>
      </div>
    </div>
  );
};

export default PropertiesBar;
