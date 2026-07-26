const DEFAULT_API_BASE_URL = "";

function normalizeBaseUrl(value: string): string {
  return value.trim().replace(/\/$/, "");
}

export function getApiBaseUrl(): string {
  const value = import.meta.env.VITE_API_BASE_URL;
  if (typeof value !== "string" || value.trim() === "") {
    return DEFAULT_API_BASE_URL;
  }

  return normalizeBaseUrl(value);
}
