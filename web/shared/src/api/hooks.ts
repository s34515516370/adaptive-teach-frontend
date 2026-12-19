import { useQuery } from '@tanstack/react-query';
import { useApi } from './ApiProvider';
import type { DocumentListParams } from '../types';

export function useMe() {
  const api = useApi();
  return useQuery({
    queryKey: ['me'],
    queryFn: ({ signal }) => api.getMe(signal),
    staleTime: 60_000,
  });
}

export function useStats(tenantId?: string) {
  const api = useApi();
  return useQuery({
    queryKey: ['stats', tenantId],
    queryFn: ({ signal }) => api.getStats(tenantId, signal),
    staleTime: 30_000,
  });
}

export function useDocuments(params: DocumentListParams) {
  const api = useApi();
  return useQuery({
    queryKey: ['documents', params],
    queryFn: ({ signal }) => api.listDocuments(params, signal),
    staleTime: 15_000,
    placeholderData: (previous) => previous,
  });
}

export function useDocument(id?: string, tenantId?: string) {
  const api = useApi();
  return useQuery({
    queryKey: ['document', id, tenantId],
    queryFn: ({ signal }) => api.getDocument(id as string, tenantId, signal),
    enabled: Boolean(id),
    staleTime: 15_000,
  });
}

export function useChunks(id?: string, page = 1, pageSize = 10, tenantId?: string) {
  const api = useApi();
  return useQuery({
    queryKey: ['chunks', id, page, pageSize, tenantId],
    queryFn: ({ signal }) =>
      api.listChunks(id as string, { page, page_size: pageSize, tenant_id: tenantId }, signal),
    enabled: Boolean(id),
    staleTime: 30_000,
    placeholderData: (previous) => previous,
  });
}

export function useSessions(tenantId?: string) {
  const api = useApi();
  return useQuery({
    queryKey: ['sessions', tenantId],
    queryFn: ({ signal }) => api.listSessions(tenantId, signal),
    staleTime: 15_000,
  });
}

export function useSession(id?: string, tenantId?: string) {
  const api = useApi();
  return useQuery({
    queryKey: ['session', id, tenantId],
    queryFn: ({ signal }) => api.getSession(id as string, tenantId, signal),
    enabled: Boolean(id),
    staleTime: 15_000,
  });
}

export function useSearch(query: string, tenantId?: string, filters?: Record<string, unknown>) {
  const api = useApi();
  return useQuery({
    queryKey: ['search', query, tenantId, filters],
    queryFn: ({ signal }) => api.search({ query, tenant_id: tenantId, filters, top_k: 20 }, signal),
    enabled: query.trim().length > 0,
    staleTime: 30_000,
    placeholderData: (previous) => previous,
  });
}

export function useAdminTenants() {
  const api = useApi();
  return useQuery({
    queryKey: ['admin', 'tenants'],
    queryFn: ({ signal }) => api.adminListTenants(signal),
    staleTime: 30_000,
  });
}

export function useAdminUsers(params: {
  page?: number;
  page_size?: number;
  q?: string;
  role?: string;
  status?: string;
  tenant_id?: string;
}) {
  const api = useApi();
  return useQuery({
    queryKey: ['admin', 'users', params],
    queryFn: ({ signal }) => api.adminListUsers(params, signal),
    staleTime: 15_000,
    placeholderData: (previous) => previous,
  });
}

export function useAdminRoles() {
  const api = useApi();
  return useQuery({
    queryKey: ['admin', 'roles'],
    queryFn: ({ signal }) => api.adminListRoles(signal),
    staleTime: 5 * 60_000,
  });
}

export function useAdminModels(params: { egress?: string } = {}) {
  const api = useApi();
  return useQuery({
    queryKey: ['admin', 'models', params],
    queryFn: ({ signal }) => api.adminListModels(params, signal),
    staleTime: 30_000,
  });
}

export function useAdminQuotas(tenantId?: string) {
  const api = useApi();
  return useQuery({
    queryKey: ['admin', 'quotas', tenantId],
    queryFn: ({ signal }) => api.adminListQuotas({ tenant_id: tenantId }, signal),
    staleTime: 30_000,
  });
}

export function useAdminAudit(params: {
  page?: number;
  page_size?: number;
  action?: string;
  tenant_id?: string;
}) {
  const api = useApi();
  return useQuery({
    queryKey: ['admin', 'audit', params],
    queryFn: ({ signal }) => api.adminListAudit(params, signal),
    staleTime: 15_000,
    placeholderData: (previous) => previous,
  });
}

