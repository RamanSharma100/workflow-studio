import { useState } from 'react';
import {
  FaGlobe,
  FaTerminal,
  FaCogs,
  FaMousePointer,
  FaKeyboard,
  FaCamera,
  FaClock,
  FaCodeBranch,
  FaDownload,
  FaSync,
  FaSearch,
  FaPlus,
  FaTimes,
  FaLayerGroup,
} from 'react-icons/fa';
import clsx from 'clsx';

type NodeItemProps = {
  type: string;
  label: string;
  desc?: string;
  icon: React.ReactNode;
  category: 'web' | 'os' | 'utility' | 'logic';
};

const ALL_NODES: NodeItemProps[] = [
  // WEB
  {
    type: 'open',
    label: 'Open Browser',
    desc: 'Launch managed Chromium instance',
    icon: <FaGlobe className="text-violet-400 w-3.5 h-3.5" />,
    category: 'web',
  },
  {
    type: 'navigate',
    label: 'Navigate URL',
    desc: 'Go to website or web application',
    icon: <FaGlobe className="text-blue-400 w-3.5 h-3.5" />,
    category: 'web',
  },
  {
    type: 'click',
    label: 'Click Element',
    desc: 'Click button, link or CSS target',
    icon: <FaMousePointer className="text-indigo-400 w-3.5 h-3.5" />,
    category: 'web',
  },
  {
    type: 'type',
    label: 'Type Text',
    desc: 'Type words into form or input field',
    icon: <FaKeyboard className="text-emerald-400 w-3.5 h-3.5" />,
    category: 'web',
  },
  {
    type: 'keyPress',
    label: 'Key Press',
    desc: 'Simulate keyboard key sequence',
    icon: <FaKeyboard className="text-yellow-400 w-3.5 h-3.5" />,
    category: 'web',
  },
  {
    type: 'screenshot',
    label: 'Screenshot',
    desc: 'Capture page screen image',
    icon: <FaCamera className="text-pink-400 w-3.5 h-3.5" />,
    category: 'web',
  },
  {
    type: 'scrape',
    label: 'Extract Text',
    desc: 'Scrape inner text or attributes',
    icon: <FaDownload className="text-orange-400 w-3.5 h-3.5" />,
    category: 'web',
  },

  // OS
  {
    type: 'runCommand',
    label: 'Run Command',
    desc: 'Execute terminal shell command',
    icon: <FaTerminal className="text-purple-400 w-3.5 h-3.5" />,
    category: 'os',
  },
  {
    type: 'open',
    label: 'Open App',
    desc: 'Launch desktop app (VSCode, Excel)',
    icon: <FaCogs className="text-cyan-400 w-3.5 h-3.5" />,
    category: 'os',
  },
  {
    type: 'keyPress',
    label: 'Key Press',
    desc: 'Simulate system keyboard shortcuts',
    icon: <FaKeyboard className="text-pink-400 w-3.5 h-3.5" />,
    category: 'os',
  },
  {
    type: 'focus',
    label: 'Focus Window',
    desc: 'Bring window to the front screen',
    icon: <FaMousePointer className="text-blue-400 w-3.5 h-3.5" />,
    category: 'os',
  },

  // UTILITY
  {
    type: 'delay',
    label: 'Delay Pause',
    desc: 'Pause execution for duration (ms)',
    icon: <FaClock className="text-amber-400 w-3.5 h-3.5" />,
    category: 'utility',
  },
  {
    type: 'exportData',
    label: 'Export Data',
    desc: 'Save scraped data as CSV, Excel, or JSON',
    icon: <FaDownload className="text-emerald-400 w-3.5 h-3.5" />,
    category: 'utility',
  },

  // LOGIC
  {
    type: 'if',
    label: 'If Condition',
    desc: 'Branch True/False on expression',
    icon: <FaCodeBranch className="text-cyan-400 w-3.5 h-3.5" />,
    category: 'logic',
  },
  {
    type: 'loop',
    label: 'Loop Iteration',
    desc: 'Repeat steps over count or items',
    icon: <FaSync className="text-indigo-400 w-3.5 h-3.5" />,
    category: 'logic',
  },
];

