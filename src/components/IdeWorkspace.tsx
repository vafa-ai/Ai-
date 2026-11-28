import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileCode2,
  FolderPlus,
  GitCompare,
  History,
  Play,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import type { DiffItem, Language, ProjectFile, ProjectSummary, ProjectVersion } from '../types';
import { TRANSLATIONS } from '../i18n';

interface IdeWorkspaceProps {
  mode: 'editor' | 'files' | 'terminal' | 'history';
  lang: Language;
  activeProject: ProjectSummary | null;
  files: ProjectFile[];
  versions: ProjectVersion[];
  onRefreshProject: (projectId: string) => Promise<void>;
}

export function IdeWorkspace({
  mode,
  lang,
  activeProject,
  files,
  versions,
  onRefreshProject,
}: IdeWorkspaceProps) {
  const t = TRANSLATIONS[lang];
  const [selectedPath, setSelectedPath] = useState<string>('');
  const [draftContent, setDraftContent] = useState<string>('');
  const [searchFilter, setSearchFilter] = useState('');
  const [saveNotice, setSaveNotice] = useState('');

  // File manager states
  const [newFilePath, setNewFilePath] = useState('');

  // Terminal states
  const [cmd, setCmd] = useState('python3 -m unittest discover tests');
  const [termLogs, setTermLogs] = useState<Array<{ cmd: string; stdout: string; stderr: string; exitCode: number }>>([]);
  const [runningCmd, setRunningCmd] = useState(false);

  // IDE Review & Diff Viewer states
  const [copiedFile, setCopiedFile] = useState(false);
  const [reviewReport, setReviewReport] = useState<{
    issues: number;
    score: string;
    findings: Array<{ file: string; severity: string; message: string }>;
    errors: Array<{ file: string; error: string }>;
  } | null>(null);
  const [diffs, setDiffs] = useState<DiffItem[]>([]);
  const [diffSummary, setDiffSummary] = useState('');

  useEffect(() => {
    if (files.length > 0 && (!selectedPath || !files.some((f) => f.path === selectedPath))) {
      setSelectedPath(files[0].path);
      setDraftContent(files[0].content);
    }
  }, [files, selectedPath]);

  const selectFile = (f: ProjectFile) => {
    setSelectedPath(f.path);
    setDraftContent(f.content);
    setSaveNotice('');
  };

  if (!activeProject) {
    return (
      <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center bg-white dark:bg-[#0E172A] text-slate-500 dark:text-slate-400">
        {t.editor.noProject}
      </div>
    );
  }

  const handleSaveFile = async () => {
    const target = files.find((f) => f.path === selectedPath);
    if (!target) return;
    await fetch('/api/projects/save-file', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        project_id: activeProject.id,
        path: target.path,
        language: target.language,
        content: draftContent,
      }),
    });
    setSaveNotice(t.editor.saved);
    await onRefreshProject(activeProject.id);
    setTimeout(() => setSaveNotice(''), 2000);
  };

  const handleCreateFile = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newFilePath.trim().replace(/^\/+/, '');
    if (!cleaned) return;
    const ext = cleaned.split('.').pop() || 'text';
    await fetch('/api/projects/save-file', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        project_id: activeProject.id,
        path: cleaned,
        language: ext,
        content: `// ${cleaned}\n`,
      }),
    });
    setNewFilePath('');
    await onRefreshProject(activeProject.id);
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const content = await file.text();
    const ext = file.name.split('.').pop() || 'text';
    await fetch('/api/projects/save-file', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        project_id: activeProject.id,
        path: file.name,
        language: ext,
        content,
      }),
    });
    e.target.value = '';
    await onRefreshProject(activeProject.id);
  };

  const handleDeleteFile = async (fpath: string) => {
    await fetch('/api/projects/delete-file', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project_id: activeProject.id, path: fpath }),
    });
    await onRefreshProject(activeProject.id);
  };

  const handleRunCommand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cmd.trim() || runningCmd) return;
    setRunningCmd(true);
    try {
      const res = await fetch('/api/sandbox/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project_id: activeProject.id, command: cmd.trim() }),
      });
      const data = await res.json();
      setTermLogs((prev) => [
        ...prev,
        {
          cmd: cmd.trim(),
          stdout: data.stdout || '',
          stderr: data.stderr || data.error || '',
          exitCode: typeof data.exit_code === 'number' ? data.exit_code : res.status,
        },
      ]);
    } finally {
      setRunningCmd(false);
    }
  };

  const handleRollback = async (versionId: number) => {
    await fetch('/api/projects/rollback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project_id: activeProject.id, version_id: versionId }),
    });
    await onRefreshProject(activeProject.id);
  };

  const handleCopyCurrent = async () => {
    try {
      await navigator.clipboard.writeText(draftContent);
      setCopiedFile(true);
      setTimeout(() => setCopiedFile(false), 1600);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleDownloadCurrent = () => {
    const blob = new Blob([draftContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = selectedPath.split('/').pop() || 'file.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRunCodeReview = async () => {
    const res = await fetch('/api/analyze/code-review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project_id: activeProject.id }),
    });
    if (!res.ok) return;
    const data = await res.json();
    setReviewReport({
      issues: data.security?.issues ?? 0,
      score: data.security?.score ?? 'Clean',
      findings: data.security?.findings || [],
      errors: data.debug?.errors || [],
    });
  };

  const handleLoadDiff = async () => {
    const res = await fetch(`/api/projects/${encodeURIComponent(activeProject.id)}/diff`);
    if (!res.ok) return;
    const data = await res.json();
    setDiffs(data.diffs || []);
    setDiffSummary(data.from && data.to ? `${data.from} → ${data.to}` : data.message || '');
  };

  if (mode === 'editor') {
    const visibleFiles = files.filter((f) => f.path.toLowerCase().includes(searchFilter.toLowerCase()));
    const lineCount = draftContent.split('\n').length;

    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[600px]">
        <div className="lg:col-span-3 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0E172A] p-4 flex flex-col gap-3">
          <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">{t.editor.title}</div>
          <input
            type="search"
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            placeholder={t.editor.searchCode}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#101B33] text-slate-900 dark:text-slate-100"
          />
          <div className="space-y-1 overflow-y-auto">
            {visibleFiles.map((f) => (
              <button
                key={f.path}
                type="button"
                onClick={() => selectFile(f)}
                className={`w-full flex items-center gap-2 px-3 py-2 text-xs font-mono rounded-lg text-start transition-colors ${
                  selectedPath === f.path
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <FileCode2 className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{f.path}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-9 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0E172A] flex flex-col overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#101B33]">
            <div className="text-xs font-mono text-slate-700 dark:text-slate-300">
              {selectedPath} · {lineCount} lines
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {saveNotice && <span className="text-xs text-emerald-500">{saveNotice}</span>}
              <button
                type="button"
                onClick={handleRunCodeReview}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span>{lang === 'fa' ? 'بررسی امنیتی و خطا' : 'Code Review'}</span>
              </button>
              <button
                type="button"
                onClick={handleCopyCurrent}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                {copiedFile ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedFile ? t.chat.copied : t.chat.copy}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadCurrent}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{lang === 'fa' ? 'دانلود' : 'Download'}</span>
              </button>
              <button
                type="button"
                onClick={handleSaveFile}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{t.editor.save}</span>
              </button>
            </div>
          </div>

          {reviewReport && (
            <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0B1324] text-xs space-y-1">
              <div className="font-semibold text-slate-800 dark:text-slate-200">
                {lang === 'fa' ? 'نتیجه بررسی کد:' : 'Code Review:'} {reviewReport.score} · {reviewReport.issues} security · {reviewReport.errors.length} syntax errors
              </div>
              {reviewReport.findings.map((f, i) => (
                <div key={i} className="text-amber-600 dark:text-amber-400 font-mono">
                  [{f.severity}] {f.file}: {f.message}
                </div>
              ))}
              {reviewReport.errors.map((err, i) => (
                <div key={i} className="text-rose-600 dark:text-rose-400 font-mono">
                  {err.file}: {err.error}
                </div>
              ))}
            </div>
          )}

          <div dir="ltr" className="flex-1 flex min-h-[520px] bg-white dark:bg-[#091121] overflow-auto">
            <div className="select-none py-4 px-3 text-right font-mono text-xs leading-6 text-slate-400 dark:text-slate-600 border-r border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0B1324] tabular-nums">
              {Array.from({ length: lineCount }, (_, idx) => (
                <div key={idx}>{idx + 1}</div>
              ))}
            </div>
            <textarea
              dir="ltr"
              spellCheck={false}
              value={draftContent}
              onChange={(e) => setDraftContent(e.target.value)}
              className="flex-1 p-4 font-mono text-xs leading-6 bg-transparent text-slate-900 dark:text-slate-100 focus:outline-none resize-none"
            />
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'files') {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border border-slate-200 dark:border-slate-800 rounded-xl p-5 bg-white dark:bg-[#0E172A]">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{t.files.title}</h2>
          <div className="flex flex-wrap items-center gap-3">
            <form onSubmit={handleCreateFile} className="flex items-center gap-2">
              <input
                type="text"
                value={newFilePath}
                onChange={(e) => setNewFilePath(e.target.value)}
                placeholder={t.files.pathPlaceholder}
                className="px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#101B33] text-slate-900 dark:text-slate-100"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                <span>{t.files.create}</span>
              </button>
            </form>
            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0">
              <Upload className="w-3.5 h-3.5" />
              <span>{t.files.upload}</span>
              <input type="file" className="hidden" onChange={handleUploadFile} />
            </label>
          </div>
        </div>

        <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0E172A] overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <th className="text-start px-5 py-3">Path</th>
                <th className="text-start px-5 py-3">Language</th>
                <th className="text-end px-5 py-3">Bytes</th>
                <th className="text-start px-5 py-3">SHA-256</th>
                <th className="text-end px-5 py-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {files.map((f) => (
                <tr key={f.path} className="border-b border-slate-100 dark:border-slate-800/70 hover:bg-slate-50 dark:hover:bg-[#131F38]">
                  <td className="px-5 py-3 font-mono text-xs">{f.path}</td>
                  <td className="px-5 py-3 text-xs text-slate-500 dark:text-slate-400">{f.language}</td>
                  <td className="px-5 py-3 text-end font-mono text-xs tabular-nums">{f.content.length}</td>
                  <td className="px-5 py-3 font-mono text-xs text-slate-500 dark:text-slate-400">
                    {f.sha256 ? f.sha256.slice(0, 12) : '—'}
                  </td>
                  <td className="px-5 py-3 text-end">
                    <button
                      type="button"
                      onClick={() => handleDeleteFile(f.path)}
                      className="inline-flex items-center gap-1 text-xs text-rose-600 dark:text-rose-400 hover:underline"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t.files.delete}</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (mode === 'terminal') {
    return (
      <div className="space-y-4">
        <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-5 bg-white dark:bg-[#0E172A] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{t.terminal.title}</h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">{t.terminal.hint}</span>
          </div>
          <form onSubmit={handleRunCommand} className="flex items-center gap-2">
            <input
              dir="ltr"
              type="text"
              value={cmd}
              onChange={(e) => setCmd(e.target.value)}
              placeholder={t.terminal.placeholder}
              className="flex-1 px-3.5 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#091121] text-slate-900 dark:text-slate-100"
            />
            <button
              type="submit"
              disabled={runningCmd}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{t.terminal.run}</span>
            </button>
          </form>
        </div>

        <div dir="ltr" className="border border-slate-200 dark:border-slate-800 rounded-xl bg-[#070D19] text-slate-200 p-5 font-mono text-xs space-y-4 min-h-[380px]">
          {termLogs.length === 0 && <div className="text-slate-500">vafa-sandbox:~$ ready ({activeProject.name})</div>}
          {termLogs.map((entry, idx) => (
            <div key={idx} className="space-y-1 border-b border-slate-800 pb-3">
              <div className="text-blue-400">$ {entry.cmd}</div>
              {entry.stdout && <pre className="whitespace-pre-wrap text-emerald-300">{entry.stdout}</pre>}
              {entry.stderr && <pre className="whitespace-pre-wrap text-amber-300">{entry.stderr}</pre>}
              <div className="text-slate-500">exit_code: {entry.exitCode}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // History & Versions + Diff Viewer
  return (
    <div className="space-y-6">
      <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0E172A] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{t.history.title}</h2>
          </div>
          {versions.length >= 2 && (
            <button
              type="button"
              onClick={handleLoadDiff}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
            >
              <GitCompare className="w-3.5 h-3.5" />
              <span>{lang === 'fa' ? 'مقایسه تفاوت دو نسخه اخیر' : 'Compare Latest Diff'}</span>
            </button>
          )}
        </div>
        {versions.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">{t.history.empty}</p>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {versions.map((ver) => (
              <div key={ver.id} className="py-3.5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100">{ver.version_tag}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {ver.summary} · {new Date(ver.created_at * 1000).toLocaleString()}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleRollback(ver.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t.history.rollback}</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {diffSummary && (
        <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0E172A] p-5 space-y-4">
          <div className="text-sm font-semibold font-mono text-slate-900 dark:text-slate-100">{diffSummary}</div>
          {diffs.length === 0 ? (
            <p className="text-xs text-slate-500">No text differences detected between snapshots.</p>
          ) : (
            diffs.map((item) => (
              <div key={item.path} className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                <div className="px-3.5 py-2 text-xs font-mono bg-slate-50 dark:bg-[#101B33] border-b border-slate-200 dark:border-slate-800">
                  {item.path}
                </div>
                <pre dir="ltr" className="p-3.5 text-xs font-mono overflow-x-auto bg-[#070D19] text-slate-200 leading-5">
                  {item.diff.split('\n').map((line, lIdx) => (
                    <div
                      key={lIdx}
                      className={
                        line.startsWith('+') && !line.startsWith('+++')
                          ? 'text-emerald-400'
                          : line.startsWith('-') && !line.startsWith('---')
                          ? 'text-rose-400'
                          : 'text-slate-300'
                      }
                    >
                      {line}
                    </div>
                  ))}
                </pre>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
