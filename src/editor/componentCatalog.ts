import { NodeKind } from './model';

export const COMPONENT_GROUPS = [
  {
    title: '结构容器',
    kinds: ['group', 'groupRowsRange', 'collapsibleGroup', 'indent', 'row'] as const,
  },
  {
    title: '输入控件',
    kinds: ['textField', 'passwordField', 'checkBox', 'comboBox', 'radioButtons', 'intTextField', 'spinner', 'textArea', 'button'] as const,
  },
  {
    title: '辅助说明',
    kinds: ['comment', 'commentRight', 'rowComment', 'contextHelp'] as const,
  },
] satisfies ReadonlyArray<{
  title: string;
  kinds: readonly Exclude<NodeKind, 'panel'>[];
}>;

export const COMPONENT_DESCRIPTIONS: Record<Exclude<NodeKind, 'panel'>, string> = {
  group: '带标题的独立分组',
  groupRowsRange: '共享对齐范围的分组',
  collapsibleGroup: '可折叠的高级分组',
  indent: '用于嵌套内容的缩进区域',
  row: '承载控件的表单行',
  textField: '单行字符串输入',
  passwordField: '密码或令牌输入',
  checkBox: '布尔开关',
  comboBox: '单选下拉框',
  radioButtons: '互斥单选组',
  intTextField: '整数文本输入',
  spinner: '带步进的整数输入',
  textArea: '多行文本',
  button: '操作按钮',
  comment: '显示在行下方的说明',
  commentRight: '显示在右侧的短提示',
  rowComment: '整行说明文本',
  contextHelp: '问号帮助提示',
};
