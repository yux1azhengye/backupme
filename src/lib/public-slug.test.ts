import { describe, it, expect } from 'vitest';
import { normalizePublicSlug } from './public-slug';

describe('normalizePublicSlug', () => {
  it('accepts valid slugs', () => {
    expect(normalizePublicSlug('xiaoming')).toBe('xiaoming');
    expect(normalizePublicSlug('My-Name')).toBe('my-name');
  });

  it('rejects too short or reserved', () => {
    expect(normalizePublicSlug('ab')).toBeNull();
    expect(normalizePublicSlug('api')).toBeNull();
    expect(normalizePublicSlug('-bad')).toBeNull();
  });
});
