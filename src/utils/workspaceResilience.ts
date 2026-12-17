import { Proficiency } from '../types';

export type WorkspaceModuleKey =
  | 'skills'
  | 'students'
  | 'matches'
  | 'connections'
  | 'circles'
  | 'sessions'
  | 'progress'
  | 'feedback';

export const WORKSPACE_MODULE_KEYS: readonly WorkspaceModuleKey[] = [
  'skills',
  'students',
  'matches',
  'connections',
  'circles',
  'sessions',
  'progress',
  'feedback',
] as const;

export const WORKSPACE_MODULE_LABELS: Record<WorkspaceModuleKey, string> = {
  skills: 'My Skills',
  students: 'Student Directory',
  matches: 'Skill Recommendations',
  connections: 'Connections',
  circles: 'Skill Circles',
  sessions: 'Learning Sessions',
  progress: 'Learning Progress',
  feedback: 'Peer Feedback',
};

export interface InitialSkillSubmission {
  name: string;
  category: string;
  type: 'teach' | 'learn';
  proficiency: Proficiency;
  description: string;
}

export interface PendingInitialSkill extends InitialSkillSubmission {
  reason: string;
}

export interface WorkspaceSettledResolution<TMap extends Record<WorkspaceModuleKey, unknown>> {
  unauthorizedDetected: boolean;
  values: Partial<TMap>;
  errors: Partial<Record<WorkspaceModuleKey, string>>;
  failedModules: WorkspaceModuleKey[];
  succeededModules: WorkspaceModuleKey[];
}

/**
 * Resolves independent Promise.allSettled() results for the 8 non-critical workspace modules.
 * - Detects 401 authentication expiry so the caller can hand off to the login flow.
 * - Preserves every successful module's real data without fabricating fallbacks.
 * - Captures per-module error messages for targeted retry controls.
 */
export function resolveWorkspaceSettledModules<
  TSettled extends Record<WorkspaceModuleKey, PromiseSettledResult<unknown>>,
>(
  settledMap: TSettled,
  isUnauthorized: (err: unknown) => boolean,
  formatError: (err: unknown, fallback: string) => string,
): WorkspaceSettledResolution<{
  [K in WorkspaceModuleKey]: TSettled[K] extends PromiseSettledResult<infer V> ? V : never;
}> {
  type TMap = {
    [K in WorkspaceModuleKey]: TSettled[K] extends PromiseSettledResult<infer V> ? V : never;
  };
  const values: Partial<TMap> = {};
  const errors: Partial<Record<WorkspaceModuleKey, string>> = {};
  const failedModules: WorkspaceModuleKey[] = [];
  const succeededModules: WorkspaceModuleKey[] = [];
  let unauthorizedDetected = false;

  for (const key of WORKSPACE_MODULE_KEYS) {
    const result = settledMap[key];
    if (result.status === 'fulfilled') {
      values[key] = result.value as TMap[typeof key];
      succeededModules.push(key);
    } else {
      if (isUnauthorized(result.reason)) {
        unauthorizedDetected = true;
      }
      errors[key] = formatError(
        result.reason,
        `Could not load ${WORKSPACE_MODULE_LABELS[key]}.`,
      );
      failedModules.push(key);
    }
  }

  return {
    unauthorizedDetected,
    values,
    errors,
    failedModules,
    succeededModules,
  };
}

/**
 * Builds the optional initial starter skills array sent inside POST /api/auth/register.
 */
export function buildInitialRegistrationSkills(
  teachSkillName: string,
  learnSkillName: string,
): InitialSkillSubmission[] {
  const result: InitialSkillSubmission[] = [];
  const cleanTeach = teachSkillName.trim();
  const cleanLearn = learnSkillName.trim();

  if (cleanTeach) {
    result.push({
      name: cleanTeach,
      category: 'Programming',
      type: 'teach',
      proficiency: 'Intermediate',
      description: 'Added during registration.',
    });
  }

  if (cleanLearn) {
    result.push({
      name: cleanLearn,
      category: 'Web Development',
      type: 'learn',
      proficiency: 'Beginner',
      description: 'Added during registration.',
    });
  }

  return result;
}

export interface RetryInitialSkillsResult {
  savedCount: number;
  alreadyExistedCount: number;
  remaining: PendingInitialSkill[];
}

/**
 * Safely retries saving failed initial registration skills.
 * Duplicate conflicts (HTTP 409 / DUPLICATE_SKILL) are treated as already saved
 * so retrying never creates duplicate skill records or traps the user.
 */
export async function retryPendingInitialSkills(
  pendingSkills: PendingInitialSkill[],
  createSkill: (skill: InitialSkillSubmission) => Promise<unknown>,
  isDuplicateError: (err: unknown) => boolean,
  formatError: (err: unknown, fallback: string) => string,
): Promise<RetryInitialSkillsResult> {
  let savedCount = 0;
  let alreadyExistedCount = 0;
  const remaining: PendingInitialSkill[] = [];
  const seenKeys = new Set<string>();

  for (const skill of pendingSkills) {
    const dedupeKey = `${skill.type}:${skill.name.trim().toLowerCase()}`;
    if (seenKeys.has(dedupeKey)) {
      continue;
    }
    seenKeys.add(dedupeKey);

    try {
      await createSkill({
        name: skill.name,
        category: skill.category,
        type: skill.type,
        proficiency: skill.proficiency,
        description: skill.description,
      });
      savedCount += 1;
    } catch (err) {
      if (isDuplicateError(err)) {
        alreadyExistedCount += 1;
        continue;
      }
      remaining.push({
        ...skill,
        reason: formatError(err, 'Could not save this skill. Please try again.'),
      });
    }
  }

  return {
    savedCount,
    alreadyExistedCount,
    remaining,
  };
}

export type WorkspaceMode = 'live' | 'demo';

export interface ModeIsolationSnapshot {
  mode: WorkspaceMode;
  hasLiveUser: boolean;
  shouldUseDemoFixtures: boolean;
  shouldAllowDatabaseMutations: boolean;
}

/**
 * Pure mode isolation rule guaranteeing live mode never uses sample demo fixtures
 * and demo mode never executes database mutations or retains live user identity.
 */
export function evaluateModeIsolation(
  mode: WorkspaceMode,
  hasLiveUser: boolean,
): ModeIsolationSnapshot {
  if (mode === 'demo') {
    return {
      mode: 'demo',
      hasLiveUser: false,
      shouldUseDemoFixtures: true,
      shouldAllowDatabaseMutations: false,
    };
  }
  return {
    mode: 'live',
    hasLiveUser,
    shouldUseDemoFixtures: false,
    shouldAllowDatabaseMutations: hasLiveUser,
  };
}
