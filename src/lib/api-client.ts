import type { DocumentPageSetup } from "@/domain/page-setup";
import type {
  CollabSyncResultDTO,
  CommentDTO,
  DocumentDetailDTO,
  DocumentDTO,
  DocumentImageDTO,
  DocumentListItemDTO,
  FolderDTO,
  LinkAccess,
  PresenceHeartbeatDTO,
  Role,
  ShareDTO,
  ShareRole,
  UserDTO,
  UserProfileDTO,
  VersionDTO,
  VersionSummaryDTO,
} from "@/domain/types";

export class ApiClientError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
  }
}

async function requestJson<T>(
  input: string,
  init?: RequestInit
): Promise<T> {
  const isFormData =
    typeof FormData !== "undefined" && init?.body instanceof FormData;

  const response = await fetch(input, {
    ...init,
    headers: isFormData
      ? init?.headers
      : {
          "Content-Type": "application/json",
          ...(init?.headers ?? {}),
        },
  });

  const data = (await response.json().catch(() => null)) as
    | (T & { error?: string })
    | null;

  if (!response.ok) {
    throw new ApiClientError(
      response.status,
      data?.error ?? `Request failed with status ${response.status}`
    );
  }

  return data as T;
}

export const authApi = {
  register: (input: { name: string; email: string; password: string }) =>
    requestJson<{ user: UserDTO }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  forgotPassword: (email: string) =>
    requestJson<{ success: boolean; message: string }>(
      "/api/auth/forgot-password",
      {
        method: "POST",
        body: JSON.stringify({ email }),
      }
    ),

  resetPassword: (input: { token: string; password: string }) =>
    requestJson<{ success: boolean; message: string }>(
      "/api/auth/reset-password",
      {
        method: "POST",
        body: JSON.stringify(input),
      }
    ),
};

export const documentsApi = {
  list: () =>
    requestJson<{
      owned: DocumentListItemDTO[];
      shared: DocumentListItemDTO[];
      trashed: DocumentListItemDTO[];
    }>("/api/documents"),

  create: (input?: {
    title?: string;
    content?: string;
    folderId?: string | null;
    tags?: string[];
  }) =>
    requestJson<{ document: DocumentListItemDTO & { content: string } }>(
      "/api/documents",
      {
        method: "POST",
        body: JSON.stringify(input ?? {}),
      }
    ),

  updateMetadata: (
    id: string,
    input: {
      isStarred?: boolean;
      folderId?: string | null;
      tags?: string[];
      restore?: boolean;
    }
  ) =>
    requestJson<{ document: DocumentDTO }>(`/api/documents/${id}/metadata`, {
      method: "PATCH",
      body: JSON.stringify(input),
    }),

  importFile: (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return requestJson<{ document: DocumentListItemDTO & { content: string } }>(
      "/api/documents/import",
      {
        method: "POST",
        body: formData,
      }
    );
  },

  getById: (id: string) =>
    requestJson<{
      document: DocumentDetailDTO;
      effectiveRole: Role;
      wsCollabAvailable?: boolean;
    }>(`/api/documents/${id}`),

  update: (
    id: string,
    input: {
      title?: string;
      content?: string;
      pageSetup?: Partial<DocumentPageSetup>;
      createSnapshot?: boolean;
      summary?: string;
    }
  ) =>
    requestJson<{
      document: DocumentDTO;
      createdVersion: VersionDTO | null;
    }>(`/api/documents/${id}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    }),

  delete: (id: string, permanent = false) =>
    requestJson<{ deleted: boolean; permanent?: boolean; id: string }>(
      `/api/documents/${id}${permanent ? "?permanent=true" : ""}`,
      {
        method: "DELETE",
      }
    ),
};

export const foldersApi = {
  list: () => requestJson<{ folders: FolderDTO[] }>("/api/folders"),

  create: (input: { name: string; parentId?: string | null }) =>
    requestJson<{ folder: FolderDTO }>("/api/folders", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  rename: (id: string, name: string) =>
    requestJson<{ folder: FolderDTO }>(`/api/folders/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ name }),
    }),

  delete: (id: string) =>
    requestJson<{ deleted: boolean; id: string }>(`/api/folders/${id}`, {
      method: "DELETE",
    }),
};

export const sharesApi = {
  grantOrUpdate: (
    documentId: string,
    input: { email: string; role: ShareRole }
  ) =>
    requestJson<{ shares: ShareDTO[] }>(
      `/api/documents/${documentId}/shares`,
      {
        method: "POST",
        body: JSON.stringify(input),
      }
    ),

  revoke: (documentId: string, userId: string) =>
    requestJson<{ shares: ShareDTO[] }>(
      `/api/documents/${documentId}/shares/${userId}`,
      {
        method: "DELETE",
      }
    ),

  updateLinkAccess: (
    documentId: string,
    input: { linkAccess: LinkAccess; linkRole: ShareRole }
  ) =>
    requestJson<{ linkAccess: LinkAccess; linkRole: ShareRole }>(
      `/api/documents/${documentId}/link-access`,
      {
        method: "PATCH",
        body: JSON.stringify(input),
      }
    ),

  transferOwnership: (documentId: string, targetUserId: string) =>
    requestJson<{ document: DocumentDetailDTO }>(
      `/api/documents/${documentId}/transfer`,
      {
        method: "POST",
        body: JSON.stringify({ targetUserId }),
      }
    ),
};

