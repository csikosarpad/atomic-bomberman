export interface ApiClientOptions {
  baseUrl?: string;
  credentials?: RequestCredentials;
}

export interface ApiEnvelopeBase {
  ok: boolean;
  message?: string;
  error?: string;
}

export type ApiResponse<T extends Record<string, unknown> = Record<string, unknown>> = ApiEnvelopeBase & T;

function buildUrl(baseUrl: string, path: string): string {
  if (!baseUrl) {
    return path;
  }

  return `${baseUrl}${path.startsWith("/") ? path : `/${path}`}`;
}

export async function requestJson<T extends Record<string, unknown>>(path: string, init: RequestInit = {}, options: ApiClientOptions = {}): Promise<ApiResponse<T>> {
  const response = await fetch(buildUrl(options.baseUrl ?? "", path), {
    ...init,
    credentials: options.credentials ?? "include",
    headers: {
      Accept: "application/json",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...(init.headers ?? {}),
    },
  });

  const payload = (await response.json().catch(() => ({}))) as ApiResponse<T>;

  if (!response.ok) {
    return {
      ok: false,
      error: payload.error ?? `HTTP ${response.status}`,
      message: payload.message,
    } as ApiResponse<T>;
  }

  return payload as ApiResponse<T>;
}
