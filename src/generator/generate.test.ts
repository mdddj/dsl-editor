import { describe, expect, test } from 'vitest';
import { createDocumentFromTemplate } from '../editor/templates';
import { buildBundledExport, generateArtifacts } from './generate';

describe('generateArtifacts', () => {
  test('emits settings, dialog, configurable, panel, and draft artifacts', () => {
    const document = createDocumentFromTemplate('credentials');
    const artifacts = generateArtifacts(document);

    expect(artifacts).toHaveLength(5);
    expect(artifacts.map((artifact) => artifact.fileName)).toEqual(
      expect.arrayContaining([
        'CredentialsSettingsConfigurable.kt',
        'CredentialsSettingsSettings.kt',
        'CredentialsSettingsDialogWrapper.kt',
        'CredentialsSettingsSettingsPanel.kt',
        'CredentialsSettings.draft.json',
      ]),
    );
  });

  test('generates visibleIf bindings for boolean-driven containers', () => {
    const document = createDocumentFromTemplate('credentials');
    const panelArtifact = generateArtifacts(document).find((artifact) => artifact.fileName.endsWith('SettingsPanel.kt'));

    expect(panelArtifact?.content).toContain('lateinit var showAdvancedCell: Cell<JBCheckBox>');
    expect(panelArtifact?.content).toContain('.visibleIf(showAdvancedCell.selected)');
  });

  test('generates a DialogWrapper host around the settings panel', () => {
    const document = createDocumentFromTemplate('credentials');
    const dialogArtifact = generateArtifacts(document).find((artifact) => artifact.fileName.endsWith('DialogWrapper.kt'));

    expect(dialogArtifact?.content).toContain('class CredentialsSettingsDialogWrapper');
    expect(dialogArtifact?.content).toContain(') : DialogWrapper(true)');
    expect(dialogArtifact?.content).toContain('private val content = CredentialsSettingsSettingsPanel(settings)');
    expect(dialogArtifact?.content).toContain('override fun createCenterPanel(): JComponent = content.panel');
    expect(dialogArtifact?.content).toContain('content.panel.apply()');
  });

  test('switches generated host and service code to project scope', () => {
    const document = createDocumentFromTemplate('credentials');
    document.meta.serviceScope = 'project';
    const artifacts = generateArtifacts(document);
    const settingsArtifact = artifacts.find((artifact) => artifact.fileName.endsWith('Settings.kt'));
    const configurableArtifact = artifacts.find((artifact) => artifact.fileName.endsWith('Configurable.kt'));
    const dialogArtifact = artifacts.find((artifact) => artifact.fileName.endsWith('DialogWrapper.kt'));

    expect(settingsArtifact?.content).toContain('@Service(Service.Level.PROJECT)');
    expect(configurableArtifact?.content).toContain('import com.intellij.openapi.project.Project');
    expect(configurableArtifact?.content).toContain('class CredentialsSettingsConfigurable(private val project: Project)');
    expect(configurableArtifact?.content).toContain('private val settings = project.service<CredentialsSettingsSettings>()');
    expect(dialogArtifact?.content).toContain('private val project: Project');
    expect(dialogArtifact?.content).toContain(') : DialogWrapper(project)');
  });

  test('builds a single bundled export using only the selected artifacts', () => {
    const document = createDocumentFromTemplate('credentials');
    const artifacts = generateArtifacts(document);
    const selectedArtifacts = artifacts.filter((artifact) =>
      artifact.fileName.endsWith('Configurable.kt') || artifact.fileName.endsWith('DialogWrapper.kt'),
    );

    const bundle = buildBundledExport(document, selectedArtifacts);

    expect(bundle.fileName).toBe('CredentialsSettingsBundle.txt');
    expect(bundle.content).toContain('Included: 2 file(s)');
    expect(bundle.content).toContain('CredentialsSettingsConfigurable.kt | kotlin');
    expect(bundle.content).toContain('CredentialsSettingsDialogWrapper.kt | kotlin');
    expect(bundle.content).not.toContain('CredentialsSettingsSettings.kt | kotlin');
    expect(bundle.content).not.toContain('CredentialsSettings.draft.json | json');
  });
});
