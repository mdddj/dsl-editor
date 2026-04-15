import { GeneratedArtifact, ValidationIssue } from '../model';
import { renderHighlightedCode } from '../codeHighlight';

interface CodePreviewProps {
  artifacts: GeneratedArtifact[];
  activeTab: string;
  onTabChange: (tab: 'configurable' | 'settings' | 'dialog' | 'panel' | 'draft') => void;
  onDownload: (artifact: GeneratedArtifact) => void;
  issues: ValidationIssue[];
}

const order = ['configurable', 'settings', 'dialog', 'panel', 'draft'] as const;
const labels: Record<(typeof order)[number], string> = {
  configurable: '配置页',
  settings: '状态服务',
  dialog: '弹窗',
  panel: '面板 DSL',
  draft: '草稿 JSON',
};

export function CodePreview({ artifacts, activeTab, onTabChange, onDownload, issues }: CodePreviewProps) {
  const activeArtifact =
    artifacts.find((artifact) => artifact.fileName.toLowerCase().includes(tabToFileNeedle(activeTab))) ?? artifacts[0];

  return (
    <section className="panel-shell preview-shell">
      <div className="panel-shell__header preview-header">
        <div>
          <p className="eyebrow">代码预览</p>
          <h2>Kotlin 与草稿文件</h2>
          <p>根据当前 JSON schema 实时生成 IntelliJ Settings 页面和 DialogWrapper 的 Kotlin 骨架。</p>
        </div>
        {activeArtifact ? (
          <button type="button" className="toolbar-button toolbar-button--solid" onClick={() => onDownload(activeArtifact)}>
            下载 {activeArtifact.fileName}
          </button>
        ) : null}
      </div>

      {issues.length > 0 ? (
        <div className="issue-strip" role="status">
          {issues.map((issue) => (
            <span key={`${issue.nodeId ?? 'doc'}-${issue.message}`} className={`issue-pill issue-pill--${issue.level}`}>
              {issue.level}: {issue.message}
            </span>
          ))}
        </div>
      ) : null}

      <div className="preview-tabs">
        {order.map((tab) => (
          <button
            key={tab}
            type="button"
            aria-label={labels[tab]}
            className={activeTab === tab ? 'preview-tab preview-tab--active' : 'preview-tab'}
            onClick={() => onTabChange(tab)}
          >
            {labels[tab]}
          </button>
        ))}
      </div>

      {activeArtifact ? (
        <div className="code-frame">
          <div className="code-frame__meta">
            <span>{activeArtifact.fileName}</span>
            <span>{activeArtifact.language}</span>
          </div>
          <pre>
            <code className={`code-block code-block--${activeArtifact.language}`}>
              {renderHighlightedCode(activeArtifact.content, activeArtifact.language)}
            </code>
          </pre>
        </div>
      ) : null}
    </section>
  );
}

function tabToFileNeedle(tab: string): string {
  switch (tab) {
    case 'configurable':
      return 'configurable';
    case 'settings':
      return 'settings.kt';
    case 'dialog':
      return 'dialogwrapper';
    case 'panel':
      return 'panel';
    case 'draft':
      return 'draft.json';
    default:
      return '';
  }
}
