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

/** 去掉模型常见的 ```json ... ``` 包裹 */
export function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  const fence = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  if (fence) return fence[1].trim();
  // 有时只有开头 fence
  if (trimmed.startsWith('```')) {
    return trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '').trim();
  }
  return trimmed;
}

/** 将 LLM 可能返回的数组/对象等规范为可用的非空字符串 */
function coerceToProfileString(v: unknown): string | null {
  if (typeof v === 'string') {
    const s = v.trim();
    return s.length > 0 ? s : null;
  }
  if (Array.isArray(v)) {
    const parts = v
      .map((item) => {
        if (typeof item === 'string') return item.trim();
        if (item && typeof item === 'object') {
          const o = item as Record<string, unknown>;
          const topic = typeof o.topic === 'string' ? o.topic : '';
          const text = typeof o.text === 'string' ? o.text : typeof o.story === 'string' ? o.story : '';
          if (topic && text) return `${topic}：${text}`;
          return text || topic || JSON.stringify(item);
        }
        return item != null ? String(item) : '';
      })
      .filter((s) => s.length > 0);
    return parts.length > 0 ? parts.join('；') : null;
  }
  if (v && typeof v === 'object') {
    const s = JSON.stringify(v);
    return s.length > 2 ? s : null;
  }
  if (typeof v === 'number' || typeof v === 'boolean') {
    return String(v);
  }
  return null;
}

export function validateProfile(obj: unknown): Profile {
  if (!obj || typeof obj !== 'object') {
    throw new Error('profile must be an object');
  }
  const o = obj as Record<string, unknown>;
  const result = {} as Profile;
  for (const k of PROFILE_KEYS) {
    const coerced = coerceToProfileString(o[k]);
    if (!coerced) {
      throw new Error(`profile.${k} missing or empty`);
    }
    result[k] = coerced;
  }
  return result;
}

export function parseProfile(json: string): Profile {
  const cleaned = stripJsonFences(json);
  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error('profile is not valid JSON');
  }
  return validateProfile(parsed);
}
