import type {
  ApiError,
  AuditEvent,
  AuditExportRequest,
  ChatInput,
  ChatSession,
  DocumentComment,
  DocumentDiff,
  ACLRule,
  ShareLink,
  APIKey,
  WebhookSubscription,
  WebhookDeliveryRecord,
  SearchWeights,
  ChatStreamEvent,
  Chunk,
  CreateDocumentInput,
  DocumentDetail,
  DocumentVersion,
  DownloadTicket,
  DocumentListParams,
  DocumentFacets,
  DocumentStatus,
  IngestTask,
  TaskDetail,
  UploadTicket,
  UploadedPart,
  MultipartSession,
  MultipartPartUrl,
  KbDocument,
  ListResponse,
  MeResponse,
  ModelConfig,
  ModelSlotConfig,
  ModelSlotPolicy,
  Quota,
  SearchInput,
  SearchResponse,
  SkillListResponse,
  SkillRun,
  SkillWork,
  SkillWorkDetail,
  SkillWorkMessage,
  SkillWorkVersion,
  UploadedSkillArtifact,
  DeckTemplate,
  DeckTemplateListResponse,
  Stats,
  Tenant,
  User,
} from '../types';

export class ApiRequestError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly requestId?: string,
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

type TokenGetter = () => string | undefined;

function buildQuery(params: object | undefined): string {
  if (!params) return '';
  const q = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    q.set(key, String(value));
  }
  const s = q.toString();
  return s ? `?${s}` : '';
}

export class ApiClient {
  private readonly baseURL: string;
  private readonly getToken: TokenGetter;

  constructor(baseURL: string, getToken: TokenGetter) {
    this.baseURL = baseURL.replace(/\/$/, '');
    this.getToken = getToken;
  }