const NodeItem = ({ type, label, desc, icon, category }: NodeItemProps) => {
  const handleDragStart = (event: React.DragEvent<HTMLDivElement>) => {
    const payload = JSON.stringify({ action: type, domain: category, title: label });
    event.dataTransfer.setData('application/json', payload);
    event.dataTransfer.setData('application/reactflow', payload);
    event.dataTransfer.setData('text/plain', `${category}::${type}`);
    event.dataTransfer.effectAllowed = 'move';
  };

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    window.dispatchEvent(
      new CustomEvent('canvas-quick-add-step', {
        detail: { action: type, domain: category, title: label },
      }),
    );
  };

  return (
    <div
      draggable
      onDragStart={handleDragStart}
      onClick={handleQuickAdd}
      className={clsx(
        'group flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl cursor-grab active:cursor-grabbing',
        'hover:bg-surface border border-transparent hover:border-border transition-all duration-150 select-none',
      )}
      title="Drag to canvas or click to add">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-8 h-8 rounded-lg bg-surface border border-border flex items-center justify-center group-hover:scale-105 transition-transform flex-shrink-0">
          {icon}
        </div>
        <div className="min-w-0">
          <div className="text-xs font-semibold text-text truncate">{label}</div>
          {desc && (
            <div className="text-[10px] text-text-muted truncate leading-tight">
              {desc}
            </div>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={handleQuickAdd}
        className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg bg-violet-600/10 hover:bg-violet-600 text-violet-400 hover:text-white transition-all flex-shrink-0"
        title="Add to canvas">
        <FaPlus className="w-2.5 h-2.5" />
      </button>
    </div>
  );
};

const Section = ({
  title,
  icon,
  badgeColor,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  badgeColor?: string;
  children: React.ReactNode;
}) => (
  <div className="space-y-1">
    <div className="flex items-center justify-between px-3 py-1.5">
      <div className="flex items-center gap-1.5 text-text-muted text-xs">
        {icon}
        <span className="text-[10px] font-black uppercase tracking-wider text-text-muted">
          {title}
        </span>
      </div>
      {badgeColor && (
        <span className={clsx('text-[8px] font-bold uppercase px-1.5 py-0.5 rounded', badgeColor)}>
          {title}
        </span>
      )}
    </div>
    <div className="space-y-0.5">{children}</div>
  </div>
);

const NodeSidebar = () => {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredNodes = searchQuery.trim()
    ? ALL_NODES.filter(
        (n) =>
          n.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
          n.type.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (n.desc && n.desc.toLowerCase().includes(searchQuery.toLowerCase())) ||
          n.category.toLowerCase().includes(searchQuery.toLowerCase()),
      )
    : null;

  return (
    <div className="h-full flex flex-col bg-bg border-r border-border select-none">
      {/* HEADER */}
      <div className="px-3.5 py-3.5 border-b border-border space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-violet-400">
              <FaLayerGroup className="w-3.5 h-3.5" />
            </div>
            <div>
              <h2 className="text-xs font-bold text-text">Node Library</h2>
              <p className="text-[10px] text-text-muted">Drag or click to add</p>
            </div>
          </div>
        </div>

        {/* SEARCH BAR */}
        <div className="relative flex items-center">
          <FaSearch className="absolute left-2.5 text-text-muted w-3 h-3 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search actions (e.g. click, run)..."
            className="w-full bg-surface border border-border rounded-lg pl-8 pr-7 py-1.5 text-xs text-text placeholder-text-muted focus:outline-none focus:border-violet-500 transition-colors"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2 text-text-muted hover:text-text p-0.5">
              <FaTimes className="w-2.5 h-2.5" />
            </button>
          )}
        </div>
      </div>

      {/* BODY (LIST / CATEGORIES) */}
      <div className="flex-1 overflow-y-auto px-2 py-3 space-y-4">
        {filteredNodes ? (
          <div className="space-y-1">
            <div className="px-2 text-[10px] text-text-muted font-bold uppercase">
              Matching Actions ({filteredNodes.length})
            </div>
            {filteredNodes.length > 0 ? (
              filteredNodes.map((item) => (
                <NodeItem key={`${item.category}_${item.type}_${item.label}`} {...item} />
              ))
            ) : (
              <div className="p-4 text-center text-xs text-text-muted">
                No actions found for &ldquo;{searchQuery}&rdquo;
              </div>
            )}
          </div>
        ) : (
          <>
            <Section title="Web Browser" icon={<FaGlobe />} badgeColor="bg-violet-500/10 text-violet-400">
              {ALL_NODES.filter((n) => n.category === 'web').map((item) => (
                <NodeItem key={`web_${item.type}_${item.label}`} {...item} />
              ))}
            </Section>

            <Section title="Native OS" icon={<FaTerminal />} badgeColor="bg-purple-500/10 text-purple-400">
              {ALL_NODES.filter((n) => n.category === 'os').map((item) => (
                <NodeItem key={`os_${item.type}_${item.label}`} {...item} />
              ))}
            </Section>

            <Section title="Logic & Branching" icon={<FaCodeBranch />} badgeColor="bg-cyan-500/10 text-cyan-400">
              {ALL_NODES.filter((n) => n.category === 'logic').map((item) => (
                <NodeItem key={`logic_${item.type}_${item.label}`} {...item} />
              ))}
            </Section>

            <Section title="Utility" icon={<FaCogs />} badgeColor="bg-amber-500/10 text-amber-400">
              {ALL_NODES.filter((n) => n.category === 'utility').map((item) => (
                <NodeItem key={`utility_${item.type}_${item.label}`} {...item} />
              ))}
            </Section>
          </>
        )}
      </div>

      {/* FOOTER TIPS */}
      <div className="p-3 border-t border-border bg-surface/50">
        <div className="flex items-center gap-2 text-[11px] text-text-muted">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span>Tip: Click any node to add instantly</span>
        </div>
      </div>
    </div>
  );
};

export default NodeSidebar;
