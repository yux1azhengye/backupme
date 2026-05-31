import type { Dimension, QuestionType } from './types';
import type { LLMClient } from './llm';
import type { Profile } from './profile';
import { parseProfileWithFallback } from './profile';
import { buildPlan, TOTAL_QUESTIONS } from './plan';
import { BACKBONE_QUESTIONS, DIMENSION_LABEL, FALLBACK_FOLLOWUPS } from './questions';
import { buildDistillMessages, buildFollowupMessages, type QA } from './prompts';

export interface AnswerInput {
  dimension: Dimension;
  questionText: string;
  answerText: string;
}

export interface NextQuestion {
  index: number;
  kind: 'backbone' | 'followup';
  dimension: Dimension;
  type: QuestionType;
  text: string;
  options?: string[];
  hint?: string;
  questionKey?: string;
}

async function generateFollowup(
  llm: LLMClient,
  dimension: Dimension,
  pairs: QA[],
): Promise<string> {
  const text = (await llm.complete(buildFollowupMessages(DIMENSION_LABEL[dimension], pairs))).trim();
  if (!text) throw new Error('empty followup');
  return text;
}

export async function resolveNextQuestion(
  llm: LLMClient,
  answers: AnswerInput[],
): Promise<NextQuestion | null> {
  const answeredCount = answers.length;
  if (answeredCount >= TOTAL_QUESTIONS) return null;

  const slot = buildPlan()[answeredCount];

  if (slot.kind === 'backbone') {
    const q = BACKBONE_QUESTIONS.find((x) => x.key === slot.questionKey)!;
    if (q.type === 'choice') {
      return {
        index: slot.index, kind: 'backbone', dimension: q.dimension,
        type: 'choice', text: q.text, options: q.options, questionKey: q.key,
      };
    }
    return {
      index: slot.index, kind: 'backbone', dimension: q.dimension,
      type: 'text', text: q.text, hint: q.hint, questionKey: q.key,
    };
  }

  // followup slot
  const pairs: QA[] = answers
    .filter((a) => a.dimension === slot.dimension)
    .map((a) => ({ q: a.questionText, a: a.answerText }));

  let text: string;
  try {
    text = await generateFollowup(llm, slot.dimension, pairs);
  } catch {
    text = FALLBACK_FOLLOWUPS[slot.dimension];
  }

  return {
    index: slot.index, kind: 'followup', dimension: slot.dimension,
    type: 'text', text, hint: '凭直觉说说就好',
  };
}

export async function distill(llm: LLMClient, answers: AnswerInput[]): Promise<Profile> {
  const pairs: QA[] = answers.map((a) => ({ q: a.questionText, a: a.answerText }));
  const raw = await llm.complete(buildDistillMessages(pairs), {
    json: true,
    thinking: true,
    reasoningEffort: 'high',
  });
  return parseProfileWithFallback(raw);
}
