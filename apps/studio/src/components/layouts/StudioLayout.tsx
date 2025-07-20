type StudioLayoutProps = {
  children?: React.ReactNode;
};

const StudioLayout = ({ children }: StudioLayoutProps) => {
  return (
    <div className="flex relative min-h-[90vh] h-full w-full ">
      {/* nodebar */}
      <div className="w-64 h-7 left-5 top-5 bg-gray-100 z-10 rounded-full flex items-center absolute p-4">
        <p className="text-gray-500 text-sm font-semibold">Nodebar</p>
      </div>

      {/* main canvas  */}
      <div className="flex-1 h-full w-full bg-gray-50 overflow-hidden">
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
      </div>

      {/* properties bar  */}
      <div className="w-64 h-7 right-5 top-5 bg-gray-100 z-10 rounded-full flex items-center absolute p-4">
        <p className="text-gray-500 text-sm font-semibold">Propertiesbar</p>
      </div>

      {/* tools bar */}
      <div className="w-64 bg-gray-200 absolute bottom-10 text-center left-1/2 transform -translate-x-1/2 rounded-full border border-gray-300 flex items-center justify-center p-2">
        <p className="text-gray-700 text-lg font-semibold">Tools</p>
      </div>
    </div>
  );
};

export default StudioLayout;
