import axiosClient from './axiosClient';

// ─── Schemas ────────────────────────────────────────────────────────────────

export interface SystemSettingResponse {
  id: number;
  key: string;
  value: unknown;
  group: string;
  description: string | null;
  is_secret: boolean;
  created_at: string;
  updated_at: string;
}

export interface SystemSettingUpdate {
  value?: unknown;
  description?: string | null;
  is_secret?: boolean | null;
}

// ─── API ─────────────────────────────────────────────────────────────────────

const settingsApi = {
  /**
   * GET /api/v1/admin/settings/
   * Returns all settings, optionally filtered by group name.
   */
  listSettings: async (group?: string): Promise<SystemSettingResponse[]> => {
    const params: Record<string, string> = {};
    if (group) params.group = group;
    const response = await axiosClient.get('/api/v1/admin/settings/', { params });
    return response.data;
  },

  /**
   * PATCH /api/v1/admin/settings/{key}
   * Update the value / description / is_secret of a setting by its key.
   */
  updateSetting: async (
    key: string,
    data: SystemSettingUpdate,
  ): Promise<SystemSettingResponse> => {
    const response = await axiosClient.patch(`/api/v1/admin/settings/${key}`, data);
    return response.data;
  },

  /**
   * GET /api/v1/admin/settings/groups/{group}
   * Returns a key→value map for every setting in the given group.
   */
  getGroupValues: async (group: string): Promise<Record<string, unknown>> => {
    const response = await axiosClient.get(`/api/v1/admin/settings/groups/${group}`);
    return response.data;
  },
};

export default settingsApi;
