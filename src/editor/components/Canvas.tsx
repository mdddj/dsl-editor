import { useDndContext, useDraggable, useDroppable } from '@dnd-kit/core';
import clsx from 'clsx';
import { CSS } from '@dnd-kit/utilities';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnyNode, ContainerChildNode, ContainerNode, DslDocument, NodeKind, isContainerNode, isRowNode } from '../model';
import { COMPONENT_GROUPS } from '../componentCatalog';
import { canContain } from '../tree';

interface CanvasProps {
  document: DslDocument;
  selectedNodeId: string;
  activeDragLabel: string | null;
  onSelect: (nodeId: string) => void;
  onDelete: (nodeId: string) => void;
  onDuplicate: (nodeId: string) => void;
  onAddToContainer: (kind: Exclude<NodeKind, 'panel'>, parentId: string, index?: number) => void;
}

export function Canvas({
  document,
  selectedNodeId,
  activeDragLabel,
  onSelect,
  onDelete,
  onDuplicate,
  onAddToContainer,
}: CanvasProps) {
  const isRootEmpty = document.root.children.length === 0;

  return (
    <section className="panel-shell canvas-shell">
      <div className="panel-shell__header">
        <p className="eyebrow">画布</p>
        <h2>设置页结构编辑</h2>
        <p>把结构节点放进分组，把控件放进 row。根 panel 固定存在，不能删除。</p>
      </div>

      <div className="canvas-meta">
        <button
          type="button"
          className={selectedNodeId === document.root.id ? 'canvas-chip canvas-chip--active' : 'canvas-chip'}
          aria-label="panel 根节点"
          onClick={() => onSelect(document.root.id)}
        >
          panel 根
        </button>
        <span>{document.meta.serviceScope === 'project' ? '项目级设置' : '应用级设置'}</span>
        <span>{document.meta.displayName}</span>
        <span>{document.meta.packageName}</span>
        <span>{document.meta.storageFileName}</span>
      </div>

      <div className={isRootEmpty ? 'canvas-root canvas-root--empty' : 'canvas-root'}>
        <ContainerDropZone
          node={document.root}
          label="panel 根节点"
          onAddToContainer={onAddToContainer}
          compact={isRootEmpty}
          helperText={isRootEmpty ? '从这里开始添加第一个分组或行，也可以直接点击右上角 +。' : undefined}
        />
        {isRootEmpty ? (
          <div className="canvas-empty-state">
            <div className="canvas-empty-state__copy">
              <strong>从一个简单骨架开始</strong>
              <span>常见做法是先加 `group`，再放 `row`，最后把控件放到行里。</span>
            </div>
            <div className="canvas-empty-state__actions">
              <button
                type="button"
                className="canvas-empty-state__action"
                aria-label="快速添加 group 到 panel 根节点"
                onClick={() => onAddToContainer('group', document.root.id)}
              >
                添加 group
              </button>
              <button
                type="button"
                className="canvas-empty-state__action"
                aria-label="快速添加 row 到 panel 根节点"
                onClick={() => onAddToContainer('row', document.root.id)}
              >
                添加 row
              </button>
              <button
                type="button"
                className="canvas-empty-state__action"
                aria-label="快速添加 collapsibleGroup 到 panel 根节点"
                onClick={() => onAddToContainer('collapsibleGroup', document.root.id)}
              >
                添加 collapsibleGroup
              </button>
            </div>
          </div>
        ) : null}
        <div className="canvas-node-list">
          {document.root.children.map((child, index) => (
            <CanvasNode
              key={child.id}
              node={child}
              parentId={document.root.id}
              index={index}
              selectedNodeId={selectedNodeId}
              onSelect={onSelect}
              onDelete={onDelete}
              onDuplicate={onDuplicate}
              onAddToContainer={onAddToContainer}
            />
          ))}
        </div>
      </div>

      <div className="canvas-footer">
        <span>拖拽来源：{activeDragLabel ?? '空闲'}</span>
        <span>当前选中：{selectedNodeId}</span>
      </div>
    </section>
  );
}

