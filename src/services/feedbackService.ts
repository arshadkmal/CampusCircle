import { apiClient } from './api';
import { ApiFeedbackEntry } from './apiTypes';

export interface SubmitFeedbackRequest {
  sessionId: string;
  toUserId: string;
  rating: number;
  comment: string;
}

export const feedbackService = {
  list(direction?: 'received' | 'given'): Promise<{
    received: ApiFeedbackEntry[];
    given: ApiFeedbackEntry[];
  }> {
    return apiClient.get<{ received: ApiFeedbackEntry[]; given: ApiFeedbackEntry[] }>('/feedback', {
      query: direction ? { direction } : undefined,
    });
  },

  submit(payload: SubmitFeedbackRequest): Promise<{ feedback: ApiFeedbackEntry }> {
    return apiClient.post<{ feedback: ApiFeedbackEntry }>('/feedback', payload);
  },
};
