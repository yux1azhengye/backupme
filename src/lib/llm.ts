export type Role = 'system' | 'user' | 'assistant';

export interface ChatMsg {
  role: Role;
  content: string;
}

export interface LLMClient {
  /** 一次性补全。json=true 时要求模型返回 JSON 对象。 */
  complete(messages: ChatMsg[], opts?: { json?: boolean }): Promise<string>;
  /** 流式补全，逐段产出文本增量。 */
  stream(messages: ChatMsg[]): AsyncIterable<string>;
}

const DEEPSEEK_URL = 'https://api.deepseek.com/v1/chat/completions';
const MODEL = 'deepseek-chat';

export function createDeepSeekClient(apiKey: string): LLMClient {
  async function call(messages: ChatMsg[], json: boolean, stream: boolean) {
    return fetch(DEEPSEEK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: MODEL,
        messages,
        stream,
        ...(json ? { response_format: { type: 'json_object' } } : {}),
      }),
    });
  }

  return {
    async complete(messages, opts) {
      const res = await call(messages, opts?.json ?? false, false);
      if (!res.ok) {
        throw new Error(`DeepSeek error ${res.status}: ${await res.text()}`);
      }
      const data = await res.json();
      const content = data?.choices?.[0]?.message?.content;
      if (typeof content !== 'string') throw new Error('DeepSeek returned no content');
      return content;
    },

    async *stream(messages) {
      const res = await call(messages, false, true);
      if (!res.ok || !res.body) {
        throw new Error(`DeepSeek stream error ${res.status}`);
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith('data:')) continue;
          const payload = trimmed.slice(5).trim();
          if (payload === '[DONE]') return;
          try {
            const json = JSON.parse(payload);
            const delta = json?.choices?.[0]?.delta?.content;
            if (typeof delta === 'string' && delta.length > 0) yield delta;
          } catch {
            // 忽略不完整/无关的 SSE 行
          }
        }
      }
    },
  };
}

export function getLLMClient(): LLMClient {
  const key = process.env.DEEPSEEK_API_KEY;
  if (!key || key.trim() === '') {
    throw new Error('缺少环境变量 DEEPSEEK_API_KEY');
  }
  return createDeepSeekClient(key);
}
