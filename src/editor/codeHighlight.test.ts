import { describe, expect, test } from 'vitest';
import { highlightCode } from './codeHighlight';

describe('highlightCode', () => {
  test('classifies kotlin syntax tokens', () => {
    const lines = highlightCode('class Demo {\n  @State val enabled = true\n}', 'kotlin');
    const tokens = lines.flat();

    expect(tokens.some((token) => token.kind === 'keyword' && token.text === 'class')).toBe(true);
    expect(tokens.some((token) => token.kind === 'type' && token.text === 'Demo')).toBe(true);
    expect(tokens.some((token) => token.kind === 'annotation' && token.text === '@State')).toBe(true);
    expect(tokens.some((token) => token.kind === 'literal' && token.text === 'true')).toBe(true);
  });

  test('classifies json keys and literals', () => {
    const lines = highlightCode('{\n  "version": 1,\n  "enabled": true\n}', 'json');
    const tokens = lines.flat();

    expect(tokens.some((token) => token.kind === 'key' && token.text === '"version"')).toBe(true);
    expect(tokens.some((token) => token.kind === 'number' && token.text === '1')).toBe(true);
    expect(tokens.some((token) => token.kind === 'literal' && token.text === 'true')).toBe(true);
  });
});
