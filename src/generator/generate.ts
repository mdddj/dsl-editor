import {
  AnyNode,
  Binding,
  CheckBoxNode,
  CollapsibleGroupNode,
  CommentNode,
  CommentRightNode,
  ContainerChildNode,
  ControlNode,
  DslDocument,
  GeneratedArtifact,
  GroupNode,
  GroupRowsRangeNode,
  IndentNode,
  PanelNode,
  RowCommentNode,
  RowNode,
  SettingsScope,
  TextAreaNode,
  hasBinding,
} from '../editor/model';
import { walkNode } from '../editor/tree';

interface FieldInfo {
  propertyName: string;
  valueType: 'string' | 'boolean' | 'int';
  defaultValue: string | boolean | number;
}

interface GenerationContext {
  booleanReferenceVars: Map<string, string>;
}

export interface BundledExport {
  fileName: string;
  content: string;
}

export function generateArtifacts(document: DslDocument): GeneratedArtifact[] {
  const kotlin = generateKotlin(document);
  return [
    {
      fileName: `${kotlin.classBase}Configurable.kt`,
      language: 'kotlin',
      content: kotlin.configurable,
    },
    {
      fileName: `${kotlin.classBase}Settings.kt`,
      language: 'kotlin',
      content: kotlin.settings,
    },
    {
      fileName: `${kotlin.classBase}DialogWrapper.kt`,
      language: 'kotlin',
      content: kotlin.dialog,
    },
    {
      fileName: `${kotlin.classBase}SettingsPanel.kt`,
      language: 'kotlin',
      content: kotlin.panel,
    },
    {
      fileName: `${kotlin.classBase}.draft.json`,
      language: 'json',
      content: JSON.stringify(document, null, 2),
    },
  ];
}

export function buildBundledExport(document: DslDocument, selectedArtifacts: GeneratedArtifact[]): BundledExport {
  const classBase = toClassName(document.meta.classPrefix);
  const sections = selectedArtifacts.map((artifact, index) =>
    [
      `===== [${index + 1}/${selectedArtifacts.length}] ${artifact.fileName} | ${artifact.language} =====`,
      artifact.content.trimEnd(),
    ].join('\n\n'),
  );

  const content = [
    'DSL Atelier Bundled Export',
    `Display Name: ${document.meta.displayName}`,
    `Package: ${document.meta.packageName}`,
    `Scope: ${document.meta.serviceScope}`,
    `Included: ${selectedArtifacts.length} file(s)`,
    '',
    ...sections,
  ]
    .join('\n')
    .trimEnd()
    .concat('\n');

  return {
    fileName: `${classBase}Bundle.txt`,
    content,
  };
}

function generateKotlin(document: DslDocument): {
  classBase: string;
  configurable: string;
  settings: string;
  dialog: string;
  panel: string;
} {
  const classBase = toClassName(document.meta.classPrefix);
  const settingsClass = `${classBase}Settings`;
  const panelClass = `${classBase}SettingsPanel`;
  const fields = collectFields(document.root);
  const context = createGenerationContext(document.root);

  return {
    classBase,
    configurable: generateConfigurable(document, classBase, settingsClass, panelClass),
    settings: generateSettings(document, settingsClass, fields),
    dialog: generateDialogWrapper(document, classBase, settingsClass, panelClass),
    panel: generatePanel(document, panelClass, settingsClass, context),
  };
}

function generateConfigurable(
  document: DslDocument,
  classBase: string,
  settingsClass: string,
  panelClass: string,
): string {
  const projectImports = document.meta.serviceScope === 'project' ? '\nimport com.intellij.openapi.project.Project' : '';
  const classSignature =
    document.meta.serviceScope === 'project'
      ? `class ${classBase}Configurable(private val project: Project) : SearchableConfigurable {`
      : `class ${classBase}Configurable : SearchableConfigurable {`;
  const settingsAccessor =
    document.meta.serviceScope === 'project'
      ? `  private val settings = project.service<${settingsClass}>()`
      : `  private val settings = service<${settingsClass}>()`;

  return `${fileComment()}
package ${document.meta.packageName}

import com.intellij.openapi.components.service
import com.intellij.openapi.options.SearchableConfigurable
${projectImports}
import javax.swing.JComponent

${classSignature}
${settingsAccessor}
  private var settingsPanel: ${panelClass}? = null

  override fun getId(): String = "${escapeKotlin(document.meta.configurableId)}"

  override fun getDisplayName(): String = "${escapeKotlin(document.meta.displayName)}"

  override fun createComponent(): JComponent {
    val panel = ${panelClass}(settings)
    panel.panel.reset()
    settingsPanel = panel
    return panel.panel
  }

  override fun isModified(): Boolean = settingsPanel?.panel?.isModified() ?: false

  override fun apply() {
    settingsPanel?.panel?.apply()
  }

  override fun reset() {
    settingsPanel?.panel?.reset()
  }

  override fun disposeUIResources() {
    settingsPanel = null
  }
}
`;
}

