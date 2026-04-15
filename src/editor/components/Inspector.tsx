import { ChangeEvent } from 'react';
import {
  AnyNode,
  CheckBoxNode,
  ControlNodeKind,
  DslDocument,
  NodeKind,
  OptionItem,
  hasBinding,
  isRowNode,
} from '../model';
import { collectBooleanBindings } from '../tree';

interface InspectorProps {
  document: DslDocument;
  selectedNode: AnyNode;
  onMetaChange: <K extends keyof DslDocument['meta']>(field: K, value: DslDocument['meta'][K]) => void;
  onUpdateNode: (nodeId: string, updater: (node: AnyNode, document: DslDocument) => AnyNode) => void;
  onSetBindingPropertyName: (nodeId: string, value: string) => void;
  onConvertControlKind: (nodeId: string, kind: ControlNodeKind) => void;
}

const controlKinds: ControlNodeKind[] = [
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

export function Inspector({
  document,
  selectedNode,
  onMetaChange,
  onUpdateNode,
  onSetBindingPropertyName,
  onConvertControlKind,
}: InspectorProps) {
  const booleanBindings = collectBooleanBindings(document.root);

  return (
    <aside className="panel-shell inspector-shell">
      <div className="panel-shell__header">
        <p className="eyebrow">属性面板</p>
        <h2>{selectedNode.kind === 'panel' ? '文档元数据' : `${selectedNode.kind} 配置`}</h2>
        <p>编辑面向 Kotlin 的属性名、默认值、条件、标签和展示细节。</p>
      </div>

      {selectedNode.kind === 'panel' ? (
        <div className="inspector-form">
          <TextField label="包名" value={document.meta.packageName} onChange={(value) => onMetaChange('packageName', value)} />
          <TextField label="类名前缀" value={document.meta.classPrefix} onChange={(value) => onMetaChange('classPrefix', value)} />
          <TextField label="显示名称" value={document.meta.displayName} onChange={(value) => onMetaChange('displayName', value)} />
          <TextField label="Configurable ID" value={document.meta.configurableId} onChange={(value) => onMetaChange('configurableId', value)} />
          <TextField label="存储文件" value={document.meta.storageFileName} onChange={(value) => onMetaChange('storageFileName', value)} />
          <SelectField
            label="设置作用域"
            value={document.meta.serviceScope}
            options={[
              { label: '应用级 Application', value: 'application' },
              { label: '项目级 Project', value: 'project' },
            ]}
            onChange={(value) => onMetaChange('serviceScope', value as DslDocument['meta']['serviceScope'])}
          />
        </div>
      ) : (
        <div className="inspector-form">
          {renderCommonFields(selectedNode, booleanBindings, onUpdateNode)}
          {'label' in selectedNode ? (
            <TextField
              label="标签"
              value={selectedNode.label ?? ''}
              onChange={(value) => onUpdateNode(selectedNode.id, (node) => ({ ...node, label: value } as AnyNode))}
            />
          ) : null}
          {'title' in selectedNode ? (
            <TextField
              label="标题"
              value={selectedNode.title}
              onChange={(value) => onUpdateNode(selectedNode.id, (node) => ({ ...node, title: value } as AnyNode))}
            />
          ) : null}
          {selectedNode.kind === 'collapsibleGroup' ? (
            <CheckboxField
              label="默认展开"
              checked={selectedNode.initiallyExpanded}
              onChange={(checked) =>
                onUpdateNode(selectedNode.id, (node) => ({ ...node, initiallyExpanded: checked } as AnyNode))
              }
            />
          ) : null}
          {selectedNode.kind === 'checkBox' ? (
            <TextField
              label="复选框文案"
              value={selectedNode.text}
              onChange={(value) => onUpdateNode(selectedNode.id, (node) => ({ ...node, text: value } as CheckBoxNode))}
            />
          ) : null}
          {selectedNode.kind === 'button' ? (
            <TextField
              label="按钮文案"
              value={selectedNode.text}
              onChange={(value) => onUpdateNode(selectedNode.id, (node) => ({ ...node, text: value } as AnyNode))}
            />
          ) : null}
          {'text' in selectedNode && selectedNode.kind !== 'button' && selectedNode.kind !== 'checkBox' ? (
            <TextAreaField
              label="文本"
              value={selectedNode.text}
              onChange={(value) => onUpdateNode(selectedNode.id, (node) => ({ ...node, text: value } as AnyNode))}
            />
          ) : null}
          {hasBinding(selectedNode) ? (
            <>
              <SelectField
                label="组件类型"
                value={selectedNode.kind}
                options={controlKinds.map((kind) => ({ label: kind, value: kind }))}
                onChange={(value) => onConvertControlKind(selectedNode.id, value as ControlNodeKind)}
              />
              <TextField
                label="属性名"
                value={selectedNode.binding.propertyName}
                onChange={(value) => onSetBindingPropertyName(selectedNode.id, value)}
              />
              {selectedNode.binding.valueType === 'string' ? (
                <TextField
                  label="默认值"
                  value={String(selectedNode.binding.defaultValue)}
                  onChange={(value) =>
                    onUpdateNode(selectedNode.id, (node) => ({
                      ...node,
                      binding: { ...selectedNode.binding, defaultValue: value },
                    } as AnyNode))
                  }
                />
              ) : null}
              {selectedNode.binding.valueType === 'boolean' ? (
                <CheckboxField
                  label="默认值"
                  checked={Boolean(selectedNode.binding.defaultValue)}
                  onChange={(checked) =>
                    onUpdateNode(selectedNode.id, (node) => ({
                      ...node,
                      binding: { ...selectedNode.binding, defaultValue: checked },
                    } as AnyNode))
                  }
                />
              ) : null}
              {selectedNode.binding.valueType === 'int' ? (
                <NumberField
                  label="默认值"
                  value={Number(selectedNode.binding.defaultValue)}
                  onChange={(value) =>
                    onUpdateNode(selectedNode.id, (node) => ({
                      ...node,
                      binding: { ...selectedNode.binding, defaultValue: value },
                    } as AnyNode))
                  }
                />
              ) : null}
            </>
          ) : null}
          {(selectedNode.kind === 'comboBox' || selectedNode.kind === 'radioButtons') && 'options' in selectedNode ? (
            <OptionEditor
              options={selectedNode.options}
              onChange={(options) =>
                onUpdateNode(selectedNode.id, (node) => ({
                  ...node,
                  options,
                  binding: {
                    ...selectedNode.binding,
                    defaultValue: options[0]?.key ?? '',
                  },
                } as AnyNode))
              }
            />
          ) : null}
          {selectedNode.kind === 'textField' || selectedNode.kind === 'passwordField' ? (
            <TextField
              label="占位提示"
              value={selectedNode.placeholder ?? ''}
              onChange={(value) => onUpdateNode(selectedNode.id, (node) => ({ ...node, placeholder: value } as AnyNode))}
            />
          ) : null}
          {selectedNode.kind === 'intTextField' ? (
            <>
              <NumberField
                label="最小值"
                value={selectedNode.min ?? 0}
                onChange={(value) => onUpdateNode(selectedNode.id, (node) => ({ ...node, min: value } as AnyNode))}
              />
              <NumberField
                label="最大值"
                value={selectedNode.max ?? 100}
                onChange={(value) => onUpdateNode(selectedNode.id, (node) => ({ ...node, max: value } as AnyNode))}
              />
            </>
          ) : null}
          {selectedNode.kind === 'spinner' ? (
            <>
              <NumberField
                label="最小值"
                value={selectedNode.min}
                onChange={(value) => onUpdateNode(selectedNode.id, (node) => ({ ...node, min: value } as AnyNode))}
              />
              <NumberField
                label="最大值"
                value={selectedNode.max}
                onChange={(value) => onUpdateNode(selectedNode.id, (node) => ({ ...node, max: value } as AnyNode))}
              />
              <NumberField
                label="步长"
                value={selectedNode.step}
                onChange={(value) => onUpdateNode(selectedNode.id, (node) => ({ ...node, step: value } as AnyNode))}
              />
            </>
          ) : null}
          {selectedNode.kind === 'textArea' ? (
            <NumberField
              label="行数"
              value={selectedNode.rows}
              onChange={(value) => onUpdateNode(selectedNode.id, (node) => ({ ...node, rows: value } as AnyNode))}
            />
          ) : null}
        </div>
      )}
    </aside>
  );
}

function renderCommonFields(
  selectedNode: AnyNode,
  booleanBindings: string[],
  onUpdateNode: (nodeId: string, updater: (node: AnyNode, document: DslDocument) => AnyNode) => void,
) {
  return (
    <>
      {selectedNode.kind !== 'panel' ? (
        <SelectField
          label="可见条件"
          value={selectedNode.visibleWhen ?? ''}
          options={[{ label: '始终可见', value: '' }, ...booleanBindings.map((value) => ({ label: value, value }))]}
          onChange={(value) => onUpdateNode(selectedNode.id, (node) => ({ ...node, visibleWhen: value || undefined } as AnyNode))}
        />
      ) : null}
      {selectedNode.kind !== 'panel' ? (
        <SelectField
          label="启用条件"
          value={selectedNode.enabledWhen ?? ''}
          options={[{ label: '始终启用', value: '' }, ...booleanBindings.map((value) => ({ label: value, value }))]}
          onChange={(value) => onUpdateNode(selectedNode.id, (node) => ({ ...node, enabledWhen: value || undefined } as AnyNode))}
        />
      ) : null}
    </>
  );
}

function TextField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="inspector-field">
      <span>{label}</span>
      <input value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function TextAreaField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="inspector-field">
      <span>{label}</span>
      <textarea value={value} onChange={(event) => onChange(event.target.value)} rows={4} />
    </label>
  );
}

function NumberField({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <label className="inspector-field">
      <span>{label}</span>
      <input
        type="number"
        value={Number.isFinite(value) ? value : 0}
        onChange={(event) => onChange(Number.parseInt(event.target.value || '0', 10))}
      />
    </label>
  );
}

function CheckboxField({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="inspector-checkbox">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span>{label}</span>
    </label>
  );
}

function SelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { label: string; value: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="inspector-field">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => (
          <option key={option.value || option.label} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function OptionEditor({ options, onChange }: { options: OptionItem[]; onChange: (options: OptionItem[]) => void }) {
  const value = options.map((option) => `${option.key}:${option.label}`).join('\n');

  return (
    <label className="inspector-field">
      <span>选项</span>
      <textarea
        rows={6}
        value={value}
        onChange={(event) => onChange(parseOptions(event))}
      />
    </label>
  );
}

function parseOptions(event: ChangeEvent<HTMLTextAreaElement>): OptionItem[] {
  return event.target.value
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) => {
      const [key, ...rest] = line.split(':');
      return {
        key: key.trim() || `option${index + 1}`,
        label: rest.join(':').trim() || key.trim() || `选项 ${index + 1}`,
      };
    });
}
