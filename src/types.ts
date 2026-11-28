export type Language = 'fa' | 'en';
export type ThemeMode = 'dark' | 'light';

export type NavView =
  | 'chat'
  | 'home'
  | 'projects'
  | 'editor'
  | 'files'
  | 'terminal'
  | 'builds'
  | 'history'
  | 'models'
  | 'settings'
  | 'profile'
  | 'onboarding';

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  role: string;
  preferred_lang: string;
}

export interface ProjectFile {
  path: string;
  language: string;
  content: string;
  sha256?: string;
  updated_at?: number;
}

export interface ProjectVersion {
  id: number;
  version_tag: string;
  summary: string;
  created_at: number;
}

export interface AgentTraceStep {
  agent: string;
  status: string;
  detail: string;
}

export interface ChatMessage {
  id?: number;
  role: 'user' | 'assistant';
  content: string;
  agent_trace_json?: string;
  trace?: AgentTraceStep[];
  created_at?: number;
}

export interface ProjectSummary {
  id: string;
  name: string;
  description: string;
  domain: string;
  primary_language: string;
  stack: string[];
  status: string;
  is_favorite?: number;
  is_archived?: number;
  file_count?: number;
  test_report?: { passed?: number; failed?: number; summary?: string; logs?: string[] };
  security_report?: { checked_files?: number; issues?: number; score?: string; findings?: Array<{ file: string; severity: string; message: string }> };
  created_at: number;
  updated_at: number;
}

export interface AIProvider {
  id: string;
  name: string;
  provider_type: string;
  model_id: string;
  endpoint: string;
  task_role: string;
  is_default: number;
  is_enabled: number;
  api_key_masked: string;
  total_tokens: number;
  updated_at: number;
}

export interface AppNotification {
  id: number;
  title: string;
  body: string;
  level: string;
  is_read: number;
  created_at: number;
}

export interface DiffItem {
  path: string;
  diff: string;
}

export interface SearchMessageResult {
  id: number;
  project_id: string;
  project_name: string;
  role: string;
  content: string;
  created_at: number;
}

export interface ModelRegistryEntry {
  id: string;
  name: string;
  license: string;
  parameters: string;
  vram_required_gb: number;
  ram_required_gb: number;
  quantization: string;
  coding_quality: string;
  status: string;
  notes: string;
}

export interface ModelRun {
  id: number;
  model_name: string;
  epochs: number;
  samples_count: number;
  final_loss: number;
  vocab_size: number;
  params_count: number;
  duration_ms: number;
  created_at: number;
}

export interface ModelsPayload {
  active_model: {
    name: string;
    vocab_size: number;
    params_count: number;
    trained_epochs: number;
    last_loss: number;
    training_samples: number;
    approved_feedback_samples: number;
  };
  registry: ModelRegistryEntry[];
  runs: ModelRun[];
  rag_documents: Array<{ id: string; title: string; domain: string; language: string; tags: string }>;
}

export interface SecurityEvent {
  id: number;
  event_type: string;
  severity: string;
  target: string;
  detail: string;
  created_at: number;
}
