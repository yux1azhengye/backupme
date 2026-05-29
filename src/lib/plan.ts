import type { Dimension } from './types';
import { BACKBONE_QUESTIONS, DIMENSION_ORDER, FOLLOWUP_ALLOCATION } from './questions';

export type Slot =
  | { index: number; kind: 'backbone'; dimension: Dimension; questionKey: string }
  | { index: number; kind: 'followup'; dimension: Dimension; followupIndex: number };

export function buildPlan(): Slot[] {
  const slots: Slot[] = [];
  let index = 0;
  for (const dim of DIMENSION_ORDER) {
    for (const q of BACKBONE_QUESTIONS.filter((x) => x.dimension === dim)) {
      slots.push({ index: index++, kind: 'backbone', dimension: dim, questionKey: q.key });
    }
    const n = FOLLOWUP_ALLOCATION[dim] ?? 0;
    for (let i = 0; i < n; i++) {
      slots.push({ index: index++, kind: 'followup', dimension: dim, followupIndex: i });
    }
  }
  return slots;
}

export const TOTAL_QUESTIONS = buildPlan().length;

export function slotAt(index: number): Slot | undefined {
  return buildPlan()[index];
}
