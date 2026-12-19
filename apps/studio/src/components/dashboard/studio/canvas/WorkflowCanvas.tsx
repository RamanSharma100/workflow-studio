import {
  useCallback,
  useMemo,
  useState,
  useEffect,
  useRef,
  type DragEvent,
} from 'react';
import {
  ReactFlow,
  ReactFlowProvider,
  useNodesState,
  useEdgesState,
  addEdge,
  useReactFlow,
  Background,
  BackgroundVariant,
  type Connection,
  type Edge,
  type Node,
  type OnNodesChange,
  type OnEdgesChange,
  applyNodeChanges,
  applyEdgeChanges,
} from '@xyflow/react';
import { v4 as uuidv4 } from 'uuid';
import clsx from 'clsx';
import {
  FaGlobe,
  FaTerminal,
  FaClock,
  FaCodeBranch,
  FaTimes,
  FaDownload,
  FaSync,
  FaSearch,
  FaMousePointer,
  FaKeyboard,
  FaCamera,
  FaCogs,
  FaPlus,
} from 'react-icons/fa';

import type { WorkflowStep, FlowEdge } from '@/models/workflow';
import { WorkflowStepSchema } from '@/models/workflow';
import useWorkflow from '@/hooks/useWorkflow';
import useWorkflowStatusStream from '@/hooks/useWorkflowStatusStream';
import { autoLayoutGraph } from '@/utils';

import {
  WebServiceNode,
  OSServiceNode,
  TriggerNode,
  UtilityNode,
  LogicNode,
} from './nodes';
import { ExecutionEdge } from './edges/ExecutionEdge';

import type { NodeTypes, EdgeTypes } from '@xyflow/react';

const nodeTypes: NodeTypes = {
  web: WebServiceNode as any,
  os: OSServiceNode as any,
  terminal: TriggerNode as any,
  utility: UtilityNode as any,
  logic: LogicNode as any,
  webService: WebServiceNode as any,
  osService: OSServiceNode as any,
  trigger: TriggerNode as any,
  default: WebServiceNode as any,
};

const edgeTypes: EdgeTypes = {
  smoothstep: ExecutionEdge as any,
  default: ExecutionEdge as any,
};

const STEP_OPTIONS = [
  {
    category: 'web',
    type: 'open',
    label: 'Open Browser',
    desc: 'Start an automated Chromium session',
    icon: <FaGlobe className="text-violet-400 w-4 h-4" />,
  },
  {
    category: 'web',
    type: 'navigate',
    label: 'Navigate URL',
    desc: 'Go to website or application URL',
    icon: <FaGlobe className="text-blue-400 w-4 h-4" />,
  },
  {
    category: 'web',
    type: 'click',
    label: 'Click Element',
    desc: 'Click a button, link or element',
    icon: <FaMousePointer className="text-indigo-400 w-4 h-4" />,
  },
  {
    category: 'web',
    type: 'type',
    label: 'Type Text',
    desc: 'Type text into a form or element',
    icon: <FaKeyboard className="text-emerald-400 w-4 h-4" />,
  },
  {
    category: 'web',
    type: 'keyPress',
    label: 'Key Press',
    desc: 'Simulate keyboard keys on active element',
    icon: <FaKeyboard className="text-yellow-400 w-4 h-4" />,
  },
  {
    category: 'web',
    type: 'screenshot',
    label: 'Screenshot',
    desc: 'Capture full page or element screenshot',
    icon: <FaCamera className="text-pink-400 w-4 h-4" />,
  },
  {
    category: 'web',
    type: 'scrape',
    label: 'Extract Text',
    desc: 'Extract text or attributes from element',
    icon: <FaDownload className="text-orange-400 w-4 h-4" />,
  },
  {
    category: 'os',
    type: 'runCommand',
    label: 'Run Command',
    desc: 'Run a system terminal or shell command',
    icon: <FaTerminal className="text-purple-400 w-4 h-4" />,
  },
  {
    category: 'os',
    type: 'open',
    label: 'Open App',
    desc: 'Launch desktop app (VSCode, Excel, etc.)',
    icon: <FaCogs className="text-cyan-400 w-4 h-4" />,
  },
  {
    category: 'os',
    type: 'keyPress',
    label: 'Key Press (OS)',
    desc: 'Simulate system keyboard shortcuts',
    icon: <FaKeyboard className="text-pink-400 w-4 h-4" />,
  },
  {
    category: 'os',
    type: 'focus',
    label: 'Focus Window',
    desc: 'Bring specific window to the foreground',
    icon: <FaMousePointer className="text-blue-400 w-4 h-4" />,
  },
  {
    category: 'utility',
    type: 'delay',
    label: 'Delay Pause',
    desc: 'Pause execution for custom milliseconds',
    icon: <FaClock className="text-amber-400 w-4 h-4" />,
  },
  {
    category: 'utility',
    type: 'exportData',
    label: 'Export Data',
    desc: 'Export scraped variable to CSV, Excel, or JSON',
    icon: <FaDownload className="text-emerald-400 w-4 h-4" />,
  },
  {
    category: 'logic',
    type: 'if',
    label: 'Condition (If/Else)',
    desc: 'Branch execution path based on expression',
    icon: <FaCodeBranch className="text-cyan-400 w-4 h-4" />,
  },
  {
    category: 'logic',
    type: 'loop',
    label: 'Loop Repeat',
    desc: 'Repeat steps over count or items list',
    icon: <FaSync className="text-indigo-400 w-4 h-4" />,
  },
];

