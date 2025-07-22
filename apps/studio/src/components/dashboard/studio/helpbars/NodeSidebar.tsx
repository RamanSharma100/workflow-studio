const NodeSidebar = () => {
  return (
    <div className="h-full p-4 overflow-y-auto">
      <h2 className="text-md font-bold mb-4">Nodes</h2>
      <ul className="space-y-2">
        <li className="p-2 rounded bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 cursor-pointer">
          HTTP Request
        </li>
        <li className="p-2 rounded bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 cursor-pointer">
          Browser Action
        </li>
        <li className="p-2 rounded bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 cursor-pointer">
          Custom Script
        </li>
      </ul>
    </div>
  );
};

export default NodeSidebar;
