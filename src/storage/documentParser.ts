import { DslDocument, SettingsScope } from '../editor/model';
import { validateDocument } from '../editor/validation';

export function parseDocumentJson(raw: string): DslDocument {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('草稿不是有效的 JSON。');
  }

  const document = migrateDocument(parsed);
  if (!document || !isDslDocument(document)) {
    throw new Error('草稿 schema 无效或当前版本不支持。');
  }

  const issues = validateDocument(document);
  const fatalError = issues.find((issue) => issue.level === 'error');
  if (fatalError) {
    throw new Error(fatalError.message);
  }

  return document;
}

function migrateDocument(value: unknown): DslDocument | null {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const document = value as Record<string, unknown>;
  const meta = document.meta;
  if (!meta || typeof meta !== 'object') {
    return null;
  }

  const nextMeta = meta as Record<string, unknown>;
  const scope: SettingsScope = nextMeta.serviceScope === 'project' ? 'project' : 'application';

  return {
    ...document,
    meta: {
      ...nextMeta,
      serviceScope: scope,
    },
  } as unknown as DslDocument;
}

function isDslDocument(value: unknown): value is DslDocument {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const document = value as Record<string, unknown>;
  const meta = document.meta as Record<string, unknown> | undefined;
  const root = document.root as Record<string, unknown> | undefined;

  return (
    document.version === 1 &&
    document.hostTarget === 'settings' &&
    !!meta &&
    typeof meta.packageName === 'string' &&
    typeof meta.classPrefix === 'string' &&
    typeof meta.displayName === 'string' &&
    typeof meta.configurableId === 'string' &&
    typeof meta.storageFileName === 'string' &&
    (meta.serviceScope === 'application' || meta.serviceScope === 'project') &&
    !!root &&
    root.kind === 'panel' &&
    Array.isArray(root.children)
  );
}
