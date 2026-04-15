export type HostTarget = 'settings';
export type SettingsScope = 'application' | 'project';

export type StructuralNodeKind =
  | 'panel'
  | 'group'
  | 'groupRowsRange'
  | 'collapsibleGroup'
  | 'indent'
  | 'row';

export type BindingValueType = 'string' | 'boolean' | 'int';

export type ControlNodeKind =
  | 'textField'
  | 'passwordField'
  | 'checkBox'
  | 'comboBox'
  | 'radioButtons'
  | 'intTextField'
  | 'spinner'
  | 'textArea'
  | 'button'
  | 'comment'
  | 'commentRight'
  | 'rowComment'
  | 'contextHelp';

export type NodeKind = StructuralNodeKind | ControlNodeKind;

export type TemplateName = 'blank' | 'credentials';
export type CodeTab = 'configurable' | 'settings' | 'dialog' | 'panel' | 'draft';

export interface DocumentMeta {
  packageName: string;
  classPrefix: string;
  displayName: string;
  configurableId: string;
  storageFileName: string;
  serviceScope: SettingsScope;
}

export interface Binding<T extends string | boolean | number> {
  propertyName: string;
  valueType: BindingValueType;
  defaultValue: T;
}

export interface OptionItem {
  key: string;
  label: string;
}

interface NodeBase {
  id: string;
  kind: NodeKind;
  enabledWhen?: string;
  visibleWhen?: string;
}

interface LabelledNodeBase extends NodeBase {
  label?: string;
}

export interface PanelNode extends NodeBase {
  kind: 'panel';
  children: ContainerChildNode[];
}

export interface GroupNode extends NodeBase {
  kind: 'group';
  title: string;
  children: ContainerChildNode[];
}

export interface GroupRowsRangeNode extends NodeBase {
  kind: 'groupRowsRange';
  title: string;
  children: ContainerChildNode[];
}

export interface CollapsibleGroupNode extends NodeBase {
  kind: 'collapsibleGroup';
  title: string;
  initiallyExpanded: boolean;
  children: ContainerChildNode[];
}

export interface IndentNode extends NodeBase {
  kind: 'indent';
  children: ContainerChildNode[];
}

export interface RowNode extends LabelledNodeBase {
  kind: 'row';
  children: ControlNode[];
}

export interface TextFieldNode extends LabelledNodeBase {
  kind: 'textField';
  binding: Binding<string>;
  placeholder?: string;
}

export interface PasswordFieldNode extends LabelledNodeBase {
  kind: 'passwordField';
  binding: Binding<string>;
  placeholder?: string;
}

export interface CheckBoxNode extends NodeBase {
  kind: 'checkBox';
  text: string;
  binding: Binding<boolean>;
}

export interface ComboBoxNode extends LabelledNodeBase {
  kind: 'comboBox';
  binding: Binding<string>;
  options: OptionItem[];
}

export interface RadioButtonsNode extends LabelledNodeBase {
  kind: 'radioButtons';
  binding: Binding<string>;
  options: OptionItem[];
}

export interface IntTextFieldNode extends LabelledNodeBase {
  kind: 'intTextField';
  binding: Binding<number>;
  min?: number;
  max?: number;
}

export interface SpinnerNode extends LabelledNodeBase {
  kind: 'spinner';
  binding: Binding<number>;
  min: number;
  max: number;
  step: number;
}

export interface TextAreaNode extends LabelledNodeBase {
  kind: 'textArea';
  binding: Binding<string>;
  rows: number;
}

export interface ButtonNode extends NodeBase {
  kind: 'button';
  text: string;
}

export interface CommentNode extends NodeBase {
  kind: 'comment';
  text: string;
}

export interface CommentRightNode extends NodeBase {
  kind: 'commentRight';
  text: string;
}

export interface RowCommentNode extends NodeBase {
  kind: 'rowComment';
  text: string;
}

export interface ContextHelpNode extends NodeBase {
  kind: 'contextHelp';
  text: string;
}

export type ContainerNode =
  | PanelNode
  | GroupNode
  | GroupRowsRangeNode
  | CollapsibleGroupNode
  | IndentNode
  | RowNode;

export type ContainerChildNode =
  | GroupNode
  | GroupRowsRangeNode
  | CollapsibleGroupNode
  | IndentNode
  | RowNode;

export type ControlNode =
  | TextFieldNode
  | PasswordFieldNode
  | CheckBoxNode
  | ComboBoxNode
  | RadioButtonsNode
  | IntTextFieldNode
  | SpinnerNode
  | TextAreaNode
  | ButtonNode
  | CommentNode
  | CommentRightNode
  | RowCommentNode
  | ContextHelpNode;

export type AnyNode = ContainerNode | ControlNode;

export interface DslDocument {
  version: 1;
  hostTarget: HostTarget;
  meta: DocumentMeta;
  root: PanelNode;
}

export interface GeneratedArtifact {
  fileName: string;
  language: 'kotlin' | 'json';
  content: string;
}

export interface ValidationIssue {
  level: 'error' | 'warning';
  message: string;
  nodeId?: string;
}

let idCounter = 0;

export const CONTROL_NODE_KINDS: ControlNodeKind[] = [
  'textField',
  'passwordField',
  'checkBox',
  'comboBox',
  'radioButtons',
  'intTextField',
  'spinner',
  'textArea',
  'button',
  'comment',
  'commentRight',
  'rowComment',
  'contextHelp',
];

export const STRUCTURAL_NODE_KINDS: StructuralNodeKind[] = [
  'panel',
  'group',
  'groupRowsRange',
  'collapsibleGroup',
  'indent',
  'row',
];

