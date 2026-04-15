import {
  DslDocument,
  PanelNode,
  TemplateName,
  createDefaultMeta,
  createId,
} from './model';

function createBaseDocument(): DslDocument {
  const root: PanelNode = {
    id: createId('panel'),
    kind: 'panel',
    children: [],
  };

  return {
    version: 1,
    hostTarget: 'settings',
    meta: createDefaultMeta(),
    root,
  };
}

export function createDocumentFromTemplate(template: TemplateName): DslDocument {
  if (template === 'credentials') {
    return createCredentialsDocument();
  }
  return createBaseDocument();
}

function createCredentialsDocument(): DslDocument {
  const document = createBaseDocument();
  document.meta.classPrefix = 'CredentialsSettings';
  document.meta.displayName = '凭据设置';
  document.meta.configurableId = 'credentials.settings';
  document.meta.storageFileName = 'credentials-settings.xml';

  const group = {
    id: createId('group'),
    kind: 'group' as const,
    title: '凭据',
    children: [
      {
        id: createId('row'),
        kind: 'row' as const,
        label: '用户名',
        children: [
          {
            id: createId('textField'),
            kind: 'textField' as const,
            label: '用户名',
            binding: {
              propertyName: 'username',
              valueType: 'string' as const,
              defaultValue: '',
            },
            placeholder: 'alice',
          },
        ],
      },
      {
        id: createId('row'),
        kind: 'row' as const,
        label: '令牌',
        children: [
          {
            id: createId('passwordField'),
            kind: 'passwordField' as const,
            label: '令牌',
            binding: {
              propertyName: 'apiToken',
              valueType: 'string' as const,
              defaultValue: '',
            },
            placeholder: 'pat_...',
          },
        ],
      },
      {
        id: createId('row'),
        kind: 'row' as const,
        label: '',
        children: [
          {
            id: createId('checkBox'),
            kind: 'checkBox' as const,
            text: '显示高级连接选项',
            binding: {
              propertyName: 'showAdvanced',
              valueType: 'boolean' as const,
              defaultValue: false,
            },
          },
        ],
      },
      {
        id: createId('indent'),
        kind: 'indent' as const,
        visibleWhen: 'showAdvanced',
        children: [
          {
            id: createId('row'),
            kind: 'row' as const,
            label: '服务器地址',
            children: [
              {
                id: createId('textField'),
                kind: 'textField' as const,
                label: '服务器地址',
                binding: {
                  propertyName: 'serverUrl',
                  valueType: 'string' as const,
                  defaultValue: 'https://example.com',
                },
                placeholder: 'https://example.com',
              },
            ],
          },
          {
            id: createId('row'),
            kind: 'row' as const,
            label: '重试次数',
            children: [
              {
                id: createId('spinner'),
                kind: 'spinner' as const,
                label: '重试次数',
                binding: {
                  propertyName: 'retryCount',
                  valueType: 'int' as const,
                  defaultValue: 2,
                },
                min: 0,
                max: 10,
                step: 1,
              },
              {
                id: createId('commentRight'),
                kind: 'commentRight' as const,
                text: '仅在同步期间使用',
              },
            ],
          },
        ],
      },
    ],
  };

  document.root.children.push(group);
  return document;
}
