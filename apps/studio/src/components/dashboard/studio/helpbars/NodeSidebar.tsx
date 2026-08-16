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
        'hover:bg-surface transition-colors duration-150',
      )}>
      <div className="w-9 h-9 rounded-lg bg-surface border border-border flex items-center justify-center group-hover:scale-105 transition-transform flex-shrink-0">
        {icon}
      </div>
      <span className="text-sm font-medium text-text">{label}</span>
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
      <div className="text-text-muted text-xs">{icon}</div>
      <span className="text-[11px] font-bold uppercase tracking-widest text-text-muted">
        {title}
      </span>
    </div>
    <div>{children}</div>
  </div>
);

const NodeSidebar = () => {
  return (
    <div className="h-full flex flex-col bg-bg border-r border-border">
      {/* HEADER */}
      <div className="px-4 py-4 border-b border-border flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-surface border border-border flex items-center justify-center">
          <FaCodeBranch className="text-text-muted w-4 h-4" />
        </div>
        <p className="text-sm text-text-muted">Drag nodes into workspace</p>
      </div>

      {/* BODY */}
      <div className="flex-1 overflow-y-auto px-2 py-3 space-y-4">
        <Section title="Web" icon={<FaGlobe />}>
          <NodeItem
            type="open"
            label="Open Browser"
            icon={<FaGlobe className="text-violet-500 w-4 h-4" />}
            category="web"
          />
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
            type="keyPress"
            label="Key Press"
            icon={<FaKeyboard className="text-yellow-500 w-4 h-4" />}
            category="web"
          />
          <NodeItem
            type="screenshot"
            label="Screenshot"
            icon={<FaCamera className="text-pink-500 w-4 h-4" />}
            category="web"
          />
          <NodeItem
            type="scrape"
            label="Extract Text"
            icon={<FaDownload className="text-orange-500 w-4 h-4" />}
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
            icon={<FaCogs className="text-text-muted w-4 h-4" />}
            category="os"
          />
          <NodeItem
            type="keyPress"
            label="Key Press"
            icon={<FaKeyboard className="text-pink-500 w-4 h-4" />}
            category="os"
          />
          <NodeItem
            type="focus"
            label="Focus Window"
            icon={<FaMousePointer className="text-blue-500 w-4 h-4" />}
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
          <NodeItem
            type="loop"
            label="Loop"
            icon={<FaSync className="text-indigo-500 w-4 h-4" />}
            category="logic"
          />
        </Section>
      </div>

      {/* FOOTER */}
      <div className="p-4 border-t border-border">
        <div className="rounded-xl border border-border bg-surface p-3">
          <p className="text-[10px] uppercase tracking-widest text-text-muted font-bold">
            Workflow Studio
          </p>
          <p className="mt-1 text-xs text-text-subtle leading-relaxed">
            Premium automation workspace with AI-powered workflows.
          </p>
        </div>
      </div>
    </div>
  );
};

export default NodeSidebar;
