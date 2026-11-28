import { useCallback, useEffect, useState } from 'react';
import {
  Archive,
  Bell,
  BookOpen,
  Code2,
  Cpu,
  Download,
  FolderKanban,
  FolderOpen,
  History,
  Home,
  Menu,
  MessageSquareCode,
  Moon,
  Package,
  Pencil,
  Plus,
  Search,
  Settings,
  Star,
  Sun,
  Terminal,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { TRANSLATIONS } from './i18n';
import type {
  AIProvider,
  AppNotification,
  ChatMessage,
  Language,
  ModelsPayload,
  NavView,
  ProjectFile,
  ProjectSummary,
  ProjectVersion,
  SearchMessageResult,
  SecurityEvent,
  ThemeMode,
  UserProfile,
} from './types';
import { ChatStudio } from './components/ChatStudio';
import { IdeWorkspace } from './components/IdeWorkspace';
import { EngineConsole } from './components/EngineConsole';

const NAV_ITEMS: Array<{ id: NavView; icon: typeof Home }> = [
  { id: 'chat', icon: MessageSquareCode },
  { id: 'home', icon: Home },
  { id: 'projects', icon: FolderKanban },
  { id: 'editor', icon: Code2 },
  { id: 'files', icon: FolderOpen },
  { id: 'terminal', icon: Terminal },
  { id: 'builds', icon: Package },
  { id: 'history', icon: History },
  { id: 'models', icon: Cpu },
  { id: 'settings', icon: Settings },
  { id: 'profile', icon: User },
  { id: 'onboarding', icon: BookOpen },
];

export default function App() {
  const [lang, setLang] = useState<Language>('fa');
  const [theme, setTheme] = useState<ThemeMode>('dark');
  const [view, setView] = useState<NavView>('chat');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [activeProject, setActiveProject] = useState<ProjectSummary | null>(null);
  const [files, setFiles] = useState<ProjectFile[]>([]);
  const [versions, setVersions] = useState<ProjectVersion[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [modelsData, setModelsData] = useState<ModelsPayload | null>(null);
  const [providers, setProviders] = useState<AIProvider[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [securityLogs, setSecurityLogs] = useState<SecurityEvent[]>([]);
  const [buildEnv, setBuildEnv] = useState<Record<string, boolean> | null>(null);
  const [projectSearch, setProjectSearch] = useState('');
  const [projectTab, setProjectTab] = useState<'active' | 'favorites' | 'archived'>('active');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [msgQuery, setMsgQuery] = useState('');
  const [msgResults, setMsgResults] = useState<SearchMessageResult[]>([]);
  const [user, setUser] = useState<UserProfile | null>(null);

  const t = TRANSLATIONS[lang];

  useEffect(() => {
    const html = document.documentElement;
    html.lang = lang;
    html.dir = lang === 'fa' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    const html = document.documentElement;
    if (theme === 'dark') html.classList.add('dark');
    else html.classList.remove('dark');
  }, [theme]);

  const loadProjectDetails = useCallback(async (projectId: string) => {
    const res = await fetch(`/api/projects/${encodeURIComponent(projectId)}`);
    if (!res.ok) return;
    const data = await res.json();
    setActiveProject(data.project);
    setFiles(data.files || []);
    setVersions(data.versions || []);
    setMessages(data.messages || []);
  }, []);

  const refreshWorkspace = useCallback(async () => {
    const [projRes, modRes, provRes, notifRes, secRes, envRes] = await Promise.all([
      fetch('/api/projects'),
      fetch('/api/models'),
      fetch('/api/providers'),
      fetch('/api/notifications'),
      fetch('/api/security/logs'),
      fetch('/api/build/environment'),
    ]);
    if (projRes.ok) {
      const pData = await projRes.json();
      const list: ProjectSummary[] = pData.projects || [];
      setProjects(list);
      if (list.length > 0 && !activeProject) {
        await loadProjectDetails(list[0].id);
      }
    }
    if (modRes.ok) setModelsData(await modRes.json());
    if (provRes.ok) {
      const pr = await provRes.json();
      setProviders(pr.providers || []);
    }
    if (notifRes.ok) {
      const nf = await notifRes.json();
      setNotifications(nf.notifications || []);
    }
    if (secRes.ok) {
      const sData = await secRes.json();
      setSecurityLogs(sData.events || []);
    }
    if (envRes.ok) {
      const eData = await envRes.json();
      setBuildEnv(eData.tools || null);
    }
  }, [activeProject, loadProjectDetails]);

  useEffect(() => {
    refreshWorkspace();
  }, [refreshWorkspace]);

  const handlePipelineComplete = async (projectId: string) => {
    const [projRes, notifRes, secRes] = await Promise.all([
      fetch('/api/projects'),
      fetch('/api/notifications'),
      fetch('/api/security/logs'),
    ]);
    if (projRes.ok) {
      const pData = await projRes.json();
      setProjects(pData.projects || []);
    }
    if (notifRes.ok) {
      const nf = await notifRes.json();
      setNotifications(nf.notifications || []);
    }
    await loadProjectDetails(projectId);
    if (secRes.ok) {
      const sData = await secRes.json();
      setSecurityLogs(sData.events || []);
    }
  };

  const handleNewProject = () => {
    setActiveProject(null);
    setFiles([]);
    setVersions([]);
    setMessages([]);
    setView('chat');
    setMobileMenuOpen(false);
  };

  const handleOpenProject = async (projectId: string, nextView: NavView = 'chat') => {
    await loadProjectDetails(projectId);
    setView(nextView);
    setMobileMenuOpen(false);
  };

  const refreshModels = async () => {
    const [modRes, provRes] = await Promise.all([fetch('/api/models'), fetch('/api/providers')]);
    if (modRes.ok) setModelsData(await modRes.json());
    if (provRes.ok) {
      const pr = await provRes.json();
      setProviders(pr.providers || []);
    }
  };

  const handleToggleFavorite = async (projectId: string) => {
    await fetch('/api/projects/favorite', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project_id: projectId }),
    });
    const res = await fetch('/api/projects');
    if (res.ok) setProjects((await res.json()).projects || []);
  };

  const handleToggleArchive = async (projectId: string, archived: boolean) => {
    await fetch('/api/projects/archive', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project_id: projectId, archived }),
    });
    const res = await fetch('/api/projects');
    if (res.ok) setProjects((await res.json()).projects || []);
  };

  const handleDeleteProject = async (projectId: string) => {
    await fetch('/api/projects/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project_id: projectId }),
    });
    if (activeProject?.id === projectId) {
      setActiveProject(null);
      setFiles([]);
      setMessages([]);
    }
    const res = await fetch('/api/projects');
    if (res.ok) setProjects((await res.json()).projects || []);
  };

  const handleRenameProject = async (e: React.FormEvent, projectId: string) => {
    e.preventDefault();
    const cleaned = renameDraft.trim();
    if (!cleaned) return;
    await fetch('/api/projects/rename', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project_id: projectId, name: cleaned }),
    });
    setRenamingId(null);
    setRenameDraft('');
    const res = await fetch('/api/projects');
    if (res.ok) setProjects((await res.json()).projects || []);
    if (activeProject?.id === projectId) {
      await loadProjectDetails(projectId);
    }
  };

  const handleSearchMessages = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(`/api/messages/search?q=${encodeURIComponent(msgQuery.trim())}`);
    if (res.ok) {
      const data = await res.json();
      setMsgResults(data.results || []);
    }
  };

  const handleMarkNotificationsRead = async () => {
    setNotifOpen((prev) => !prev);
    await fetch('/api/notifications/read', { method: 'POST' });
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
  };

  const unreadCount = notifications.filter((n) => n.is_read === 0).length;

  const filteredProjects = projects.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(projectSearch.toLowerCase()) ||
      p.domain.toLowerCase().includes(projectSearch.toLowerCase());
    if (!matchesSearch) return false;
    if (projectTab === 'favorites') return p.is_favorite === 1 && p.is_archived !== 1;
    if (projectTab === 'archived') return p.is_archived === 1;
    return p.is_archived !== 1;
  });

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#08101F] text-slate-900 dark:text-slate-100">
      {/* Desktop & Mobile Sidebar */}
      <aside
        className={`fixed inset-y-0 start-0 z-40 w-64 border-e border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1324] flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileMenuOpen
            ? 'translate-x-0'
            : lang === 'fa'
            ? 'translate-x-full lg:translate-x-0'
            : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-14 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <img
              src="/src/assets/images/vafa_emblem_mark_1795887859441.jpg"
              alt="Vafa Code AI"
              referrerPolicy="no-referrer"
              className="w-7 h-7 rounded-md object-cover border border-slate-200 dark:border-slate-700"
            />
            <span className="font-bold text-sm tracking-tight whitespace-nowrap shrink-0">{t.brand}</span>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {NAV_ITEMS.map(({ id, icon: Icon }) => {
            const active = view === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setView(id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#131F38]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{t.nav[id]}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
          <div>Vafa AI Coding Engine</div>
          <div className="mt-0.5 font-mono">{modelsData?.active_model.name || 'Vafa-Micro Transformer'}</div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-14 px-5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1324] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
              <span>{t.brand}</span>
              <span className="mx-2" aria-hidden="true">/</span>
              <span className="text-slate-900 dark:text-slate-100 font-medium">{t.nav[view]}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 relative">
            <button
              type="button"
              onClick={handleMarkNotificationsRead}
              className="relative p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -end-1 px-1 min-w-[16px] h-4 rounded-full bg-blue-600 text-white text-[10px] font-mono flex items-center justify-center tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>
            {notifOpen && (
              <div className="absolute top-11 end-0 w-80 max-w-[90vw] z-50 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0E172A] shadow-lg p-3 space-y-2">
                <div className="text-xs font-semibold px-1">{lang === 'fa' ? 'اعلان‌های سیستم' : 'Notifications'}</div>
                <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                  {notifications.map((n) => (
                    <div key={n.id} className="py-2 px-1 text-xs">
                      <div className="font-medium text-slate-900 dark:text-slate-100">{n.title}</div>
                      <div className="text-slate-500 dark:text-slate-400 mt-0.5">{n.body}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={() => setLang(lang === 'fa' ? 'en' : 'fa')}
              className="px-2.5 py-1.5 text-xs font-mono font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              {lang === 'fa' ? 'EN' : 'FA'}
            </button>
            <button
              type="button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={handleNewProject}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.newProject}</span>
            </button>
          </div>
        </header>

        {/* Active Viewport */}
        <main className="flex-1 p-5 lg:p-6 overflow-y-auto">
          {view === 'chat' && (
            <ChatStudio
              lang={lang}
              activeProject={activeProject}
              files={files}
              messages={messages}
              onPipelineComplete={handlePipelineComplete}
              onResetToNewProject={handleNewProject}
              onOpenInEditor={() => setView('editor')}
            />
          )}

          {view === 'home' && (
            <div className="space-y-6">
              <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0E172A] p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">{t.home.headline}</h1>
                  <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl">{t.home.subhead}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setView('chat')}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
                >
                  {t.home.openStudio}
                </button>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0E172A] p-4">
                  <div className="text-xs text-slate-500 dark:text-slate-400">{t.home.projectsCount}</div>
                  <div className="text-2xl font-bold font-mono tabular-nums mt-1">{projects.length}</div>
                </div>
                <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0E172A] p-4">
                  <div className="text-xs text-slate-500 dark:text-slate-400">{t.home.activeModel}</div>
                  <div className="text-sm font-semibold font-mono mt-2 truncate">
                    {modelsData?.active_model.name || 'Vafa-Micro v1'}
                  </div>
                </div>
                <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0E172A] p-4">
                  <div className="text-xs text-slate-500 dark:text-slate-400">{t.home.vocabSize}</div>
                  <div className="text-2xl font-bold font-mono tabular-nums mt-1">
                    {modelsData?.active_model.vocab_size ?? 0}
                  </div>
                </div>
                <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0E172A] p-4">
                  <div className="text-xs text-slate-500 dark:text-slate-400">{t.home.securityEvents}</div>
                  <div className="text-2xl font-bold font-mono tabular-nums mt-1">{securityLogs.length}</div>
                </div>
              </div>

              <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0E172A] p-5 space-y-3">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{t.home.recentProjects}</h2>
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {projects.slice(0, 6).map((p) => (
                    <div key={p.id} className="py-3 flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <div className="text-sm font-semibold">{p.name}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {p.domain} · {p.primary_language} · {p.file_count ?? 0} files
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleOpenProject(p.id, 'chat')}
                        className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                      >
                        {t.projects.open}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {view === 'projects' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <h1 className="text-base font-semibold">{t.projects.title}</h1>
                  <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg">
                    {(['active', 'favorites', 'archived'] as const).map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setProjectTab(tab)}
                        className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                          projectTab === tab
                            ? 'bg-white dark:bg-[#16233D] text-slate-900 dark:text-white shadow-sm'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {tab === 'active'
                          ? lang === 'fa'
                            ? 'فعال'
                            : 'Active'
                          : tab === 'favorites'
                          ? lang === 'fa'
                            ? 'موردعلاقه'
                            : 'Favorites'
                          : lang === 'fa'
                          ? 'آرشیو'
                          : 'Archived'}
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="search"
                  value={projectSearch}
                  onChange={(e) => setProjectSearch(e.target.value)}
                  placeholder={t.projects.searchPlaceholder}
                  className="w-72 max-w-full px-3.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0E172A]"
                />
              </div>

              {filteredProjects.length === 0 ? (
                <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center text-sm text-slate-500">
                  {t.projects.empty}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {filteredProjects.map((p) => (
                    <div
                      key={p.id}
                      className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0E172A] p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          {renamingId === p.id ? (
                            <form onSubmit={(e) => handleRenameProject(e, p.id)} className="flex items-center gap-1.5 flex-1">
                              <input
                                type="text"
                                value={renameDraft}
                                onChange={(e) => setRenameDraft(e.target.value)}
                                className="flex-1 px-2 py-1 text-xs rounded border border-blue-500 bg-slate-50 dark:bg-[#101B33]"
                                autoFocus
                              />
                              <button
                                type="submit"
                                className="px-2 py-1 text-xs rounded bg-blue-600 text-white"
                              >
                                {lang === 'fa' ? 'ثبت' : 'Save'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setRenamingId(null)}
                                className="px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700"
                              >
                                ×
                              </button>
                            </form>
                          ) : (
                            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">{p.name}</div>
                          )}
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setRenamingId(p.id);
                                setRenameDraft(p.name);
                              }}
                              title="Rename"
                              className="p-1 text-slate-400 hover:text-blue-500"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleFavorite(p.id)}
                              title="Favorite"
                              className="p-1 text-slate-400 hover:text-amber-500"
                            >
                              <Star className={`w-4 h-4 ${p.is_favorite === 1 ? 'fill-amber-500 text-amber-500' : ''}`} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleArchive(p.id, p.is_archived !== 1)}
                              title="Archive"
                              className="p-1 text-slate-400 hover:text-blue-500"
                            >
                              <Archive className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProject(p.id)}
                              title="Delete"
                              className="p-1 text-slate-400 hover:text-rose-500"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {p.domain} · {p.primary_language} · {p.security_report?.score || 'Clean'}
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 pt-1">{p.description}</p>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                        <button
                          type="button"
                          onClick={() => handleOpenProject(p.id, 'chat')}
                          className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
                        >
                          {t.projects.open}
                        </button>
                        <a
                          href={`/api/build/zip/${encodeURIComponent(p.id)}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>{t.projects.downloadZip}</span>
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Conversation History Search */}
              <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0E172A] p-5 space-y-4">
                <div className="text-sm font-semibold">
                  {lang === 'fa' ? 'جستجو در تاریخچه مکالمات پروژه‌ها' : 'Search Conversation History'}
                </div>
                <form onSubmit={handleSearchMessages} className="flex items-center gap-2">
                  <input
                    type="search"
                    value={msgQuery}
                    onChange={(e) => setMsgQuery(e.target.value)}
                    placeholder={lang === 'fa' ? 'عبارت مورد نظر در دستورات و پاسخ‌ها...' : 'Search prompts and assistant replies...'}
                    className="flex-1 px-3.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#101B33]"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
                  >
                    <Search className="w-3.5 h-3.5" />
                    <span>{lang === 'fa' ? 'جستجو' : 'Search'}</span>
                  </button>
                </form>
                {msgResults.length > 0 && (
                  <div className="divide-y divide-slate-200 dark:divide-slate-800">
                    {msgResults.map((m) => (
                      <div key={m.id} className="py-2.5 flex items-center justify-between gap-4 text-xs">
                        <div className="min-w-0">
                          <span className="font-mono text-blue-600 dark:text-blue-400">{m.project_name || m.project_id}</span>
                          <span className="mx-2" aria-hidden="true">·</span>
                          <span className="text-slate-700 dark:text-slate-300">{m.content}</span>
                        </div>
                        {m.project_id && (
                          <button
                            type="button"
                            onClick={() => handleOpenProject(m.project_id, 'chat')}
                            className="text-blue-600 dark:text-blue-400 hover:underline shrink-0"
                          >
                            {t.projects.open}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {(view === 'editor' || view === 'files' || view === 'terminal' || view === 'history') && (
            <IdeWorkspace
              mode={view}
              lang={lang}
              activeProject={activeProject}
              files={files}
              versions={versions}
              onRefreshProject={loadProjectDetails}
            />
          )}

          {(view === 'builds' ||
            view === 'models' ||
            view === 'settings' ||
            view === 'profile' ||
            view === 'onboarding') && (
            <EngineConsole
              mode={view}
              lang={lang}
              theme={theme}
              onToggleTheme={setTheme}
              onToggleLang={setLang}
              activeProject={activeProject}
              files={files}
              modelsData={modelsData}
              providers={providers}
              securityLogs={securityLogs}
              buildEnv={buildEnv}
              user={user}
              onUserChange={setUser}
              onRefreshModels={refreshModels}
              onNavigateToChat={() => setView('chat')}
            />
          )}
        </main>
      </div>
    </div>
  );
}
