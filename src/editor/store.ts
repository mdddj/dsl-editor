import { create } from 'zustand';
import {
  AnyNode,
  CodeTab,
  ControlNodeKind,
  DslDocument,
  NodeKind,
  TemplateName,
  createNodeFromKind,
  hasBinding,
  isContainerNode,
} from './model';
import {
  convertControlNodeKind,
  deepCloneDocument,
  deleteNode,
  duplicateNode,
  ensureUniquePropertyName,
  findLocation,
  getNode,
  insertNode,
  moveNode,
  renameConditionReferences,
} from './tree';
import { createDocumentFromTemplate } from './templates';
import { loadDraft } from '../storage/draftStorage';
import { validateDocument } from './validation';

interface EditorState {
  document: DslDocument;
  selectedNodeId: string;
  codeTab: CodeTab;
  importError: string | null;
  selectNode: (nodeId: string) => void;
  setCodeTab: (codeTab: CodeTab) => void;
  setImportError: (message: string | null) => void;
  createFromTemplate: (template: TemplateName) => void;
  updateMetaField: <K extends keyof DslDocument['meta']>(field: K, value: DslDocument['meta'][K]) => void;
  updateNode: (nodeId: string, updater: (node: AnyNode, document: DslDocument) => AnyNode) => void;
  setBindingPropertyName: (nodeId: string, value: string) => void;
  addPaletteNode: (kind: Exclude<NodeKind, 'panel'>, parentId: string, index?: number) => void;
  moveExistingNode: (nodeId: string, targetParentId: string, index?: number) => void;
  deleteNodeById: (nodeId: string) => void;
  duplicateNodeById: (nodeId: string) => void;
  convertControlKind: (nodeId: string, kind: ControlNodeKind) => void;
  importDocument: (document: DslDocument) => void;
}

const initialDocument = loadDraft() ?? createDocumentFromTemplate('blank');

export const useEditorStore = create<EditorState>((set) => ({
  document: initialDocument,
  selectedNodeId: initialDocument.root.id,
  codeTab: 'configurable',
  importError: null,

  selectNode: (selectedNodeId) => set({ selectedNodeId }),
  setCodeTab: (codeTab) => set({ codeTab }),
  setImportError: (importError) => set({ importError }),

  createFromTemplate: (template) =>
    set(() => {
      const document = createDocumentFromTemplate(template);
      return {
        document,
        selectedNodeId: document.root.id,
        importError: null,
      };
    }),

  updateMetaField: (field, value) =>
    set((state) => ({
      document: {
        ...state.document,
        meta: {
          ...state.document.meta,
          [field]: value,
        },
      },
    })),

  updateNode: (nodeId, updater) =>
    set((state) => {
      const document = deepCloneDocument(state.document);
      const location = findLocation(document.root, nodeId);
      if (!location) {
        return state;
      }

      const previous = structuredClone(location.node) as AnyNode;
      const next = updater(location.node, document);
      if (location.parent) {
        location.parent.children.splice(location.index, 1, next as never);
      } else {
        document.root = next as DslDocument['root'];
      }

      if (hasBinding(previous) && hasBinding(next) && previous.binding.propertyName !== next.binding.propertyName) {
        renameConditionReferences(document.root, previous.binding.propertyName, next.binding.propertyName);
      }

      return {
        document,
      };
    }),

  setBindingPropertyName: (nodeId, value) =>
    set((state) => {
      const document = deepCloneDocument(state.document);
      const node = getNode(document.root, nodeId);
      if (!node || !hasBinding(node)) {
        return state;
      }

      const previous = node.binding.propertyName;
      const next = value.trim() === '' ? '' : ensureUniquePropertyName(document.root, value, previous);
      node.binding.propertyName = next;
      if (previous && next) {
        renameConditionReferences(document.root, previous, next);
      }

      return { document };
    }),

  addPaletteNode: (kind, parentId, index) =>
    set((state) => {
      const document = deepCloneDocument(state.document);
      const propertyBase = kind.replace(/([A-Z])/g, ' $1');
      const propertyName = ensureUniquePropertyName(document.root, propertyBase);
      const node = createNodeFromKind(kind, propertyName);

      if (!insertNode(document.root, parentId, node, index)) {
        return state;
      }

      return {
        document,
        selectedNodeId: node.id,
      };
    }),

  moveExistingNode: (nodeId, targetParentId, index) =>
    set((state) => {
      const document = deepCloneDocument(state.document);
      if (!moveNode(document.root, nodeId, targetParentId, index)) {
        return state;
      }
      return { document };
    }),

  deleteNodeById: (nodeId) =>
    set((state) => {
      const document = deepCloneDocument(state.document);
      const location = findLocation(document.root, nodeId);
      if (!location || !location.parent || !deleteNode(document.root, nodeId)) {
        return state;
      }

      return {
        document,
        selectedNodeId: location.parent.id,
      };
    }),

  duplicateNodeById: (nodeId) =>
    set((state) => {
      const document = deepCloneDocument(state.document);
      const duplicatedId = duplicateNode(document.root, nodeId);
      if (!duplicatedId) {
        return state;
      }

      return {
        document,
        selectedNodeId: duplicatedId,
      };
    }),

  convertControlKind: (nodeId, kind) =>
    set((state) => {
      const document = deepCloneDocument(state.document);
      if (!convertControlNodeKind(document.root, nodeId, kind)) {
        return state;
      }
      return { document };
    }),

  importDocument: (document) =>
    set(() => {
      const issues = validateDocument(document);
      const fatalError = issues.find((issue) => issue.level === 'error');
      if (fatalError) {
        return {
          importError: fatalError.message,
        };
      }

      return {
        document,
        selectedNodeId: document.root.id,
        importError: null,
      };
    }),
}));

export function getSelectedNode(document: DslDocument, selectedNodeId: string): AnyNode {
  return getNode(document.root, selectedNodeId) ?? document.root;
}
