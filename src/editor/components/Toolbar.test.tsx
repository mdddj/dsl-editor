import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { GeneratedArtifact } from '../model';
import { Toolbar } from './Toolbar';

const artifacts: GeneratedArtifact[] = [
  {
    fileName: 'DemoConfigurable.kt',
    language: 'kotlin',
    content: 'class DemoConfigurable',
  },
  {
    fileName: 'DemoDialogWrapper.kt',
    language: 'kotlin',
    content: 'class DemoDialogWrapper',
  },
  {
    fileName: 'Demo.draft.json',
    language: 'json',
    content: '{\n  "version": 1\n}',
  },
];

describe('Toolbar', () => {
  test('passes only checked artifacts to the bundled export callback', async () => {
    const user = userEvent.setup();
    const onDownloadBundle = vi.fn();

    render(
      <Toolbar
        onTemplate={vi.fn()}
        onImportClick={vi.fn()}
        onImportChange={vi.fn()}
        inputRef={createRef<HTMLInputElement>()}
        onDownloadArtifact={vi.fn()}
        onDownloadBundle={onDownloadBundle}
        onDownloadDraft={vi.fn()}
        artifacts={artifacts}
        importError={null}
      />,
    );

    await user.click(screen.getByRole('button', { name: '选择导出项' }));
    await user.click(screen.getByLabelText('导出 草稿 JSON'));
    await user.click(screen.getByRole('button', { name: '下载合并文件' }));

    expect(onDownloadBundle).toHaveBeenCalledTimes(1);
    expect(onDownloadBundle.mock.calls[0][0]).toEqual([
      expect.objectContaining({ fileName: 'DemoConfigurable.kt' }),
      expect.objectContaining({ fileName: 'DemoDialogWrapper.kt' }),
    ]);
  });
});
