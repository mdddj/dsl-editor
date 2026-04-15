import {
  AnyNode,
  ContainerChildNode,
  ContainerNode,
  ControlNode,
  ControlNodeKind,
  DslDocument,
  GroupNode,
  GroupRowsRangeNode,
  hasBinding,
  IndentNode,
  isContainerNode,
  isControlNode,
  isRowNode,
  NodeKind,
  PanelNode,
  RowNode,
  StructuralNodeKind,
  createId,
} from './model';
import { createNodeFromKind, toIdentifier } from './model';

export interface NodeLocation {
  node: AnyNode;
  parent: ContainerNode | null;
  index: number;
}

type MutableContainer = PanelNode | GroupNode | GroupRowsRangeNode | IndentNode | RowNode;

type MutableChildren = ContainerChildNode[] | ControlNode[];

export function deepCloneDocument(document: DslDocument): DslDocument {
  return structuredClone(document);
}

export function getChildren(node: ContainerNode): MutableChildren {
  return node.children;
}

export function canContain(parentKind: StructuralNodeKind, childKind: NodeKind): boolean {
  if (parentKind === 'row') {
    return isControlKind(childKind);
  }

  if (parentKind === 'panel' || parentKind === 'group' || parentKind === 'groupRowsRange' || parentKind === 'collapsibleGroup' || parentKind === 'indent') {
    return childKind === 'row' || childKind === 'group' || childKind === 'groupRowsRange' || childKind === 'collapsibleGroup' || childKind === 'indent';
  }

  return false;
}

export function isControlKind(kind: NodeKind): kind is ControlNodeKind {
  return !['panel', 'group', 'groupRowsRange', 'collapsibleGroup', 'indent', 'row'].includes(kind);
}

export function findLocation(root: PanelNode, nodeId: string, parent: ContainerNode | null = null): NodeLocation | null {
  if (root.id === nodeId) {
    return { node: root, parent, index: 0 };
  }

  for (let index = 0; index < root.children.length; index += 1) {
    const child = root.children[index];
    if (child.id === nodeId) {
      return { node: child, parent: root, index };
    }

    const found = findLocationInNode(child, nodeId, root);
    if (found) {
      return found;
    }
  }

  return null;
}

function findLocationInNode(node: ContainerChildNode | ControlNode, nodeId: string, parent: ContainerNode): NodeLocation | null {
  if (node.id === nodeId) {
    return { node, parent, index: getChildren(parent).findIndex((item) => item.id === nodeId) };
  }

  if (node.kind === 'row') {
    for (let index = 0; index < node.children.length; index += 1) {
      const child = node.children[index];
      if (child.id === nodeId) {
        return { node: child, parent: node, index };
      }
    }
    return null;
  }

  if (node.kind === 'group' || node.kind === 'groupRowsRange' || node.kind === 'collapsibleGroup' || node.kind === 'indent') {
    for (let index = 0; index < node.children.length; index += 1) {
      const child = node.children[index];
      if (child.id === nodeId) {
        return { node: child, parent: node, index };
      }
      const found = findLocationInNode(child, nodeId, node);
      if (found) {
        return found;
      }
    }
  }

  return null;
}

export function getNode(root: PanelNode, nodeId: string): AnyNode | null {
  return findLocation(root, nodeId)?.node ?? null;
}

export function insertNode(root: PanelNode, parentId: string, node: AnyNode, index?: number): boolean {
  const parent = getNode(root, parentId);
  if (!parent || !isContainerNode(parent)) {
    return false;
  }

  if (!canContain(parent.kind, node.kind)) {
    return false;
  }

  const children = getChildren(parent);
  const targetIndex = clampIndex(index ?? children.length, children.length);
  children.splice(targetIndex, 0, node as never);
  return true;
}

export function deleteNode(root: PanelNode, nodeId: string): boolean {
  const location = findLocation(root, nodeId);
  if (!location || !location.parent) {
    return false;
  }

  getChildren(location.parent).splice(location.index, 1);
  return true;
}

export function moveNode(root: PanelNode, nodeId: string, targetParentId: string, index?: number): boolean {
  const location = findLocation(root, nodeId);
  const targetParent = getNode(root, targetParentId);
  if (!location || !location.parent || !targetParent || !isContainerNode(targetParent)) {
    return false;
  }

  if (location.node.id === targetParentId || containsDescendant(location.node, targetParentId)) {
    return false;
  }

  if (!canContain(targetParent.kind, location.node.kind)) {
    return false;
  }

  const sourceChildren = getChildren(location.parent);
  const [removed] = sourceChildren.splice(location.index, 1);
  const targetChildren = getChildren(targetParent);
  const targetIndex = clampIndex(index ?? targetChildren.length, targetChildren.length);
  targetChildren.splice(targetIndex, 0, removed as never);
  return true;
}

