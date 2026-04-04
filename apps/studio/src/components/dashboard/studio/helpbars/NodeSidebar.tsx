import {
  FaGlobe,
  FaTerminal,
  FaCogs,
  FaMousePointer,
  FaKeyboard,
  FaCamera,
  FaClock,
  FaPlusCircle,
} from 'react-icons/fa';
import clsx from 'clsx';

type NodeItemProps = {
  type: string;
  label: string;
  icon: React.ReactNode;
  category: 'web' | 'os' | 'utility';
};

const NodeItem = ({ type, label, icon, category }: NodeItemProps) => {
  const handleDragStart = (event: React.DragEvent<HTMLDivElement>) => {
    event.dataTransfer.setData('text/plain', `${type}_${category}`);
    event.dataTransfer.effectAllowed = 'move';
  };

  return (
    <div
      draggable
      onDragStart={handleDragStart}
      className={clsx(
        'flex items-center gap-3 p-3 rounded-xl cursor-grab active:cursor-grabbing transition-all duration-200',
        'bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 shadow-sm hover:shadow-md hover:border-primary-200 dark:hover:border-primary-900 group',
      )}>
      <div className="p-2 rounded-lg bg-gray-50 dark:bg-gray-900 group-hover:bg-primary-50 dark:group-hover:bg-primary-900/30 transition-colors text-lg">
        {icon}
      </div>
      <span className="text-sm font-medium text-gray-700 dark:text-gray-300 group-hover:text-primary-600 dark:group-hover:text-primary-400">
        {label}
      </span>
    </div>
  );
};

const NodeSidebar = () => {
  return (
    <div className="h-full flex flex-col bg-white dark:bg-gray-950 border-r border-gray-200 dark:border-gray-800">
      <div className="p-4 border-b border-gray-100 dark:border-gray-800">
        <h2 className="text-xs font-black uppercase tracking-[0.2em] text-gray-400 dark:text-gray-500">
          Node Library
        </h2>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar">
        {/* Web Actions */}
        <div className="space-y-3 group">
          <h3 className="text-[10px] font-black text-primary-500/80 dark:text-primary-400/80 uppercase tracking-[0.2em] flex items-center justify-between px-1 py-1">
            <span className="flex items-center gap-2">
              <FaGlobe className="w-2.5 h-2.5" /> Web Automation
            </span>
          </h3>
          <div className="space-y-2">
            <NodeItem
              type="navigate"
              label="Navigate to URL"
              icon={<FaGlobe className="text-blue-500" />}
              category="web"
            />
            <NodeItem
              type="click"
              label="Click Element"
              icon={<FaMousePointer className="text-indigo-500" />}
              category="web"
            />
            <NodeItem
              type="type"
              label="Type Text"
              icon={<FaKeyboard className="text-emerald-500" />}
              category="web"
            />
            <NodeItem
              type="screenshot"
              label="Take Screenshot"
              icon={<FaCamera className="text-pink-500" />}
              category="web"
            />
          </div>
        </div>

        {/* OS Actions */}
        <div className="space-y-3 group">
          <h3 className="text-[10px] font-black text-purple-500/80 dark:text-purple-400/80 uppercase tracking-[0.2em] flex items-center justify-between px-1 py-1">
            <span className="flex items-center gap-2">
              <FaTerminal className="w-2.5 h-2.5" /> System Actions
            </span>
          </h3>
          <div className="space-y-2">
            <NodeItem
              type="runCommand"
              label="Run Command"
              icon={<FaTerminal className="text-purple-500" />}
              category="os"
            />
            <NodeItem
              type="open"
              label="Open Application"
              icon={<FaCogs className="text-gray-500" />}
              category="os"
            />
          </div>
        </div>

        {/* Utility Actions */}
        <div className="space-y-3 group">
          <h3 className="text-[10px] font-black text-amber-600/80 dark:text-amber-500/80 uppercase tracking-[0.2em] flex items-center justify-between px-1 py-1">
            <span className="flex items-center gap-2">
              <FaCogs className="w-2.5 h-2.5" /> Utilities
            </span>
          </h3>
          <div className="space-y-2">
            <NodeItem
              type="delay"
              label="Add Delay"
              icon={<FaClock className="text-amber-500" />}
              category="utility"
            />
          </div>
        </div>
      </div>


      <div className="p-4 bg-gray-50 dark:bg-gray-900/50 border-t border-gray-100 dark:border-gray-800">
        <p className="text-[10px] text-gray-400 leading-tight uppercase font-black tracking-widest text-center opacity-50">
          Studio v1.0
        </p>
      </div>
    </div>
  );
};

export default NodeSidebar;
