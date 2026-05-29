export interface Profile {
  summary: string;
  personality: string;
  values: string;
  voice: string;
  experiences: string;
  stances: string;
  boundaries: string;
}

export const PROFILE_KEYS: (keyof Profile)[] = [
  'summary', 'personality', 'values', 'voice', 'experiences', 'stances', 'boundaries',
];

export function validateProfile(obj: unknown): Profile {
  if (!obj || typeof obj !== 'object') {
    throw new Error('profile must be an object');
  }
  const o = obj as Record<string, unknown>;
  const result = {} as Profile;
  for (const k of PROFILE_KEYS) {
    const v = o[k];
    if (typeof v !== 'string' || v.trim() === '') {
      throw new Error(`profile.${k} missing or empty`);
    }
    result[k] = v;
  }
  return result;
}

export function parseProfile(json: string): Profile {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new Error('profile is not valid JSON');
  }
  return validateProfile(parsed);
}
