import { describe, expect, test } from 'vitest';
import { resolveDropAction } from './dnd';

describe('resolveDropAction', () => {
  test('converts palette drops into add actions', () => {
    const action = resolveDropAction({
      active: {
        data: { current: { source: 'palette', kind: 'textField' } },
      },
      over: {
        data: { current: { targetType: 'container', parentId: 'row-1' } },
      },
    } as never);

    expect(action).toEqual({
      type: 'add',
      kind: 'textField',
      parentId: 'row-1',
    });
  });

  test('converts canvas drops into move actions', () => {
    const action = resolveDropAction({
      active: {
        data: { current: { source: 'canvas', nodeId: 'node-9', nodeKind: 'row' } },
      },
      over: {
        data: { current: { targetType: 'node', parentId: 'group-1', index: 2 } },
      },
    } as never);

    expect(action).toEqual({
      type: 'move',
      nodeId: 'node-9',
      parentId: 'group-1',
      index: 2,
    });
  });
});
