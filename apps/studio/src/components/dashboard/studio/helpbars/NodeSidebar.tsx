const NodeSidebar = () => {
  const handleDragStart = (
    event: React.DragEvent<HTMLLIElement>,
    nodeType: string,
  ) => {
    event.dataTransfer.setData('text/plain', nodeType);
    event.dataTransfer.effectAllowed = 'move';
  };

  return (
    <div className="h-full p-4 overflow-y-auto">
      <h2 className="text-md font-bold mb-4">Nodes</h2>
      <ul className="space-y-2">
        <li
          draggable
          onDragStart={(e) => handleDragStart(e, 'open_browser')}
          className="p-2 rounded bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 cursor-pointer">
          Browser
        </li>
        <li
          draggable
          onDragStart={(e) => handleDragStart(e, 'fill_input')}
          className="p-2 rounded bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 cursor-pointer">
          Input
        </li>
        <li
          draggable
          onDragStart={(e) => handleDragStart(e, 'custom_script')}
          className="p-2 rounded bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 cursor-pointer">
          Custom Script
        </li>
      </ul>
    </div>
  );
};

export default NodeSidebar;