function containsDescendant(node: AnyNode, targetId: string): boolean {
  if (!isContainerNode(node) || isRowNode(node) === false && node.kind !== 'panel' && node.kind !== 'group' && node.kind !== 'groupRowsRange' && node.kind !== 'collapsibleGroup' && node.kind !== 'indent') {
    return false;
  }

  const children = getChildren(node);
  return children.some((child) => child.id === targetId || containsDescendant(child as AnyNode, targetId));
}

function clampIndex(index: number, length: number): number {
  return Math.max(0, Math.min(index, length));
}

export function collectBindings(root: PanelNode): string[] {
  const bindings = new Set<string>();
  walkNode(root, (node) => {
    if (hasBinding(node)) {
      bindings.add(node.binding.propertyName);
    }
  });
  return [...bindings];
}

export function collectBooleanBindings(root: PanelNode): string[] {
  const bindings = new Set<string>();
  walkNode(root, (node) => {
    if (hasBinding(node) && node.binding.valueType === 'boolean') {
      bindings.add(node.binding.propertyName);
    }
  });
  return [...bindings];
}

export function walkNode(node: AnyNode, visitor: (node: AnyNode) => void): void {
  visitor(node);
  if (node.kind === 'panel' || node.kind === 'group' || node.kind === 'groupRowsRange' || node.kind === 'collapsibleGroup' || node.kind === 'indent') {
    node.children.forEach((child) => walkNode(child, visitor));
  }
  if (node.kind === 'row') {
    node.children.forEach((child) => walkNode(child, visitor));
  }
}

export function ensureUniquePropertyName(root: PanelNode, base: string, ignore?: string): string {
  const used = new Set(collectBindings(root).filter((name) => name !== ignore));
  const normalized = toIdentifier(base || 'fieldValue');
  if (!used.has(normalized)) {
    return normalized;
  }

  let suffix = 2;
  while (used.has(`${normalized}${suffix}`)) {
    suffix += 1;
  }
  return `${normalized}${suffix}`;
}

export function renameConditionReferences(root: PanelNode, previous: string, next: string): void {
  walkNode(root, (node) => {
    if (node.enabledWhen === previous) {
      node.enabledWhen = next;
    }
    if (node.visibleWhen === previous) {
      node.visibleWhen = next;
    }
  });
}

export function duplicateNode(root: PanelNode, nodeId: string): string | null {
  const location = findLocation(root, nodeId);
  if (!location || !location.parent) {
    return null;
  }

  const duplicated = cloneNodeWithFreshIds(location.node, root);
  getChildren(location.parent).splice(location.index + 1, 0, duplicated as never);
  return duplicated.id;
}

function cloneNodeWithFreshIds(node: AnyNode, root: PanelNode): AnyNode {
  const clone = structuredClone(node) as AnyNode;
  reassignIdsAndBindings(clone, root);
  return clone;
}

function reassignIdsAndBindings(node: AnyNode, root: PanelNode): void {
  node.id = createId(node.kind);
  if (hasBinding(node)) {
    node.binding.propertyName = ensureUniquePropertyName(root, `${node.binding.propertyName}Copy`);
  }
  if (node.kind === 'panel' || node.kind === 'group' || node.kind === 'groupRowsRange' || node.kind === 'collapsibleGroup' || node.kind === 'indent') {
    node.children.forEach((child) => reassignIdsAndBindings(child, root));
  }
  if (node.kind === 'row') {
    node.children.forEach((child) => reassignIdsAndBindings(child, root));
  }
}

export function convertControlNodeKind(root: PanelNode, nodeId: string, nextKind: ControlNodeKind): boolean {
  const location = findLocation(root, nodeId);
  if (!location || !location.parent || !isControlNode(location.node) || !isRowNode(location.parent)) {
    return false;
  }

  const previous = location.node;
  const propertyName = hasBinding(previous)
    ? previous.binding.propertyName
    : ensureUniquePropertyName(root, toIdentifier(previous.kind));
  const converted = createNodeFromKind(nextKind, propertyName);

  if (!isControlNode(converted)) {
    return false;
  }

  hydrateConvertedNode(previous, converted);
  location.parent.children.splice(location.index, 1, converted);
  return true;
}

function hydrateConvertedNode(previous: ControlNode, next: ControlNode): void {
  next.enabledWhen = previous.enabledWhen;
  next.visibleWhen = previous.visibleWhen;

  if ('label' in previous && 'label' in next && typeof previous.label === 'string') {
    next.label = previous.label;
  }

  if (hasBinding(previous) && hasBinding(next)) {
    next.binding.propertyName = previous.binding.propertyName;
    if (next.binding.valueType === previous.binding.valueType) {
      next.binding.defaultValue = previous.binding.defaultValue as never;
    }
  }

  if (previous.kind === 'checkBox' && next.kind === 'button') {
    next.text = previous.text;
  }

  if (previous.kind === 'button' && next.kind === 'checkBox') {
    next.text = previous.text;
  }

  if (previous.kind === 'comment' && next.kind === 'contextHelp') {
    next.text = previous.text;
  }

  if ('text' in previous && 'text' in next && typeof previous.text === 'string') {
    next.text = previous.text;
  }
}
