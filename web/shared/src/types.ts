export type Role =
  | 'platform-admin'
  | 'tenant-admin'
  | 'content-admin'
  | 'teacher'
  | 'student'
  | 'auditor';

export interface Tenant {
  id: string;
  name: string;
  plan: string;
  status: string;
  created_at: string;
}

export interface User {
  id: string;
  tenant_id: string;
  username: string;
  display_name: string;
  email: string;
  roles: string[];
  status: string;
  sync_state?: string;
  org_id?: string;
  last_login_at: string;
}

export interface KbDocument {
  id: string;
  tenant_id: string;
  title: string;
  mime: string;
  size: number;
  status: string;
  version: number;
  chunk_count: number;
  owner: string;
  tags: string[];
  object_key?: string;
  uploaded_at?: string;
  error_code?: string;
  created_at: string;
  updated_at: string;
}

export interface DocumentVersion {
  document_id: string;
  version: number;
  size: number;
  sha256: string;
  object_key: string;
  status: string;
  created_at: string;
}

export interface DownloadTicket {
  url: string;
  expires_at: string;
  title: string;
  mime: string;
}

export interface UploadTicket {
  document_id: string;
  version: number;
  object_key: string;
  url: string;
  method: string;
  expires_at: string;
}

export interface MultipartSession {
  document_id: string;
  version: number;
  object_key: string;
  upload_id: string;
  part_size: number;
  expires_at: string;
}

export interface MultipartPartUrl {
  part_number: number;
  url: string;
  method: string;
  expires_at: string;
}

export interface UploadedPart {
  part_number: number;
  etag: string;
}

export interface Chunk {
  id: string;
  document_id: string;
  seq: number;
  page: number;
  text: string;
  tokens: number;
  score?: number;
}

export interface Stage {
  name: string;
  status: string;
  started_at: string;
  finished_at?: string;
  detail?: string;
}

export interface Citation {
  chunk_id: string;
  document_id: string;
  document_title: string;
  page: number;
  seq: number;
  text: string;
  score: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | string;
  content: string;
  citations?: Citation[];
  feedback?: string;
  feedback_detail?: string;
  created_at: string;
}

export interface ChatSession {
  id: string;
  tenant_id: string;
  user_id: string;
  title: string;
  messages: ChatMessage[];
  created_at: string;
  updated_at: string;
}

export interface ModelConfig {
  id: string;
  provider: string;
  protocol: string;
  base_url: string;
  credential_ref: string;
  models: string[];
  slots: string[];
  capabilities: string[];
  egress: 'local' | 'cloud' | string;
  enabled: boolean;
  max_concurrency: number;
}

export type ModelTier = 'fast' | 'standard' | 'deep' | 'vision';

export interface ModelSlotConfig {
  name: string;
  providers: string[];
  tier: ModelTier | string;
  context_tokens: number;
  max_output_tokens: number;
  thinking: 'off' | 'auto' | 'on' | string;
  level: 'low' | 'medium' | 'high' | 'max' | string;
  temperature?: number | null;
}

export interface ModelSlotPolicy {
  slots: Record<string, ModelSlotConfig>;
  cloud_optin: Record<string, boolean>;
  allowlist: string[];
}

export interface AuditEvent {
  id: string;
  tenant_id: string;
  actor: string;
  action: string;
  resource_type: string;
  resource_id: string;
  ip: string;
  user_agent: string;
  detail: string;
  created_at: string;
}

export interface IngestTask {
  id: string;
  tenant_id: string;
  document_id: string;
  status: string;
  stage: string;
  attempts: number;
  error_code?: string;
  created_at: string;
  updated_at: string;
}

export interface TaskDetail {
  task: IngestTask;
  document?: DocumentStatus;
  history: AuditEvent[];
}

export interface AuditExportRequest {
  id: string;
  tenant_id: string;
  requested_by: string;
  action: string;
  status: string;
  approved_by?: string;
  object_key?: string;
  watermark?: string;
  created_at: string;
  decided_at?: string | null;
}

