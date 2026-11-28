import { useState } from 'react';
import {
  Cpu,
  Download,
  LogOut,
  Package,
  RefreshCw,
  ShieldAlert,
  Smartphone,
  UserCheck,
} from 'lucide-react';
import type {
  AIProvider,
  Language,
  ModelsPayload,
  ProjectFile,
  ProjectSummary,
  SecurityEvent,
  ThemeMode,
  UserProfile,
} from '../types';
import { TRANSLATIONS } from '../i18n';

interface EngineConsoleProps {
  mode: 'builds' | 'models' | 'settings' | 'profile' | 'onboarding';
  lang: Language;
  theme: ThemeMode;
  onToggleTheme: (mode: ThemeMode) => void;
  onToggleLang: (lang: Language) => void;
  activeProject: ProjectSummary | null;
  files: ProjectFile[];
  modelsData: ModelsPayload | null;
  providers: AIProvider[];
  securityLogs: SecurityEvent[];
  buildEnv: Record<string, boolean> | null;
  user: UserProfile | null;
  onUserChange: (u: UserProfile | null) => void;
  onRefreshModels: () => Promise<void>;
  onNavigateToChat: () => void;
}

export function EngineConsole({
  mode,
  lang,
  theme,
  onToggleTheme,
  onToggleLang,
  activeProject,
  files,
  modelsData,
  providers,
  securityLogs,
  buildEnv,
  user,
  onUserChange,
  onRefreshModels,
  onNavigateToChat,
}: EngineConsoleProps) {
  const t = TRANSLATIONS[lang];
  const [training, setTraining] = useState(false);
  const [trainResult, setTrainResult] = useState<string>('');

  // Provider Layer states
  const [provName, setProvName] = useState('');
  const [provModelId, setProvModelId] = useState('');
  const [provEndpoint, setProvEndpoint] = useState('');
  const [provKey, setProvKey] = useState('');
  const [provTask, setProvTask] = useState('coding');
  const [provStatusMap, setProvStatusMap] = useState<Record<string, string>>({});

  // Auth form states
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('architect@vafacode.local');
  const [password, setPassword] = useState('VafaCode2026!');
  const [name, setName] = useState('');
  const [authError, setAuthError] = useState('');

  const handleAddProvider = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!provName.trim() || !provModelId.trim()) return;
    await fetch('/api/providers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: provName.trim(),
        provider_type: 'custom-endpoint',
        model_id: provModelId.trim(),
        endpoint: provEndpoint.trim(),
        task_role: provTask,
        api_key: provKey.trim(),
      }),
    });
    setProvName('');
    setProvModelId('');
    setProvEndpoint('');
    setProvKey('');
    await onRefreshModels();
  };

  const handleActivateProvider = async (providerId: string) => {
    await fetch('/api/providers/activate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider_id: providerId }),
    });
    await onRefreshModels();
  };

  const handleTestProvider = async (providerId: string) => {
    const res = await fetch('/api/providers/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider_id: providerId }),
    });
    const data = await res.json();
    setProvStatusMap((prev) => ({ ...prev, [providerId]: data.status || 'checked' }));
  };

  const handleTrainModel = async () => {
    setTraining(true);
    setTrainResult('');
    try {
      const res = await fetch('/api/models/train', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ epochs: 45 }),
      });
      const data = await res.json();
      if (data.trained) {
        setTrainResult(
          `Loss: ${data.metrics.final_loss} · Vocab: ${data.metrics.vocab_size} · ${data.metrics.duration_ms}ms`,
        );
        await onRefreshModels();
      }
    } finally {
      setTraining(false);
    }
  };

  const handleDownloadStandaloneHtml = () => {
    const html = files.find((f) => f.path.endsWith('index.html'))?.content;
    if (!html) return;
    const css = files.find((f) => f.path.endsWith('.css'))?.content || '';
    const js = files.find((f) => f.path.endsWith('app.js') || f.path.endsWith('game.js'))?.content || '';
    const merged = html
      .replace(/<link[^>]*href=["']styles\.css["'][^>]*\/?>/i, `<style>${css}</style>`)
      .replace(/<script[^>]*src=["'](app|game)\.js["'][^>]*><\/script>/i, `<script>${js}</script>`);
    const blob = new Blob([merged], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeProject?.id || 'vafa_app'}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const endpoint = authTab === 'login' ? '/api/auth/login' : '/api/auth/register';
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, name }),
    });
    const data = await res.json();
    if (!res.ok) {
      setAuthError(data.error || 'Authentication error');
      return;
    }
    onUserChange(data.user);
  };

  if (mode === 'builds') {
    return (
      <div className="space-y-6">
        <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0E172A] p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{t.builds.title}</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{t.builds.apkNotice}</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            {activeProject && (
              <a
                href={`/api/build/zip/${encodeURIComponent(activeProject.id)}`}
                className="flex items-center justify-between px-4 py-3.5 rounded-xl bg-blue-600 text-white hover:bg-blue-700 transition-colors"
              >
                <span className="text-sm font-semibold">{t.builds.downloadProjectZip}</span>
                <Download className="w-4 h-4 shrink-0" />
              </a>
            )}
            {files.some((f) => f.path.endsWith('index.html')) && (
              <button
                type="button"
                onClick={handleDownloadStandaloneHtml}
                className="flex items-center justify-between px-4 py-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-[#131F38] transition-colors"
              >
                <span className="text-sm font-medium">{t.builds.downloadStandaloneHtml}</span>
                <Package className="w-4 h-4 shrink-0" />
              </button>
            )}
            <a
              href="/api/build/android-source"
              className="flex items-center justify-between px-4 py-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-[#131F38] transition-colors"
            >
              <span className="text-sm font-medium">{t.builds.downloadAndroidSource}</span>
              <Smartphone className="w-4 h-4 shrink-0 text-blue-500" />
            </a>
            <a
              href="/api/build/full-platform"
              className="flex items-center justify-between px-4 py-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-[#131F38] transition-colors"
            >
              <span className="text-sm font-medium">{t.builds.downloadPlatformZip}</span>
              <Download className="w-4 h-4 shrink-0" />
            </a>
          </div>
        </div>

        <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0E172A] p-6 space-y-4">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{t.builds.envCheckTitle}</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {buildEnv &&
              Object.entries(buildEnv).map(([tool, available]) => (
                <div
                  key={tool}
                  className="px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs font-mono"
                >
                  <span>{tool}</span>
                  <span className={available ? 'text-emerald-500 font-semibold' : 'text-slate-400'}>
                    {available ? 'Installed' : 'Missing'}
                  </span>
                </div>
              ))}
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'models') {
    const active = modelsData?.active_model;
    return (
      <div className="space-y-6">
        <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0E172A] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{t.models.title}</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {active?.name} · {active?.params_count} params · Vocab {active?.vocab_size} · Loss {active?.last_loss}
              </p>
            </div>
            <button
              type="button"
              disabled={training}
              onClick={handleTrainModel}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${training ? 'animate-spin' : ''}`} />
              <span>{training ? t.models.training : t.models.trainNow}</span>
            </button>
          </div>
          {trainResult && <div className="text-xs font-mono text-emerald-500">{trainResult}</div>}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#131F38] border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">Parameters</div>
              <div className="text-lg font-bold font-mono tabular-nums mt-1">{active?.params_count ?? 0}</div>
            </div>
            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#131F38] border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">Vocabulary</div>
              <div className="text-lg font-bold font-mono tabular-nums mt-1">{active?.vocab_size ?? 0}</div>
            </div>
            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#131F38] border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">Final Loss</div>
              <div className="text-lg font-bold font-mono tabular-nums mt-1">{active?.last_loss ?? 0}</div>
            </div>
            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#131F38] border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">Feedback Samples</div>
              <div className="text-lg font-bold font-mono tabular-nums mt-1">{active?.approved_feedback_samples ?? 0}</div>
            </div>
          </div>
        </div>

        {/* AI Provider Layer */}
        <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0E172A] p-6 space-y-4 overflow-x-auto">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {lang === 'fa' ? 'لایه مستقل اتصال مدل‌های هوش مصنوعی (AI Provider Layer)' : 'Modular AI Provider Layer'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {lang === 'fa'
                ? 'پشتیبانی از موتور بومی Vafa AI، سرورهای محلی Ollama/vLLM یا Endpoint دلخواه با ذخیره امن کلید در سرور.'
                : 'Switch between built-in Vafa AI Engine, local Ollama/vLLM runners, or custom endpoints with server-side masked keys.'}
            </p>
          </div>
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="text-start py-2 px-3">Provider</th>
                <th className="text-start py-2 px-3">Model ID</th>
                <th className="text-start py-2 px-3">Role</th>
                <th className="text-end py-2 px-3">Tokens</th>
                <th className="text-start py-2 px-3">Key</th>
                <th className="text-end py-2 px-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {providers.map((p) => (
                <tr key={p.id} className="border-b border-slate-100 dark:border-slate-800/60">
                  <td className="py-2.5 px-3 font-medium">
                    {p.name}
                    {p.is_default === 1 && <span className="ms-2 text-emerald-500 font-mono">· Default</span>}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-slate-600 dark:text-slate-300">{p.model_id}</td>
                  <td className="py-2.5 px-3 font-mono">{p.task_role}</td>
                  <td className="py-2.5 px-3 text-end font-mono tabular-nums">{p.total_tokens.toLocaleString()}</td>
                  <td className="py-2.5 px-3 font-mono text-slate-400">{p.api_key_masked || '—'}</td>
                  <td className="py-2.5 px-3 text-end space-x-2">
                    <button
                      type="button"
                      onClick={() => handleTestProvider(p.id)}
                      className="text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      {provStatusMap[p.id] ? provStatusMap[p.id] : 'Test'}
                    </button>
                    {p.is_default !== 1 && (
                      <button
                        type="button"
                        onClick={() => handleActivateProvider(p.id)}
                        className="text-emerald-600 dark:text-emerald-400 hover:underline ms-2"
                      >
                        Set Default
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <form onSubmit={handleAddProvider} className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 pt-2">
            <input
              type="text"
              required
              value={provName}
              onChange={(e) => setProvName(e.target.value)}
              placeholder={lang === 'fa' ? 'نام ارائه‌دهنده' : 'Provider name'}
              className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#101B33]"
            />
            <input
              type="text"
              required
              value={provModelId}
              onChange={(e) => setProvModelId(e.target.value)}
              placeholder="Model ID"
              className="px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#101B33]"
            />
            <input
              type="url"
              value={provEndpoint}
              onChange={(e) => setProvEndpoint(e.target.value)}
              placeholder="Endpoint URL"
              className="px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#101B33]"
            />
            <input
              type="password"
              value={provKey}
              onChange={(e) => setProvKey(e.target.value)}
              placeholder="Optional API Key"
              className="px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#101B33]"
            />
            <div className="flex gap-2">
              <select
                value={provTask}
                onChange={(e) => setProvTask(e.target.value)}
                className="px-2 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#101B33]"
              >
                <option value="coding">coding</option>
                <option value="architecture">architecture</option>
                <option value="security">security</option>
              </select>
              <button
                type="submit"
                className="flex-1 px-3 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
              >
                {lang === 'fa' ? 'افزودن' : 'Add'}
              </button>
            </div>
          </form>
        </div>

        {/* Open-Weight Models Registry Table */}
        <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0E172A] p-6 space-y-4 overflow-x-auto">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{t.models.registryTitle}</h3>
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="text-start py-2.5 px-3">Model</th>
                <th className="text-start py-2.5 px-3">License</th>
                <th className="text-end py-2.5 px-3">VRAM</th>
                <th className="text-start py-2.5 px-3">Quantization</th>
                <th className="text-start py-2.5 px-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {modelsData?.registry.map((m) => (
                <tr key={m.id} className="border-b border-slate-100 dark:border-slate-800/60">
                  <td className="py-3 px-3 font-medium text-slate-900 dark:text-slate-100">{m.name}</td>
                  <td className="py-3 px-3 text-slate-600 dark:text-slate-300">{m.license}</td>
                  <td className="py-3 px-3 text-end font-mono tabular-nums">{m.vram_required_gb} GB</td>
                  <td className="py-3 px-3 font-mono text-slate-500 dark:text-slate-400">{m.quantization}</td>
                  <td className="py-3 px-3 font-mono text-blue-600 dark:text-blue-400">{m.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Training Runs Ledger */}
        <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0E172A] p-6 space-y-3 overflow-x-auto">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{t.models.runsTitle}</h3>
          <table className="w-full text-xs font-mono">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="text-start py-2 px-3">Run</th>
                <th className="text-end py-2 px-3">Epochs</th>
                <th className="text-end py-2 px-3">Samples</th>
                <th className="text-end py-2 px-3">Loss</th>
                <th className="text-end py-2 px-3">Duration</th>
              </tr>
            </thead>
            <tbody>
              {modelsData?.runs.map((r) => (
                <tr key={r.id} className="border-b border-slate-100 dark:border-slate-800/60">
                  <td className="py-2.5 px-3">#{r.id} · {r.model_name}</td>
                  <td className="py-2.5 px-3 text-end tabular-nums">{r.epochs}</td>
                  <td className="py-2.5 px-3 text-end tabular-nums">{r.samples_count}</td>
                  <td className="py-2.5 px-3 text-end tabular-nums text-emerald-500">{r.final_loss}</td>
                  <td className="py-2.5 px-3 text-end tabular-nums">{r.duration_ms} ms</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (mode === 'settings') {
    return (
      <div className="space-y-6">
        <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0E172A] p-6 space-y-5">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{t.settings.title}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.settings.appearance}</div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onToggleTheme('dark')}
                  className={`px-4 py-2 text-xs font-medium rounded-lg border ${
                    theme === 'dark' ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {t.settings.dark}
                </button>
                <button
                  type="button"
                  onClick={() => onToggleTheme('light')}
                  className={`px-4 py-2 text-xs font-medium rounded-lg border ${
                    theme === 'light' ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {t.settings.light}
                </button>
              </div>
            </div>
            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.settings.language}</div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onToggleLang('fa')}
                  className={`px-4 py-2 text-xs font-medium rounded-lg border ${
                    lang === 'fa' ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  فارسی (RTL)
                </button>
                <button
                  type="button"
                  onClick={() => onToggleLang('en')}
                  className={`px-4 py-2 text-xs font-medium rounded-lg border ${
                    lang === 'en' ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  English (LTR)
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0E172A] p-6 space-y-4 overflow-x-auto">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{t.settings.auditLogs}</h3>
          </div>
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="text-start py-2 px-3">Event</th>
                <th className="text-start py-2 px-3">Severity</th>
                <th className="text-start py-2 px-3">Target</th>
                <th className="text-start py-2 px-3">Detail</th>
              </tr>
            </thead>
            <tbody>
              {securityLogs.map((ev) => (
                <tr key={ev.id} className="border-b border-slate-100 dark:border-slate-800/60">
                  <td className="py-2.5 px-3 font-mono">{ev.event_type}</td>
                  <td className="py-2.5 px-3 font-mono">{ev.severity}</td>
                  <td className="py-2.5 px-3 font-mono text-slate-500 dark:text-slate-400">{ev.target}</td>
                  <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">{ev.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (mode === 'profile') {
    return (
      <div className="max-w-lg mx-auto border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0E172A] p-6 space-y-5">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-800 shrink-0">
            <img
              src="/src/assets/images/avatar_engineer_1795887859553.jpg"
              alt="Lead Software Architect"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{t.profile.title}</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">SQLite Scrypt Authentication · Local Session</p>
          </div>
        </div>

        {user ? (
          <div className="space-y-4 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2 text-sm text-emerald-500">
              <UserCheck className="w-4 h-4" />
              <span>{t.profile.signedInAs}: {user.name} ({user.email})</span>
            </div>
            <button
              type="button"
              onClick={() => onUserChange(null)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t.profile.logout}</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg">
              <button
                type="button"
                onClick={() => setAuthTab('login')}
                className={`flex-1 py-1.5 text-xs font-medium rounded-md ${
                  authTab === 'login' ? 'bg-white dark:bg-[#16233D] shadow-sm' : 'text-slate-500'
                }`}
              >
                {t.profile.login}
              </button>
              <button
                type="button"
                onClick={() => setAuthTab('register')}
                className={`flex-1 py-1.5 text-xs font-medium rounded-md ${
                  authTab === 'register' ? 'bg-white dark:bg-[#16233D] shadow-sm' : 'text-slate-500'
                }`}
              >
                {t.profile.register}
              </button>
            </div>
            {authTab === 'register' && (
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t.profile.name}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#101B33]"
              />
            )}
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t.profile.email}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#101B33]"
            />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t.profile.password}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#101B33]"
            />
            {authError && <p className="text-xs text-rose-500">{authError}</p>}
            <button
              type="submit"
              className="w-full py-2.5 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700"
            >
              {authTab === 'login' ? t.profile.login : t.profile.register}
            </button>
          </form>
        )}
      </div>
    );
  }

  // Onboarding & Architecture Docs
  return (
    <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0E172A] p-8 space-y-6">
      <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
        <div className="w-20 h-20 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-[#08101F] shrink-0">
          <img
            src="/src/assets/images/vafa_emblem_mark_1795887859441.jpg"
            alt="Vafa Code AI Emblem"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">{t.onboarding.title}</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">{t.onboarding.subtitle}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5">
          <Cpu className="w-5 h-5 text-blue-500" />
          <div className="text-sm font-semibold">Vafa-Micro Transformer + BPE</div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Pure-Python causal self-attention model trained locally on Persian & English coding instructions with zero external APIs.
          </p>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5">
          <ShieldAlert className="w-5 h-5 text-blue-500" />
          <div className="text-sm font-semibold">12-Stage Pipeline Verification</div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            AST SecurityAgent, subprocess DebuggingAgent, and isolated TestingAgent verify every generated project before export.
          </p>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5">
          <Smartphone className="w-5 h-5 text-blue-500" />
          <div className="text-sm font-semibold">Native Android Compose Source</div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Full Kotlin Jetpack Compose RTL/LTR project + Dockerfile.android + GitHub Actions CI ready for APK compilation.
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onNavigateToChat}
        className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700"
      >
        {t.onboarding.startBuilding}
      </button>
    </div>
  );
}
