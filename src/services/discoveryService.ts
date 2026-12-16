import { CourseName, Proficiency } from '../types';
import { apiClient } from './api';
import { ApiDiscoveredStudent } from './apiTypes';

export interface DiscoverStudentsParams {
  q?: string;
  college?: string;
  course?: CourseName;
  skill?: string;
  skillType?: 'teach' | 'learn';
  proficiency?: Proficiency;
  day?: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
  sortBy?: 'rating' | 'sessions' | 'newest';
  limit?: number;
  page?: number;
}

export interface DiscoverStudentsResponse {
  students: ApiDiscoveredStudent[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export const discoveryService = {
  list(params: DiscoverStudentsParams = {}): Promise<DiscoverStudentsResponse> {
    return apiClient.get<DiscoverStudentsResponse>('/students', {
      query: params as Record<string, string | number | boolean | undefined>,
    });
  },
};
