import { getApiBaseUrl } from "@/api/config";
import { requestJson, type ApiResponse } from "@/api/http";

export interface SettingsPayload {
  settings_key: string;
  payload_json: unknown;
}

export interface SettingsItem {
  settings_key: string;
  payload_json: unknown;
  version: number;
  updated_at: string;
  created_at: string;
}

export async function saveSettings(payload: SettingsPayload): Promise<ApiResponse<{ item: SettingsItem }>> {
  return requestJson<{ item: SettingsItem }>("/api/settings/save.php", {
    method: "POST",
    body: JSON.stringify(payload),
  }, {
    baseUrl: getApiBaseUrl(),
  });
}

export async function getSettings(settingsId: string): Promise<ApiResponse<{ item: SettingsItem }>> {
  return requestJson<{ item: SettingsItem }>(`/api/settings/get.php?id=${encodeURIComponent(settingsId)}`, {
    method: "GET",
  }, {
    baseUrl: getApiBaseUrl(),
  });
}
