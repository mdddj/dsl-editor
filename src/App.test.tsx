import { beforeEach, describe, expect, test } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { useEditorStore } from './editor/store';

describe('App', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useEditorStore.getState().createFromTemplate('blank');
    useEditorStore.getState().setImportError(null);
  });

  test('updates generated code after adding and editing a field', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);

    await user.click(screen.getByRole('button', { name: '添加 group' }));
    await user.click(screen.getByRole('button', { name: '添加 row' }));
    await user.click(screen.getByRole('button', { name: '添加 textField' }));

    const propertyField = screen.getByLabelText('属性名');
    await user.clear(propertyField);
    await user.type(propertyField, 'apiBaseUrl');
    await user.click(screen.getByRole('button', { name: '面板 DSL' }));

    await waitFor(() => {
      expect(container.querySelector('.code-frame code')?.textContent).toContain('settings::apiBaseUrl');
    });
  });

  test('adds components from drop-zone quick insert menus', async () => {
    const user = userEvent.setup();
    const view = render(<App />);
    const scoped = within(view.container);

    await user.click(scoped.getByRole('button', { name: '向panel 根节点插入组件' }));
    const panelMenu = screen.getByRole('menu', { name: 'panel 根节点可添加组件' });
    await user.click(within(panelMenu).getByRole('button', { name: '将 group 添加到panel 根节点' }));

    await user.click(scoped.getByRole('button', { name: '向在此放入分组或行插入组件' }));
    const sectionMenu = screen.getByRole('menu', { name: '在此放入分组或行可添加组件' });
    await user.click(within(sectionMenu).getByRole('button', { name: '将 row 添加到在此放入分组或行' }));

    await user.click(scoped.getByRole('button', { name: '向在此放入控件插入组件' }));
    const controlsMenu = screen.getByRole('menu', { name: '在此放入控件可添加组件' });
    await user.click(within(controlsMenu).getByRole('button', { name: '将 textField 添加到在此放入控件' }));

    expect(scoped.getByRole('heading', { name: 'textField 配置' })).toBeInTheDocument();
    expect(scoped.getByLabelText('属性名')).toHaveValue('textField');
  });

  test('renders highlighted tokens in draft json preview', async () => {
    const user = userEvent.setup();
    const view = render(<App />);
    const scoped = within(view.container);

    await user.click(scoped.getByRole('button', { name: '草稿 JSON' }));

    const code = scoped.getByText('"version"');
    expect(code).toHaveClass('token', 'token--key');
    expect(scoped.getByText('1')).toHaveClass('token', 'token--number');
  });

  test('updates generated code when switching the document to project scope', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    const inspector = container.querySelector('.inspector-shell') as HTMLElement | null;
    const preview = container.querySelector('.preview-shell') as HTMLElement | null;

    if (!inspector || !preview) {
      throw new Error('required shell not found');
    }

    await user.selectOptions(within(inspector).getAllByRole('combobox')[0], 'project');
    await user.click(within(preview).getAllByRole('button', { name: '状态服务' })[0]);

    await waitFor(() => {
      expect(container.querySelector('.code-frame code')?.textContent).toContain('Service.Level.PROJECT');
    });
  });
});
