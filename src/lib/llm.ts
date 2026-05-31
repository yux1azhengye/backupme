export type Role = 'system' | 'user' | 'assistant';

export interface ChatMsg {
  role: Role;
  content: string;
}

export interface CompleteOptions {
  json?: boolean;
  /** 启用 deepseek-v4-pro 思考模式（蒸馏等重任务建议开启） */
  thinking?: boolean;
  reasoningEffort?: 'low' | 'medium' | 'high';
}

export interface LLMClient {
  /** 一次性补全。json=true 时要求模型返回 JSON 对象。 */
  complete(messages: ChatMsg[], opts?: CompleteOptions): Promise<string>;
  /** 流式补全，逐段产出文本增量。 */
  stream(messages: ChatMsg[]): AsyncIterable<string>;
}

/** OpenAI 兼容端点，见 https://api.deepseek.com */
const DEEPSEEK_URL = 'https://api.deepseek.com/v1/chat/completions';
/** 蒸馏（思考模式） */
const DISTILL_MODEL = process.env.DEEPSEEK_MODEL ?? 'deepseek-v4-pro';
/** 访客对话流式、AI 追问等轻量任务（非思考；对应原 deepseek-chat，2026/07/24 起请用 v4-flash） */
const FAST_MODEL = process.env.DEEPSEEK_CHAT_MODEL ?? 'deepseek-v4-flash';

function extractContent(data: unknown): string {
  const msg = (data as {
    choices?: { message?: { content?: string | null; reasoning_content?: string | null } }[];
  })?.choices?.[0]?.message;
  const content = msg?.content;
  if (typeof content === 'string' && content.trim() !== '') return content.trim();

  // thinking + json 模式下，偶发正式 content 为空，JSON 在 reasoning 末尾
  const reasoning = msg?.reasoning_content;
  if (typeof reasoning === 'string' && reasoning.trim()) {
    const fenced = /```(?:json)?\s*([\s\S]*?)\s*```/i.exec(reasoning);
    if (fenced?.[1]?.trim()) return fenced[1].trim();
    const start = reasoning.indexOf('{');
    const end = reasoning.lastIndexOf('}');
    if (start >= 0 && end > start) {
      const candidate = reasoning.slice(start, end + 1).trim();
      if (candidate.startsWith('{')) return candidate;
    }
  }

  throw new Error('DeepSeek returned no content');
}

function extractStreamDelta(json: unknown): string {
  const delta = (json as { choices?: { delta?: { content?: string | null; reasoning_content?: string | null } }[] })
    ?.choices?.[0]?.delta;
  if (!delta) return '';
  // 只输出正式回复；绝不把 reasoning_content（内心推理）展示给用户
  if (typeof delta.content === 'string' && delta.content.length > 0) return delta.content;
  return '';
}

export function createDeepSeekClient(apiKey: string): LLMClient {
  async function call(
    messages: ChatMsg[],
    opts: {
      model: string;
      json: boolean;
      stream: boolean;
      thinking: boolean;
      reasoningEffort: string;
    },
  ) {
    const body: Record<string, unknown> = {
      model: opts.model,
      messages,
      stream: opts.stream,
    };
    if (opts.json) {
      body.response_format = { type: 'json_object' };
    }
    if (opts.thinking) {
      body.reasoning_effort = opts.reasoningEffort;
      body.thinking = { type: 'enabled' };
    }
    return fetch(DEEPSEEK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
    });
  }

  return {
    async complete(messages, opts) {
      const thinking = opts?.thinking ?? false;
      const res = await call(messages, {
        model: thinking ? DISTILL_MODEL : FAST_MODEL,
        json: opts?.json ?? false,
        stream: false,
        thinking,
        reasoningEffort: opts?.reasoningEffort ?? 'high',
      });
      if (!res.ok) {
        throw new Error(`DeepSeek error ${res.status}: ${await res.text()}`);
      }
      const data = await res.json();
      return extractContent(data);
    },

    async *stream(messages) {
      const res = await call(messages, {
        model: FAST_MODEL,
        json: false,
        stream: true,
        thinking: false,
        reasoningEffort: 'high',
      });
      if (!res.ok || !res.body) {
        const detail = await res.text().catch(() => '');
        throw new Error(`DeepSeek stream error ${res.status}: ${detail}`);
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
            const delta = extractStreamDelta(json);
            if (delta.length > 0) yield delta;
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