function generateSettings(document: DslDocument, settingsClass: string, fields: FieldInfo[]): string {
  const serviceLevel = toServiceLevel(document.meta.serviceScope);

  const stateEntries =
    fields.length === 0
      ? ''
      : `\n${fields
          .map((field) => `    @JvmField val ${field.propertyName}: ${toKotlinType(field.valueType)} = ${toKotlinLiteral(field.defaultValue)}`)
          .join(',\n')}\n  `;

  const accessors =
    fields.length === 0
      ? '  fun updateNothing() = Unit'
      : fields
          .map(
            (field) => `  var ${field.propertyName}: ${toKotlinType(field.valueType)}
    get() = state.${field.propertyName}
    set(value) {
      updateState { it.copy(${field.propertyName} = value) }
    }`,
          )
          .join('\n\n');

  return `${fileComment()}
package ${document.meta.packageName}

import com.intellij.openapi.components.SerializablePersistentStateComponent
import com.intellij.openapi.components.Service
import com.intellij.openapi.components.State
import com.intellij.openapi.components.Storage

@Service(Service.Level.${serviceLevel})
@State(
  name = "${settingsClass}",
  storages = [Storage("${escapeKotlin(document.meta.storageFileName)}")]
)
class ${settingsClass} : SerializablePersistentStateComponent<${settingsClass}.State>(State()) {

  data class State(${stateEntries})

${accessors}
}
`;
}

function generateDialogWrapper(
  document: DslDocument,
  classBase: string,
  settingsClass: string,
  panelClass: string,
): string {
  const projectImports = document.meta.serviceScope === 'project' ? '\nimport com.intellij.openapi.project.Project' : '';
  const dialogSignature =
    document.meta.serviceScope === 'project'
      ? `class ${classBase}DialogWrapper(
  private val project: Project,
  private val settings: ${settingsClass} = project.service<${settingsClass}>()
) : DialogWrapper(project) {`
      : `class ${classBase}DialogWrapper(
  private val settings: ${settingsClass} = service<${settingsClass}>()
) : DialogWrapper(true) {`;

  return `${fileComment()}
package ${document.meta.packageName}

import com.intellij.openapi.components.service
import com.intellij.openapi.ui.DialogWrapper
${projectImports}
import javax.swing.JComponent

${dialogSignature}
  private val content = ${panelClass}(settings)

  init {
    title = "${escapeKotlin(document.meta.displayName)}"
    init()
    content.panel.reset()
  }

  override fun createCenterPanel(): JComponent = content.panel

  override fun doOKAction() {
    val validationErrors = content.panel.validateAll()
    if (validationErrors.isNotEmpty()) {
      return
    }

    content.panel.apply()
    super.doOKAction()
  }

  override fun doCancelAction() {
    content.panel.reset()
    super.doCancelAction()
  }
}
`;
}

function generatePanel(
  document: DslDocument,
  panelClass: string,
  settingsClass: string,
  context: GenerationContext,
): string {
  const checkboxVars = [...context.booleanReferenceVars.entries()]
    .map(([, variableName]) => `    lateinit var ${variableName}: Cell<JBCheckBox>`)
    .join('\n');

  const body = document.root.children
    .map((child) => generateContainerNode(child, 2, context))
    .join('\n');

  return `${fileComment()}
package ${document.meta.packageName}

import com.intellij.ui.components.JBCheckBox
import com.intellij.ui.dsl.builder.Align
import com.intellij.ui.dsl.builder.Cell
import com.intellij.ui.dsl.builder.panel
import javax.swing.JPasswordField

class ${panelClass}(private val settings: ${settingsClass}) {
  val panel = panel {
${checkboxVars ? `${checkboxVars}\n` : ''}${body}
  }
}
`;
}

