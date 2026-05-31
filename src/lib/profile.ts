export interface DialogueFewShot {
  user: string;
  assistant: string;
}

export interface EasterEggMeta {
  trigger: string;
  reply: string;
}

/** v1：7 字段摘要；v2：分层 Persona 文档 + 保留 7 字段作兼容/检索 */
export interface Profile {
  version?: number;
  summary: string;
  personality: string;
  values: string;
  voice: string;
  experiences: string;
  stances: string;
  boundaries: string;
  layer0Rules?: string;
  partA?: string;
  layer1Identity?: string;
  layer2Style?: string;
  layer3Emotion?: string;
  layer4Social?: string;
  layer5Boundaries?: string;
  expressionDna?: string;
  sceneExamples?: string;
  antiPatterns?: string;
  dialogueFewShots?: DialogueFewShot[];
  /** 隐藏彩蛋，写入 profile JSON，不进入蒸馏字段校验 */
  _easterEgg?: EasterEggMeta;
}

export const PROFILE_KEYS: (keyof Profile)[] = [
  'summary', 'personality', 'values', 'voice', 'experiences', 'stances', 'boundaries',
];

export const PROFILE_V2_EXTRA_KEYS = [
  'layer0Rules',
  'partA',
  'layer1Identity',
  'layer2Style',
  'layer3Emotion',
  'layer4Social',
  'layer5Boundaries',
  'expressionDna',
  'sceneExamples',
  'antiPatterns',
] as const satisfies readonly (keyof Profile)[];

export const PROFILE_V2_MIN_DIALOGUE_FEW_SHOTS = 3;

/** 去掉模型常见的 ```json ... ``` 包裹 */
export function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  const fence = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  if (fence) return fence[1].trim();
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

function coerceDialogueFewShots(v: unknown): DialogueFewShot[] | null {
  if (!Array.isArray(v)) return null;
  const shots: DialogueFewShot[] = [];
  for (const item of v) {
    if (!item || typeof item !== 'object') continue;
    const o = item as Record<string, unknown>;
    const user = typeof o.user === 'string' ? o.user.trim() : '';
    const assistant = typeof o.assistant === 'string' ? o.assistant.trim() : '';
    if (user && assistant) shots.push({ user, assistant });
  }
  return shots.length >= PROFILE_V2_MIN_DIALOGUE_FEW_SHOTS ? shots : null;
}

export function isProfileV2(profile: Profile): boolean {
  if (profile.version !== 2) return false;
  for (const k of PROFILE_V2_EXTRA_KEYS) {
    if (!profile[k]?.trim()) return false;
  }
  return (profile.dialogueFewShots?.length ?? 0) >= PROFILE_V2_MIN_DIALOGUE_FEW_SHOTS;
}

export function validateProfile(obj: unknown): Profile {
  if (!obj || typeof obj !== 'object') {
    throw new Error('profile must be an object');
  }
  const o = obj as Record<string, unknown>;
  const result = {} as Profile;

  if (o.version != null) {
    const version = Number(o.version);
    if (!Number.isInteger(version) || version < 1) {
      throw new Error('profile.version must be a positive integer');
    }
    result.version = version;
  }

  for (const k of PROFILE_KEYS) {
    const coerced = coerceToProfileString(o[k]);
    if (!coerced) {
      throw new Error(`profile.${k} missing or empty`);
    }
    Object.assign(result, { [k]: coerced });
  }

  if (result.version === 2) {
    for (const k of PROFILE_V2_EXTRA_KEYS) {
      const coerced = coerceToProfileString(o[k]);
      if (!coerced) {
        throw new Error(`profile.${k} missing or empty (required for v2)`);
      }
      Object.assign(result, { [k]: coerced });
    }
    const shots = coerceDialogueFewShots(o.dialogueFewShots);
    if (!shots) {
      throw new Error(
        `profile.dialogueFewShots must be an array of at least ${PROFILE_V2_MIN_DIALOGUE_FEW_SHOTS} {user, assistant} pairs`,
      );
    }
    result.dialogueFewShots = shots;
  }

  if (o._easterEgg && typeof o._easterEgg === 'object') {
    const egg = o._easterEgg as Record<string, unknown>;
    const trigger = typeof egg.trigger === 'string' ? egg.trigger.trim() : '';
    const reply = typeof egg.reply === 'string' ? egg.reply.trim() : '';
    if (trigger && reply) result._easterEgg = { trigger, reply };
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

/** v2 校验失败时回退为 v1（保留 7 字段），避免蒸馏整批失败 */
export function parseProfileWithFallback(json: string): Profile {
  try {
    return parseProfile(json);
  } catch (primary) {
    const cleaned = stripJsonFences(json);
    let parsed: unknown;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      throw primary;
    }
    if (!parsed || typeof parsed !== 'object') throw primary;
    const slim = { ...(parsed as Record<string, unknown>) };
    delete slim.version;
    for (const k of PROFILE_V2_EXTRA_KEYS) delete slim[k];
    delete slim.dialogueFewShots;
    try {
      return validateProfile(slim);
    } catch {
      throw primary;
    }
  }
}

export function extractEasterEgg(profile: Profile): EasterEggMeta | null {
  if (profile._easterEgg?.trigger && profile._easterEgg?.reply) {
    return profile._easterEgg;
  }
  return null;
}
