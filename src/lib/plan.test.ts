import { describe, it, expect } from 'vitest';
import { buildPlan, TOTAL_QUESTIONS, slotAt } from './plan';

describe('buildPlan', () => {
  it('produces exactly 100 slots', () => {
    expect(buildPlan().length).toBe(TOTAL_QUESTIONS);
    expect(TOTAL_QUESTIONS).toBe(100);
  });

  it('starts with the first background backbone question', () => {
    const first = buildPlan()[0];
    expect(first.kind).toBe('backbone');
    expect(first.dimension).toBe('background');
    expect(first).toMatchObject({ index: 0, questionKey: 'bg_1' });
  });

  it('places all backbone slots of a dimension before its followup slots', () => {
    const plan = buildPlan();
    const bg = plan.filter((s) => s.dimension === 'background');
    const lastBackbone = bg.map((s) => s.kind).lastIndexOf('backbone');
    const firstFollowup = bg.map((s) => s.kind).indexOf('followup');
    expect(firstFollowup).toBeGreaterThan(lastBackbone);
  });

  it('slotAt returns the slot for a valid index and undefined past the end', () => {
    expect(slotAt(0)?.index).toBe(0);
    expect(slotAt(99)?.index).toBe(99);
    expect(slotAt(100)).toBeUndefined();
  });
});
