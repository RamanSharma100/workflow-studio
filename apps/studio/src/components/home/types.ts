import type { ReactNode } from 'react';

export interface NodeSim {
  id: string;
  title: string;
  domain: 'web' | 'os' | 'ai' | 'logic' | 'utility' | 'terminal';
  action: string;
  status: 'idle' | 'running' | 'completed';
  output?: string;
}

export interface Scenario {
  id: string;
  name: string;
  icon: ReactNode;
  badge: string;
  prompt: string;
  nodes: NodeSim[];
  isCustom?: boolean;
}

export interface UseCaseItem {
  title: string;
  desc: string;
  icon: ReactNode;
}

export interface UseCaseCategory {
  id: string;
  name: string;
  description: string;
  items: UseCaseItem[];
}

export interface PromptSuggestion {
  label: string;
  prompt: string;
}
