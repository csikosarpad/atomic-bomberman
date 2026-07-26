import { getApiBaseUrl } from "@/api/config";
import { requestJson, type ApiResponse } from "@/api/http";

export interface LevelPayload {
  level_key: string;
  name: string;
  path?: string;
  payload_json: unknown;
}

export interface LevelItem {
  level_key: string;
  name: string;
  path: string | null;
  payload_json: unknown;
  version: number;
  updated_at: string;
  created_at: string;
}

export async function saveLevel(payload: LevelPayload): Promise<ApiResponse<{ item: LevelItem }>> {
  return requestJson<{ item: LevelItem }>("/api/levels/save.php", {
    method: "POST",
    body: JSON.stringify(payload),
  }, {
    baseUrl: getApiBaseUrl(),
  });
}

export async function listLevels(): Promise<ApiResponse<{ items: LevelItem[] }>> {
  return requestJson<{ items: LevelItem[] }>("/api/levels/list.php", {
    method: "GET",
  }, {
    baseUrl: getApiBaseUrl(),
  });
}

export async function getLevel(levelId: string): Promise<ApiResponse<{ item: LevelItem }>> {
  return requestJson<{ item: LevelItem }>(`/api/levels/get.php?id=${encodeURIComponent(levelId)}`, {
    method: "GET",
  }, {
    baseUrl: getApiBaseUrl(),
  });
}

export async function deleteLevel(levelId: string): Promise<ApiResponse<{ id: string }>> {
  return requestJson<{ id: string }>(`/api/levels/delete.php?id=${encodeURIComponent(levelId)}`, {
    method: "DELETE",
  }, {
    baseUrl: getApiBaseUrl(),
  });
}
