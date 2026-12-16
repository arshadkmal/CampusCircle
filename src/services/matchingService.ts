import { apiClient } from './api';
import { ApiMatchedStudentEntry } from './apiTypes';

export interface MatchingParams {
  limit?: number;
  sameCollegeOnly?: boolean;
}

export const matchingService = {
  getRecommendations(
    params: MatchingParams = {},
  ): Promise<{ recommendations: ApiMatchedStudentEntry[] }> {
    return apiClient.get<{ recommendations: ApiMatchedStudentEntry[] }>('/matches', {
      query: {
        limit: params.limit ?? 30,
        ...(params.sameCollegeOnly !== undefined
          ? { sameCollegeOnly: String(params.sameCollegeOnly) }
          : {}),
      },
    });
  },
};
