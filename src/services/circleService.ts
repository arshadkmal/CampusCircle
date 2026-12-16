import { apiClient } from './api';
import { ApiSkillCircle } from './apiTypes';

export interface CreateCircleRequest {
  title: string;
  targetSkill: string;
  learningGoal: string;
  description?: string;
  college?: string;
  focusSkills?: string[];
  location: string;
  scheduleSummary?: string;
  minMembers?: number;
  maxMembers?: number;
  isPrivate?: boolean;
}

export const circleService = {
  list(params?: {
    circleStatus?: 'forming' | 'active' | 'completed';
    mine?: boolean;
  }): Promise<{ circles: ApiSkillCircle[] }> {
    return apiClient.get<{ circles: ApiSkillCircle[] }>('/circles', {
      query: {
        circleStatus: params?.circleStatus,
        mine: params?.mine ? 'true' : undefined,
      },
    });
  },

  create(payload: CreateCircleRequest): Promise<{ circle: ApiSkillCircle }> {
    return apiClient.post<{ circle: ApiSkillCircle }>('/circles', payload);
  },

  getById(circleId: string): Promise<{ circle: ApiSkillCircle }> {
    return apiClient.get<{ circle: ApiSkillCircle }>(`/circles/${circleId}`);
  },

  invite(circleId: string, userId: string): Promise<{ circle: ApiSkillCircle }> {
    return apiClient.post<{ circle: ApiSkillCircle }>(`/circles/${circleId}/invite`, { userId });
  },

  respondInvitation(
    circleId: string,
    decision: 'accepted' | 'declined',
  ): Promise<ApiSkillCircle | { circleId: string; decision: string; circleStatus: string; confirmedCount: number }> {
    return apiClient.post(`/circles/${circleId}/invitations/respond`, { decision });
  },

  join(circleId: string): Promise<{ circle: ApiSkillCircle }> {
    return apiClient.post<{ circle: ApiSkillCircle }>(`/circles/${circleId}/join`);
  },

  leave(circleId: string): Promise<{ circleId: string; confirmedCount: number; circleStatus: string }> {
    return apiClient.post(`/circles/${circleId}/leave`);
  },

  complete(circleId: string): Promise<{ circle: ApiSkillCircle }> {
    return apiClient.patch<{ circle: ApiSkillCircle }>(`/circles/${circleId}/status`, {
      circleStatus: 'completed',
    });
  },

  addNote(circleId: string, content: string): Promise<{ circle: ApiSkillCircle }> {
    return apiClient.post<{ circle: ApiSkillCircle }>(`/circles/${circleId}/notes`, { content });
  },
};
