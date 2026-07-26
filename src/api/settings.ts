import { getApiBaseUrl } from "@/api/config";
import { requestJson, type ApiResponse } from "@/api/http";

export interface SettingsPayload {
  settings_key: string;
  payload_json: unknown;
}

export async function saveSettings(payload: SettingsPayload): Promise<ApiResponse<{ settings_key: string }>> {
  return requestJson<{ settings_key: string }>("/api/settings/save.php", {
    method: "POST",
    body: JSON.stringify(payload),
  }, {
    baseUrl: getApiBaseUrl(),
  });
}

export async function getSettings(settingsId: string): Promise<ApiResponse<{ item: unknown }>> {
  return requestJson<{ item: unknown }>(`/api/settings/get.php?id=${encodeURIComponent(settingsId)}`, {
    method: "GET",
  }, {
    baseUrl: getApiBaseUrl(),
  });
}
