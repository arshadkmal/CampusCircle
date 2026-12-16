import { apiClient } from './api';
import { ApiConnectionRecord } from './apiTypes';

export interface ConnectionsListResponse {
  all: ApiConnectionRecord[];
  incoming: ApiConnectionRecord[];
  outgoing: ApiConnectionRecord[];
  accepted: ApiConnectionRecord[];
  declined: ApiConnectionRecord[];
}

export const connectionService = {
  list(status?: 'pending' | 'accepted' | 'declined'): Promise<ConnectionsListResponse> {
    return apiClient.get<ConnectionsListResponse>('/connections', {
      query: status ? { status } : undefined,
    });
  },

  sendRequest(receiverId: string, note = ''): Promise<{ connection: ApiConnectionRecord }> {
    return apiClient.post<{ connection: ApiConnectionRecord }>('/connections', {
      receiverId,
      note,
    });
  },

  respond(
    connectionId: string,
    status: 'accepted' | 'declined',
  ): Promise<{ connection: ApiConnectionRecord }> {
    return apiClient.patch<{ connection: ApiConnectionRecord }>(
      `/connections/${connectionId}/status`,
      { status },
    );
  },

  remove(connectionId: string): Promise<void> {
    return apiClient.delete(`/connections/${connectionId}`);
  },
};
