import type {
  CommentDTO,
  DocumentDTO,
  GraphDTO,
  ProjectDTO,
  ProofDTO,
  ProofVerifyDTO,
  SearchHitDTO,
  TreeDTO,
  UserDTO,
  VersionDTO,
  VersionFullDTO,
} from '@booky/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, api } from './api';
import { useSpace } from './space';

export function useMe(enabled = true) {
  return useQuery({
    enabled,
    queryKey: ['me'],
    queryFn: async () => {
      try {
        return await api.get<UserDTO>('/api/auth/me');
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) return null;
        throw e;
      }
    },
    staleTime: 60_000,
  });
}

export function useProjects(enabled = true) {
  return useQuery({ queryKey: ['projects'], queryFn: () => api.get<ProjectDTO[]>('/api/projects'), enabled });
}

export function useProject(pid: string | undefined) {
  const { apiBase } = useSpace();
  return useQuery({
    queryKey: [apiBase, 'project', pid],
    queryFn: () => api.get<ProjectDTO>(`${apiBase}/projects/${pid}`),
    enabled: !!pid,
  });
}

export function useTree(pid: string | undefined) {
  const { apiBase } = useSpace();
  return useQuery({
    queryKey: [apiBase, 'tree', pid],
    queryFn: () => api.get<TreeDTO>(`${apiBase}/projects/${pid}/tree`),
    enabled: !!pid,
  });
}

export function useGraph(pid: string | undefined) {
  const { apiBase } = useSpace();
  return useQuery({
    queryKey: [apiBase, 'graph', pid],
    queryFn: () => api.get<GraphDTO>(`${apiBase}/projects/${pid}/graph`),
    enabled: !!pid,
  });
}

export function useSearch(pid: string | undefined, q: string) {
  const { apiBase } = useSpace();
  return useQuery({
    queryKey: [apiBase, 'search', pid, q],
    queryFn: () => api.get<SearchHitDTO[]>(`${apiBase}/projects/${pid}/search?q=${encodeURIComponent(q)}`),
    enabled: !!pid && q.trim().length >= 2,
  });
}

export function useDocument(id: string | undefined) {
  const { apiBase } = useSpace();
  return useQuery({
    queryKey: [apiBase, 'doc', id],
    queryFn: () => api.get<DocumentDTO>(`${apiBase}/documents/${id}`),
    enabled: !!id,
    // L'éditeur ne lit le contenu qu'à l'ouverture : on recharge à chaque ouverture.
    refetchOnMount: 'always',
  });
}

export function useVersions(id: string | undefined) {
  const { apiBase } = useSpace();
  return useQuery({
    queryKey: [apiBase, 'versions', id],
    queryFn: () => api.get<VersionDTO[]>(`${apiBase}/documents/${id}/versions`),
    enabled: !!id,
  });
}

export function useVersion(docId: string | undefined, vid: string | null) {
  const { apiBase } = useSpace();
  return useQuery({
    queryKey: [apiBase, 'version', vid],
    queryFn: () => api.get<VersionFullDTO>(`${apiBase}/documents/${docId}/versions/${vid}`),
    enabled: !!docId && !!vid,
    staleTime: Number.POSITIVE_INFINITY,
  });
}

export function useProof(id: string | undefined, enabled = true) {
  const { apiBase } = useSpace();
  return useQuery({
    queryKey: [apiBase, 'proof', id],
    queryFn: () => api.get<ProofDTO>(`${apiBase}/documents/${id}/proof`),
    enabled: !!id && enabled,
  });
}

export function useProofVerify(id: string | undefined, enabled = true) {
  const { apiBase } = useSpace();
  return useQuery({
    queryKey: [apiBase, 'proof-verify', id],
    queryFn: () => api.get<ProofVerifyDTO>(`${apiBase}/documents/${id}/proof/verify`),
    enabled: !!id && enabled,
  });
}

export function useComments(id: string | undefined) {
  const { apiBase } = useSpace();
  return useQuery({
    queryKey: [apiBase, 'comments', id],
    queryFn: () => api.get<CommentDTO[]>(`${apiBase}/documents/${id}/comments`),
    enabled: !!id,
  });
}

/** Invalide les données d'un projet après une modification. */
export function useInvalidate() {
  const qc = useQueryClient();
  const { apiBase } = useSpace();
  return (what: 'tree' | 'graph' | 'project' | 'versions' | 'proof' | 'doc' | 'comments', id?: string) =>
    qc.invalidateQueries({ queryKey: id ? [apiBase, what, id] : [apiBase, what] });
}
