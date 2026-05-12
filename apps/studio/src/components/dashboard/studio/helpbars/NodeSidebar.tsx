import {
  FaGlobe,
  FaTerminal,
  FaCogs,
  FaMousePointer,
  FaKeyboard,
  FaCamera,
  FaClock,
  FaCodeBranch,
} from 'react-icons/fa';
import clsx from 'clsx';

type NodeItemProps = {
  type: string;
  label: string;
  icon: React.ReactNode;
  category: 'web' | 'os' | 'utility' | 'logic';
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
        'group flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-grab active:cursor-grabbing',
        'hover:bg-gray-100 transition-colors duration-150',
      )}>
      <div className="w-9 h-9 rounded-lg bg-gray-100 border border-gray-200 flex items-center justify-center group-hover:scale-105 transition-transform flex-shrink-0">
        {icon}
      </div>
      <span className="text-sm font-medium text-gray-700">{label}</span>
    </div>
  );
};

const Section = ({
  title,
  icon,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) => (
  <div className="space-y-1">
    <div className="flex items-center gap-2 px-3 py-1.5">
      <div className="text-gray-400 text-xs">{icon}</div>
      <span className="text-[11px] font-bold uppercase tracking-widest text-gray-400">
        {title}
      </span>
    </div>
    <div>{children}</div>
  </div>
);

const NodeSidebar = () => {
  return (
    <div className="h-full flex flex-col bg-white border-r border-gray-200">
      {/* HEADER */}
      <div className="px-4 py-4 border-b border-gray-100 flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-gray-100 border border-gray-200 flex items-center justify-center">
          <FaCodeBranch className="text-gray-500 w-4 h-4" />
        </div>
        <p className="text-sm text-gray-500">Drag nodes into workspace</p>
      </div>

      {/* BODY */}
      <div className="flex-1 overflow-y-auto px-2 py-3 space-y-4">
        <Section title="Web" icon={<FaGlobe />}>
          <NodeItem
            type="navigate"
            label="Navigate"
            icon={<FaGlobe className="text-blue-500 w-4 h-4" />}
            category="web"
          />
          <NodeItem
            type="click"
            label="Click Element"
            icon={<FaMousePointer className="text-indigo-500 w-4 h-4" />}
            category="web"
          />
          <NodeItem
            type="type"
            label="Type Text"
            icon={<FaKeyboard className="text-emerald-500 w-4 h-4" />}
            category="web"
          />
          <NodeItem
            type="screenshot"
            label="Screenshot"
            icon={<FaCamera className="text-pink-500 w-4 h-4" />}
            category="web"
          />
        </Section>

        <Section title="OS" icon={<FaTerminal />}>
          <NodeItem
            type="runCommand"
            label="Run Command"
            icon={<FaTerminal className="text-purple-500 w-4 h-4" />}
            category="os"
          />
          <NodeItem
            type="open"
            label="Open App"
            icon={<FaCogs className="text-gray-500 w-4 h-4" />}
            category="os"
          />
        </Section>

        <Section title="Utility" icon={<FaCogs />}>
          <NodeItem
            type="delay"
            label="Delay"
            icon={<FaClock className="text-amber-500 w-4 h-4" />}
            category="utility"
          />
        </Section>

        <Section title="Logic" icon={<FaCodeBranch />}>
          <NodeItem
            type="if"
            label="Condition"
            icon={<FaCodeBranch className="text-cyan-500 w-4 h-4" />}
            category="logic"
          />
        </Section>
      </div>

      {/* FOOTER */}
      <div className="p-4 border-t border-gray-100">
        <div className="rounded-xl border border-gray-200 bg-gray-50 p-3">
          <p className="text-[10px] uppercase tracking-widest text-gray-500 font-bold">
            Workflow Studio
          </p>
          <p className="mt-1 text-xs text-gray-400 leading-relaxed">
            Premium automation workspace with AI-powered workflows.
          </p>
        </div>
      </div>
    </div>
  );
};

export default NodeSidebar;
