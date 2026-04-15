import { DslDocument } from '../editor/model';
import { parseDocumentJson } from './documentParser';

export const DRAFT_STORAGE_KEY = 'dsl2-editor:draft:v1';

export function saveDraft(document: DslDocument): void {
  if (typeof window === 'undefined') {
    return;
  }
  window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(document, null, 2));
}

export function loadDraft(): DslDocument | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
  if (!raw) {
    return null;
  }

  try {
    return parseDocumentJson(raw);
  } catch {
    return null;
  }
}

export function downloadTextFile(fileName: string, content: string): void {
  if (typeof window === 'undefined') {
    return;
  }

  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function readTextFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Unable to read file.'));
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.readAsText(file);
  });
}