function generateContainerNode(node: ContainerChildNode, level: number, context: GenerationContext): string {
  switch (node.kind) {
    case 'group':
      return wrapContainer(`group("${escapeKotlin(node.title)}")`, node.children.map((child) => generateContainerNode(child, level + 1, context)), level, node, context);
    case 'groupRowsRange':
      return wrapContainer(`groupRowsRange("${escapeKotlin(node.title)}")`, node.children.map((child) => generateContainerNode(child, level + 1, context)), level, node, context);
    case 'collapsibleGroup':
      return wrapContainer(
        `collapsibleGroup("${escapeKotlin(node.title)}")`,
        [
          ...(!node.initiallyExpanded ? [`${indent(level + 1)}// Starts collapsed in the editor model.`] : []),
          ...node.children.map((child) => generateContainerNode(child, level + 1, context)),
        ],
        level,
        node,
        context,
      );
    case 'indent':
      return wrapContainer('indent', node.children.map((child) => generateContainerNode(child, level + 1, context)), level, node, context, true);
    case 'row':
      return generateRow(node, level, context);
    default:
      return '';
  }
}

function generateRow(node: RowNode, level: number, context: GenerationContext): string {
  const rowChildren: string[] = [];
  const rowSuffix: string[] = [];
  let lastChainableIndex = -1;

  node.children.forEach((child) => {
    switch (child.kind) {
      case 'comment':
        rowChildren.push(`comment("${escapeKotlin(child.text)}")`);
        lastChainableIndex = -1;
        return;
      case 'commentRight':
        if (lastChainableIndex >= 0) {
          rowChildren[lastChainableIndex] += `.commentRight("${escapeKotlin(child.text)}")`;
        } else {
          rowChildren.push(`comment("${escapeKotlin(child.text)}")`);
        }
        return;
      case 'contextHelp':
        if (lastChainableIndex >= 0) {
          rowChildren[lastChainableIndex] += `.contextHelp("${escapeKotlin(child.text)}")`;
        } else {
          rowChildren.push(`contextHelp("${escapeKotlin(child.text)}")`);
          lastChainableIndex = -1;
        }
        return;
      case 'rowComment':
        rowSuffix.push(`rowComment("${escapeKotlin(child.text)}")`);
        return;
      default:
        rowChildren.push(generateControlNode(child, context));
        lastChainableIndex = rowChildren.length - 1;
    }
  });

  const label = node.label?.trim();
  const header = label ? `row("${escapeKotlin(withColon(label))}") {` : 'row {';
  const close = `}${buildConditionSuffix(node, context, rowSuffix)}`;
  return `${indent(level)}${header}
${rowChildren.map((line) => `${indent(level + 1)}${line}`).join('\n')}
${indent(level)}${close}`;
}

function generateControlNode(node: Exclude<ControlNode, CommentNode | CommentRightNode | RowCommentNode>, context: GenerationContext): string {
  switch (node.kind) {
    case 'textField':
      return decorateChain(
        `textField().bindText(settings::${node.binding.propertyName})${node.placeholder ? `.placeholder("${escapeKotlin(node.placeholder)}")` : ''}`,
        node,
        context,
      );
    case 'passwordField':
      return decorateChain(
        `cell(JPasswordField()).bindText(settings::${node.binding.propertyName})`,
        node,
        context,
      );
    case 'checkBox': {
      const cellVar = context.booleanReferenceVars.get(node.binding.propertyName);
      const base = `checkBox("${escapeKotlin(node.text)}").bindSelected(settings::${node.binding.propertyName})`;
      return cellVar ? `${cellVar} = ${decorateChain(base, node, context)}` : decorateChain(base, node, context);
    }
    case 'comboBox':
      return decorateChain(
        `comboBox(listOf(${node.options.map((option) => `"${escapeKotlin(option.key)}"`).join(', ')})).bindItem(settings::${node.binding.propertyName})`,
        node,
        context,
      );
    case 'radioButtons':
      return `buttonsGroup(title = "${escapeKotlin(withColon(node.label || 'Choose one'))}") {
${node.options
  .map((option) => `${indent(3)}row { radioButton("${escapeKotlin(option.label)}", "${escapeKotlin(option.key)}") }`)
  .join('\n')}
${indent(2)}}.bind(settings::${node.binding.propertyName})${buildConditionSuffix(node, context)}`;
    case 'intTextField':
      return decorateChain(
        `intTextField(${node.min ?? 0}..${node.max ?? 100}, 1).bindIntText(settings::${node.binding.propertyName})`,
        node,
        context,
      );
    case 'spinner':
      return decorateChain(
        `spinner(${node.min}..${node.max}, ${node.step}).bindIntValue(settings::${node.binding.propertyName})`,
        node,
        context,
      );
    case 'textArea':
      return generateTextArea(node, context);
    case 'button':
      return decorateChain(`button("${escapeKotlin(node.text)}") { }`, node, context);
    case 'contextHelp':
      return `contextHelp("${escapeKotlin(node.text)}")`;
    default:
      return 'comment("Unsupported control")';
  }
}