// Helper: Splice newly added step into flow (between Start & End or connected to selected node)
const getSplicedEdges = (
  currentSteps: WorkflowStep[],
  currentEdges: FlowEdge[],
  newStepId: string,
  connectParentId?: string | null,
): FlowEdge[] => {
  const updatedEdges = [...currentEdges];

  const startNode = currentSteps.find((s) => s.title === 'Start');
  const endNode = currentSteps.find((s) => s.title === 'End');

  // If user selected a specific step that is not End
  if (connectParentId && (!endNode || connectParentId !== endNode.id)) {
    if (endNode) {
      const edgeToEndIndex = updatedEdges.findIndex(
        (e) => e.source === connectParentId && e.target === endNode.id,
      );
      if (edgeToEndIndex !== -1) {
        updatedEdges.splice(edgeToEndIndex, 1);
        updatedEdges.push({
          id: `e-${connectParentId}-${newStepId}-${Math.random().toString(36).substr(2, 5)}`,
          source: connectParentId,
          target: newStepId,
          type: 'smoothstep',
          animated: false,
        });
        updatedEdges.push({
          id: `e-${newStepId}-${endNode.id}-${Math.random().toString(36).substr(2, 5)}`,
          source: newStepId,
          target: endNode.id,
          type: 'smoothstep',
          animated: false,
        });
        return updatedEdges;
      }
    }

    updatedEdges.push({
      id: `e-${connectParentId}-${newStepId}-${Math.random().toString(36).substr(2, 5)}`,
      source: connectParentId,
      target: newStepId,
      type: 'smoothstep',
      animated: false,
    });
    return updatedEdges;
  }

  // If Start & End exist on canvas
  if (startNode && endNode) {
    const directStartEndIndex = updatedEdges.findIndex(
      (e) => e.source === startNode.id && e.target === endNode.id,
    );

    if (directStartEndIndex !== -1) {
      updatedEdges.splice(directStartEndIndex, 1);
      updatedEdges.push({
        id: `e-${startNode.id}-${newStepId}-${Math.random().toString(36).substr(2, 5)}`,
        source: startNode.id,
        target: newStepId,
        type: 'smoothstep',
        animated: false,
      });
      updatedEdges.push({
        id: `e-${newStepId}-${endNode.id}-${Math.random().toString(36).substr(2, 5)}`,
        source: newStepId,
        target: endNode.id,
        type: 'smoothstep',
        animated: false,
      });
      return updatedEdges;
    }

    // Find the current step pointing to End
    const edgeToEndIndex = updatedEdges.findIndex((e) => e.target === endNode.id);
    if (edgeToEndIndex !== -1) {
      const lastSourceId = updatedEdges[edgeToEndIndex].source;
      updatedEdges.splice(edgeToEndIndex, 1);
      updatedEdges.push({
        id: `e-${lastSourceId}-${newStepId}-${Math.random().toString(36).substr(2, 5)}`,
        source: lastSourceId,
        target: newStepId,
        type: 'smoothstep',
        animated: false,
      });
      updatedEdges.push({
        id: `e-${newStepId}-${endNode.id}-${Math.random().toString(36).substr(2, 5)}`,
        source: newStepId,
        target: endNode.id,
        type: 'smoothstep',
        animated: false,
      });
      return updatedEdges;
    }

    // Default connection
    updatedEdges.push({
      id: `e-${startNode.id}-${newStepId}-${Math.random().toString(36).substr(2, 5)}`,
      source: startNode.id,
      target: newStepId,
      type: 'smoothstep',
      animated: false,
    });
    updatedEdges.push({
      id: `e-${newStepId}-${endNode.id}-${Math.random().toString(36).substr(2, 5)}`,
      source: newStepId,
      target: endNode.id,
      type: 'smoothstep',
      animated: false,
    });
    return updatedEdges;
  }

  // Fallback
  if (startNode) {
    updatedEdges.push({
      id: `e-${startNode.id}-${newStepId}-${Math.random().toString(36).substr(2, 5)}`,
      source: startNode.id,
      target: newStepId,
      type: 'smoothstep',
      animated: false,
    });
  }

  return updatedEdges;
};