export const versionsApi = {
  list: (documentId: string, signal?: AbortSignal, limit = 200) =>
    requestJson<{ versions: VersionSummaryDTO[] }>(
      `/api/documents/${documentId}/versions?limit=${limit}`,
      { signal }
    ),

  getById: (documentId: string, versionId: string, signal?: AbortSignal) =>
    requestJson<{ version: VersionDTO }>(
      `/api/documents/${documentId}/versions/${versionId}`,
      { signal }
    ),

  restore: (documentId: string, versionId: string) =>
    requestJson<{ document: DocumentDTO; restoredVersion: VersionDTO }>(
      `/api/documents/${documentId}/versions/${versionId}/restore`,
      {
        method: "POST",
      }
    ),
};

export const commentsApi = {
  list: (documentId: string, signal?: AbortSignal) =>
    requestJson<{ comments: CommentDTO[] }>(
      `/api/documents/${documentId}/comments`,
      { signal }
    ),

  create: (
    documentId: string,
    body: string,
    options?: { parentId?: string | null; anchorText?: string | null }
  ) =>
    requestJson<{ comment: CommentDTO }>(
      `/api/documents/${documentId}/comments`,
      {
        method: "POST",
        body: JSON.stringify({
          body,
          ...(options?.parentId ? { parentId: options.parentId } : {}),
          ...(options?.anchorText ? { anchorText: options.anchorText } : {}),
        }),
      }
    ),

  toggleResolved: (
    documentId: string,
    commentId: string,
    resolved?: boolean
  ) =>
    requestJson<{ comment: CommentDTO }>(
      `/api/documents/${documentId}/comments/${commentId}`,
      {
        method: "PATCH",
        body: JSON.stringify(resolved === undefined ? {} : { resolved }),
      }
    ),
};

export const presenceApi = {
  heartbeat: (documentId: string, signal?: AbortSignal) =>
    requestJson<PresenceHeartbeatDTO>(
      `/api/documents/${documentId}/presence`,
      {
        method: "POST",
        signal,
      }
    ),
};

export interface CollabSyncRequestPayload {
  clientId: string;
  epoch: number;
  sinceSeq: number;
  updateBase64?: string;
  awarenessBase64?: string;
  isSeed?: boolean;
}

export const collabApi = {
  sync: (
    documentId: string,
    payload: CollabSyncRequestPayload,
    signal?: AbortSignal
  ) =>
    requestJson<CollabSyncResultDTO>(
      `/api/documents/${documentId}/collab/sync`,
      {
        method: "POST",
        body: JSON.stringify(payload),
        signal,
      }
    ),

  leave: (documentId: string, clientId: string, keepalive = false) => {
    const params = new URLSearchParams({ clientId });
    return fetch(`/api/documents/${documentId}/collab/sync?${params.toString()}`, {
      method: "DELETE",
      keepalive,
    }).catch(() => undefined);
  },
};

export const usersApi = {
  search: (query: string, signal?: AbortSignal) => {
    const params = new URLSearchParams({ q: query, limit: "10" });
    return requestJson<{ users: UserDTO[] }>(
      `/api/users/search?${params.toString()}`,
      { signal }
    );
  },
};

export const profileApi = {
  get: () => requestJson<{ profile: UserProfileDTO }>("/api/profile"),

  update: (input: { name: string }) =>
    requestJson<{ user: UserDTO }>("/api/profile", {
      method: "PATCH",
      body: JSON.stringify(input),
    }),

  changePassword: (input: { currentPassword?: string; newPassword: string }) =>
    requestJson<{ success: boolean; message: string }>(
      "/api/profile/password",
      {
        method: "PATCH",
        body: JSON.stringify(input),
      }
    ),

  uploadPicture: (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return requestJson<{
      user: UserDTO;
      profilePicture: { url: string; thumbnailUrl: string; fileId: string };
    }>("/api/profile/picture", {
      method: "POST",
      body: formData,
    });
  },

  deletePicture: () =>
    requestJson<{ user: UserDTO }>("/api/profile/picture", {
      method: "DELETE",
    }),
};

export const mediaApi = {
  listDocumentImages: (documentId: string) =>
    requestJson<{ images: DocumentImageDTO[] }>(
      `/api/documents/${documentId}/images`
    ),

  uploadDocumentImage: (documentId: string, file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return requestJson<{ image: DocumentImageDTO }>(
      `/api/documents/${documentId}/images`,
      {
        method: "POST",
        body: formData,
      }
    );
  },

  deleteDocumentImage: (documentId: string, fileId: string) =>
    requestJson<{ deleted: boolean; fileId: string }>(
      `/api/documents/${documentId}/images/${encodeURIComponent(fileId)}`,
      { method: "DELETE" }
    ),
};

export interface AiAssistClientRequest {
  action:
    | "rewrite"
    | "grammar"
    | "summarize"
    | "action_items"
    | "shorten"
    | "expand"
    | "tone"
    | "translate"
    | "outline"
    | "table"
    | "draft"
    | "custom";
  text: string;
  prompt?: string;
  tone?: "executive" | "friendly" | "concise" | "technical";
  language?:
    | "Arabic"
    | "English"
    | "Spanish"
    | "French"
    | "German"
    | "Portuguese"
    | "Japanese";
}

export const aiApi = {
  assist: (input: AiAssistClientRequest) =>
    requestJson<{
      action: AiAssistClientRequest["action"];
      result: string;
      isHtml: boolean;
      provider: string;
    }>("/api/ai/assist", {
      method: "POST",
      body: JSON.stringify(input),
    }),
};
