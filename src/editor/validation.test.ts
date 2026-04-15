import { describe, expect, test } from 'vitest';
import { createDocumentFromTemplate } from './templates';
import { validateDocument } from './validation';

describe('validateDocument', () => {
  test('flags duplicate property names', () => {
    const document = createDocumentFromTemplate('credentials');
    const group = document.root.children[0];
    if (group.kind !== 'group') {
      throw new Error('Expected credentials template to start with a group.');
    }
    const usernameRow = group.children[0];
    const passwordRow = group.children[1];
    if (usernameRow.kind !== 'row' || passwordRow.kind !== 'row') {
      throw new Error('Expected credential entries to be rows.');
    }
    const usernameField = usernameRow.children[0];
    const passwordField = passwordRow.children[0];
    if (!('binding' in usernameField) || !('binding' in passwordField)) {
      throw new Error('Expected rows to contain binding controls.');
    }

    passwordField.binding.propertyName = usernameField.binding.propertyName;

    const issues = validateDocument(document);
    expect(issues.some((issue) => issue.message.includes('必须唯一'))).toBe(true);
  });

  test('requires boolean references for visibility conditions', () => {
    const document = createDocumentFromTemplate('credentials');
    const group = document.root.children[0];
    if (group.kind !== 'group') {
      throw new Error('Expected credentials template to start with a group.');
    }
    const advancedIndent = group.children[3];
    if (advancedIndent.kind !== 'indent') {
      throw new Error('Expected advanced block to be an indent.');
    }
    advancedIndent.visibleWhen = 'username';

    const issues = validateDocument(document);
    expect(issues.some((issue) => issue.message.includes('只允许布尔字段'))).toBe(true);
  });
});
