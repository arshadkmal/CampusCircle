import { AcademicYear, CourseName } from '../types';
import { apiClient } from './api';
import { ApiAvailabilitySlot, ApiSkill, ApiStudentProfile } from './apiTypes';

export interface ProfileMeResponse {
  profile: ApiStudentProfile;
  skills: {
    teach: ApiSkill[];
    learn: ApiSkill[];
  };
  completion: {
    percent: number;
    nextPrompt: string;
  };
}

export interface UpdateProfileRequest {
  name?: string;
  college?: string;
  course?: CourseName;
  academicYear?: AcademicYear;
  bio?: string;
  availability?: ApiAvailabilitySlot[];
  profileImage?: string;
  preferredMode?: 'In-person & Hybrid' | 'In-person Only' | 'Online Only';
  publicDirectory?: boolean;
}

export const profileService = {
  getMe(): Promise<ProfileMeResponse> {
    return apiClient.get<ProfileMeResponse>('/profiles/me');
  },

  updateMe(updates: UpdateProfileRequest): Promise<ProfileMeResponse> {
    return apiClient.patch<ProfileMeResponse>('/profiles/me', updates);
  },

  getStudentProfile(studentId: string): Promise<{
    profile: ApiStudentProfile;
    skills: { teach: ApiSkill[]; learn: ApiSkill[] };
  }> {
    return apiClient.get(`/profiles/${studentId}`);
  },
};
