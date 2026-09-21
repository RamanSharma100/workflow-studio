import { memo } from 'react';
import type { NodeProps } from '@xyflow/react';
import { BaseFlowNode, type BaseFlowNodeType } from './BaseFlowNode';

export const WebServiceNode = memo((props: NodeProps<BaseFlowNodeType>) => {
  return <BaseFlowNode {...props} />;
});


WebServiceNode.displayName = 'WebServiceNode';
