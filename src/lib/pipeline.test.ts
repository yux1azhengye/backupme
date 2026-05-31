import { describe, it, expect } from 'vitest';
import { resolveNextQuestion, distill, type AnswerInput } from './pipeline';
import { FALLBACK_FOLLOWUPS } from './questions';
import type { ChatMsg, LLMClient } from './llm';

function fakeLLM(opts: { complete?: (m: ChatMsg[]) => string; fail?: boolean }): LLMClient {
  return {
    async complete(messages) {
      if (opts.fail) throw new Error('boom');
      return opts.complete ? opts.complete(messages) : 'ok';
    },
    async *stream() {
      yield 'x';
    },
  };
}

const validProfileJson = JSON.stringify({
  version: 2,
  summary: 's', personality: 'p', values: 'v', voice: 'vo',
  experiences: 'e', stances: 'st', boundaries: 'b',
  layer0Rules: 'r0', partA: 'pa', layer1Identity: 'l1', layer2Style: 'l2',
  layer3Emotion: 'l3', layer4Social: 'l4', layer5Boundaries: 'l5',
  expressionDna: 'dna', sceneExamples: 'sc', antiPatterns: 'ap',
  dialogueFewShots: [
    { user: 'u1', assistant: 'a1' },
    { user: 'u2', assistant: 'a2' },
    { user: 'u3', assistant: 'a3' },
  ],
});

function answersForBackgroundBackbone(): AnswerInput[] {
  // background 维度有 8 道主干题，填满后下一槽位就是 background 的追问
  return Array.from({ length: 8 }, (_, i) => ({
    dimension: 'background',
    questionText: `q${i}`,
    answerText: `a${i}`,
  }));
}

describe('resolveNextQuestion', () => {
  it('returns the first backbone question when no answers yet', async () => {
    const q = await resolveNextQuestion(fakeLLM({}), []);
    expect(q?.kind).toBe('backbone');
    expect(q?.questionKey).toBe('bg_1');
    expect(q?.index).toBe(0);
  });

  it('returns an AI followup (text question) after a dimension backbone is done', async () => {
    const llm = fakeLLM({ complete: () => '你刚才提到的家乡，最想念那里的什么？' });
    const q = await resolveNextQuestion(llm, answersForBackgroundBackbone());
    expect(q?.kind).toBe('followup');
    expect(q?.type).toBe('text');
    expect(q?.text).toContain('最想念');
  });

  it('falls back to a static followup when the LLM fails', async () => {
    const q = await resolveNextQuestion(fakeLLM({ fail: true }), answersForBackgroundBackbone());
    expect(q?.kind).toBe('followup');
    expect(q?.text).toBe(FALLBACK_FOLLOWUPS.background);
  });

  it('returns null when all 100 answered', async () => {
    const all = Array.from({ length: 100 }, () => ({
      dimension: 'background', questionText: 'q', answerText: 'a',
    })) as AnswerInput[];
    expect(await resolveNextQuestion(fakeLLM({}), all)).toBeNull();
  });
});

describe('distill', () => {
  it('returns a validated profile from valid JSON', async () => {
    const profile = await distill(fakeLLM({ complete: () => validProfileJson }), [
      { dimension: 'voice', questionText: '口头禅', answerText: '说真的' },
    ]);
    expect(profile.summary).toBe('s');
    expect(profile.version).toBe(2);
  });

  it('throws when the model returns invalid profile JSON', async () => {
    await expect(
      distill(fakeLLM({ complete: () => '{"summary":"only"}' }), []),
    ).rejects.toThrow();
  });
});
