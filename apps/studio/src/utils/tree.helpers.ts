export class TreeArrayHelpers {
  static findIndexRecursive = <
    T extends { id: S; parentId?: S; children?: T[] },
    S extends string | number | undefined = string,
  >(
    nodes: T[],
    currentId: S,
  ): number[] => {
    const path: number[] = [];
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      if (node.id === currentId) {
        path.push(i);
        return path;
      }
      if (node.children) {
        const childPath = TreeArrayHelpers.findIndexRecursive(
          node.children,
          currentId,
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
    S extends string | number | undefined = string,
  >(
    tree: T[],
    id: S,
  ): number[] => {
    return TreeArrayHelpers.findIndexRecursive(tree, id);
  };

  static findNode = <
    T extends { id: S; children?: T[] },
    S extends string | number | undefined = string,
  >(
    nodes: T[],
    id: S,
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
    S extends string | number | undefined = string,
  >(
    nodes: T[],
    index: number[],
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

  static findNodeById = <
    T extends { id: S },
    S extends string | number | undefined = string,
  >(
    nodes: T[],
    id: S,
  ) => {
    return TreeArrayHelpers.findNode(nodes, id);
  };

  static addNode = <
    T extends { id: S; parentId?: S; children?: T[] },
    S extends string | number = string,
  >(
    nodes: T[],
    newNode: T,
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
            newNode as any,
          ),
        };
      }
      return node;
    });
  };

  static updateNode = <
    T extends { id: S; parentId?: S; children?: T[] },
    S extends string | number = string,
  >(
    nodes: T[],
    id: S,
    updatedNode: T,
  ): T[] => {
    return nodes.map((node: T) => {
      if (node.id === id) {
        return updatedNode;
      }
      if (node.children) {
        return {
          ...node,
          children: TreeArrayHelpers.updateNode(
            node.children as any,
            id as any,
            updatedNode as any,
          ),
        };
      }
      return node;
    });
  };

  static deleteNode = <
    T extends { id: S; parentId?: S; children?: T[] },
    S extends string | number = string,
  >(
    nodes: T[],
    id: S,
  ): T[] => {
    return nodes.reduce((acc: T[], node: T) => {
      if (node.id === id) {
        return acc;
      }
      if (node.children) {
        const updatedChildren = TreeArrayHelpers.deleteNode(
          node.children as any,
          id as any,
        );
        return [
          ...acc,
          {
            ...node,
            children: updatedChildren.length > 0 ? updatedChildren : undefined,
          },
        ];
      }
      return [...acc, node];
    }, []);
  };

  static updateNodeProperty = <
    T extends { id: S; parentId?: S; children?: T[] },
    S extends string | number = string,
  >(
    nodes: T[],
    id: S,
    property: string,
    value: any,
  ): T[] => {
    return nodes.map((node: T) => {
      if (node.id === id) {
        const keys = property.split('.');
        if (keys.length === 1) {
          return { ...node, [keys[0]]: value };
        } else {
          const updatedNode = { ...node };
          let current: any = updatedNode;
          for (let i = 0; i < keys.length - 1; i++) {
            current[keys[i]] = { ...(current[keys[i]] || {}) };
            current = current[keys[i]];
          }
          current[keys[keys.length - 1]] = value;
          return updatedNode;
        }
      }
      if (node.children) {
        return {
          ...node,
          children: TreeArrayHelpers.updateNodeProperty(
            node.children as any,
            id as any,
            property,
            value,
          ),
        };
      }
      return node;
    });
  };

  static resetStatuses = <
    T extends { status?: string; children?: T[] },
  >(
    nodes: T[],
  ): T[] => {
    return nodes.map((node) => ({
      ...node,
      status: 'idle',
      ...(node.children
        ? { children: TreeArrayHelpers.resetStatuses(node.children) }
        : {}),
    }));
  };
}
