import { ChangeEvent, useEffect, useRef, useState } from 'react';
import { DndContext, DragEndEvent, DragOverlay, DragStartEvent, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { Canvas } from './editor/components/Canvas';
import { CodePreview } from './editor/components/CodePreview';
import { Inspector } from './editor/components/Inspector';
import { Palette } from './editor/components/Palette';
import { Toolbar } from './editor/components/Toolbar';
import { AnyNode, GeneratedArtifact, NodeKind, getNodeTitle, hasBinding } from './editor/model';
import { getSelectedNode, useEditorStore } from './editor/store';
import { isContainerNode, isRowNode } from './editor/model';
import { findLocation, walkNode } from './editor/tree';
import { buildBundledExport, generateArtifacts } from './generator/generate';
import { parseDocumentJson } from './storage/documentParser';
import { downloadTextFile, readTextFile, saveDraft } from './storage/draftStorage';
import { validateDocument } from './editor/validation';
import { getActiveDragLabel, resolveDropAction } from './editor/dnd';

export default function App() {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));
  const document = useEditorStore((state) => state.document);
  const selectedNodeId = useEditorStore((state) => state.selectedNodeId);
  const codeTab = useEditorStore((state) => state.codeTab);
  const importError = useEditorStore((state) => state.importError);
  const selectNode = useEditorStore((state) => state.selectNode);
  const setCodeTab = useEditorStore((state) => state.setCodeTab);
  const setImportError = useEditorStore((state) => state.setImportError);
  const createFromTemplate = useEditorStore((state) => state.createFromTemplate);
  const updateMetaField = useEditorStore((state) => state.updateMetaField);
  const updateNode = useEditorStore((state) => state.updateNode);
  const setBindingPropertyName = useEditorStore((state) => state.setBindingPropertyName);
  const addPaletteNode = useEditorStore((state) => state.addPaletteNode);
  const moveExistingNode = useEditorStore((state) => state.moveExistingNode);
  const deleteNodeById = useEditorStore((state) => state.deleteNodeById);
  const duplicateNodeById = useEditorStore((state) => state.duplicateNodeById);
  const convertControlKind = useEditorStore((state) => state.convertControlKind);
  const importDocument = useEditorStore((state) => state.importDocument);
  const [activeDragLabel, setActiveDragLabel] = useState<string | null>(null);

  const selectedNode = getSelectedNode(document, selectedNodeId);
  const artifacts = generateArtifacts(document);
  const issues = validateDocument(document);
  const metrics = summarizeDocument(document, selectedNode, issues.length);

  useEffect(() => {
    saveDraft(document);
  }, [document]);

  const handleQuickAdd = (kind: Exclude<NodeKind, 'panel'>) => {
    const target = resolveSelectionTarget(document, selectedNode, kind);
    if (!target) {
      return;
    }
    addPaletteNode(kind, target.parentId, target.index);
  };

  const handleImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    try {
      const text = await readTextFile(file);
      const nextDocument = parseDocumentJson(text);
      importDocument(nextDocument);
    } catch (error) {
      setImportError(error instanceof Error ? error.message : '导入失败。');
    } finally {
      event.target.value = '';
    }
  };

  const handleDragStart = (event: DragStartEvent) => {
    setActiveDragLabel(getActiveDragLabel(event));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveDragLabel(null);
    const action = resolveDropAction(event);
    if (!action) {
      return;
    }

    if (action.type === 'add') {
      addPaletteNode(action.kind, action.parentId, action.index);
      return;
    }

    moveExistingNode(action.nodeId, action.parentId, action.index);
  };

  return (
    <div className="app-shell">
      <div className="app-shell__backdrop" />
      <header className="hero panel-shell panel-shell--hero">
        <div className="hero__masthead">
          <div className="hero__copy">
            <p className="eyebrow">IntelliJ Kotlin UI DSL2 可视化编辑器</p>
            <h1>DSL2 表单工坊</h1>
            <p className="hero__lede">
              一个面向 IntelliJ 插件表单的受约束可视化编辑器。你可以组合 `panel / group / row / control` 结构，编辑绑定与默认值，并从同一份文档导出
              Settings 和 DialogWrapper 的 Kotlin 骨架代码。
            </p>
          </div>
          <div className="hero__summary">
            {metrics.map((metric) => (
              <div key={metric.label} className="summary-card">
                <span className="summary-card__label">{metric.label}</span>
                <strong className="summary-card__value">{metric.value}</strong>
              </div>
            ))}
          </div>
        </div>
        <div className="hero__meta">
          <span>输出目标：Configurable / Settings / DialogWrapper</span>
          <span>{document.meta.serviceScope === 'project' ? '项目级设置' : '应用级设置'}</span>
          <span>{document.meta.packageName}</span>
          <span>{document.meta.storageFileName}</span>
          <span>{selectedNode.kind === 'panel' ? '当前选中文档' : `正在编辑：${getNodeTitle(selectedNode)}`}</span>
        </div>
        <Toolbar
          onTemplate={(template) => createFromTemplate(template)}
          onImportClick={() => inputRef.current?.click()}
          onImportChange={handleImport}
          inputRef={inputRef}
          artifacts={artifacts}
          importError={importError}
          onDownloadArtifact={handleDownload}
          onDownloadBundle={handleDownloadBundle}
          onDownloadDraft={(artifact) => artifact && handleDownload(artifact)}
        />
      </header>

      <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <main className="workspace">
          <Palette onAdd={handleQuickAdd} />
          <Canvas
            document={document}
            selectedNodeId={selectedNodeId}
            activeDragLabel={activeDragLabel}
            onSelect={selectNode}
            onDelete={deleteNodeById}
            onDuplicate={duplicateNodeById}
            onAddToContainer={addPaletteNode}
          />
          <Inspector
            document={document}
            selectedNode={selectedNode}
            onMetaChange={updateMetaField}
            onUpdateNode={updateNode}
            onSetBindingPropertyName={setBindingPropertyName}
            onConvertControlKind={convertControlKind}
          />
          <CodePreview
            artifacts={artifacts}
            activeTab={codeTab}
            onTabChange={setCodeTab}
            onDownload={handleDownload}
            issues={issues}
          />
        </main>
        <DragOverlay dropAnimation={null}>
          {activeDragLabel ? <DragGhost label={activeDragLabel} /> : null}
        </DragOverlay>
      </DndContext>
    </div>
  );

  function handleDownload(artifact: GeneratedArtifact) {
    downloadTextFile(artifact.fileName, artifact.content);
  }

  function handleDownloadBundle(selectedArtifacts: GeneratedArtifact[]) {
    if (selectedArtifacts.length === 0) {
      return;
    }

    const bundle = buildBundledExport(document, selectedArtifacts);
    downloadTextFile(bundle.fileName, bundle.content);
  }
}

