import { apiClient } from './api';
import { ApiProgressSummary, ApiProgressTrack } from './apiTypes';

export interface CreateProgressTrackRequest {
  skillName: string;
  accent?: 'primary' | 'secondary' | 'tertiary';
  milestones: string[];
}

export const progressService = {
  getSummary(): Promise<ApiProgressSummary> {
    return apiClient.get<ApiProgressSummary>('/progress');
  },

  createTrack(payload: CreateProgressTrackRequest): Promise<{ track: ApiProgressTrack }> {
    return apiClient.post<{ track: ApiProgressTrack }>('/progress/tracks', payload);
  },

  toggleMilestone(
    trackId: string,
    milestoneId: string,
    done: boolean,
  ): Promise<{ track: ApiProgressTrack }> {
    return apiClient.patch<{ track: ApiProgressTrack }>(
      `/progress/tracks/${trackId}/milestones/${milestoneId}`,
      { done },
    );
  },

  deleteTrack(trackId: string): Promise<void> {
    return apiClient.delete(`/progress/tracks/${trackId}`);
  },
};
