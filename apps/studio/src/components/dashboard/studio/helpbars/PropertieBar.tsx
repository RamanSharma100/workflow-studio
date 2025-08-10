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
import type { WorkflowStep } from '@/types/workflow';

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
    state: { selectedStepId, steps: nodes },
    dispatch,
  } = useWorkflow();

  const selectedNode = TreeArrayHelpers.findNode(nodes, selectedStepId!);

  const handleClick = (event: React.MouseEvent) => {
    event.stopPropagation();
  };

  const updateNodeProperty = (property: string, value: any) => {
    if (!selectedNode) return;

    const updatedNodes = TreeArrayHelpers.updateNode<WorkflowStep>(
      nodes,
      selectedNode.id,
      {
        ...selectedNode,
        [property]: value,
      }
    );

    dispatch({ type: 'UPDATE_STEP', payload: updatedNodes });
  };

  const updateNodeProps = (property: string, value: any) => {
    if (!selectedNode) return;

    const updatedNodes = TreeArrayHelpers.updateNode<WorkflowStep>(
      nodes,
      selectedNode.id,
      {
        ...selectedNode,
        props: {
          ...selectedNode.props,
          [property]: value,
        },
      }
    );

    dispatch({ type: 'UPDATE_STEP', payload: updatedNodes });
  };

  const deleteNode = () => {
    if (
      !selectedNode ||
      selectedNode.type === 'root' ||
      selectedNode.type === 'end'
    )
      return;

    const updatedNodes = TreeArrayHelpers.deleteNode(nodes, selectedNode.id);
    dispatch({ type: 'REMOVE_STEP', payload: updatedNodes });
    dispatch({ type: 'SET_SELECTED_STEP', payload: null });
  };

  const duplicateNode = () => {
    if (!selectedNode) return;

    const newNode = {
      ...selectedNode,
      id: crypto.randomUUID(),
      title: `${selectedNode.title || selectedNode.type} (Copy)`,
      props: {
        ...selectedNode.props,
        position: {
          x: selectedNode.props.position.x + 50,
          y: selectedNode.props.position.y + 50,
        },
      },
    };

    const updatedNodes = [...nodes, newNode];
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
            {selectedNode.type !== 'root' && selectedNode.type !== 'end' && (
              <>
                <button
                  onClick={duplicateNode}
                  className="p-1.5 rounded hover:bg-[var(--color-border)] transition-colors"
                  title="Duplicate">
                  <DuplicateIcon className="w-4 h-4 text-[var(--color-text-muted)]" />
                </button>
                <button
                  onClick={deleteNode}
                  className="p-1.5 rounded hover:bg-[var(--color-border)] transition-colors"
                  title="Delete">
                  <TrashIcon className="w-4 h-4 text-[var(--color-text-muted)]" />
                </button>
              </>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-[var(--color-primary)]"></div>
          <span className="text-sm font-medium text-[var(--color-text)] capitalize">
            {selectedNode.type}{' '}
            {selectedNode.app !== 'none' && `(${selectedNode.app})`}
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
              Type
            </label>
            <select
              value={selectedNode.type}
              onChange={(e) => updateNodeProperty('type', e.target.value)}
              className="w-full px-3 py-2 border rounded-md bg-transparent text-[var(--color-text)] border-[var(--color-border)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]">
              <option value="click">Click</option>
              <option value="fill">Fill</option>
              <option value="wait">Wait</option>
              <option value="open">Open</option>
              <option value="group">Group</option>
              <option value="end">End</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-[var(--color-text)]">
              Application
            </label>
            <select
              value={selectedNode.app}
              onChange={(e) => updateNodeProperty('app', e.target.value)}
              className="w-full px-3 py-2 border rounded-md bg-transparent text-[var(--color-text)] border-[var(--color-border)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]">
              <option value="none">None</option>
              <option value="browser">Browser</option>
              <option value="input">Input</option>
              <option value="element">Element</option>
            </select>
          </div>

          {selectedNode.app === 'browser' && (
            <div className="space-y-2">
              <label className="text-sm font-medium text-[var(--color-text)]">
                Browser
              </label>
              <select
                value={selectedNode.type}
                onChange={(e) => updateNodeProperty('browser', e.target.value)}
                className="w-full px-3 py-2 border rounded-md bg-transparent text-[var(--color-text)] border-[var(--color-border)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]">
                <option value="chrome">Chrome</option>
                <option value="firefox">Firefox</option>
                <option value="safari">Safari</option>
              </select>
            </div>
          )}
        </PropertySection>

        {/* Element Properties */}
        {(selectedNode.type === 'click' || selectedNode.type === 'fill') && (
          <PropertySection title="Element Properties">
            <Input
              label="CSS Selector"
              value={selectedNode.selector || ''}
              onChange={(e) => updateNodeProperty('selector', e.target.value)}
              placeholder="Enter CSS selector..."
            />

            {selectedNode.type === 'fill' && (
              <Input
                label="Value"
                value={selectedNode.value || ''}
                onChange={(e) => updateNodeProperty('value', e.target.value)}
                placeholder="Enter value to fill..."
              />
            )}
          </PropertySection>
        )}

        {/* Timing Properties */}
        {selectedNode.type === 'wait' && (
          <PropertySection title="Timing Properties">
            <Input
              label="Wait Time (ms)"
              type="number"
              value={selectedNode.time || 1000}
              onChange={(e) =>
                updateNodeProperty('time', parseInt(e.target.value) || 1000)
              }
              placeholder="1000"
            />
          </PropertySection>
        )}

        {/* URL Properties */}
        {selectedNode.type === 'open' && (
          <PropertySection title="URL Properties">
            <Input
              label="URL"
              value={selectedNode.value || ''}
              onChange={(e) => updateNodeProperty('value', e.target.value)}
              placeholder="https://example.com"
            />
          </PropertySection>
        )}

        {/* Position Properties */}
        <PropertySection title="Position" defaultOpen={false}>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="X"
              type="number"
              value={selectedNode.props.position.x}
              onChange={(e) =>
                updateNodeProps('position', {
                  ...selectedNode.props.position,
                  x: parseInt(e.target.value) || 0,
                })
              }
            />
            <Input
              label="Y"
              type="number"
              value={selectedNode.props.position.y}
              onChange={(e) =>
                updateNodeProps('position', {
                  ...selectedNode.props.position,
                  y: parseInt(e.target.value) || 0,
                })
              }
            />
          </div>
        </PropertySection>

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