export interface Quota {
  tenant_id: string;
  qps: number;
  qpm: number;
  storage_bytes: number;
  storage_used: number;
  doc_count: number;
  doc_limit: number;
  token_month: number;
  token_month_used: number;
}

export interface SearchHit {
  chunk_id: string;
  document_id: string;
  document_title: string;
  page: number;
  seq: number;
  text: string;
  score: number;
  vector_score?: number;
  bm25_score?: number;
}

export interface UsagePoint {
  date: string;
  queries: number;
  tokens: number;
}

export interface Stats {
  tenant_id: string;
  documents: number;
  chunks: number;
  storage_bytes: number;
  tasks_running: number;
  tasks_failed: number;
  token_month: number;
  recent_documents: KbDocument[];
  failed_tasks: IngestTask[];
  usage: UsagePoint[];
}

export interface MeResponse {
  user: User;
  tenant: Tenant;
  tenants: Tenant[];
  permissions: string[];
}

export interface ListResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}

export interface RuntimeConfig {
  oidc_issuer: string;
  oidc_client_id: string;
  oidc_scope: string;
  mock: boolean;
  version: string;
}

export interface ApiError {
  code: string;
  message: string;
  request_id?: string;
  retryable?: boolean;
}

export interface DocumentDetail {
  document: KbDocument;
  chunks: Chunk[];
  stages: Stage[];
}

export interface DocumentStatus {
  id: string;
  status: string;
  error_code?: string;
  updated_at: string;
  stages: Stage[];
}

export interface SearchResponse {
  query: string;
  total: number;
  took_ms: number;
  hits: SearchHit[];
}

export interface ChatStreamEvent {
  event: string;
  data: unknown;
}

export interface DocumentListParams {
  page?: number;
  page_size?: number;
  status?: string;
  q?: string;
  mime?: string;
  tenant_id?: string;
}

export interface CreateDocumentInput {
  title: string;
  mime?: string;
  size?: number;
  tags?: string[];
}

export interface FacetItem {
  key: string;
  label: string;
  count: number;
}

export interface DocumentFacets {
  total: number;
  mime: FacetItem[];
  tags: FacetItem[];
}

export interface SearchInput {
  query: string;
  top_k?: number;
  filters?: Record<string, unknown>;
  tenant_id?: string;
}

export interface ChatInput {
  session_id?: string;
  message: string;
  top_k?: number;
  tenant_id?: string;
  filters?: Record<string, unknown>;
  style?: 'balanced' | 'concise' | 'detailed' | 'teaching';
  thinking?: 'off' | 'auto' | 'on';
  temperature?: number;
  top_p?: number;
  max_tokens?: number;
  regenerate?: boolean;
  history_limit?: number;
}

export interface SkillInputField {
  key: string;
  label: string;
  type: string;
  placeholder?: string;
  required: boolean;
  options?: string[];
  max_length?: number;
  default?: string;
  help?: string;
}

export interface TeachingSkill {
  id: string;
  fr: string;
  name: string;
  category: string;
  summary: string;
  version: string;
  mode: string;
  inputs: SkillInputField[];
  outputs: string[];
  artifact_kind: string;
  artifact_name: string;
  mime: string;
  runnable: boolean;
  roles?: string[];
  enabled: boolean;
  engine?: string;
  tier?: string;
  needs_model?: boolean;
  client_render?: boolean;
  artifact_formats?: string[];
  context_tokens?: number;
  max_output_tokens?: number;
  default_thinking?: string;
}

export interface ModelPolicy {
  tier: string;
  context_tokens: number;
  max_output_tokens: number;
  thinking: string;
  json: boolean;
}

export interface ArtifactContract {
  run_id: string;
  formats: string[];
  max_bytes: number;
  upload_path: string;
  complete_path: string;
  sha256_required: boolean;
  role: string;
}

export interface DeckTemplate {
  id: string;
  name: string;
  description?: string;
  source: string;
  license: string;
  builtin: boolean;
  size_bytes: number;
  sha256?: string;
  created_at?: string;
  theme?: Record<string, string>;
}

