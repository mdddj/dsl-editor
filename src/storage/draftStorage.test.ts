import { beforeEach, describe, expect, test } from 'vitest';
import { createDocumentFromTemplate } from '../editor/templates';
import { DRAFT_STORAGE_KEY, loadDraft, saveDraft } from './draftStorage';

describe('draftStorage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  test('persists and restores the draft document', () => {
    const document = createDocumentFromTemplate('credentials');
    saveDraft(document);

    expect(window.localStorage.getItem(DRAFT_STORAGE_KEY)).toContain('"hostTarget": "settings"');
    expect(loadDraft()).toEqual(document);
  });

  test('migrates legacy drafts without serviceScope to application scope', () => {
    const document = createDocumentFromTemplate('credentials');
    const legacyDraft = {
      ...document,
      meta: {
        packageName: document.meta.packageName,
        classPrefix: document.meta.classPrefix,
        displayName: document.meta.displayName,
        configurableId: document.meta.configurableId,
        storageFileName: document.meta.storageFileName,
      },
    };

    window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(legacyDraft));

    expect(loadDraft()).toEqual(document);
  });
});
