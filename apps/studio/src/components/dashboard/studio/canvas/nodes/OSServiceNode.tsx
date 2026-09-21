import { memo } from 'react';
import type { NodeProps } from '@xyflow/react';
import { BaseFlowNode, type BaseFlowNodeType } from './BaseFlowNode';

export const OSServiceNode = memo((props: NodeProps<BaseFlowNodeType>) => {
  return <BaseFlowNode {...props} />;
});


OSServiceNode.displayName = 'OSServiceNode';
