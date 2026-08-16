import { FaShoppingCart, FaNewspaper, FaTerminal } from 'react-icons/fa';
import type { IconType } from 'react-icons';

export type PromptTemplate = {
  id: string;
  icon: IconType;
  title: string;
  badge: string;
  color: string;
  prompt: string;
};

export const PRESET_PROMPTS: PromptTemplate[] = [
  {
    id: 'amazon',
    icon: FaShoppingCart,
    title: 'Amazon Order Tracker (10 Nodes)',
    badge: 'Popular PO Demo',
    color: 'from-amber-500 to-orange-600',
    prompt: 'Log into my Amazon account and find the last order status',
  },
  {
    id: 'news',
    icon: FaNewspaper,
    title: 'Web Scraper & Screenshot',
    badge: 'Web Automation',
    color: 'from-blue-500 to-indigo-600',
    prompt: 'Navigate to news site, extract top headline stories text, and capture full page screenshot',
  },
  {
    id: 'os',
    icon: FaTerminal,
    title: 'OS App Launcher & Diagnostic',
    badge: 'OS & System',
    color: 'from-purple-500 to-pink-600',
    prompt: 'Open Chrome application, focus window, and run terminal diagnostic command',
  },
];
