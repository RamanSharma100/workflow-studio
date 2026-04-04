import { useState } from 'react';
import NodeSidebar from '../dashboard/studio/helpbars/NodeSidebar';
import PropertiesBar from '../dashboard/studio/helpbars/PropertieBar';
import Toolbar from '../dashboard/studio/helpbars/ToolBar';
import AIChat from '../dashboard/studio/helpbars/AIChat';
import { FaCog, FaComments } from 'react-icons/fa';
import clsx from 'clsx';

type StudioLayoutProps = {
  children?: React.ReactNode;
};

const StudioLayout = ({ children }: StudioLayoutProps) => {
  const [activeRightTab, setActiveRightTab] = useState<'properties' | 'chat'>('properties');

  return (
    <div className="flex relative h-full w-full bg-gray-50 dark:bg-gray-950 overflow-hidden">

      {/* nodebar (Left) */}
      <aside className="w-68 relative left-0 top-0 h-full border-r border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 z-20 flex flex-col shadow-xl">
        <NodeSidebar />
      </aside>

      {/* main canvas (Center) */}
      <main className="flex-1 relative h-full w-full overflow-hidden flex flex-col">
        {/* Central Workspace */}
        <div className="flex-1 w-full bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] dark:bg-[radial-gradient(#1f2937_1px,transparent_1px)] [background-size:20px_20px] overflow-hidden relative">
          <div className="absolute inset-0">
            {children}
          </div>
        </div>


        {/* Floating Toolbar */}
        <footer className="absolute bottom-10 left-1/2 -translate-x-1/2 z-50">
          <Toolbar />
        </footer>
      </main>

      {/* right panel (Tabbed) */}
      <aside className="w-96 h-full border-l border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 z-20 flex flex-col shadow-2xl overflow-hidden">
        {/* Tab Header Container */}
        <div className="flex bg-gray-50/50 dark:bg-gray-950/50 p-1 border-b border-gray-100 dark:border-gray-800">
          <button
            onClick={() => setActiveRightTab('properties')}
            className={clsx(
              "flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-[10px] font-black uppercase tracking-[0.1em] transition-all",
              activeRightTab === 'properties' 
                ? "bg-white dark:bg-gray-800 text-primary-600 shadow-sm border border-gray-100 dark:border-gray-700" 
                : "text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
            )}
          >
            <FaCog className={clsx("w-3 h-3", activeRightTab === 'properties' && "animate-spin-slow")} /> 
            Properties
          </button>
          <button
            onClick={() => setActiveRightTab('chat')}
            className={clsx(
              "flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-[10px] font-black uppercase tracking-[0.1em] transition-all",
              activeRightTab === 'chat' 
                ? "bg-white dark:bg-gray-800 text-primary-600 shadow-sm border border-gray-100 dark:border-gray-700" 
                : "text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
            )}
          >
            <FaComments className="w-3 h-3" /> 
            AI Assistant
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


