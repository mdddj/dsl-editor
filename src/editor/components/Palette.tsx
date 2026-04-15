import { useDraggable } from '@dnd-kit/core';
import clsx from 'clsx';
import { DRAGGABLE_KINDS, NodeKind } from '../model';
import { COMPONENT_DESCRIPTIONS, COMPONENT_GROUPS } from '../componentCatalog';

interface PaletteProps {
  onAdd: (kind: Exclude<NodeKind, 'panel'>) => void;
}

export function Palette({ onAdd }: PaletteProps) {
  return (
    <aside className="panel-shell palette-shell">
      <div className="panel-shell__header">
        <p className="eyebrow">组件库</p>
        <h2>DSL 组件积木</h2>
        <p>拖拽到合法占位区，或点击添加，将组件插入到当前选中位置。</p>
      </div>

      <div className="palette-groups">
        {COMPONENT_GROUPS.map((group) => (
          <section key={group.title} className="palette-group">
            <div className="palette-group__title">{group.title}</div>
            <div className="palette-group__items">
              {group.kinds.map((kind) => (
                <PaletteItem key={kind} kind={kind} description={COMPONENT_DESCRIPTIONS[kind]} onAdd={onAdd} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </aside>
  );
}

function PaletteItem({
  kind,
  description,
  onAdd,
}: {
  kind: Exclude<NodeKind, 'panel'>;
  description: string;
  onAdd: (kind: Exclude<NodeKind, 'panel'>) => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `palette:${kind}`,
    data: {
      source: 'palette',
      kind,
    },
  });

  return (
    <div ref={setNodeRef} className={clsx('palette-item', isDragging && 'palette-item--dragging')}>
      <button type="button" className="palette-item__drag" aria-label={`拖拽 ${kind}`} {...attributes} {...listeners}>
        ⋮⋮
      </button>
      <div className="palette-item__content">
        <strong>{kind}</strong>
        <span>{description}</span>
      </div>
      <button type="button" className="palette-item__add" aria-label={`添加 ${kind}`} onClick={() => onAdd(kind)}>
        添加
      </button>
    </div>
  );
}

export function isPaletteKind(value: string): value is (typeof DRAGGABLE_KINDS)[number] {
  return (DRAGGABLE_KINDS as string[]).includes(value);
}