export interface DeckTemplateListResponse {
  templates: DeckTemplate[];
  total: number;
}

export interface UploadedSkillArtifact {
  artifact_id: string;
  run_id: string;
  filename: string;
  mime: string;
  size_bytes: number;
  sha256: string;
  role: string;
  storage: string;
}

export interface SkillRun {
  id: string;
  tenant_id: string;
  skill_id: string;
  actor: string;
  status: string;
  input: Record<string, unknown>;
  output?: string;
  artifact_id?: string;
  error_code?: string;
  tokens: number;
  client_engine?: string;
  artifact_status?: string;
  model_policy?: ModelPolicy;
  artifact_contract?: ArtifactContract;
  /** Works (ADR-1025): versions are immutable runs grouped by a thread. */
  spec?: unknown;
  thread_id?: string;
  parent_run_id?: string;
  version_no?: number;
  revision_mode?: string;
  instruction?: string;
  content_kind?: string;
  created_at: string;
  completed_at?: string;
}

export interface SkillWork {
  id: string;
  skill_id: string;
  title: string;
  current_run_id: string;
  version_seq: number;
  latest_run_id?: string;
  latest_status?: string;
  filename?: string;
  mime?: string;
  size_bytes?: number;
  created_at: string;
  updated_at: string;
}

export interface SkillWorkVersion {
  run_id: string;
  version_no: number;
  parent_run_id?: string;
  revision_mode: string;
  instruction?: string;
  status: string;
  artifact_status?: string;
  artifact_id?: string;
  filename?: string;
  mime?: string;
  size_bytes?: number;
  sha256?: string;
  output_excerpt?: string;
  error_code?: string;
  created_at: string;
  completed_at?: string;
}

export interface SkillWorkMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  kind: string;
  content: string;
  run_id?: string;
  created_at: string;
}

export interface SkillWorkDetail {
  work: SkillWork;
  versions: SkillWorkVersion[];
  messages: SkillWorkMessage[];
  skill_name: string;
  revision_mode: 'rerun_only' | 'followup' | 'markdown_edit' | 'spec_edit' | 'deck_edit';
  content_kind?: string;
  current_run?: SkillRun;
}

export interface SkillListResponse {
  skills: TeachingSkill[];
  total: number;
  tenant_id: string;
}

export interface DocumentComment {
  id: string;
  document_id: string;
  chunk_id?: string;
  parent_id?: string;
  author: string;
  body: string;
  status: string;
  created_at: string;
  resolved_at?: string;
  resolved_by?: string;
}

export interface ACLRule {
  id: string;
  document_id: string;
  subject_type: string;
  subject: string;
  permission: string;
  created_at: string;
  created_by: string;
}

export interface ShareLink {
  id: string;
  document_id: string;
  token_prefix: string;
  expires_at: string;
  max_uses: number;
  used: number;
  revoked_at?: string;
  created_at: string;
  created_by: string;
}

export interface DiffLine {
  type: 'same' | 'add' | 'del';
  text: string;
}

export interface DocumentDiff {
  document_id: string;
  from: number;
  to: number;
  from_sha256: string;
  to_sha256: string;
  added: number;
  removed: number;
  lines: DiffLine[];
}

export interface APIKey {
  id: string;
  name: string;
  key_prefix: string;
  scopes: string[];
  last_used_at?: string;
  revoked_at?: string;
  created_at: string;
  created_by: string;
}

export interface WebhookSubscription {
  id: string;
  url: string;
  secret_ref: string;
  events: string[];
  active: boolean;
  created_at: string;
  created_by: string;
}

export interface WebhookDeliveryRecord {
  id: string;
  subscription_id: string;
  event: string;
  status: string;
  attempts: number;
  next_attempt_at: string;
  last_error: string;
  created_at: string;
  updated_at: string;
}

export interface SearchWeights {
  vector_weight: number;
  bm25_weight: number;
  rerank_weight: number;
  min_score: number;
}
