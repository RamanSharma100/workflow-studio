import { useState, useEffect } from 'react';
import NodeSidebar from '../dashboard/studio/helpbars/NodeSidebar';
import PropertiesBar from '../dashboard/studio/helpbars/PropertieBar';
import Toolbar from '../dashboard/studio/helpbars/ToolBar';
import AIChat from '../dashboard/studio/helpbars/AIChat';
import LiveView from '../dashboard/studio/helpbars/LiveView';
import ExecutionLogSidebar from '../dashboard/studio/helpbars/ExecutionLogSidebar';
import { FaCog, FaComments, FaTerminal } from 'react-icons/fa';
import clsx from 'clsx';

type StudioLayoutProps = {
  children?: React.ReactNode;
};

const StudioLayout = ({ children }: StudioLayoutProps) => {
  const [activeRightTab, setActiveRightTab] = useState<'properties' | 'logs' | 'chat'>('properties');

  useEffect(() => {
    const handleOpenChat = () => setActiveRightTab('chat');
    const handleOpenProperties = () => setActiveRightTab('properties');
    const handleOpenLogs = () => setActiveRightTab('logs');

    window.addEventListener('open-ai-chat', handleOpenChat);
    window.addEventListener('open-properties', handleOpenProperties);
    window.addEventListener('open-execution-logs', handleOpenLogs);

    return () => {
      window.removeEventListener('open-ai-chat', handleOpenChat);
      window.removeEventListener('open-properties', handleOpenProperties);
      window.removeEventListener('open-execution-logs', handleOpenLogs);
    };
  }, []);

  return (
    <div className="flex relative h-full w-full bg-surface overflow-hidden">

      {/* nodebar (Left) */}
      <aside className="w-68 relative left-0 top-0 h-full border-r border-border bg-bg z-20 flex flex-col shadow-xl">
        <NodeSidebar />
      </aside>

      {/* main canvas (Center) */}
      <main className="flex-1 relative h-full w-full overflow-hidden flex flex-col">
        {/* Central Workspace — dot-grid background that adapts to theme */}
        <div className="flex-1 w-full overflow-hidden relative bg-surface"
          style={{
            backgroundImage: 'radial-gradient(var(--color-border) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}>
          <div className="absolute inset-0">
            {children}
          </div>
        </div>

        {/* Floating Live View Overlay */}
        <LiveView />

        {/* Floating Toolbar */}
        <footer className="absolute bottom-10 left-1/2 -translate-x-1/2 z-50">
          <Toolbar
            onOpenProperties={() => setActiveRightTab('properties')}
          />
        </footer>
      </main>

      {/* right panel (Tabbed) */}
      <aside className="w-96 h-full border-l border-border bg-bg z-20 flex flex-col shadow-2xl overflow-hidden">
        {/* Tab Header Container */}
        <div className="flex bg-surface p-1 border-b border-border gap-0.5">
          <button
            onClick={() => setActiveRightTab('properties')}
            className={clsx(
              "flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-[9px] font-black uppercase tracking-[0.08em] transition-all",
              activeRightTab === 'properties'
                ? "bg-bg text-primary-600 shadow-sm border border-border"
                : "text-text-muted hover:text-text"
            )}
          >
            <FaCog className={clsx("w-3 h-3", activeRightTab === 'properties' && "animate-spin-slow")} />
            Props
          </button>
          <button
            onClick={() => setActiveRightTab('logs')}
            className={clsx(
              "flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-[9px] font-black uppercase tracking-[0.08em] transition-all",
              activeRightTab === 'logs'
                ? "bg-bg text-cyan-500 shadow-sm border border-border"
                : "text-text-muted hover:text-text"
            )}
          >
            <FaTerminal className="w-3 h-3 text-cyan-400" />
            Logs
          </button>
          <button
            onClick={() => setActiveRightTab('chat')}
            className={clsx(
              "flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-[9px] font-black uppercase tracking-[0.08em] transition-all",
              activeRightTab === 'chat'
                ? "bg-bg text-primary-600 shadow-sm border border-border"
                : "text-text-muted hover:text-text"
            )}
          >
            <FaComments className="w-3 h-3" />
            AI Chat
          </button>
        </div>


        {/* Tab Content */}
        <div className="flex-1 overflow-hidden relative">
          <div className={clsx(
            "absolute inset-0 transition-all duration-300 transform",
            activeRightTab === 'properties' ? "translate-x-0 opacity-100 visible" : "-translate-x-full opacity-0 invisible"
          )}>
            <PropertiesBar />
          </div>
          <div className={clsx(
            "absolute inset-0 transition-all duration-300 transform",
            activeRightTab === 'logs' ? "translate-x-0 opacity-100 visible" : "translate-x-full opacity-0 invisible"
          )}>
            <ExecutionLogSidebar />
          </div>
          <div className={clsx(
            "absolute inset-0 transition-all duration-300 transform",
            activeRightTab === 'chat' ? "translate-x-0 opacity-100 visible" : "translate-x-full opacity-0 invisible"
          )}>
            <AIChat />
          </div>
        </div>
      </aside>
    </div>
  );
};

export default StudioLayout;


