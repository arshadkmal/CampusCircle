import { apiClient } from './api';
import { ApiSession } from './apiTypes';

export interface CreateSessionRequest {
  topic: string;
  agenda?: string;
  sessionType: 'connection' | 'circle';
  connectionId?: string;
  circleId?: string;
  scheduledDate: string;
  startTime: string;
  endTime: string;
  durationHours: number;
  location: string;
}

export const sessionService = {
  list(status?: 'scheduled' | 'confirmed' | 'completed' | 'cancelled'): Promise<{
    sessions: ApiSession[];
  }> {
    return apiClient.get<{ sessions: ApiSession[] }>('/sessions', {
      query: status ? { status } : undefined,
    });
  },

  create(payload: CreateSessionRequest): Promise<{ session: ApiSession }> {
    return apiClient.post<{ session: ApiSession }>('/sessions', payload);
  },

  getById(sessionId: string): Promise<{ session: ApiSession }> {
    return apiClient.get<{ session: ApiSession }>(`/sessions/${sessionId}`);
  },

  updateStatus(
    sessionId: string,
    status: 'confirmed' | 'completed' | 'cancelled',
    completionSummary?: string,
  ): Promise<{ session: ApiSession }> {
    return apiClient.patch<{ session: ApiSession }>(`/sessions/${sessionId}/status`, {
      status,
      ...(completionSummary ? { completionSummary } : {}),
    });
  },

  recordProgress(
    sessionId: string,
    summary: string,
    skillsPracticed: string[] = [],
  ): Promise<{ session: ApiSession }> {
    return apiClient.post<{ session: ApiSession }>(`/sessions/${sessionId}/progress`, {
      summary,
      skillsPracticed,
    });
  },
};
