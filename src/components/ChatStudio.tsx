import { useMemo, useRef, useState } from 'react';
import {
  BookmarkCheck,
  Code2,
  Eye,
  Mic,
  Paperclip,
  Play,
  Send,
  ShieldCheck,
  TerminalSquare,
} from 'lucide-react';
import type { AgentTraceStep, ChatMessage, Language, ProjectFile, ProjectSummary } from '../types';
import { TRANSLATIONS } from '../i18n';
import { CodeBlock } from './CodeBlock';

interface ChatStudioProps {
  lang: Language;
  activeProject: ProjectSummary | null;
  files: ProjectFile[];
  messages: ChatMessage[];
  onPipelineComplete: (projectId: string) => Promise<void>;
  onResetToNewProject: () => void;
  onOpenInEditor: () => void;
}

export function ChatStudio({
  lang,
  activeProject,
  files,
  messages,
  onPipelineComplete,
  onResetToNewProject,
  onOpenInEditor,
}: ChatStudioProps) {
  const t = TRANSLATIONS[lang].chat;
  const [prompt, setPrompt] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [liveTrace, setLiveTrace] = useState<AgentTraceStep[]>([]);
  const [rightTab, setRightTab] = useState<'preview' | 'code'>('preview');
  const [selectedFileIdx, setSelectedFileIdx] = useState(0);
  const [attachmentNote, setAttachmentNote] = useState<string>('');
  const [voiceNotice, setVoiceNotice] = useState<string>('');
  const [feedbackDone, setFeedbackDone] = useState<Record<number, boolean>>({});
  const [editActiveMode, setEditActiveMode] = useState(true);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const previewHtml = useMemo(() => {
    const htmlFile = files.find((f) => f.path.endsWith('index.html'));
    if (!htmlFile) return '';
    let doc = htmlFile.content;
    const cssFile = files.find((f) => f.path.endsWith('.css'));
    const jsFile = files.find((f) => f.path.endsWith('app.js') || f.path.endsWith('game.js'));

    if (cssFile) {
      doc = doc.replace(
        /<link[^>]*href=["']styles\.css["'][^>]*\/?>/i,
        `<style>${cssFile.content}</style>`,
      );
    }
    if (jsFile) {
      doc = doc.replace(
        /<script[^>]*src=["'](app|game)\.js["'][^>]*><\/script>/i,
        `<script>${jsFile.content}</script>`,
      );
    }
    return doc;
  }, [files]);

  const handleAttach = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type.startsWith('image/')) {
      const imgUrl = URL.createObjectURL(file);
      const dims = await new Promise<string>((resolve) => {
        const img = new Image();
        img.onload = () => {
          resolve(`${img.naturalWidth}x${img.naturalHeight}`);
          URL.revokeObjectURL(imgUrl);
        };
        img.onerror = () => resolve('unknown');
        img.src = imgUrl;
      });
      setAttachmentNote(`[UI Design Reference: ${file.name}, ${dims}, ${Math.round(file.size / 1024)} KB — convert visual layout into responsive UI components]`);
    } else if (file.name.toLowerCase().endsWith('.pdf')) {
      setAttachmentNote(`[Specification Document PDF: ${file.name}, ${Math.round(file.size / 1024)} KB — extract architecture & feature requirements]`);
    } else {
      const text = await file.text();
      setAttachmentNote(`[Attached file ${file.name}]:\n${text.slice(0, 1200)}`);
    }
    e.target.value = '';
  };

  const handleVoice = () => {
    setVoiceNotice('');
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceNotice(t.voiceUnsupported);
      return;
    }
    try {
      const rec = new SpeechRec() as {
        lang: string;
        interimResults: boolean;
        onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        start: () => void;
      };
      rec.lang = lang === 'fa' ? 'fa-IR' : 'en-US';
      rec.interimResults = false;
      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript || '';
        if (transcript) setPrompt((prev) => (prev ? `${prev} ${transcript}` : transcript));
      };
      rec.start();
    } catch {
      setVoiceNotice(t.voiceUnsupported);
    }
  };

  const handleRun = async (customPrompt?: string) => {
    const baseText = (customPrompt ?? prompt).trim();
    if (!baseText || isStreaming) return;
    const fullPrompt = attachmentNote ? `${baseText}\n\n${attachmentNote}` : baseText;
    if (!customPrompt) setPrompt('');
    setAttachmentNote('');
    setIsStreaming(true);
    setLiveTrace([]);

    try {
      const res = await fetch('/api/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: fullPrompt,
          project_id: editActiveMode && activeProject ? activeProject.id : null,
        }),
      });
      if (!res.body) throw new Error('No SSE stream body');
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() || '';
        for (const rawEvent of events) {
          const lines = rawEvent.split('\n');
          const eventName = lines.find((l) => l.startsWith('event:'))?.slice(6).trim();
          const dataLine = lines.find((l) => l.startsWith('data:'))?.slice(5).trim();
          if (!dataLine) continue;
          const parsed = JSON.parse(dataLine);
          if (eventName === 'agent') {
            setLiveTrace((prev) => [...prev, parsed]);
          } else if (eventName === 'complete' && parsed.project_id) {
            await onPipelineComplete(parsed.project_id);
          }
        }
      }
    } finally {
      setIsStreaming(false);
    }
  };

  const handleSaveFeedback = async (msgIndex: number, promptText: string) => {
    if (!activeProject) return;
    await fetch('/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: promptText,
        domain: activeProject.domain,
        stack: activeProject.primary_language,
        rating: 5,
        correction_note: `Verified output for ${activeProject.name}`,
      }),
    });
    setFeedbackDone((prev) => ({ ...prev, [msgIndex]: true }));
  };

  const currentFile = files[selectedFileIdx] || files[0];

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 h-full min-h-[calc(100vh-8.5rem)]">
      {/* Left Conversation & Agent Stream Column */}
      <div className="xl:col-span-6 flex flex-col border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0E172A] overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h1 className="text-base font-semibold text-slate-900 dark:text-slate-100">{t.title}</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {activeProject ? `${activeProject.name} · ${activeProject.primary_language}` : t.newMode}
            </p>
          </div>
          {activeProject && (
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg">
              <button
                type="button"
                onClick={() => setEditActiveMode(true)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  editActiveMode
                    ? 'bg-white dark:bg-[#16233D] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {t.editingActive}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditActiveMode(false);
                  onResetToNewProject();
                }}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  !editActiveMode
                    ? 'bg-white dark:bg-[#16233D] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {t.newMode}
              </button>
            </div>
          )}
        </div>

        {/* Messages Feed */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {messages.length === 0 && (
            <div className="space-y-4">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{t.quickPromptsTitle}</p>
              <div className="grid grid-cols-1 gap-2.5">
                {t.quickPrompts.map((qp, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleRun(qp)}
                    className="text-start px-4 py-3 text-sm rounded-lg border border-slate-200 dark:border-slate-800 hover:border-blue-500/60 hover:bg-slate-50 dark:hover:bg-[#131F38] text-slate-800 dark:text-slate-200 transition-colors"
                  >
                    {qp}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg, idx) => {
            const parsedTrace: AgentTraceStep[] = msg.trace
              ? msg.trace
              : msg.agent_trace_json
              ? JSON.parse(msg.agent_trace_json || '[]')
              : [];
            const prevUserMsg = idx > 0 ? messages[idx - 1]?.content : '';
            return (
              <div key={idx} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                <div
                  className={`max-w-[92%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 dark:bg-[#131F38] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <p>{msg.content}</p>
                  {parsedTrace.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-700/70 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                      {parsedTrace.map((step, sIdx) => (
                        <div key={sIdx} className="flex items-start gap-2">
                          <span className="font-mono font-semibold text-blue-600 dark:text-blue-400 shrink-0">
                            {step.agent}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{step.detail}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                {msg.role === 'assistant' && prevUserMsg && (
                  <button
                    type="button"
                    onClick={() => handleSaveFeedback(idx, prevUserMsg)}
                    disabled={!!feedbackDone[idx]}
                    className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                  >
                    <BookmarkCheck className="w-3.5 h-3.5" />
                    <span>{feedbackDone[idx] ? t.feedbackSent : t.feedbackLabel}</span>
                  </button>
                )}
              </div>
            );
          })}

          {isStreaming && (
            <div className="border border-blue-500/30 bg-blue-50/50 dark:bg-blue-950/20 rounded-xl p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-semibold text-blue-700 dark:text-blue-300">
                <span>{t.running}</span>
                <span className="font-mono tabular-nums">{Math.min(liveTrace.length, 12)} / 12</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-blue-600 transition-all duration-200"
                  style={{ width: `${Math.min(100, Math.round((liveTrace.length / 12) * 100))}%` }}
                />
              </div>
              {liveTrace.map((ev, i) => (
                <div key={i} className="text-xs text-slate-700 dark:text-slate-300 flex items-center gap-2 font-mono">
                  <span className="text-blue-600 dark:text-blue-400">{ev.agent}</span>
                  <span aria-hidden="true">·</span>
                  <span>{ev.detail}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Prompt Input Area */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#0B1324]">
          {attachmentNote && (
            <div className="mb-2 flex items-center justify-between text-xs text-blue-600 dark:text-blue-400 px-2">
              <span className="truncate">{attachmentNote.split('\n')[0]}</span>
              <button type="button" onClick={() => setAttachmentNote('')} className="underline shrink-0">
                ×
              </button>
            </div>
          )}
          {voiceNotice && <p className="mb-2 text-xs text-amber-600 dark:text-amber-400">{voiceNotice}</p>}
          <div className="flex flex-col gap-2.5">
            <textarea
              rows={2}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleRun();
                }
              }}
              placeholder={t.placeholder}
              className="w-full resize-none rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#101B33] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <input ref={fileInputRef} type="file" className="hidden" onChange={handleAttach} />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title={t.attachFile}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  <Paperclip className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{t.attachFile}</span>
                </button>
                <button
                  type="button"
                  onClick={handleVoice}
                  title={t.voiceInput}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{t.voiceInput}</span>
                </button>
              </div>
              <button
                type="button"
                disabled={isStreaming || !prompt.trim()}
                onClick={() => handleRun()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isStreaming ? t.running : t.send}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Right Live Preview & Generated Files Workbench */}
      <div className="xl:col-span-6 flex flex-col border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0E172A] overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-5 py-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg">
            <button
              type="button"
              onClick={() => setRightTab('preview')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                rightTab === 'preview'
                  ? 'bg-white dark:bg-[#16233D] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{t.preview}</span>
            </button>
            <button
              type="button"
              onClick={() => setRightTab('code')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                rightTab === 'code'
                  ? 'bg-white dark:bg-[#16233D] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>{t.code} ({files.length})</span>
            </button>
          </div>
          {activeProject && (
            <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                {activeProject.security_report?.score || 'Clean'}
              </span>
              <button
                type="button"
                onClick={onOpenInEditor}
                className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
              >
                <TerminalSquare className="w-3.5 h-3.5" />
                <span>IDE</span>
              </button>
            </div>
          )}
        </div>

        <div className="flex-1 overflow-auto p-4">
          {rightTab === 'preview' ? (
            previewHtml ? (
              <iframe
                title="Live Project Preview"
                sandbox="allow-scripts allow-forms"
                srcDoc={previewHtml}
                className="w-full h-full min-h-[520px] rounded-lg border border-slate-200 dark:border-slate-800 bg-white"
              />
            ) : (
              <div className="h-full min-h-[400px] flex flex-col items-center justify-center text-center p-6 text-slate-500 dark:text-slate-400 space-y-2">
                <Play className="w-8 h-8 text-slate-400" />
                <p className="text-sm">
                  {files.length > 0
                    ? `${activeProject?.primary_language || 'Backend/Mobile'} project generated (${files.length} files). Switch to Generated Files or IDE to inspect.`
                    : t.placeholder}
                </p>
              </div>
            )
          ) : (
            <div className="space-y-4">
              {files.length > 0 && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {files.map((f, idx) => (
                    <button
                      key={f.path}
                      type="button"
                      onClick={() => setSelectedFileIdx(idx)}
                      className={`px-3 py-1.5 text-xs font-mono rounded-md border whitespace-nowrap shrink-0 transition-colors ${
                        selectedFileIdx === idx
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {f.path}
                    </button>
                  ))}
                </div>
              )}
              {currentFile && (
                <CodeBlock
                  code={currentFile.content}
                  language={currentFile.language}
                  filename={currentFile.path}
                  copyLabel={t.copy}
                  copiedLabel={t.copied}
                />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
