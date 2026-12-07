import type {
  CommentDTO,
  DocumentDetailDTO,
  DocumentDTO,
  DocumentListItemDTO,
  PresenceHeartbeatDTO,
  Role,
  ShareDTO,
  ShareRole,
  UserDTO,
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

export const usersApi = {
  list: () =>
    requestJson<{ users: UserDTO[]; currentUser: UserDTO }>("/api/users"),

  switchSession: (userId: string) =>
    requestJson<{ currentUser: UserDTO }>("/api/session", {
      method: "POST",
      body: JSON.stringify({ userId }),
    }),
};

export const documentsApi = {
  list: () =>
    requestJson<{
      owned: DocumentListItemDTO[];
      shared: DocumentListItemDTO[];
    }>("/api/documents"),

  create: (input?: { title?: string; content?: string }) =>
    requestJson<{ document: DocumentListItemDTO & { content: string } }>(
      "/api/documents",
      {
        method: "POST",
        body: JSON.stringify(input ?? {}),
      }
    ),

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
    requestJson<{ document: DocumentDetailDTO; effectiveRole: Role }>(
      `/api/documents/${id}`
    ),

  update: (
    id: string,
    input: {
      title?: string;
      content?: string;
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

  delete: (id: string) =>
    requestJson<{ deleted: boolean; id: string }>(`/api/documents/${id}`, {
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
};

export const versionsApi = {
  list: (documentId: string, signal?: AbortSignal) =>
    requestJson<{ versions: VersionSummaryDTO[] }>(
      `/api/documents/${documentId}/versions`,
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

  create: (documentId: string, body: string) =>
    requestJson<{ comment: CommentDTO }>(
      `/api/documents/${documentId}/comments`,
      {
        method: "POST",
        body: JSON.stringify({ body }),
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
