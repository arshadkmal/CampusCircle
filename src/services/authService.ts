import { AcademicYear, CourseName, Proficiency } from '../types';
import { apiClient, setAuthToken } from './api';
import { ApiStudentProfile } from './apiTypes';

export interface InitialSkillRequest {
  name: string;
  category: string;
  type: 'teach' | 'learn';
  proficiency: Proficiency;
  description?: string;
}

export interface InitialSkillFailure {
  name: string;
  category: string;
  type: 'teach' | 'learn';
  proficiency: Proficiency;
  description: string;
  reason: string;
}

export interface InitialSkillsRegistrationResult {
  created: Array<{
    id: string;
    name: string;
    category: string;
    type: 'teach' | 'learn';
    proficiency: Proficiency;
  }>;
  failed: InitialSkillFailure[];
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  college: string;
  course: CourseName;
  academicYear: AcademicYear;
  bio?: string;
  profileImage?: string;
  initialSkills?: InitialSkillRequest[];
}

export interface AuthSessionResponse {
  token: string;
  tokenType: 'Bearer';
  expiresIn: string;
  student: ApiStudentProfile;
  initialSkillsResult?: InitialSkillsRegistrationResult;
}

export interface HealthResponse {
  success: boolean;
  service: string;
  college: string;
  database: {
    provider: string;
    connected: boolean;
    state: string;
    configured: boolean;
    databaseName?: string | null;
    error?: string;
    collections: string[];
  };
  modules: string[];
}

export const authService = {
  async health(): Promise<HealthResponse> {
    return apiClient.get<HealthResponse>('/health', { skipAuthErrorHook: true });
  },

  async register(payload: RegisterRequest): Promise<AuthSessionResponse> {
    const result = await apiClient.post<AuthSessionResponse>('/auth/register', payload, {
      skipAuthErrorHook: true,
    });
    setAuthToken(result.token);
    return result;
  },

  async login(email: string, password: string): Promise<AuthSessionResponse> {
    const result = await apiClient.post<AuthSessionResponse>(
      '/auth/login',
      { email, password },
      { skipAuthErrorHook: true },
    );
    setAuthToken(result.token);
    return result;
  },

  async me(): Promise<{ student: ApiStudentProfile }> {
    return apiClient.get<{ student: ApiStudentProfile }>('/auth/me', {
      skipAuthErrorHook: true,
    });
  },

  async logout(): Promise<void> {
    try {
      await apiClient.post('/auth/logout', undefined, { skipAuthErrorHook: true });
    } finally {
      setAuthToken(null);
    }
  },

  async changePassword(
    currentPassword: string,
    newPassword: string,
  ): Promise<{ token: string; tokenType: 'Bearer'; expiresIn: string }> {
    const result = await apiClient.patch<{
      token: string;
      tokenType: 'Bearer';
      expiresIn: string;
    }>('/auth/password', { currentPassword, newPassword });
    if (result?.token) {
      setAuthToken(result.token);
    }
    return result;
  },
};
