import type { UseAPIReturn } from '@/hooks/useAPI';
import type { WorkflowStep } from '@/models/workflow';

export type ChatMode = 'replace' | 'append' | 'update';

export type ChatHistoryItem = {
  role: 'user' | 'assistant';
  content: string;
};

export type ChatResponse = {
  content: string;
  hasAction: boolean;
  steps?: WorkflowStep[];
  followUpQuestions?: string[];
  needsClarification?: boolean;
};

export type ChatOptions = {
  mode?: ChatMode;
  history?: ChatHistoryItem[];
  executionErrors?: string[];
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
    options?: ChatOptions,
  ): Promise<ChatResponse> => {
    const response = await api.post('/chat/gemini', {
      message,
      currentWorkflow,
      mode: options?.mode,
      history: options?.history,
      executionErrors: options?.executionErrors,
    });
    return response.data || response;
  };
}
