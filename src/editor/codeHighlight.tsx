import { Fragment, ReactNode } from 'react';
import { GeneratedArtifact } from './model';

type HighlightKind =
  | 'plain'
  | 'comment'
  | 'string'
  | 'keyword'
  | 'annotation'
  | 'literal'
  | 'number'
  | 'type'
  | 'key'
  | 'punctuation';

interface HighlightToken {
  text: string;
  kind: HighlightKind;
}

const kotlinPattern =
  /\/\/.*$|"(?:\\.|[^"\\])*"|@\w+|\b(?:package|import|class|object|interface|fun|override|private|public|internal|protected|return|val|var|if|else|when|for|while|do|try|catch|finally|in|is|as)\b|\b(?:true|false|null)\b|\b\d+(?:\.\d+)?\b|\b[A-Z][A-Za-z0-9_]*\b|[{}()[\].,:]/g;

const jsonPattern =
  /"(?:\\.|[^"\\])*"(?=\s*:)|"(?:\\.|[^"\\])*"|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|[{}[\]:,]/g;

export function renderHighlightedCode(content: string, language: GeneratedArtifact['language']): ReactNode {
  const lines = highlightCode(content, language);

  return lines.map((line, index) => (
    <Fragment key={`line-${index}`}>
      {line.map((token, tokenIndex) => (
        <span
          key={`token-${index}-${tokenIndex}`}
          className={token.kind === 'plain' ? undefined : `token token--${token.kind}`}
        >
          {token.text}
        </span>
      ))}
      {index < lines.length - 1 ? '\n' : null}
    </Fragment>
  ));
}

export function highlightCode(content: string, language: GeneratedArtifact['language']): HighlightToken[][] {
  const normalized = content.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');

  return lines.map((line) => tokenizeLine(line, language));
}

function tokenizeLine(line: string, language: GeneratedArtifact['language']): HighlightToken[] {
  const pattern = language === 'kotlin' ? kotlinPattern : jsonPattern;
  const tokens: HighlightToken[] = [];
  let lastIndex = 0;

  for (const match of line.matchAll(pattern)) {
    const text = match[0];
    const index = match.index ?? 0;

    if (index > lastIndex) {
      tokens.push({ text: line.slice(lastIndex, index), kind: 'plain' });
    }

    tokens.push({ text, kind: classifyToken(text, language, line, index) });
    lastIndex = index + text.length;
  }

  if (lastIndex < line.length) {
    tokens.push({ text: line.slice(lastIndex), kind: 'plain' });
  }

  if (tokens.length === 0) {
    tokens.push({ text: '', kind: 'plain' });
  }

  return tokens;
}

function classifyToken(
  text: string,
  language: GeneratedArtifact['language'],
  line: string,
  index: number,
): HighlightKind {
  if (text.startsWith('//')) {
    return 'comment';
  }

  if (language === 'json' && text.startsWith('"')) {
    if (/^\s*:/.test(line.slice(index + text.length))) {
      return 'key';
    }

    return 'string';
  }

  if (text.startsWith('"')) {
    return 'string';
  }

  if (text.startsWith('@')) {
    return 'annotation';
  }

  if (/^(?:true|false|null)$/.test(text)) {
    return 'literal';
  }

  if (/^(?:package|import|class|object|interface|fun|override|private|public|internal|protected|return|val|var|if|else|when|for|while|do|try|catch|finally|in|is|as)$/.test(text)) {
    return 'keyword';
  }

  if (/^-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(text)) {
    return 'number';
  }

  if (/^[A-Z][A-Za-z0-9_]*$/.test(text)) {
    return 'type';
  }

  if (/^[{}()[\].,:\[\]]$/.test(text)) {
    return 'punctuation';
  }

  return 'plain';
}
