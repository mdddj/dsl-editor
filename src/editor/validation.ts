import {
  AnyNode,
  DslDocument,
  hasBinding,
  isContainerNode,
  isRowNode,
  ValidationIssue,
} from './model';
import { canContain, collectBooleanBindings, walkNode } from './tree';

export function validateDocument(document: DslDocument): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const propertyNames = new Map<string, string>();
  const booleanBindings = new Set(collectBooleanBindings(document.root));

  walkNode(document.root, (node) => {
    validateNodeShape(node, issues);

    if (hasBinding(node)) {
      if (node.binding.propertyName.trim() === '') {
        issues.push({
          level: 'error',
          nodeId: node.id,
          message: '属性名不能为空。',
        });
      }

      const existingNodeId = propertyNames.get(node.binding.propertyName);
      if (existingNodeId && existingNodeId !== node.id) {
        issues.push({
          level: 'error',
          nodeId: node.id,
          message: `属性名“${node.binding.propertyName}”必须唯一。`,
        });
      } else {
        propertyNames.set(node.binding.propertyName, node.id);
      }

      if (!matchesBindingType(node.binding.valueType, node.binding.defaultValue)) {
        issues.push({
          level: 'error',
          nodeId: node.id,
          message: `属性“${node.binding.propertyName}”的默认值与 ${node.binding.valueType} 类型不匹配。`,
        });
      }
    }

    if (node.enabledWhen && !booleanBindings.has(node.enabledWhen)) {
      issues.push({
        level: 'error',
        nodeId: node.id,
        message: `enabledWhen 引用了“${node.enabledWhen}”，但这里只允许布尔字段。`,
      });
    }

    if (node.visibleWhen && !booleanBindings.has(node.visibleWhen)) {
      issues.push({
        level: 'error',
        nodeId: node.id,
        message: `visibleWhen 引用了“${node.visibleWhen}”，但这里只允许布尔字段。`,
      });
    }

    if ((node.kind === 'comboBox' || node.kind === 'radioButtons') && node.options.length === 0) {
      issues.push({
        level: 'error',
        nodeId: node.id,
        message: `${node.kind} 至少需要一个选项。`,
      });
    }
  });

  return issues;
}

function validateNodeShape(node: AnyNode, issues: ValidationIssue[]): void {
  if (!isContainerNode(node)) {
    return;
  }

  if (isRowNode(node)) {
    node.children.forEach((child) => {
      if (!canContain('row', child.kind)) {
        issues.push({
          level: 'error',
          nodeId: child.id,
          message: `${child.kind} 不能放在 row 内。`,
        });
      }
    });
    return;
  }

  node.children.forEach((child) => {
    if (!canContain(node.kind, child.kind)) {
      issues.push({
        level: 'error',
        nodeId: child.id,
        message: `${child.kind} 不能放在 ${node.kind} 内。`,
      });
    }
  });
}

function matchesBindingType(valueType: 'string' | 'boolean' | 'int', value: string | boolean | number): boolean {
  switch (valueType) {
    case 'string':
      return typeof value === 'string';
    case 'boolean':
      return typeof value === 'boolean';
    case 'int':
      return typeof value === 'number' && Number.isInteger(value);
    default:
      return false;
  }
}