function DragGhost({ label }: { label: string }) {
  return (
    <div className="drag-ghost">
      <span className="drag-ghost__eyebrow">拖拽中</span>
      <strong>{label}</strong>
    </div>
  );
}

function resolveSelectionTarget(
  document: ReturnType<typeof useEditorStore.getState>['document'],
  selectedNode: AnyNode,
  kind: Exclude<NodeKind, 'panel'>,
): { parentId: string; index?: number } | null {
  if (selectedNode.kind === 'panel') {
    return { parentId: document.root.id };
  }

  if (isRowNode(selectedNode)) {
    if (isControlKind(kind)) {
      return { parentId: selectedNode.id };
    }
    const location = findLocation(document.root, selectedNode.id);
    return location?.parent ? { parentId: location.parent.id, index: location.index + 1 } : null;
  }

  if (isContainerNode(selectedNode)) {
    if (isControlKind(kind)) {
      return { parentId: selectedNode.id };
    }
    return { parentId: selectedNode.id };
  }

  const location = findLocation(document.root, selectedNode.id);
  if (!location?.parent) {
    return null;
  }

  if (location.parent.kind === 'row' && isControlKind(kind)) {
    return { parentId: location.parent.id, index: location.index + 1 };
  }

  return { parentId: location.parent.id, index: location.index + 1 };
}

function isControlKind(kind: Exclude<NodeKind, 'panel'>): boolean {
  return !['group', 'groupRowsRange', 'collapsibleGroup', 'indent', 'row'].includes(kind);
}

function summarizeDocument(document: ReturnType<typeof useEditorStore.getState>['document'], selectedNode: AnyNode, issueCount: number) {
  let rowCount = 0;
  let containerCount = 0;
  let bindingCount = 0;

  walkNode(document.root, (node) => {
    if (node.kind === 'row') {
      rowCount += 1;
    }
    if (['group', 'groupRowsRange', 'collapsibleGroup', 'indent'].includes(node.kind)) {
      containerCount += 1;
    }
    if (hasBinding(node)) {
      bindingCount += 1;
    }
  });

  return [
    { label: '当前选中', value: selectedNode.kind === 'panel' ? 'panel 根节点' : getNodeTitle(selectedNode) },
    { label: '分组与作用域', value: String(containerCount) },
    { label: '行数 / 绑定数', value: `${rowCount} / ${bindingCount}` },
    { label: '校验结果', value: issueCount === 0 ? '通过' : `${issueCount} 个问题` },
  ];
}
