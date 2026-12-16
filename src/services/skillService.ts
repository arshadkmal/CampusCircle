import { Proficiency } from '../types';
import { apiClient } from './api';
import { ApiSkill } from './apiTypes';

export interface CreateSkillRequest {
  name: string;
  category: string;
  type: 'teach' | 'learn';
  proficiency: Proficiency;
  description?: string;
}

export interface UpdateSkillRequest {
  name?: string;
  category?: string;
  type?: 'teach' | 'learn';
  proficiency?: Proficiency;
  description?: string;
}

export const skillService = {
  list(type?: 'teach' | 'learn'): Promise<{ skills: ApiSkill[] }> {
    return apiClient.get<{ skills: ApiSkill[] }>('/skills', {
      query: type ? { type } : undefined,
    });
  },

  create(payload: CreateSkillRequest): Promise<{ skill: ApiSkill }> {
    return apiClient.post<{ skill: ApiSkill }>('/skills', payload);
  },

  update(skillId: string, payload: UpdateSkillRequest): Promise<{ skill: ApiSkill }> {
    return apiClient.patch<{ skill: ApiSkill }>(`/skills/${skillId}`, payload);
  },

  remove(skillId: string): Promise<void> {
    return apiClient.delete(`/skills/${skillId}`);
  },
};