  private headers(json = false, accept = 'application/json'): Headers {
    const headers = new Headers();
    headers.set('Accept', accept);
    if (json) headers.set('Content-Type', 'application/json');
    const token = this.getToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);
    return headers;
  }

  private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const response = await fetch(`${this.baseURL}${path}`, {
      ...init,
      headers: this.headers(Boolean(init.body)),
    });
    if (!response.ok) throw await this.errorFrom(response);
    if (response.status === 204) return undefined as T;
    return (await response.json()) as T;
  }

  private async errorFrom(response: Response): Promise<ApiRequestError> {
    let body: ApiError | undefined;
    try {
      body = (await response.json()) as ApiError;
    } catch {
      // The gateway may return an HTML/proxy error; keep the status.
    }
    return new ApiRequestError(
      response.status,
      body?.code ?? `E_HTTP_${response.status}`,
      body?.message ?? response.statusText ?? '请求失败',
      body?.request_id,
    );
  }

  getMe(signal?: AbortSignal): Promise<MeResponse> {
    return this.request('/v1/me', { signal });
  }

  getTenants(signal?: AbortSignal): Promise<ListResponse<Tenant>> {
    return this.request('/v1/tenants', { signal });
  }

  getStats(tenantId?: string, signal?: AbortSignal): Promise<Stats> {
    return this.request(`/v1/stats${buildQuery({ tenant_id: tenantId })}`, { signal });
  }

  listDocuments(params: DocumentListParams = {}, signal?: AbortSignal): Promise<ListResponse<KbDocument>> {
    return this.request(`/v1/documents${buildQuery(params)}`, { signal });
  }

  createDocument(input: CreateDocumentInput, tenantId?: string): Promise<KbDocument> {
    return this.request(`/v1/documents${buildQuery({ tenant_id: tenantId })}`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  createUploadUrl(id: string, tenantId?: string): Promise<UploadTicket> {
    return this.request(`/v1/documents/${encodeURIComponent(id)}/upload-url${buildQuery({ tenant_id: tenantId })}`, {
      method: 'POST',
    });
  }

  completeUpload(id: string, tenantId?: string, sha256?: string): Promise<KbDocument> {
    return this.request(`/v1/documents/${encodeURIComponent(id)}/upload-complete${buildQuery({ tenant_id: tenantId })}`, {
      method: 'POST',
      body: sha256 ? JSON.stringify({ sha256 }) : undefined,
    });
  }

  startMultipart(id: string, tenantId?: string): Promise<MultipartSession> {
    return this.request(`/v1/documents/${encodeURIComponent(id)}/multipart${buildQuery({ tenant_id: tenantId })}`, {
      method: 'POST',
    });
  }

  createPartUrl(id: string, uploadId: string, partNumber: number, tenantId?: string): Promise<MultipartPartUrl> {
    return this.request(
      `/v1/documents/${encodeURIComponent(id)}/multipart/${encodeURIComponent(uploadId)}/part-url${buildQuery({ tenant_id: tenantId })}`,
      { method: 'POST', body: JSON.stringify({ part_number: partNumber }) },
    );
  }

  completeMultipart(
    id: string,
    uploadId: string,
    parts: UploadedPart[],
    tenantId?: string,
    sha256?: string,
  ): Promise<KbDocument> {
    return this.request(
      `/v1/documents/${encodeURIComponent(id)}/multipart/${encodeURIComponent(uploadId)}/complete${buildQuery({ tenant_id: tenantId })}`,
      { method: 'POST', body: JSON.stringify({ parts, sha256 }) },
    );
  }

  abortMultipart(id: string, uploadId: string, tenantId?: string): Promise<void> {
    return this.request(
      `/v1/documents/${encodeURIComponent(id)}/multipart/${encodeURIComponent(uploadId)}${buildQuery({ tenant_id: tenantId })}`,
      { method: 'DELETE' },
    );
  }

  listDocumentVersions(id: string, tenantId?: string, signal?: AbortSignal): Promise<ListResponse<DocumentVersion>> {
    return this.request(`/v1/documents/${encodeURIComponent(id)}/versions${buildQuery({ tenant_id: tenantId })}`, { signal });
  }

  getDocumentFacets(tenantId?: string, signal?: AbortSignal): Promise<DocumentFacets> {
    return this.request(`/v1/documents/facets${buildQuery({ tenant_id: tenantId })}`, { signal });
  }

  getDocumentDownload(id: string, tenantId?: string): Promise<DownloadTicket> {
    return this.request(`/v1/documents/${encodeURIComponent(id)}/download${buildQuery({ tenant_id: tenantId })}`);
  }

  getDocument(id: string, tenantId?: string, signal?: AbortSignal): Promise<DocumentDetail> {
    return this.request(`/v1/documents/${encodeURIComponent(id)}${buildQuery({ tenant_id: tenantId })}`, { signal });
  }

  deleteDocument(id: string, tenantId?: string): Promise<void> {
    return this.request(`/v1/documents/${encodeURIComponent(id)}${buildQuery({ tenant_id: tenantId })}`, {
      method: 'DELETE',
    });
  }

  createVersion(id: string, tenantId?: string): Promise<KbDocument> {
    return this.request(`/v1/documents/${encodeURIComponent(id)}/versions${buildQuery({ tenant_id: tenantId })}`, {
      method: 'POST',
    });
  }

  getDocumentStatus(id: string, tenantId?: string, signal?: AbortSignal): Promise<DocumentStatus> {
    return this.request(`/v1/documents/${encodeURIComponent(id)}/status${buildQuery({ tenant_id: tenantId })}`, {
      signal,
    });
  }

  listChunks(
    id: string,
    params: { page?: number; page_size?: number; tenant_id?: string } = {},
    signal?: AbortSignal,
  ): Promise<ListResponse<Chunk>> {
    return this.request(`/v1/documents/${encodeURIComponent(id)}/chunks${buildQuery(params)}`, { signal });
  }

  search(input: SearchInput, signal?: AbortSignal): Promise<SearchResponse> {
    return this.request('/v1/search', {
      method: 'POST',
      body: JSON.stringify(input),
      signal,
    });
  }

  listSessions(tenantId?: string, signal?: AbortSignal): Promise<ListResponse<ChatSession>> {
    return this.request(`/v1/sessions${buildQuery({ tenant_id: tenantId })}`, { signal });
  }

  getSession(id: string, tenantId?: string, signal?: AbortSignal): Promise<ChatSession> {
    return this.request(`/v1/sessions/${encodeURIComponent(id)}${buildQuery({ tenant_id: tenantId })}`, { signal });
  }

  deleteSession(id: string, tenantId?: string): Promise<void> {
    return this.request(`/v1/sessions/${encodeURIComponent(id)}${buildQuery({ tenant_id: tenantId })}`, {
      method: 'DELETE',
    });
  }

  renameSession(id: string, title: string, tenantId?: string): Promise<ChatSession> {
    return this.request(`/v1/sessions/${encodeURIComponent(id)}${buildQuery({ tenant_id: tenantId })}`, {
      method: 'PATCH',
      body: JSON.stringify({ title }),
    });
  }

  truncateSession(id: string, fromMessageId: string, tenantId?: string): Promise<void> {
    return this.request(`/v1/sessions/${encodeURIComponent(id)}/truncate${buildQuery({ tenant_id: tenantId })}`, {
      method: 'POST',
      body: JSON.stringify({ from_message_id: fromMessageId }),
    });
  }

  chatFeedback(sessionId: string, messageId: string, rating: 'up' | 'down' | '', detail?: string): Promise<unknown> {
    return this.request(
      `/v1/sessions/${encodeURIComponent(sessionId)}/messages/${encodeURIComponent(messageId)}/feedback`,
      { method: 'POST', body: JSON.stringify({ rating, detail: detail ?? '' }) },
    );
  }

  async chatStream(
    input: ChatInput,
    onEvent: (event: ChatStreamEvent) => void,
    signal?: AbortSignal,
  ): Promise<void> {
    const response = await fetch(`${this.baseURL}/v1/chat`, {
      method: 'POST',
      headers: this.headers(true, 'text/event-stream'),
      body: JSON.stringify(input),
      signal,
    });
    if (!response.ok) throw await this.errorFrom(response);
    if (!response.body) throw new Error('当前浏览器不支持流式响应');

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    const emit = (raw: string) => {
      const event = parseSSE(raw);
      if (event) onEvent(event);
    };

    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let index = buffer.indexOf('\n\n');
      while (index >= 0) {
        emit(buffer.slice(0, index));
        buffer = buffer.slice(index + 2);
        index = buffer.indexOf('\n\n');
      }
    }
    if (buffer.trim()) emit(buffer);
  }

  // R1.1 collaboration and open platform --------------------------------

  listComments(id: string, tenantId?: string, signal?: AbortSignal): Promise<{ comments: DocumentComment[]; total: number }> {
    return this.request(`/v1/documents/${encodeURIComponent(id)}/comments${buildQuery({ tenant_id: tenantId })}`, { signal });
  }

  createComment(id: string, body: { body: string; chunk_id?: string; parent_id?: string }, tenantId?: string): Promise<DocumentComment> {
    return this.request(`/v1/documents/${encodeURIComponent(id)}/comments${buildQuery({ tenant_id: tenantId })}`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  updateComment(commentId: string, body: { status: 'open' | 'resolved'; body?: string }): Promise<DocumentComment> {
    return this.request(`/v1/comments/${encodeURIComponent(commentId)}`, { method: 'PATCH', body: JSON.stringify(body) });
  }

  deleteComment(commentId: string): Promise<void> {
    return this.request(`/v1/comments/${encodeURIComponent(commentId)}`, { method: 'DELETE' });
  }

  documentDiff(id: string, from: number, to: number, tenantId?: string, signal?: AbortSignal): Promise<DocumentDiff> {
    return this.request(`/v1/documents/${encodeURIComponent(id)}/diff${buildQuery({ from, to, tenant_id: tenantId })}`, { signal });
  }

  listACL(id: string, tenantId?: string, signal?: AbortSignal): Promise<{ acl: ACLRule[]; total: number }> {
    return this.request(`/v1/documents/${encodeURIComponent(id)}/acl${buildQuery({ tenant_id: tenantId })}`, { signal });
  }

  upsertACL(id: string, body: { subject_type: string; subject: string; permission: string }, tenantId?: string): Promise<ACLRule> {
    return this.request(`/v1/documents/${encodeURIComponent(id)}/acl${buildQuery({ tenant_id: tenantId })}`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  deleteACL(id: string, aclId: string, tenantId?: string): Promise<void> {
    return this.request(`/v1/documents/${encodeURIComponent(id)}/acl/${encodeURIComponent(aclId)}${buildQuery({ tenant_id: tenantId })}`, { method: 'DELETE' });
  }

  listShareLinks(id: string, tenantId?: string, signal?: AbortSignal): Promise<{ links: ShareLink[]; total: number }> {
    return this.request(`/v1/documents/${encodeURIComponent(id)}/share-links${buildQuery({ tenant_id: tenantId })}`, { signal });
  }

  createShareLink(id: string, body: { expires_hours: number; max_uses: number }, tenantId?: string): Promise<{ id: string; token: string; path: string; expires_at: string }> {
    return this.request(`/v1/documents/${encodeURIComponent(id)}/share-links${buildQuery({ tenant_id: tenantId })}`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  revokeShareLink(id: string, linkId: string, tenantId?: string): Promise<void> {
    return this.request(`/v1/documents/${encodeURIComponent(id)}/share-links/${encodeURIComponent(linkId)}${buildQuery({ tenant_id: tenantId })}`, { method: 'DELETE' });
  }

  archiveDocument(id: string, archived: boolean, tenantId?: string): Promise<void> {
    return this.request(`/v1/documents/${encodeURIComponent(id)}/archive${buildQuery({ tenant_id: tenantId })}`, {
      method: 'POST',
      body: JSON.stringify({ archived }),
    });
  }

  listTrash(params: { page?: number; page_size?: number; q?: string; tenant_id?: string } = {}, signal?: AbortSignal): Promise<ListResponse<KbDocument>> {
    return this.request(`/v1/documents/trash${buildQuery(params)}`, { signal });
  }

  restoreDocument(id: string, tenantId?: string): Promise<void> {
    return this.request(`/v1/documents/${encodeURIComponent(id)}/restore${buildQuery({ tenant_id: tenantId })}`, { method: 'POST' });
  }

  purgeDocument(id: string, tenantId?: string): Promise<void> {
    return this.request(`/v1/documents/${encodeURIComponent(id)}/purge${buildQuery({ tenant_id: tenantId })}`, { method: 'DELETE' });
  }

  adminListAPIKeys(signal?: AbortSignal): Promise<{ keys: APIKey[]; total: number }> {
    return this.request('/admin/v1/api-keys', { signal });
  }

  adminCreateAPIKey(body: { name: string; scopes?: string[] }): Promise<{ id: string; name: string; key: string; scopes: string[] }> {
    return this.request('/admin/v1/api-keys', { method: 'POST', body: JSON.stringify(body) });
  }

  adminRevokeAPIKey(id: string): Promise<void> {
    return this.request(`/admin/v1/api-keys/${encodeURIComponent(id)}`, { method: 'DELETE' });
  }

  adminListWebhooks(signal?: AbortSignal): Promise<{ webhooks: WebhookSubscription[]; total: number }> {
    return this.request('/admin/v1/webhooks', { signal });
  }

  adminCreateWebhook(body: { url: string; events?: string[]; secret_ref?: string }): Promise<WebhookSubscription> {
    return this.request('/admin/v1/webhooks', { method: 'POST', body: JSON.stringify(body) });
  }

  adminListWebhookDeliveries(
    id: string,
    params: { page?: number; page_size?: number } = {},
    signal?: AbortSignal,
  ): Promise<ListResponse<WebhookDeliveryRecord>> {
    return this.request(`/admin/v1/webhooks/${encodeURIComponent(id)}/deliveries${buildQuery(params)}`, { signal });
  }

  adminRetryWebhookDelivery(id: string, deliveryId: string): Promise<WebhookDeliveryRecord> {
    return this.request(
      `/admin/v1/webhooks/${encodeURIComponent(id)}/deliveries/${encodeURIComponent(deliveryId)}/retry`,
      { method: 'POST' },
    );
  }

  adminUpdateWebhook(id: string, body: { active: boolean }): Promise<void> {
    return this.request(`/admin/v1/webhooks/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(body) });
  }

  adminGetSearchConfig(signal?: AbortSignal): Promise<SearchWeights> {
    return this.request('/admin/v1/search-config', { signal });
  }

  adminPutSearchConfig(body: SearchWeights): Promise<SearchWeights> {
    return this.request('/admin/v1/search-config', { method: 'PUT', body: JSON.stringify(body) });
  }

  // Teaching skills -----------------------------------------------------

  listSkills(signal?: AbortSignal): Promise<SkillListResponse> {
    return this.request('/v1/skills', { signal });
  }

  async skillStream(
    skillId: string,
    input: Record<string, unknown>,
    onEvent: (event: ChatStreamEvent) => void,
    signal?: AbortSignal,
  ): Promise<void> {
    return this.streamSSE(
      `/v1/skills/${encodeURIComponent(skillId)}/run`,
      JSON.stringify({ input }),
      onEvent,
      signal,
    );
  }

  // Works (ADR-1025): revisions and reruns stream on the same event contract
  // as an initial run, so the workbench reuses one SSE parser.
  async skillRevisionStream(
    workId: string,
    instruction: string,
    onEvent: (event: ChatStreamEvent) => void,
    signal?: AbortSignal,
  ): Promise<void> {
    return this.streamSSE(
      `/v1/skills/works/${encodeURIComponent(workId)}/messages`,
      JSON.stringify({ instruction }),
      onEvent,
      signal,
    );
  }

  async skillRerunStream(
    workId: string,
    onEvent: (event: ChatStreamEvent) => void,
    signal?: AbortSignal,
  ): Promise<void> {
    return this.streamSSE(
      `/v1/skills/works/${encodeURIComponent(workId)}/rerun`,
      '{}',
      onEvent,
      signal,
    );
  }

  private async streamSSE(
    path: string,
    body: string,
    onEvent: (event: ChatStreamEvent) => void,
    signal?: AbortSignal,
  ): Promise<void> {
    const response = await fetch(`${this.baseURL}${path}`, {
      method: 'POST',
      headers: this.headers(true, 'text/event-stream'),
      body,
      signal,
    });
    if (!response.ok) throw await this.errorFrom(response);
    if (!response.body) throw new Error('当前浏览器不支持流式响应');
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    const emit = (raw: string) => {
      const event = parseSSE(raw);
      if (event) onEvent(event);
    };
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let index = buffer.indexOf('\n\n');
      while (index >= 0) {
        emit(buffer.slice(0, index));
        buffer = buffer.slice(index + 2);
        index = buffer.indexOf('\n\n');
      }
    }
    if (buffer.trim()) emit(buffer);
  }

  listSkillWorks(
    params: { skill_id?: string; limit?: number } = {},
    signal?: AbortSignal,
  ): Promise<{ works: SkillWork[]; total: number }> {
    return this.request(`/v1/skills/works${buildQuery(params)}`, { signal });
  }

  getSkillWork(id: string, signal?: AbortSignal): Promise<SkillWorkDetail> {
    return this.request(`/v1/skills/works/${encodeURIComponent(id)}`, { signal });
  }

  listSkillWorkVersions(id: string, signal?: AbortSignal): Promise<{ versions: SkillWorkVersion[]; current_run_id: string }> {
    return this.request(`/v1/skills/works/${encodeURIComponent(id)}/versions`, { signal });
  }

  listSkillWorkMessages(id: string, signal?: AbortSignal): Promise<{ messages: SkillWorkMessage[] }> {
    return this.request(`/v1/skills/works/${encodeURIComponent(id)}/messages`, { signal });
  }

  setSkillWorkCurrent(id: string, runId: string): Promise<{ work_id: string; current_run_id: string }> {
    return this.request(`/v1/skills/works/${encodeURIComponent(id)}/current`, {
      method: 'PUT',
      body: JSON.stringify({ run_id: runId }),
    });
  }

  listSkillRuns(params: { skill_id?: string; limit?: number } = {}, signal?: AbortSignal): Promise<{ runs: SkillRun[]; total: number }> {
    return this.request(`/v1/skills/runs${buildQuery(params)}`, { signal });
  }

  getSkillRun(id: string, signal?: AbortSignal): Promise<SkillRun> {
    return this.request(`/v1/skills/runs/${encodeURIComponent(id)}`, { signal });
  }

  async downloadSkillArtifact(runId: string): Promise<Blob> {
    const response = await fetch(`${this.baseURL}/v1/skills/runs/${encodeURIComponent(runId)}/artifact`, {
      headers: this.headers(false, '*/*'),
    });
    if (!response.ok) throw await this.errorFrom(response);
    return response.blob();
  }

  async uploadSkillArtifact(
    runId: string,
    file: File,
    options: { role?: 'primary' | 'preview' | 'zip' | 'poster'; kind?: string } = {},
  ): Promise<UploadedSkillArtifact> {
    const sha256 = await sha256Hex(file);
    const form = new FormData();
    form.append('file', file, file.name);
    if (options.role) form.append('role', options.role);
    if (options.kind) form.append('kind', options.kind);
    form.append('sha256', sha256);
    const headers = this.headers(false, 'application/json');
    const response = await fetch(`${this.baseURL}/v1/skills/runs/${encodeURIComponent(runId)}/artifact`, {
      method: 'POST',
      headers,
      body: form,
    });
    if (!response.ok) throw await this.errorFrom(response);
    return (await response.json()) as UploadedSkillArtifact;
  }

  completeSkillRun(
    runId: string,
    body: { status?: 'succeeded' | 'failed'; output?: string; error_code?: string; artifact_ids?: string[] },
  ): Promise<{ run_id: string; status: string; artifact_status: string }> {
    return this.request(`/v1/skills/runs/${encodeURIComponent(runId)}/complete`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  setSkillEnabled(skillId: string, enabled: boolean): Promise<{ id: string; enabled: boolean }> {
    return this.request(`/admin/v1/skills/${encodeURIComponent(skillId)}/enabled`, {
      method: 'PUT',
      body: JSON.stringify({ enabled }),
    });
  }

  // Deck templates ------------------------------------------------------

  listDeckTemplates(signal?: AbortSignal): Promise<DeckTemplateListResponse> {
    return this.request('/v1/deck-templates', { signal });
  }

  async uploadDeckTemplate(
    file: File,
    meta: { name: string; source?: string; license?: string },
  ): Promise<{ template: DeckTemplate }> {
    const form = new FormData();
    form.append('template', file, file.name);
    form.append('name', meta.name);
    if (meta.source) form.append('source', meta.source);
    if (meta.license) form.append('license', meta.license);
    // Browser sets the multipart boundary; never force a JSON content type here.
    const response = await fetch(`${this.baseURL}/v1/deck-templates`, {
      method: 'POST',
      headers: this.headers(false),
      body: form,
    });
    if (!response.ok) throw await this.errorFrom(response);
    return (await response.json()) as { template: DeckTemplate };
  }

  deleteDeckTemplate(id: string): Promise<void> {
    return this.request(`/v1/deck-templates/${encodeURIComponent(id)}`, { method: 'DELETE' });
  }

  // Admin endpoints -----------------------------------------------------

  adminListTenants(signal?: AbortSignal): Promise<ListResponse<Tenant>> {
    return this.request('/admin/v1/tenants', { signal });
  }

  adminCreateTenant(input: { name: string; plan?: string }): Promise<Tenant> {
    return this.request('/admin/v1/tenants', { method: 'POST', body: JSON.stringify(input) });
  }

  adminListUsers(
    params: { page?: number; page_size?: number; q?: string; role?: string; status?: string; tenant_id?: string } = {},
    signal?: AbortSignal,
  ): Promise<ListResponse<User>> {
    return this.request(`/admin/v1/users${buildQuery(params)}`, { signal });
  }

  adminCreateUser(input: {
    tenant_id?: string;
    username: string;
    display_name?: string;
    email: string;
    roles?: string[];
  }): Promise<User> {
    return this.request('/admin/v1/users', { method: 'POST', body: JSON.stringify(input) });
  }

  adminListRoles(signal?: AbortSignal): Promise<ListResponse<{ name: string; description: string; scope: string }>> {
    return this.request('/admin/v1/roles', { signal });
  }

  adminListModels(params: { egress?: string } = {}, signal?: AbortSignal): Promise<ListResponse<ModelConfig>> {
    return this.request(`/admin/v1/models${buildQuery(params)}`, { signal });
  }

  adminUpsertModel(input: Partial<ModelConfig>): Promise<ModelConfig> {
    return this.request('/admin/v1/models', { method: 'POST', body: JSON.stringify(input) });
  }

  adminListQuotas(params: { tenant_id?: string } = {}, signal?: AbortSignal): Promise<ListResponse<Quota>> {
    return this.request(`/admin/v1/quotas${buildQuery(params)}`, { signal });
  }

  adminUpdateQuota(tenantId: string, input: Partial<Quota>): Promise<Quota> {
    return this.request(`/admin/v1/quotas/${encodeURIComponent(tenantId)}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    });
  }

  adminListAudit(
    params: { page?: number; page_size?: number; action?: string; tenant_id?: string } = {},
    signal?: AbortSignal,
  ): Promise<ListResponse<AuditEvent>> {
    return this.request(`/admin/v1/audit${buildQuery(params)}`, { signal });
  }

  adminListTasks(
    params: { page?: number; page_size?: number; status?: string; tenant_id?: string } = {},
    signal?: AbortSignal,
  ): Promise<ListResponse<IngestTask>> {
    return this.request(`/admin/v1/tasks${buildQuery(params)}`, { signal });
  }

  adminRetryTask(id: string): Promise<IngestTask> {
    return this.request(`/admin/v1/tasks/${encodeURIComponent(id)}/retry`, { method: 'POST' });
  }

  adminGetTask(
    id: string,
    params: { tenant_id?: string } = {},
    signal?: AbortSignal,
  ): Promise<TaskDetail> {
    return this.request(`/admin/v1/tasks/${encodeURIComponent(id)}${buildQuery(params)}`, { signal });
  }

  adminModelExport(): Promise<{ providers: unknown[] }> {
    return this.request('/admin/v1/models/export');
  }

  adminModelImport(providers: unknown[]): Promise<{ providers: unknown[] }> {
    return this.request('/admin/v1/models/import', { method: 'POST', body: JSON.stringify({ providers }) });
  }

  adminTestModel(id: string): Promise<{ ok: boolean; provider: string; http_status?: number; error?: string }> {
    return this.request(`/admin/v1/models/${encodeURIComponent(id)}/test`, { method: 'POST' });
  }

  adminDeleteModel(id: string): Promise<void> {
    return this.request(`/admin/v1/models/${encodeURIComponent(id)}`, { method: 'DELETE' });
  }

  adminModelSlots(signal?: AbortSignal): Promise<ModelSlotPolicy> {
    return this.request('/admin/v1/models/slots', { signal });
  }

  adminUpdateModelSlot(slot: ModelSlotConfig): Promise<ModelSlotConfig> {
    return this.request('/admin/v1/models/slots', { method: 'PUT', body: JSON.stringify(slot) });
  }

  adminCloudOptIn(signal?: AbortSignal): Promise<{ cloud_optin: Record<string, boolean>; allowlist: string[] }> {
    return this.request('/admin/v1/models/cloud-optin', { signal });
  }

  adminSetCloudOptIn(tenantId: string, enabled: boolean): Promise<{ tenant_id: string; cloud_optin: boolean }> {
    return this.request('/admin/v1/models/cloud-optin', {
      method: 'PUT',
      body: JSON.stringify({ tenant_id: tenantId, enabled }),
    });
  }

  adminListAuditExports(
    params: { tenant_id?: string } = {},
    signal?: AbortSignal,
  ): Promise<ListResponse<AuditExportRequest>> {
    return this.request(`/admin/v1/audit/exports${buildQuery(params)}`, { signal });
  }

  adminCreateAuditExport(input: { action?: string; tenant_id?: string }): Promise<AuditExportRequest> {
    return this.request('/admin/v1/audit/exports', { method: 'POST', body: JSON.stringify(input) });
  }

  adminDecideAuditExport(id: string, approve: boolean): Promise<AuditExportRequest> {
    return this.request(`/admin/v1/audit/exports/${encodeURIComponent(id)}/decide`, {
      method: 'POST',
      body: JSON.stringify({ approve }),
    });
  }

  adminDownloadAuditExport(id: string): Promise<{ url: string; expires_at: string; watermark?: string }> {
    return this.request(`/admin/v1/audit/exports/${encodeURIComponent(id)}/download`);
  }

  adminVerifyAudit(tenantId?: string): Promise<{ valid: boolean; count: number; broken_at: string }> {
    return this.request(`/admin/v1/audit/verify${buildQuery({ tenant_id: tenantId })}`);
  }
}

async function sha256Hex(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

function parseSSE(raw: string): ChatStreamEvent | null {
  let event = 'message';
  const data: string[] = [];
  for (const line of raw.split(/\r?\n/)) {
    if (line.startsWith('event:')) event = line.slice(6).trim();
    else if (line.startsWith('data:')) data.push(line.slice(5).trimStart());
  }
  if (data.length === 0) return null;
  const text = data.join('\n');
  let parsed: unknown = text;
  try {
    parsed = JSON.parse(text);
  } catch {
    // Plain text SSE payload.
  }
  return { event, data: parsed };
}
