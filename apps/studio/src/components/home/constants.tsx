import {
  FaShoppingCart,
  FaReceipt,
  FaDesktop,
  FaBell,
  FaGlobe,
  FaFileExcel,
  FaDownload,
  FaKeyboard,
  FaRobot,
} from 'react-icons/fa';
import type { Scenario, PromptSuggestion, UseCaseCategory } from './types';

export const INITIAL_SCENARIOS: Scenario[] = [
  {
    id: 'amazon-tracker',
    name: 'Shopping Deal & Price Drop Alert',
    icon: <FaShoppingCart className="text-violet-400" />,
    badge: 'Smart Shopping & Alerts',
    prompt: 'Check item price on Amazon every morning, and send an alert to my chat if price drops below $50.',
    nodes: [
      { id: '1', title: 'Every Morning at 9 AM', domain: 'terminal', action: 'Schedule: Daily automatic check', status: 'completed' },
      { id: '2', title: 'Open Shopping Page', domain: 'web', action: 'Browser: Go to product web page', status: 'completed' },
      { id: '3', title: 'Check Current Price', domain: 'web', action: 'Extract: Read item price ($39.99)', status: 'running', output: 'Deal Found: $39.99 (Save 25%)' },
      { id: '4', title: 'Is Price < $50?', domain: 'logic', action: 'Smart Check: Price target met?', status: 'idle' },
      { id: '5', title: 'Send Phone Notification', domain: 'terminal', action: 'Notify: "Price dropped to $39.99!"', status: 'idle' },
    ],
  },
  {
    id: 'invoice-excel',
    name: 'Auto-Save Invoices into Excel',
    icon: <FaReceipt className="text-emerald-400" />,
    badge: 'Bills & Accounting',
    prompt: 'Log into billing website, download monthly receipt PDFs, and add the total amounts into Excel.',
    nodes: [
      { id: '1', title: 'New Receipt Available', domain: 'terminal', action: 'Schedule: Monthly check', status: 'completed' },
      { id: '2', title: 'Open Billing Account', domain: 'web', action: 'Browser: Go to my account page', status: 'completed' },
      { id: '3', title: 'Download PDF Invoice', domain: 'web', action: 'Save File: Store invoice_august.pdf', status: 'running', output: 'Downloaded receipt ($149.00)' },
      { id: '4', title: 'AI Read Amount & Date', domain: 'ai', action: 'AI Assistant: Read total & taxes', status: 'idle' },
      { id: '5', title: 'Add Row to Spreadsheet', domain: 'os', action: 'Excel: Save entry into expenses sheet', status: 'idle' },
    ],
  },
  {
    id: 'multi-computer',
    name: 'Automatic Daily Work Routine',
    icon: <FaDesktop className="text-cyan-400" />,
    badge: 'Daily Work Routine',
    prompt: 'Open my work applications, generate my daily summary report, and email me when finished.',
    nodes: [
      { id: '1', title: 'Start Morning Work', domain: 'terminal', action: 'Trigger: One-click start', status: 'completed' },
      { id: '2', title: 'Open Work Apps', domain: 'os', action: 'Computer: Launch daily applications', status: 'running', output: 'Ready in 3 seconds' },
      { id: '3', title: 'Collect Updates & Stats', domain: 'web', action: 'Browser: Gather news & stats', status: 'running', output: 'Gathered 12 items' },
      { id: '4', title: 'AI Bullet Summary', domain: 'ai', action: 'AI Assistant: Write 3-bullet summary', status: 'idle' },
      { id: '5', title: 'Send Briefing Email', domain: 'terminal', action: 'Notify: Email summary to my inbox', status: 'idle' },
    ],
  },
];

export const PROMPT_SUGGESTIONS: PromptSuggestion[] = [
  { label: '🛒 Price Drop Alert on Chat', prompt: 'Check Amazon item price every morning, if price drops below $50, send an alert to my chat.' },
  { label: '📊 Invoices to Excel Sheet', prompt: 'Download monthly receipts from my billing portal and add the total amounts to my Excel spreadsheet.' },
  { label: '💻 Open Work Apps & Report', prompt: 'Open my daily work apps, collect recent updates, and write a quick summary for me.' },
  { label: '🌐 Website Status Check', prompt: 'Check if my website is online every 10 minutes and send me an instant text if it goes down.' },
];

export const USE_CASE_CATEGORIES: UseCaseCategory[] = [
  {
    id: 'shopping',
    name: '🛒 Smart Shopping & Deals',
    description: 'Never miss a price drop or restock. Monitor online items, compare prices, and get instant deal notifications.',
    items: [
      { title: 'Track Price Drops', desc: 'Monitor items on Amazon or any store and get alerted when prices drop', icon: <FaShoppingCart className="text-violet-400" /> },
      { title: 'Restock Notifications', desc: 'Check if hard-to-find items or event tickets come back in stock', icon: <FaBell className="text-violet-400" /> },
      { title: 'Compare Deals', desc: 'Extract prices across multiple shopping websites automatically', icon: <FaGlobe className="text-violet-400" /> },
    ],
  },
  {
    id: 'bills',
    name: '📑 Bills & Expenses',
    description: 'Stop manually downloading monthly receipts. Auto-fetch invoices, organize expenses, and update spreadsheets.',
    items: [
      { title: 'Auto-Download Receipts', desc: 'Log into utility & vendor websites to download monthly invoice PDFs', icon: <FaReceipt className="text-emerald-400" /> },
      { title: 'Fill Excel Spreadsheets', desc: 'Extract totals, invoice numbers, and dates directly into Excel rows', icon: <FaFileExcel className="text-emerald-400" /> },
      { title: 'Expense Backups', desc: 'Keep your financial files neatly organized into monthly folders', icon: <FaDownload className="text-emerald-400" /> },
    ],
  },
  {
    id: 'work',
    name: '💼 Daily Office & Web Tasks',
    description: 'Eliminate repetitive clicking and typing. Automate web form filling, data copy-paste, and daily app launches.',
    items: [
      { title: 'Fill Web Forms & Logins', desc: 'Automatically fill out long web forms, search queries, and login portals', icon: <FaKeyboard className="text-cyan-400" /> },
      { title: 'Launch Work Apps', desc: 'Open all your daily software, web tabs, and files with a single click', icon: <FaDesktop className="text-cyan-400" /> },
      { title: 'AI Text Summaries', desc: 'Have AI read long articles, emails, or reports and write quick bullet points', icon: <FaRobot className="text-cyan-400" /> },
    ],
  },
];