function generateTextArea(node: TextAreaNode, context: GenerationContext): string {
  return decorateChain(
    `textArea().rows(${node.rows}).bindText(settings::${node.binding.propertyName}).align(Align.FILL)`,
    node,
    context,
  );
}

function decorateChain(nodeDsl: string, node: AnyNode, context: GenerationContext): string {
  let chain = nodeDsl;
  if (node.enabledWhen) {
    chain += `.enabledIf(${context.booleanReferenceVars.get(node.enabledWhen)}.selected)`;
  }
  if (node.visibleWhen) {
    chain += `.visibleIf(${context.booleanReferenceVars.get(node.visibleWhen)}.selected)`;
  }
  return chain;
}

function wrapContainer(
  builderCall: string,
  children: string[],
  level: number,
  node: GroupNode | GroupRowsRangeNode | CollapsibleGroupNode | IndentNode,
  context: GenerationContext,
  omitParens = false,
): string {
  const open = omitParens ? `${builderCall} {` : `${builderCall} {`;
  const close = `}${buildConditionSuffix(node, context)}`;
  const lines = [children.join('\n')].filter(Boolean);
  return `${indent(level)}${open}
${lines.join('\n')}
${indent(level)}${close}`;
}

function buildConditionSuffix(node: AnyNode, context: GenerationContext, existing: string[] = []): string {
  const suffixes = [...existing];
  if (node.visibleWhen) {
    suffixes.push(`visibleIf(${context.booleanReferenceVars.get(node.visibleWhen)}.selected)`);
  }
  if (node.enabledWhen) {
    suffixes.push(`enabledIf(${context.booleanReferenceVars.get(node.enabledWhen)}.selected)`);
  }

  return suffixes.length === 0 ? '' : `.${suffixes.join('.')}`;
}

function createGenerationContext(root: PanelNode): GenerationContext {
  const referencedBooleans = new Set<string>();
  walkNode(root, (node) => {
    if (node.enabledWhen) {
      referencedBooleans.add(node.enabledWhen);
    }
    if (node.visibleWhen) {
      referencedBooleans.add(node.visibleWhen);
    }
  });

  const booleanReferenceVars = new Map<string, string>();
  referencedBooleans.forEach((propertyName) => {
    booleanReferenceVars.set(propertyName, `${propertyName}Cell`);
  });

  return { booleanReferenceVars };
}

function collectFields(root: PanelNode): FieldInfo[] {
  const fields = new Map<string, FieldInfo>();
  walkNode(root, (node) => {
    if (hasBinding(node)) {
      fields.set(node.binding.propertyName, {
        propertyName: node.binding.propertyName,
        valueType: node.binding.valueType,
        defaultValue: node.binding.defaultValue,
      });
    }
  });
  return [...fields.values()];
}

function toClassName(input: string): string {
  return input
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('') || 'DslAtelier';
}

function toServiceLevel(scope: SettingsScope): 'APP' | 'PROJECT' {
  return scope === 'project' ? 'PROJECT' : 'APP';
}

function toKotlinType(valueType: Binding<string | boolean | number>['valueType']): string {
  switch (valueType) {
    case 'string':
      return 'String';
    case 'boolean':
      return 'Boolean';
    case 'int':
      return 'Int';
  }
}

function toKotlinLiteral(value: string | boolean | number): string {
  if (typeof value === 'string') {
    return `"${escapeKotlin(value)}"`;
  }
  if (typeof value === 'boolean') {
    return value ? 'true' : 'false';
  }
  return `${value}`;
}

function escapeKotlin(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function withColon(label: string): string {
  return label.endsWith(':') ? label : `${label}:`;
}

function indent(level: number): string {
  return '  '.repeat(level);
}

function fileComment(): string {
  return `// Generated by DSL Atelier`;
}