export function useAdminTasks(params: {
  page?: number;
  page_size?: number;
  status?: string;
  tenant_id?: string;
}) {
  const api = useApi();
  return useQuery({
    queryKey: ['admin', 'tasks', params],
    queryFn: ({ signal }) => api.adminListTasks(params, signal),
    staleTime: 15_000,
    placeholderData: (previous) => previous,
  });
}

export function useAdminTask(id: string | null, tenantId?: string) {
  const api = useApi();
  return useQuery({
    queryKey: ['admin', 'task', id, tenantId],
    queryFn: ({ signal }) => api.adminGetTask(id as string, { tenant_id: tenantId }, signal),
    enabled: Boolean(id),
    staleTime: 10_000,
  });
}

export function useAdminAuditExports(tenantId?: string) {
  const api = useApi();
  return useQuery({
    queryKey: ['admin', 'audit-exports', tenantId],
    queryFn: ({ signal }) => api.adminListAuditExports({ tenant_id: tenantId }, signal),
    staleTime: 10_000,
  });
}

export function useDocumentVersions(id?: string, tenantId?: string) {
  const api = useApi();
  return useQuery({
    queryKey: ['document-versions', id, tenantId],
    queryFn: ({ signal }) => api.listDocumentVersions(id as string, tenantId, signal),
    enabled: Boolean(id),
    staleTime: 15_000,
  });
}

export function useSkills() {
  const api = useApi();
  return useQuery({
    queryKey: ['skills'],
    queryFn: ({ signal }) => api.listSkills(signal),
    staleTime: 60_000,
  });
}

export function useSkillRuns(params: { skill_id?: string; limit?: number } = {}) {
  const api = useApi();
  return useQuery({
    queryKey: ['skill-runs', params],
    queryFn: ({ signal }) => api.listSkillRuns(params, signal),
    staleTime: 15_000,
  });
}

export function useSkillWorks(params: { skill_id?: string; limit?: number } = {}) {
  const api = useApi();
  return useQuery({
    queryKey: ['skill-works', params],
    queryFn: ({ signal }) => api.listSkillWorks(params, signal),
    staleTime: 15_000,
  });
}

export function useSkillWork(id?: string) {
  const api = useApi();
  return useQuery({
    queryKey: ['skill-work', id],
    queryFn: ({ signal }) => api.getSkillWork(id as string, signal),
    enabled: Boolean(id),
    staleTime: 5_000,
  });
}

export function useComments(id?: string, tenantId?: string) {
  const api = useApi();
  return useQuery({
    queryKey: ['comments', id, tenantId],
    queryFn: ({ signal }) => api.listComments(id as string, tenantId, signal),
    enabled: Boolean(id),
    staleTime: 10_000,
  });
}

export function useDocumentACL(id?: string, tenantId?: string) {
  const api = useApi();
  return useQuery({
    queryKey: ['acl', id, tenantId],
    queryFn: ({ signal }) => api.listACL(id as string, tenantId, signal),
    enabled: Boolean(id),
    staleTime: 15_000,
  });
}

export function useShareLinks(id?: string, tenantId?: string) {
  const api = useApi();
  return useQuery({
    queryKey: ['share-links', id, tenantId],
    queryFn: ({ signal }) => api.listShareLinks(id as string, tenantId, signal),
    enabled: Boolean(id),
    staleTime: 15_000,
  });
}

export function useTrashDocuments(params: { page?: number; page_size?: number; q?: string; tenant_id?: string }) {
  const api = useApi();
  return useQuery({
    queryKey: ['trash', params],
    queryFn: ({ signal }) => api.listTrash(params, signal),
    staleTime: 10_000,
    placeholderData: (previous) => previous,
  });
}

export function useDocumentFacets(tenantId?: string) {
  const api = useApi();
  return useQuery({
    queryKey: ['document-facets', tenantId],
    queryFn: ({ signal }) => api.getDocumentFacets(tenantId, signal),
    staleTime: 60_000,
  });
}

export function useDeckTemplates() {
  const api = useApi();
  return useQuery({
    queryKey: ['deck-templates'],
    queryFn: ({ signal }) => api.listDeckTemplates(signal),
    staleTime: 30_000,
  });
}
