import type { UseAPIReturn } from '@/hooks/useAPI';
import type { WorkflowStep } from '@/models/workflow';

export type ChatResponse = {
  content: string;
  hasAction: boolean;
  steps?: WorkflowStep[];
};

export class AIService {
  static chat = async (
    api: UseAPIReturn,
    message: string,
    currentWorkflow?: {
      name?: string;
      steps?: WorkflowStep[];
      variables?: Record<string, unknown>;
    },
  ): Promise<ChatResponse> => {
    const response = await api.post('/chat/gemini', {
      message,
      currentWorkflow,
    });
    return response.data || response;
  };
}
