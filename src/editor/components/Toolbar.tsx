import { ChangeEvent, RefObject, useEffect, useMemo, useState } from 'react';
import { GeneratedArtifact, TemplateName } from '../model';

interface ToolbarProps {
  onTemplate: (template: TemplateName) => void;
  onImportClick: () => void;
  onImportChange: (event: ChangeEvent<HTMLInputElement>) => void;
  inputRef: RefObject<HTMLInputElement | null>;
  onDownloadArtifact: (artifact: GeneratedArtifact) => void;
  onDownloadBundle: (artifacts: GeneratedArtifact[]) => void;
  onDownloadDraft: (artifact: GeneratedArtifact | undefined) => void;
  artifacts: GeneratedArtifact[];
  importError: string | null;
}

export function Toolbar({
  onTemplate,
  onImportClick,
  onImportChange,
  inputRef,
  onDownloadArtifact,
  onDownloadBundle,
  onDownloadDraft,
  artifacts,
  importError,
}: ToolbarProps) {
  const draftArtifact = artifacts.find((artifact) => artifact.language === 'json');
  const kotlinArtifacts = artifacts.filter((artifact) => artifact.language === 'kotlin');
  const [bundleOpen, setBundleOpen] = useState(false);
  const [selectedBundleFiles, setSelectedBundleFiles] = useState<string[]>([]);
  const artifactSignature = useMemo(() => artifacts.map((artifact) => artifact.fileName).join('|'), [artifacts]);
  const allBundleFiles = useMemo(() => artifacts.map((artifact) => artifact.fileName), [artifactSignature]);

  useEffect(() => {
    setSelectedBundleFiles(allBundleFiles);
  }, [allBundleFiles]);

  const selectedBundleArtifacts = useMemo(() => {
    const selected = new Set(selectedBundleFiles);
    return artifacts.filter((artifact) => selected.has(artifact.fileName));
  }, [artifacts, selectedBundleFiles]);

  return (
    <div className="hero-toolbar">
      <div className="toolbar-group">
        <span className="toolbar-group__label">模板</span>
        <div className="toolbar-group__actions">
          <button type="button" className="toolbar-button toolbar-button--solid" onClick={() => onTemplate('blank')}>
            空白模板
          </button>
          <button type="button" className="toolbar-button" onClick={() => onTemplate('credentials')}>
            凭据模板
          </button>
        </div>
      </div>

      <div className="toolbar-group">
        <span className="toolbar-group__label">草稿</span>
        <div className="toolbar-group__actions">
          <button type="button" className="toolbar-button" onClick={onImportClick}>
            导入 JSON
          </button>
          <button type="button" className="toolbar-button" onClick={() => onDownloadDraft(draftArtifact)}>
            导出 JSON
          </button>
          <input ref={inputRef} type="file" accept=".json,application/json" hidden onChange={onImportChange} />
        </div>
      </div>

      <div className="toolbar-group toolbar-group--grow">
        <span className="toolbar-group__label">生成的 Kotlin 文件</span>
        <div className="toolbar-group__actions">
          {kotlinArtifacts.map((artifact) => (
            <button key={artifact.fileName} type="button" className="toolbar-button" onClick={() => onDownloadArtifact(artifact)}>
              {artifact.fileName}
            </button>
          ))}
        </div>
      </div>

      <div className="toolbar-group toolbar-group--bundle">
        <span className="toolbar-group__label">单文件导出</span>
        <div className="toolbar-group__actions">
          <button
            type="button"
            className="toolbar-button"
            onClick={() => setBundleOpen((current) => !current)}
          >
            {bundleOpen ? '收起导出项' : '选择导出项'}
          </button>
          <button
            type="button"
            className="toolbar-button toolbar-button--solid"
            disabled={selectedBundleArtifacts.length === 0}
            onClick={() => onDownloadBundle(selectedBundleArtifacts)}
          >
            下载合并文件
          </button>
        </div>
        {bundleOpen ? (
          <div className="bundle-export">
            <div className="bundle-export__summary">
              <span>已选 {selectedBundleArtifacts.length} / {artifacts.length} 项</span>
              <span>只会把勾选项拼接进一个文件</span>
            </div>
            <div className="bundle-export__tools">
              <button
                type="button"
                className="toolbar-button toolbar-button--quiet"
                onClick={() => setSelectedBundleFiles(allBundleFiles)}
              >
                全选
              </button>
              <button
                type="button"
                className="toolbar-button toolbar-button--quiet"
                onClick={() =>
                  setSelectedBundleFiles(
                    artifacts.filter((artifact) => artifact.language === 'kotlin').map((artifact) => artifact.fileName),
                  )
                }
              >
                只选 Kotlin
              </button>
              <button
                type="button"
                className="toolbar-button toolbar-button--quiet"
                onClick={() => setSelectedBundleFiles([])}
              >
                清空
              </button>
            </div>
            <div className="bundle-export__list">
              {artifacts.map((artifact) => {
                const checked = selectedBundleFiles.includes(artifact.fileName);
                return (
                  <label key={artifact.fileName} className={checked ? 'bundle-export__item bundle-export__item--checked' : 'bundle-export__item'}>
                    <input
                      type="checkbox"
                      aria-label={`导出 ${getArtifactLabel(artifact)}`}
                      checked={checked}
                      onChange={() => {
                        setSelectedBundleFiles((current) =>
                          current.includes(artifact.fileName)
                            ? current.filter((fileName) => fileName !== artifact.fileName)
                            : [...current, artifact.fileName],
                        );
                      }}
                    />
                    <span className="bundle-export__content">
                      <strong className="bundle-export__title">{getArtifactLabel(artifact)}</strong>
                      <span className="bundle-export__file">{artifact.fileName}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>

      {importError ? <div className="hero-toolbar__error">{importError}</div> : null}
    </div>
  );
}

function getArtifactLabel(artifact: GeneratedArtifact): string {
  const fileName = artifact.fileName.toLowerCase();

  if (fileName.endsWith('.draft.json')) {
    return '草稿 JSON';
  }
  if (fileName.includes('dialogwrapper')) {
    return 'DialogWrapper';
  }
  if (fileName.includes('configurable')) {
    return 'Configurable';
  }
  if (fileName.includes('settingspanel')) {
    return '面板 DSL';
  }
  if (fileName.includes('settings.kt')) {
    return '状态服务';
  }

  return artifact.fileName;
}
