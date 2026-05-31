import { describe, it, expect } from 'vitest';
import {
  parseProfile,
  parseProfileWithFallback,
  validateProfile,
  PROFILE_KEYS,
  PROFILE_V2_EXTRA_KEYS,
  isProfileV2,
  type Profile,
} from './profile';

const valid: Profile = {
  summary: '一个谨慎的理想主义者。',
  personality: '内向、敏感、爱思考。',
  values: '自由高于安稳。',
  voice: '爱用"其实""说真的"，偏短句。',
  experiences: '裸辞过一次（话题：工作）。',
  stances: '对内卷反感。',
  boundaries: '不愿谈家庭矛盾。',
};

const dialogueFewShots = [
  { user: '你好', assistant: '嗨' },
  { user: '在吗', assistant: '在' },
  { user: '忙吗', assistant: '还行' },
];

function validV2(overrides: Partial<Profile> = {}): Profile {
  const base: Profile = {
    version: 2,
    ...valid,
    layer0Rules: '1. 你是本人不是 AI',
    partA: '## 核心身份\n测试',
    layer1Identity: '- 名字：测试',
    layer2Style: '- 口头禅：说真的',
    layer3Emotion: '- 生气时：直说',
    layer4Social: '- 独处充电',
    layer5Boundaries: '- 回避家庭话题',
    expressionDna: '- 禁用：综上所述',
    sceneExamples: '> 打招呼 → 嗨',
    antiPatterns: '| 变长文 | 不像 | 短回 |',
    dialogueFewShots,
    ...overrides,
  };
  return base;
}

describe('validateProfile', () => {
  it('accepts a complete v1 profile', () => {
    expect(validateProfile(valid)).toEqual(valid);
  });

  it('accepts a complete v2 profile', () => {
    const v2 = validV2();
    expect(validateProfile(v2)).toEqual(v2);
    expect(isProfileV2(v2)).toBe(true);
  });

  it('rejects v2 when a v2 field is missing', () => {
    const v2 = validV2();
    delete v2.layer2Style;
    expect(() => validateProfile(v2)).toThrow(/layer2Style/);
  });

  it('rejects v2 when dialogueFewShots is too short', () => {
    expect(() =>
      validateProfile(validV2({ dialogueFewShots: [{ user: 'a', assistant: 'b' }] })),
    ).toThrow(/dialogueFewShots/);
  });

  it('rejects when a legacy key is missing', () => {
    const rest = { ...valid };
    delete (rest as Partial<typeof valid>).boundaries;
    expect(() => validateProfile(rest)).toThrow(/boundaries/);
  });

  it('rejects when a legacy key is empty', () => {
    expect(() => validateProfile({ ...valid, voice: '   ' })).toThrow(/voice/);
  });

  it('exposes the 7 expected legacy keys', () => {
    expect(PROFILE_KEYS).toHaveLength(7);
  });

  it('lists v2 extra keys', () => {
    expect(PROFILE_V2_EXTRA_KEYS.length).toBeGreaterThanOrEqual(10);
  });
});

describe('parseProfile', () => {
  it('parses a JSON string into a v1 profile', () => {
    expect(parseProfile(JSON.stringify(valid))).toEqual(valid);
  });

  it('parses a v2 profile', () => {
    const v2 = validV2();
    expect(parseProfile(JSON.stringify(v2)).version).toBe(2);
  });

  it('throws on invalid JSON', () => {
    expect(() => parseProfile('not json')).toThrow(/JSON/);
  });

  it('parses JSON wrapped in markdown fences', () => {
    expect(parseProfile('```json\n' + JSON.stringify(valid) + '\n```')).toEqual(valid);
  });

  it('coerces experiences array into a string', () => {
    const withArray = {
      ...valid,
      experiences: [{ topic: '工作', story: '裸辞过一次' }],
    };
    const p = parseProfile(JSON.stringify(withArray));
    expect(p.experiences).toContain('裸辞');
  });
});

describe('parseProfileWithFallback', () => {
  it('falls back to v1 when v2 fields are incomplete', () => {
    const partialV2 = {
      version: 2,
      ...valid,
      layer0Rules: 'only one v2 field',
    };
    const p = parseProfileWithFallback(JSON.stringify(partialV2));
    expect(p.summary).toBe(valid.summary);
    expect(p.version).toBeUndefined();
  });
});
