import { DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import { NodeKind } from './model';

export interface AddDropAction {
  type: 'add';
  kind: Exclude<NodeKind, 'panel'>;
  parentId: string;
  index?: number;
}

export interface MoveDropAction {
  type: 'move';
  nodeId: string;
  parentId: string;
  index?: number;
}

export type DropAction = AddDropAction | MoveDropAction;

export function getActiveDragLabel(event: DragStartEvent): string | null {
  const label = event.active.data.current?.kind ?? event.active.data.current?.nodeKind ?? null;
  return label ? String(label) : null;
}

export function resolveDropAction(event: DragEndEvent): DropAction | null {
  const { active, over } = event;
  if (!over) {
    return null;
  }

  const activeData = active.data.current;
  const overData = over.data.current;
  if (!activeData || !overData) {
    return null;
  }

  if (activeData.source === 'palette') {
    const kind = activeData.kind as Exclude<NodeKind, 'panel'>;
    if (overData.targetType === 'container') {
      return {
        type: 'add',
        kind,
        parentId: overData.parentId as string,
      };
    }
    if (overData.targetType === 'node') {
      return {
        type: 'add',
        kind,
        parentId: overData.parentId as string,
        index: overData.index as number,
      };
    }
  }

  if (activeData.source === 'canvas') {
    const nodeId = activeData.nodeId as string;
    if (overData.targetType === 'container') {
      return {
        type: 'move',
        nodeId,
        parentId: overData.parentId as string,
      };
    }
    if (overData.targetType === 'node') {
      return {
        type: 'move',
        nodeId,
        parentId: overData.parentId as string,
        index: overData.index as number,
      };
    }
  }

  return null;
}