function CanvasNode({
  node,
  parentId,
  index,
  selectedNodeId,
  onSelect,
  onDelete,
  onDuplicate,
  onAddToContainer,
}: {
  node: ContainerChildNode | AnyNode;
  parentId: string;
  index: number;
  selectedNodeId: string;
  onSelect: (nodeId: string) => void;
  onDelete: (nodeId: string) => void;
  onDuplicate: (nodeId: string) => void;
  onAddToContainer: (kind: Exclude<NodeKind, 'panel'>, parentId: string, index?: number) => void;
}) {
  const droppable = useDroppable({
    id: `node:${node.id}`,
    data: {
      targetType: 'node',
      parentId,
      index,
      nodeKind: node.kind,
    },
  });

  const draggable = useDraggable({
    id: `drag:${node.id}`,
    data: {
      source: 'canvas',
      nodeId: node.id,
      nodeKind: node.kind,
    },
  });

  const style = {
    transform: CSS.Translate.toString(draggable.transform),
  };

  return (
    <div
      ref={droppable.setNodeRef}
      className={clsx(
        'canvas-node',
        selectedNodeId === node.id && 'canvas-node--selected',
        droppable.isOver && 'canvas-node--over',
      )}
      style={style}
    >
      <div
        className="canvas-node__surface"
        role="button"
        tabIndex={0}
        onClick={() => onSelect(node.id)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            onSelect(node.id);
          }
        }}
      >
        <div className="canvas-node__header">
          <span className="canvas-node__kind">{node.kind}</span>
          <div className="canvas-node__actions">
            <button type="button" className="canvas-node__handle" aria-label="拖拽节点" {...draggable.attributes} {...draggable.listeners}>
              ⇅
            </button>
            <button type="button" className="canvas-node__action" onClick={(event) => { event.stopPropagation(); onDuplicate(node.id); }}>
              复制
            </button>
            <button type="button" className="canvas-node__action" onClick={(event) => { event.stopPropagation(); onDelete(node.id); }}>
              删除
            </button>
          </div>
        </div>

        <div className="canvas-node__title">{renderTitle(node)}</div>
      </div>

      {isContainerNode(node) && node.kind !== 'row' ? (
        <div className="canvas-node__children">
          <ContainerDropZone node={node} label="在此放入分组或行" onAddToContainer={onAddToContainer} />
          {node.children.map((child, childIndex) => (
            <CanvasNode
              key={child.id}
              node={child}
              parentId={node.id}
              index={childIndex}
              selectedNodeId={selectedNodeId}
              onSelect={onSelect}
              onDelete={onDelete}
              onDuplicate={onDuplicate}
              onAddToContainer={onAddToContainer}
            />
          ))}
        </div>
      ) : null}

      {isRowNode(node) ? (
        <div className="canvas-node__row-children">
          <ContainerDropZone node={node} label="在此放入控件" onAddToContainer={onAddToContainer} />
          <div className="row-chip-list">
            {node.children.map((child, childIndex) => (
              <CanvasNode
                key={child.id}
                node={child}
                parentId={node.id}
                index={childIndex}
                selectedNodeId={selectedNodeId}
                onSelect={onSelect}
                onDelete={onDelete}
                onDuplicate={onDuplicate}
                onAddToContainer={onAddToContainer}
              />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function ContainerDropZone({
  node,
  label,
  onAddToContainer,
  compact = false,
  helperText,
}: {
  node: ContainerNode;
  label: string;
  onAddToContainer: (kind: Exclude<NodeKind, 'panel'>, parentId: string, index?: number) => void;
  compact?: boolean;
  helperText?: string;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `container:${node.id}`,
    data: {
      targetType: 'container',
      parentId: node.id,
      nodeKind: node.kind,
    },
  });

  const [menuOpen, setMenuOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const [menuPosition, setMenuPosition] = useState<{ top: number; left: number; width: number } | null>(null);
  const { active } = useDndContext();
  const activeKind = active?.data.current?.kind ?? active?.data.current?.nodeKind;
  const canDrop = typeof activeKind === 'string' ? canContain(node.kind, activeKind as NodeKind) : false;
  const allowedGroups = useMemo(
    () =>
      COMPONENT_GROUPS.map((group) => ({
        ...group,
        kinds: group.kinds.filter((kind) => canContain(node.kind, kind)),
      })).filter((group) => group.kinds.length > 0),
    [node.kind],
  );

  useEffect(() => {
    if (!menuOpen) {
      setMenuPosition(null);
      return undefined;
    }

    const updateMenuPosition = () => {
      const trigger = triggerRef.current;
      if (!trigger) {
        return;
      }

      const rect = trigger.getBoundingClientRect();
      const width = Math.min(320, window.innerWidth - 32);
      const estimatedHeight = panelRef.current?.offsetHeight ?? 260;
      let left = rect.right - width;
      left = Math.min(left, window.innerWidth - width - 16);
      left = Math.max(16, left);

      let top = rect.bottom + 8;
      if (top + estimatedHeight > window.innerHeight - 16 && rect.top - estimatedHeight - 8 > 16) {
        top = rect.top - estimatedHeight - 8;
      }

      setMenuPosition({ top, left, width });
    };

    updateMenuPosition();

    window.addEventListener('resize', updateMenuPosition);
    window.addEventListener('scroll', updateMenuPosition, true);

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target) || panelRef.current?.contains(target)) {
        return;
      }
      setMenuOpen(false);
    };

    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      window.removeEventListener('resize', updateMenuPosition);
      window.removeEventListener('scroll', updateMenuPosition, true);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen || !panelRef.current || !triggerRef.current) {
      return;
    }

    const rect = triggerRef.current.getBoundingClientRect();
    const width = Math.min(320, window.innerWidth - 32);
    const panelHeight = panelRef.current.offsetHeight;
    let left = rect.right - width;
    left = Math.min(left, window.innerWidth - width - 16);
    left = Math.max(16, left);

    let top = rect.bottom + 8;
    if (top + panelHeight > window.innerHeight - 16 && rect.top - panelHeight - 8 > 16) {
      top = rect.top - panelHeight - 8;
    }

    setMenuPosition({ top, left, width });
  }, [menuOpen, allowedGroups.length]);

  const menuPanel =
    menuOpen && menuPosition
      ? createPortal(
          <div
            ref={panelRef}
            className="drop-zone__menu-panel"
            role="menu"
            aria-label={`${label}可添加组件`}
            style={{ top: menuPosition.top, left: menuPosition.left, width: menuPosition.width }}
          >
            {allowedGroups.map((group) => (
              <div key={`${node.id}-${group.title}`} className="drop-zone__menu-group">
                <span className="drop-zone__menu-title">{group.title}</span>
                <div className="drop-zone__menu-actions">
                  {group.kinds.map((kind) => (
                    <button
                      key={`${node.id}-${kind}`}
                      type="button"
                      className="drop-zone__menu-item"
                      aria-label={`将 ${kind} 添加到${label}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        onAddToContainer(kind, node.id);
                        setMenuOpen(false);
                      }}
                    >
                      {kind}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>,
          document.body,
        )
      : null;

  return (
    <div
      ref={setNodeRef}
      className={clsx('drop-zone', compact && 'drop-zone--compact', isOver && 'drop-zone--over', canDrop && 'drop-zone--valid')}
    >
      <div className="drop-zone__content">
        <span>{label}</span>
        <strong>{canDrop ? '可放置' : '等待兼容组件'}</strong>
        {helperText ? <em className="drop-zone__helper">{helperText}</em> : null}
      </div>
      <div className="drop-zone__menu">
        <button
          ref={triggerRef}
          type="button"
          className={menuOpen ? 'drop-zone__menu-trigger drop-zone__menu-trigger--active' : 'drop-zone__menu-trigger'}
          aria-label={`向${label}插入组件`}
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          onClick={(event) => {
            event.stopPropagation();
            setMenuOpen((current) => !current);
          }}
        >
          +
        </button>
      </div>
      {menuPanel}
    </div>
  );
}

function renderTitle(node: AnyNode): string {
  switch (node.kind) {
    case 'group':
    case 'groupRowsRange':
    case 'collapsibleGroup':
      return node.title;
    case 'row':
      return node.label || 'Untitled row';
    case 'checkBox':
      return node.text;
    case 'button':
      return node.text;
    case 'comment':
    case 'commentRight':
    case 'rowComment':
    case 'contextHelp':
      return node.text;
    case 'indent':
      return 'Indented scope';
    default:
      return 'label' in node ? node.label || node.binding.propertyName : node.kind;
  }
}
