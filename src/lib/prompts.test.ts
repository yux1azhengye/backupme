import { describe, it, expect } from 'vitest';
import { buildFollowupMessages, buildDistillMessages, buildChatSystemPrompt } from './prompts';
import type { Profile } from './profile';

const profile: Profile = {
  summary: '谨慎的理想主义者',
  personality: '内向爱思考',
  values: '自由高于安稳',
  voice: '爱说"说真的"，偏短句',
  experiences: '裸辞过一次',
  stances: '反感内卷',
  boundaries: '不谈家庭矛盾',
};

describe('buildChatSystemPrompt', () => {
  it('embeds the display name and the profile voice & boundaries', () => {
    const sys = buildChatSystemPrompt('林舟', profile);
    expect(sys).toContain('林舟');
    expect(sys).toContain('说真的');
    expect(sys).toContain('不谈家庭矛盾');
    expect(sys).toContain('第一人称');
    expect(sys).toContain('不要输出');
    expect(sys).not.toContain('reasoning');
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
  it('requests JSON output and includes all Q&A', () => {
    const msgs = buildDistillMessages([{ q: '口头禅？', a: '说真的' }]);
    expect(msgs[0].content.toLowerCase()).toContain('json');
    expect(JSON.stringify(msgs)).toContain('说真的');
  });
});
