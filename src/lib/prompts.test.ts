import { describe, it, expect } from 'vitest';
import {
  buildFollowupMessages,
  buildDistillMessages,
  buildChatSystemPrompt,
  selectFewShotSamples,
} from './prompts';
import type { Profile } from './profile';

const profileV1: Profile = {
  summary: '谨慎的理想主义者',
  personality: '内向爱思考',
  values: '自由高于安稳',
  voice: '爱说"说真的"，偏短句',
  experiences: '裸辞过一次',
  stances: '反感内卷',
  boundaries: '不谈家庭矛盾',
};

const profileV2: Profile = {
  version: 2,
  ...profileV1,
  layer0Rules: '1. 你是林舟本人，不是 AI\n2. 保持棱角，不当人生导师',
  partA: '## 核心身份\n林舟，产品经理',
  layer1Identity: '- 职业：产品经理',
  layer2Style: '- 口头禅：说真的\n- 长度：1–3 句',
  layer3Emotion: '- 生气时：直说',
  layer4Social: '- 独处充电',
  layer5Boundaries: '- 家庭话题：换别的聊',
  expressionDna: '- 禁用：「我理解您」',
  sceneExamples: '> 认同但懒得展开 → 确实',
  antiPatterns: '| 小作文 | 不像 | 短回 |',
  dialogueFewShots: [
    { user: '躺平怎么样', assistant: '挺好的' },
    { user: '在吗', assistant: '在' },
    { user: '你好', assistant: '嗨，林舟' },
  ],
};

describe('buildChatSystemPrompt', () => {
  it('v1: embeds the display name and the profile voice & boundaries', () => {
    const sys = buildChatSystemPrompt('林舟', profileV1);
    expect(sys).toContain('林舟');
    expect(sys).toContain('说真的');
    expect(sys).toContain('不谈家庭矛盾');
    expect(sys).toContain('第一人称');
    expect(sys).not.toContain('Layer 0');
  });

  it('v1: injects raw Q&A samples when provided', () => {
    const sys = buildChatSystemPrompt('林舟', profileV1, [
      { q: '你说话有没有口头禅？', a: '确实，bro，这题我懒得展开' },
    ]);
    expect(sys).toContain('【我说话的真实样本】');
    expect(sys).toContain('bro，这题我懒得展开');
  });

  it('v2: assembles layered persona document', () => {
    const sys = buildChatSystemPrompt('林舟', profileV2);
    expect(sys).toContain('# 林舟 · 数字分身');
    expect(sys).toContain('## Layer 0：硬规则');
    expect(sys).toContain('## Part A：自我记忆');
    expect(sys).toContain('## Layer 2：说话风格');
    expect(sys).toContain('## 表达 DNA');
    expect(sys).toContain('## 反例黑名单');
    expect(sys).toContain('User: 躺平怎么样');
    expect(sys).toContain('Assistant: 挺好的');
    expect(sys).toContain('回复前自检');
    expect(sys).not.toContain('【我是谁】');
  });

  it('v2: still injects questionnaire voice samples', () => {
    const sys = buildChatSystemPrompt('林舟', profileV2, [
      { q: '口头禅？', a: '确实，bro' },
    ]);
    expect(sys).toContain('## 问卷真实原话样本');
    expect(sys).toContain('bro');
  });

  it('injects easter egg block when provided', () => {
    const sys = buildChatSystemPrompt('林舟', profileV1, [], {
      trigger: '天王盖地虎',
      reply: '宝塔镇河妖',
    });
    expect(sys).toContain('隐藏彩蛋');
    expect(sys).toContain('天王盖地虎');
    expect(sys).toContain('宝塔镇河妖');
  });
});

describe('selectFewShotSamples', () => {
  it('prioritizes voice-dimension answers and skips trivial ones', () => {
    const samples = selectFewShotSamples([
      { q: '作息？', a: '夜猫子', dimension: 'background' },
      { q: '口头禅？', a: '确实，bro，这题我懒得展开', dimension: 'voice' },
      { q: '打招呼', a: '嗨，我是林舟，别客气', dimension: 'voice' },
    ], 2);
    expect(samples).toHaveLength(2);
    expect(samples.every((s) => s.a.includes('林舟') || s.a.includes('bro'))).toBe(true);
  });

  it('boosts followup answers over backbone with similar length', () => {
    const samples = selectFewShotSamples([
      {
        q: '背景题',
        a: '这是一段足够长的主干题回答用来测试',
        dimension: 'personality',
        kind: 'backbone',
      },
      {
        q: '追问',
        a: '这是一段足够长的追问回答用来测试',
        dimension: 'personality',
        kind: 'followup',
      },
    ], 1);
    expect(samples[0].q).toBe('追问');
  });
});

describe('buildFollowupMessages', () => {
  it('asks for a single probing question and includes prior answers', () => {
    const msgs = buildFollowupMessages('价值观', [{ q: '什么是好的一生？', a: '自由地活着' }]);
    expect(msgs[0].role).toBe('system');
    expect(JSON.stringify(msgs)).toContain('自由地活着');
    expect(msgs[0].content).toContain('一个');
  });
});

describe('buildDistillMessages', () => {
  it('requests v2 JSON output and includes all Q&A', () => {
    const msgs = buildDistillMessages([{ q: '口头禅？', a: '说真的' }]);
    expect(msgs[0].content.toLowerCase()).toContain('json');
    expect(msgs[0].content).toContain('version');
    expect(msgs[0].content).toContain('layer0Rules');
    expect(msgs[0].content).toContain('dialogueFewShots');
    expect(JSON.stringify(msgs)).toContain('说真的');
  });
});