const CanvasInner = () => {
  const {
    state: {
      workflow: { steps: storeSteps, edges: storeEdges = [], id: workflowId },
      selectedStepId,
    },
    dispatch,
  } = useWorkflow();

  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const { screenToFlowPosition, zoomIn, zoomOut, fitView } = useReactFlow();

  useWorkflowStatusStream(workflowId, storeSteps, dispatch);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [activeAddParentId, setActiveAddParentId] = useState<string | null>(null);
  const [activeAddHandle, setActiveAddHandle] = useState<string | null>(null);
  const [modalSearch, setModalSearch] = useState('');
  const [modalCategory, setModalCategory] = useState<'all' | 'web' | 'os' | 'logic' | 'utility'>('all');

  // Sync running node map for animated edges
  const runningStepIds = useMemo(() => {
    const set = new Set<string>();
    storeSteps.forEach((step) => {
      if (step.status === 'running') {
        set.add(step.id);
      }
    });
    return set;
  }, [storeSteps]);

  const handleDeleteNode = useCallback(
    (id: string) => {
      const updatedSteps = storeSteps.filter((s) => s.id !== id);
      const updatedEdges = storeEdges.filter(
        (e) => e.source !== id && e.target !== id,
      );
      dispatch({
        type: 'UPDATE_GRAPH',
        payload: { steps: updatedSteps, edges: updatedEdges },
      });
      if (selectedStepId === id) {
        dispatch({ type: 'SET_SELECTED_STEP', payload: null });
      }
    },
    [storeSteps, storeEdges, selectedStepId, dispatch],
  );

  // Convert workflow steps to React Flow Nodes
  const initialNodes: Node[] = useMemo(() => {
    return storeSteps.map((step) => {
      const type =
        step.domain === 'terminal'
          ? 'trigger'
          : step.domain === 'logic'
            ? 'logic'
            : step.domain === 'os'
              ? 'os'
              : step.domain === 'utility'
                ? 'utility'
                : 'web';

      return {
        id: step.id,
        type,
        position: step.position || { x: 250, y: 50 },
        data: {
          ...step,
          onAddChild: (id: string, handle?: string) => {
            setActiveAddParentId(id);
            setActiveAddHandle(handle || null);
            setIsAddModalOpen(true);
          },
          onDeleteChild: (id: string) => {
            handleDeleteNode(id);
          },
        },
        selected: step.id === selectedStepId,
      };
    });
  }, [storeSteps, selectedStepId, handleDeleteNode]);

  // Convert workflow edges to React Flow Edges
  const initialEdges: Edge[] = useMemo(() => {
    return (storeEdges || []).map((edge) => ({
      id: edge.id,
      source: edge.source,
      target: edge.target,
      sourceHandle: edge.sourceHandle || undefined,
      targetHandle: edge.targetHandle || undefined,
      type: 'smoothstep',
      animated: runningStepIds.has(edge.source),
      label: edge.label,
      data: {
        isExecuting: runningStepIds.has(edge.source),
      },
    }));
  }, [storeEdges, runningStepIds]);

  const [nodes, setNodes] = useNodesState(initialNodes);
  const [edges, setEdges] = useEdgesState(initialEdges);

  // Keep local nodes in sync when storeSteps change
  useEffect(() => {
    setNodes(initialNodes);
  }, [initialNodes, setNodes]);

  // Keep local edges in sync when storeEdges change
  useEffect(() => {
    setEdges(initialEdges);
  }, [initialEdges, setEdges]);

  // Quick Add step (from 1-click sidebar or custom event)
  const handleQuickAddStep = useCallback(
    (action: string, domain: string, title?: string) => {
      const newId = uuidv4();
      let appValue: WorkflowStep['app'] = 'none';
      if (domain === 'web') appValue = 'web';
      else if (domain === 'os') appValue = 'os';

      const startNode = storeSteps.find((s) => s.title === 'Start');
      const startPos = startNode?.position || { x: 250, y: 50 };

      const newStepData: any = {
        id: newId,
        domain,
        action,
        app: appValue,
        title: title || `${action.charAt(0).toUpperCase() + action.slice(1)} (${domain})`,
        config: {},
        browser: domain === 'web' ? { name: 'chrome' } : undefined,
        onFail: 'stop',
        position: {
          x: startPos.x,
          y: startPos.y + 130,
        },
        status: 'idle',
        children: [],
      };

      try {
        const validatedStep: WorkflowStep = WorkflowStepSchema.parse(newStepData);
        const updatedEdges = getSplicedEdges(storeSteps, storeEdges, newId, selectedStepId);

        dispatch({
          type: 'UPDATE_GRAPH',
          payload: {
            steps: [...storeSteps, validatedStep],
            edges: updatedEdges,
          },
        });
        dispatch({ type: 'SET_SELECTED_STEP', payload: newId });
      } catch (err) {
        console.error('Failed to quick add step:', err);
      }
    },
    [selectedStepId, storeSteps, storeEdges, dispatch],
  );

  // Global toolbar / canvas listeners
  useEffect(() => {
    const onZoomIn = () => zoomIn({ duration: 200 });
    const onZoomOut = () => zoomOut({ duration: 200 });
    const onZoomFit = () => fitView({ padding: 0.25, duration: 400 });
    const onAutoLayout = () => {
      const laidOut = autoLayoutGraph(storeSteps, storeEdges);
      dispatch({
        type: 'UPDATE_GRAPH',
        payload: { steps: laidOut, edges: storeEdges },
      });
      setTimeout(() => fitView({ padding: 0.25, duration: 400 }), 50);
    };

    const onAddChildEvent = (e: CustomEvent) => {
      if (e.detail?.parentId) {
        setActiveAddParentId(e.detail.parentId);
        setActiveAddHandle(e.detail.handle || null);
        setIsAddModalOpen(true);
      }
    };

    const onQuickAddEvent = (e: CustomEvent) => {
      if (e.detail?.action && e.detail?.domain) {
        handleQuickAddStep(e.detail.action, e.detail.domain, e.detail.title);
      }
    };

    const onDeleteNodeEvent = (e: CustomEvent) => {
      if (e.detail?.id) {
        handleDeleteNode(e.detail.id);
      }
    };

    const onDeleteEdgeEvent = (e: CustomEvent) => {
      if (e.detail?.id) {
        dispatch({ type: 'REMOVE_EDGE', payload: e.detail.id });
      }
    };

    window.addEventListener('canvas-zoom-in', onZoomIn);
    window.addEventListener('canvas-zoom-out', onZoomOut);
    window.addEventListener('canvas-zoom-fit', onZoomFit);
    window.addEventListener('canvas-auto-layout', onAutoLayout);
    window.addEventListener('canvas-add-child-node', onAddChildEvent as EventListener);
    window.addEventListener('canvas-quick-add-step', onQuickAddEvent as EventListener);
    window.addEventListener('canvas-delete-node', onDeleteNodeEvent as EventListener);
    window.addEventListener('canvas-delete-edge', onDeleteEdgeEvent as EventListener);

    return () => {
      window.removeEventListener('canvas-zoom-in', onZoomIn);
      window.removeEventListener('canvas-zoom-out', onZoomOut);
      window.removeEventListener('canvas-zoom-fit', onZoomFit);
      window.removeEventListener('canvas-auto-layout', onAutoLayout);
      window.removeEventListener('canvas-add-child-node', onAddChildEvent as EventListener);
      window.removeEventListener('canvas-quick-add-step', onQuickAddEvent as EventListener);
      window.removeEventListener('canvas-delete-node', onDeleteNodeEvent as EventListener);
      window.removeEventListener('canvas-delete-edge', onDeleteEdgeEvent as EventListener);
    };
  }, [zoomIn, zoomOut, fitView, storeSteps, storeEdges, handleDeleteNode, handleQuickAddStep, dispatch]);

  const onNodesChangeHandler: OnNodesChange = useCallback(
    (changes) => {
      setNodes((nds) => applyNodeChanges(changes, nds));

      const positionChanges = changes.filter(
        (c) => c.type === 'position' && c.position && !c.dragging,
      );

      if (positionChanges.length > 0) {
        const stepPosMap = new Map<string, { x: number; y: number }>();
        positionChanges.forEach((c: any) => {
          if (c.id && c.position) {
            stepPosMap.set(c.id, c.position);
          }
        });

        const updatedSteps = storeSteps.map((step) => {
          const newPos = stepPosMap.get(step.id);
          if (newPos) {
            return { ...step, position: newPos };
          }
          return step;
        });

        dispatch({
          type: 'UPDATE_GRAPH',
          payload: { steps: updatedSteps, edges: storeEdges },
        });
      }
    },
    [storeSteps, storeEdges, dispatch, setNodes],
  );

  const onEdgesChangeHandler: OnEdgesChange = useCallback(
    (changes) => {
      setEdges((eds) => applyEdgeChanges(changes, eds));

      const removalChanges = changes.filter((c) => c.type === 'remove');
      if (removalChanges.length > 0) {
        const removedIds = new Set(removalChanges.map((c) => c.id));
        const updatedEdges = storeEdges.filter((e) => !removedIds.has(e.id));
        dispatch({ type: 'SET_EDGES', payload: updatedEdges });
      }
    },
    [storeEdges, dispatch, setEdges],
  );

  const onConnectHandler = useCallback(
    (params: Connection) => {
      if (!params.source || !params.target) return;
      if (params.source === params.target) return;

      const edgeId = `e-${params.source}-${params.target}-${Math.random().toString(36).substr(2, 5)}`;
      let label: string | undefined = undefined;
      if (params.sourceHandle === 'true') label = 'True';
      else if (params.sourceHandle === 'false') label = 'False';
      else if (params.sourceHandle === 'loop-body') label = 'Loop';
      else if (params.sourceHandle === 'loop-next') label = 'Next';

      const newEdge: FlowEdge = {
        id: edgeId,
        source: params.source,
        target: params.target,
        sourceHandle: params.sourceHandle || undefined,
        targetHandle: params.targetHandle || undefined,
        type: 'smoothstep',
        animated: false,
        label,
      };

      const updatedEdges = addEdge(newEdge as any, edges as any) as unknown as FlowEdge[];
      dispatch({
        type: 'UPDATE_GRAPH',
        payload: { steps: storeSteps, edges: updatedEdges },
      });
    },
    [edges, storeSteps, dispatch],
  );

  const onNodeClick = useCallback(
    (_: React.MouseEvent, node: Node) => {
      if (node.data?.domain === 'terminal') return;
      dispatch({ type: 'SET_SELECTED_STEP', payload: node.id });
    },
    [dispatch],
  );

  const onPaneClick = useCallback(() => {
    if (selectedStepId) {
      dispatch({ type: 'SET_SELECTED_STEP', payload: null });
    }
  }, [selectedStepId, dispatch]);

  const onDragOver = useCallback((event: DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event: DragEvent) => {
      event.preventDefault();

      let action = '';
      let domain = '';
      let title = '';

      // 1. Try application/reactflow or application/json
      const reactflowRaw = event.dataTransfer.getData('application/reactflow');
      const jsonRaw = reactflowRaw || event.dataTransfer.getData('application/json');
      if (jsonRaw) {
        try {
          const parsed = JSON.parse(jsonRaw);
          action = parsed.action;
          domain = parsed.domain;
          title = parsed.title;
        } catch {
          // ignore malformed drag payload
        }
      }

      // 2. Fallback to text/plain
      if (!action || !domain) {
        const rawData = event.dataTransfer.getData('text/plain');
        if (rawData) {
          if (rawData.includes('::')) {
            const parts = rawData.split('::');
            domain = parts[0];
            action = parts[1];
          } else if (rawData.includes('_')) {
            const lastUnderscore = rawData.lastIndexOf('_');
            action = rawData.substring(0, lastUnderscore);
            domain = rawData.substring(lastUnderscore + 1);
          }
        }
      }

      if (!action || !domain) return;

      const position = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      const newId = uuidv4();
      let appValue: WorkflowStep['app'] = 'none';
      if (domain === 'web') appValue = 'web';
      else if (domain === 'os') appValue = 'os';

      const newStepData: any = {
        id: newId,
        domain,
        action,
        app: appValue,
        title: title || `${action.charAt(0).toUpperCase() + action.slice(1)} (${domain})`,
        config: {},
        browser: domain === 'web' ? { name: 'chrome' } : undefined,
        onFail: 'stop',
        position: {
          x: Math.round(position.x),
          y: Math.round(position.y),
        },
        status: 'idle',
        children: [],
      };

      try {
        const validatedStep: WorkflowStep = WorkflowStepSchema.parse(newStepData);
        const updatedEdges = getSplicedEdges(storeSteps, storeEdges, newId, selectedStepId);

        dispatch({
          type: 'UPDATE_GRAPH',
          payload: {
            steps: [...storeSteps, validatedStep],
            edges: updatedEdges,
          },
        });
        dispatch({ type: 'SET_SELECTED_STEP', payload: newId });
      } catch (err) {
        console.error('Failed to create step from drop:', err);
      }
    },
    [screenToFlowPosition, storeSteps, storeEdges, selectedStepId, dispatch],
  );

  const handleSelectStepToAdd = async (type: string, category: string) => {
    if (!activeAddParentId) return;

    const parentStep = storeSteps.find((s) => s.id === activeAddParentId);
    const parentPos = parentStep?.position || { x: 250, y: 50 };

    const newId = uuidv4();
    let appValue: WorkflowStep['app'] = 'none';
    if (category === 'web') appValue = 'web';
    else if (category === 'os') appValue = 'os';

    const newStepData: any = {
      id: newId,
      domain: category,
      action: type,
      app: appValue,
      title: `${type.charAt(0).toUpperCase() + type.slice(1)} (${category})`,
      config: {},
      browser: category === 'web' ? { name: 'chrome' } : undefined,
      onFail: 'stop',
      position: {
        x: parentPos.x + (activeAddHandle === 'false' ? 180 : activeAddHandle === 'true' ? -180 : 0),
        y: parentPos.y + 160,
      },
      status: 'idle',
      parentId: activeAddParentId,
      children: [],
    };

    try {
      const newStep: WorkflowStep = WorkflowStepSchema.parse(newStepData);

      let label: string | undefined = undefined;
      if (activeAddHandle === 'true') label = 'True';
      else if (activeAddHandle === 'false') label = 'False';
      else if (activeAddHandle === 'loop-body') label = 'Loop';
      else if (activeAddHandle === 'loop-next') label = 'Next';

      const newEdge: FlowEdge = {
        id: `e-${activeAddParentId}-${newId}-${Math.random().toString(36).substr(2, 5)}`,
        source: activeAddParentId,
        target: newId,
        sourceHandle: activeAddHandle || undefined,
        type: 'smoothstep',
        animated: false,
        label,
      };

      dispatch({
        type: 'UPDATE_GRAPH',
        payload: {
          steps: [...storeSteps, newStep],
          edges: [...storeEdges, newEdge],
        },
      });

      dispatch({ type: 'SET_SELECTED_STEP', payload: newId });
      setIsAddModalOpen(false);
      setActiveAddParentId(null);
      setActiveAddHandle(null);
    } catch (err) {
      console.error('Failed to create step from schema:', err);
    }
  };

  const filteredStepOptions = STEP_OPTIONS.filter((opt) => {
    const matchesCategory = modalCategory === 'all' || opt.category === modalCategory;
    const matchesSearch =
      !modalSearch.trim() ||
      opt.label.toLowerCase().includes(modalSearch.toLowerCase()) ||
      opt.desc.toLowerCase().includes(modalSearch.toLowerCase()) ||
      opt.type.toLowerCase().includes(modalSearch.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div
      ref={reactFlowWrapper}
      className="w-full h-full relative select-none bg-surface"
      onDragOver={onDragOver}
      onDrop={onDrop}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChangeHandler}
        onEdgesChange={onEdgesChangeHandler}
        onConnect={onConnectHandler}
        onNodeClick={onNodeClick}
        onPaneClick={onPaneClick}
        onDragOver={onDragOver}
        onDrop={onDrop}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        fitView
        fitViewOptions={{ padding: 0.3 }}
        minZoom={0.2}
        maxZoom={2.5}
        defaultEdgeOptions={{
          type: 'smoothstep',
          animated: false,
        }}
        snapToGrid
        snapGrid={[16, 16]}
        proOptions={{ hideAttribution: true }}>
        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={1.5}
          color="#8b5cf6"
          className="opacity-30 dark:opacity-20"
        />
      </ReactFlow>

      {/* QUICK ADD STEP POPUP MODAL */}
      {isAddModalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in"
          onClick={() => {
            setIsAddModalOpen(false);
            setActiveAddParentId(null);
            setActiveAddHandle(null);
          }}>
          <div
            className="w-full max-w-lg rounded-3xl border border-border bg-bg/95 backdrop-blur-2xl p-6 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
            onClick={(e) => e.stopPropagation()}>
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-border">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-violet-400">
                  <FaPlus className="w-3.5 h-3.5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-text">
                    Add Next Automation Step
                  </h3>
                  <p className="text-[11px] text-text-muted">
                    Select an action to connect into your graph
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setIsAddModalOpen(false);
                  setActiveAddParentId(null);
                  setActiveAddHandle(null);
                }}
                className="text-text-muted hover:text-text p-2 rounded-xl hover:bg-surface transition-colors">
                <FaTimes className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Search Input */}
            <div className="mt-4 relative">
              <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted w-3.5 h-3.5 pointer-events-none" />
              <input
                type="text"
                value={modalSearch}
                onChange={(e) => setModalSearch(e.target.value)}
                placeholder="Search action types (click, navigate, delay, run)..."
                autoFocus
                className="w-full bg-surface border border-border rounded-xl pl-9 pr-4 py-2 text-xs text-text placeholder-text-muted focus:outline-none focus:border-violet-500 transition-colors"
              />
            </div>

            {/* Category Filter Pills */}
            <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-1">
              {(['all', 'web', 'os', 'logic', 'utility'] as const).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setModalCategory(cat)}
                  className={clsx(
                    'px-3 py-1 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all whitespace-nowrap',
                    modalCategory === cat
                      ? 'bg-violet-600 text-white shadow-md'
                      : 'bg-surface text-text-muted hover:text-text border border-border',
                  )}>
                  {cat}
                </button>
              ))}
            </div>

            {/* Step Options Grid */}
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2 overflow-y-auto pr-1 flex-1">
              {filteredStepOptions.map((step) => (
                <button
                  key={`${step.category}_${step.type}`}
                  onClick={() =>
                    handleSelectStepToAdd(step.type, step.category)
                  }
                  className="flex items-center gap-3 p-3 rounded-2xl border border-border hover:border-violet-500/40 hover:bg-violet-500/[0.06] transition-all text-left group">
                  <div className="w-8 h-8 rounded-xl bg-surface border border-border flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
                    {step.icon}
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs font-bold text-text truncate">
                      {step.label}
                    </h4>
                    <p className="text-[10px] text-text-muted truncate mt-0.5">
                      {step.desc}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const WorkflowCanvas = () => {
  return (
    <ReactFlowProvider>
      <CanvasInner />
    </ReactFlowProvider>
  );
};

export default WorkflowCanvas;
