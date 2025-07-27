export class TreeArrayHelpers {
  static findIndexRecursive = <
    T extends { id: S; parentId?: S; children?: T[] },
    S extends string | number | undefined = string
  >(
    nodes: T[],
    currentId: S
  ): number[] => {
    const path: number[] = [];
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      console.log('Checking node:', node.id, 'against parentId:', currentId);
      if (node.id === currentId) {
        console.log('Found node with parentId:', currentId, 'at index:', i);
        path.push(i);
        return path;
      }
      if (node.children) {
        const childPath = TreeArrayHelpers.findIndexRecursive(
          node.children,
          node.id
        );
        if (childPath.length > 0) {
          path.push(i);
          path.push(...childPath);
          return path;
        }
      }
    }
    return [];
  };

  static findIndex = <
    T extends { id: S; parentId?: S; children?: T[] },
    S extends string | number | undefined = string
  >(
    tree: T[],
    id: S
  ): number[] => {
    return TreeArrayHelpers.findIndexRecursive(tree, id);
  };

  static findNode = <
    T extends { id: S; children?: T[] },
    S extends string | number | undefined = string
  >(
    nodes: T[],
    id: S
  ): T | undefined => {
    for (const node of nodes) {
      if (node.id === id) {
        return node;
      }
      if (node.children) {
        const found = TreeArrayHelpers.findNode(node.children, id);
        if (found) {
          return found;
        }
      }
    }
    return undefined;
  };

  static findNodeByIndex = <
    T extends { id: S; children?: T[] },
    S extends string | number | undefined = string
  >(
    nodes: T[],
    index: number[]
  ): T | undefined => {
    let currentNodes = nodes;
    for (const idx of index) {
      if (idx < 0 || idx >= currentNodes.length) {
        return undefined;
      }
      const node = currentNodes[idx];
      if (!node) {
        return undefined;
      }
      if (node.children) {
        currentNodes = node.children;
      } else {
        return node;
      }
    }
    return undefined;
  };

  static addNode = <
    T extends { id: S; parentId?: S; children?: T[] },
    S extends string | number = string
  >(
    nodes: T[],
    newNode: T
  ): T[] => {
    if (newNode.parentId === undefined || newNode.parentId === null) {
      return [...nodes, newNode];
    }

    return nodes.map((node: T) => {
      if (node.id === newNode.parentId) {
        const children = node.children || [];
        const newChildren = [...children, newNode];
        return {
          ...node,
          children: newChildren,
        };
      } else if (node.children) {
        return {
          ...node,
          children: TreeArrayHelpers.addNode(
            node.children as any,
            newNode as any
          ),
        };
      }
      return node;
    });
  };
}
