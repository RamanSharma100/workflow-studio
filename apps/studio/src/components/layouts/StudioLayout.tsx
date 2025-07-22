import NodeSidebar from '../dashboard/studio/helpbars/NodeSidebar';
import PropertiesBar from '../dashboard/studio/helpbars/PropertieBar';
import Toolbar from '../dashboard/studio/helpbars/ToolBar';

type StudioLayoutProps = {
  children?: React.ReactNode;
};

const StudioLayout = ({ children }: StudioLayoutProps) => {
  return (
    <div className="flex relative min-h-[90vh] h-full w-full ">
      {/* nodebar */}
      <aside className="w-64 left-5 top-5 bg-gray-100 z-10 rounded-xl flex items-center absolute">
        <NodeSidebar />
      </aside>

      {/* main canvas  */}
      <main className="flex-1 h-full w-full bg-gray-50 overflow-hidden">
        <div className="h-full w-full flex items-center justify-center">
          <div className="bg-white shadow-md flex flex-col gap-5 text-center items-center justify-center p-6 w-full h-full">
            <h1 className="text-2xl font-bold text-gray-800 mb-4">
              Welcome to the Workflow Studio
            </h1>
            <p className="text-gray-600">
              This is your main canvas area where you can design and build your
              application.
            </p>
            {children}
          </div>
        </div>
      </main>

      {/* properties bar  */}
      <aside className="w-64 right-5 top-5 bg-gray-100 z-10 rounded-xl flex items-center absolute">
        <PropertiesBar />
      </aside>

      {/* tools bar */}
      <footer className="absolute w-auto bottom-10 left-1/2 -translate-x-1/2 z-50 bg-gray-100 dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded-lg shadow-md px-3 py-1 flex items-center space-x-2">
        <Toolbar />
      </footer>
    </div>
  );
};

export default StudioLayout;