export const DRAGGABLE_KINDS: Exclude<NodeKind, 'panel'>[] = [
  'group',
  'groupRowsRange',
  'collapsibleGroup',
  'indent',
  'row',
  ...CONTROL_NODE_KINDS,
];

export function createId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${idCounter.toString(36)}`;
}

export function createDefaultMeta(): DocumentMeta {
  return {
    packageName: 'com.example.generated',
    classPrefix: 'DslAtelier',
    displayName: 'DSL2 表单工坊',
    configurableId: 'dsl.atelier.settings',
    storageFileName: 'dsl-atelier.xml',
    serviceScope: 'application',
  };
}

export function toIdentifier(input: string): string {
  const sanitized = input
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .split(' ')
    .filter(Boolean);

  if (sanitized.length === 0) {
    return 'fieldValue';
  }

  const [first, ...rest] = sanitized;
  return [
    first.charAt(0).toLowerCase() + first.slice(1),
    ...rest.map((part) => part.charAt(0).toUpperCase() + part.slice(1)),
  ].join('');
}

export function createOptionItems(base: string): OptionItem[] {
  return [
    { key: `${base}OptionA`, label: '选项 A' },
    { key: `${base}OptionB`, label: '选项 B' },
  ];
}

export function createNodeFromKind(kind: Exclude<NodeKind, 'panel'>, propertyName: string): AnyNode {
  const baseId = createId(kind);

  switch (kind) {
    case 'group':
      return { id: baseId, kind, title: '分组', children: [] };
    case 'groupRowsRange':
      return { id: baseId, kind, title: '对齐分组', children: [] };
    case 'collapsibleGroup':
      return { id: baseId, kind, title: '高级选项', initiallyExpanded: false, children: [] };
    case 'indent':
      return { id: baseId, kind, children: [] };
    case 'row':
      return { id: baseId, kind, label: '标签', children: [] };
    case 'textField':
      return {
        id: baseId,
        kind,
        label: '文本',
        binding: { propertyName, valueType: 'string', defaultValue: '' },
        placeholder: '请输入内容',
      };
    case 'passwordField':
      return {
        id: baseId,
        kind,
        label: '密钥',
        binding: { propertyName, valueType: 'string', defaultValue: '' },
        placeholder: '••••••',
      };
    case 'checkBox':
      return {
        id: baseId,
        kind,
        text: '启用选项',
        binding: { propertyName, valueType: 'boolean', defaultValue: false },
      };
    case 'comboBox':
      return {
        id: baseId,
        kind,
        label: '模式',
        binding: { propertyName, valueType: 'string', defaultValue: `${propertyName}OptionA` },
        options: createOptionItems(propertyName),
      };
    case 'radioButtons':
      return {
        id: baseId,
        kind,
        label: '选项',
        binding: { propertyName, valueType: 'string', defaultValue: `${propertyName}OptionA` },
        options: createOptionItems(propertyName),
      };
    case 'intTextField':
      return {
        id: baseId,
        kind,
        label: '数量',
        binding: { propertyName, valueType: 'int', defaultValue: 0 },
        min: 0,
        max: 100,
      };
    case 'spinner':
      return {
        id: baseId,
        kind,
        label: '重试次数',
        binding: { propertyName, valueType: 'int', defaultValue: 1 },
        min: 0,
        max: 10,
        step: 1,
      };
    case 'textArea':
      return {
        id: baseId,
        kind,
        label: '说明',
        binding: { propertyName, valueType: 'string', defaultValue: '' },
        rows: 4,
      };
    case 'button':
      return { id: baseId, kind, text: '执行操作' };
    case 'comment':
      return { id: baseId, kind, text: '显示在当前行下方的帮助说明' };
    case 'commentRight':
      return { id: baseId, kind, text: '可选' };
    case 'rowComment':
      return { id: baseId, kind, text: '修改后重启生效' };
    case 'contextHelp':
      return { id: baseId, kind, text: '解释这个字段控制的内容。' };
    default:
      return assertNever(kind);
  }
}

export function assertNever(value: never): never {
  throw new Error(`Unhandled value: ${String(value)}`);
}

export function isControlNode(node: AnyNode): node is ControlNode {
  return CONTROL_NODE_KINDS.includes(node.kind as ControlNodeKind);
}

export function isContainerNode(node: AnyNode): node is ContainerNode {
  return STRUCTURAL_NODE_KINDS.includes(node.kind as StructuralNodeKind);
}

export function isRowNode(node: AnyNode): node is RowNode {
  return node.kind === 'row';
}

export function isBooleanBindingNode(node: AnyNode): node is CheckBoxNode {
  return node.kind === 'checkBox';
}

export function hasBinding(node: AnyNode): node is
  | TextFieldNode
  | PasswordFieldNode
  | CheckBoxNode
  | ComboBoxNode
  | RadioButtonsNode
  | IntTextFieldNode
  | SpinnerNode
  | TextAreaNode {
  return 'binding' in node;
}

export function getNodeTitle(node: AnyNode): string {
  switch (node.kind) {
    case 'panel':
      return '面板';
    case 'group':
      return node.title;
    case 'groupRowsRange':
      return node.title;
    case 'collapsibleGroup':
      return node.title;
    case 'indent':
      return '缩进';
    case 'row':
      return node.label || '行';
    case 'checkBox':
      return node.text;
    case 'button':
      return node.text;
    case 'comment':
    case 'commentRight':
    case 'rowComment':
    case 'contextHelp':
      return node.text;
    default:
      return node.label || node.kind;
  }
}
