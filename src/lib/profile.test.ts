import { describe, it, expect } from 'vitest';
import { parseProfile, validateProfile, PROFILE_KEYS } from './profile';

const valid = {
  summary: '一个谨慎的理想主义者。',
  personality: '内向、敏感、爱思考。',
  values: '自由高于安稳。',
  voice: '爱用"其实""说真的"，偏短句。',
  experiences: '裸辞过一次（话题：工作）。',
  stances: '对内卷反感。',
  boundaries: '不愿谈家庭矛盾。',
};

describe('validateProfile', () => {
  it('accepts a complete profile', () => {
    expect(validateProfile(valid)).toEqual(valid);
  });

  it('rejects when a key is missing', () => {
    const rest = { ...valid };
    delete (rest as Partial<typeof valid>).boundaries;
    expect(() => validateProfile(rest)).toThrow(/boundaries/);
  });

  it('rejects when a key is empty', () => {
    expect(() => validateProfile({ ...valid, voice: '   ' })).toThrow(/voice/);
  });

  it('exposes the 7 expected keys', () => {
    expect(PROFILE_KEYS).toHaveLength(7);
  });
});

describe('parseProfile', () => {
  it('parses a JSON string into a profile', () => {
    expect(parseProfile(JSON.stringify(valid))).toEqual(valid);
  });

  it('throws on invalid JSON', () => {
    expect(() => parseProfile('not json')).toThrow(/JSON/);
  });
});
