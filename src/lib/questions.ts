import type { BackboneQuestion, Dimension } from './types';

export const DIMENSION_ORDER: Dimension[] = [
  'background', 'personality', 'values', 'experiences',
  'relationships', 'tastes', 'voice', 'stances',
];

export const DIMENSION_LABEL: Record<Dimension, string> = {
  background: '基本背景',
  personality: '性格',
  values: '价值观',
  experiences: '人生经历',
  relationships: '人际关系',
  tastes: '喜好品味',
  voice: '说话风格',
  stances: '观点态度',
};

// 各维度追问名额，合计 30；与 70 道主干题合计恰好 100。
export const FOLLOWUP_ALLOCATION: Record<Dimension, number> = {
  background: 2,
  personality: 5,
  values: 5,
  experiences: 5,
  relationships: 4,
  tastes: 3,
  voice: 3,
  stances: 3,
};

// 追问生成失败时的兜底问题（保证槽位被填、流程不阻塞）。
export const FALLBACK_FOLLOWUPS: Record<Dimension, string> = {
  background: '关于你的成长背景，还有什么是你觉得很重要、但前面没提到的？',
  personality: '回头看你前面的回答，你觉得自己性格里最矛盾的一点是什么？',
  values: '在你刚才说的这些价值里，如果只能守住一个，你会守哪个？为什么？',
  experiences: '前面聊到的经历里，哪一段对今天的你影响最大？',
  relationships: '关于人和人之间的关系，你有没有一条自己总结出来的"规律"？',
  tastes: '你的这些喜好背后，有没有一个共同的"调性"？说说看。',
  voice: '如果让你模仿自己平时说话，再随便说两句你最自然的表达。',
  stances: '你刚才表达的这些看法里，哪一个是你最近才真正想明白的？',
};

export const BACKBONE_QUESTIONS: BackboneQuestion[] = [
  // —— background (8) ——
  { key: 'bg_1', dimension: 'background', type: 'text', text: '你出生和长大的地方是哪里？那里给你留下最深的印记是什么？', hint: '可以写一个画面、一种气味，或一句常听到的话…' },
  { key: 'bg_2', dimension: 'background', type: 'text', text: '用三个词形容你的家庭氛围。', hint: '例如：热闹、克制、自由…' },
  { key: 'bg_3', dimension: 'background', type: 'text', text: '你现在主要在做什么（工作 / 学习 / 生活状态）？', hint: '一两句话介绍就好' },
  { key: 'bg_4', dimension: 'background', type: 'choice', text: '你的作息更偏向？', options: ['早起型', '夜猫子', '不固定'] },
  { key: 'bg_5', dimension: 'background', type: 'choice', text: '你的精力来源更偏向？', options: ['独处充电', '社交充电', '两者都需要'] },
  { key: 'bg_6', dimension: 'background', type: 'choice', text: '你现在生活的城市是你主动选择的吗？', options: ['是我选的', '被动留下', '还在漂'] },
  { key: 'bg_7', dimension: 'background', type: 'text', text: '钱对现在的你意味着什么？', hint: '安全感？自由？还是别的？' },
  { key: 'bg_8', dimension: 'background', type: 'text', text: '如果要快速介绍自己，你会怎么说？', hint: '想象在一个陌生场合开口的第一句' },

  // —— personality (12) ——
  { key: 'pe_1', dimension: 'personality', type: 'choice', text: '周末更想要哪一种？', options: ['一个人安静地待着', '约上三五好友热闹一场', '看心情，两种都要一点'] },
  { key: 'pe_2', dimension: 'personality', type: 'choice', text: '面对突发变化你通常？', options: ['兴奋地迎接', '先焦虑再适应', '本能抗拒'] },
  { key: 'pe_3', dimension: 'personality', type: 'choice', text: '做决定时你更依赖？', options: ['直觉', '理性分析', '问别人'] },
  { key: 'pe_4', dimension: 'personality', type: 'choice', text: '你更容易被什么击中？', options: ['逻辑', '情感', '美感'] },
  { key: 'pe_5', dimension: 'personality', type: 'text', text: '别人眼中的你和真实的你差距大吗？差在哪？', hint: '可以举一个常被误会的例子' },
  { key: 'pe_6', dimension: 'personality', type: 'text', text: '你最明显的一个缺点是什么？', hint: '诚实一点，越具体越好' },
  { key: 'pe_7', dimension: 'personality', type: 'text', text: '你最不愿被人误解的一点是什么？', hint: '' },
  { key: 'pe_8', dimension: 'personality', type: 'text', text: '压力大的时候你会变成什么样？', hint: '行为上、情绪上的变化' },
  { key: 'pe_9', dimension: 'personality', type: 'text', text: '你是更愿意冒险还是求稳的人？举个例子。', hint: '' },
  { key: 'pe_10', dimension: 'personality', type: 'choice', text: '你容易记仇吗？', options: ['很容易', '会，但会放下', '基本不会'] },
  { key: 'pe_11', dimension: 'personality', type: 'text', text: '独处时你脑子里最常出现的念头是？', hint: '' },
  { key: 'pe_12', dimension: 'personality', type: 'text', text: '什么事能让你瞬间能量满格？', hint: '' },

  // —— values (10) ——
  { key: 'va_1', dimension: 'values', type: 'text', text: '你做过最违背主流、但自己一点都不后悔的决定是什么？', hint: '用你自己的话写，越具体越好…' },
  { key: 'va_2', dimension: 'values', type: 'text', text: '你最看不惯哪种人？', hint: '' },
  { key: 'va_3', dimension: 'values', type: 'text', text: '对你来说，什么是"过得好的一生"？', hint: '' },
  { key: 'va_4', dimension: 'values', type: 'choice', text: '诚实和善意冲突时你选哪个？', options: ['诚实', '善意', '看情况'] },
  { key: 'va_5', dimension: 'values', type: 'text', text: '你愿意为了什么牺牲安稳？', hint: '' },
  { key: 'va_6', dimension: 'values', type: 'text', text: '你心里有没有不可触碰的底线？是什么？', hint: '' },
  { key: 'va_7', dimension: 'values', type: 'choice', text: '自由和归属，你更需要哪个？', options: ['自由', '归属', '都要'] },
  { key: 'va_8', dimension: 'values', type: 'text', text: '你怎么看待"成功"这个词？', hint: '' },
  { key: 'va_9', dimension: 'values', type: 'text', text: '如果只能留给后代一句话，你想说什么？', hint: '' },
  { key: 'va_10', dimension: 'values', type: 'text', text: '你最近改变过的一个重要看法是什么？', hint: '' },

  // —— experiences (10) ——
  { key: 'ex_1', dimension: 'experiences', type: 'text', text: '讲一件改变了你的事。', hint: '把它当成一个小故事讲出来' },
  { key: 'ex_2', dimension: 'experiences', type: 'text', text: '你人生中最骄傲的时刻？', hint: '' },
  { key: 'ex_3', dimension: 'experiences', type: 'text', text: '最低谷的一段日子是怎么熬过来的？', hint: '' },
  { key: 'ex_4', dimension: 'experiences', type: 'text', text: '有没有一件你一直没敢做的事？', hint: '' },
  { key: 'ex_5', dimension: 'experiences', type: 'text', text: '你失去过什么、让你很久无法释怀？', hint: '' },
  { key: 'ex_6', dimension: 'experiences', type: 'text', text: '童年里有没有一个反复出现的画面？', hint: '' },
  { key: 'ex_7', dimension: 'experiences', type: 'text', text: '你做过最勇敢的一件事？', hint: '' },
  { key: 'ex_8', dimension: 'experiences', type: 'text', text: '有没有一个人彻底改变了你的轨迹？', hint: '' },
  { key: 'ex_9', dimension: 'experiences', type: 'text', text: '你最想重来一次的选择是？', hint: '' },
  { key: 'ex_10', dimension: 'experiences', type: 'text', text: '最近一次让你热泪盈眶是因为什么？', hint: '' },

  // —— relationships (8) ——
  { key: 're_1', dimension: 'relationships', type: 'text', text: '在亲密关系里你最看重什么？', hint: '' },
  { key: 're_2', dimension: 'relationships', type: 'text', text: '你怎么对待朋友？', hint: '' },
  { key: 're_3', dimension: 'relationships', type: 'choice', text: '你更倾向于主动联系还是被动等待？', options: ['主动', '被动', '看人'] },
  { key: 're_4', dimension: 'relationships', type: 'choice', text: '你信任别人是快还是慢？', options: ['很快', '很慢', '看直觉'] },
  { key: 're_5', dimension: 'relationships', type: 'text', text: '和家人的关系，你想用一句话怎么描述？', hint: '' },
  { key: 're_6', dimension: 'relationships', type: 'choice', text: '你怎么处理冲突？', options: ['正面沟通', '冷处理', '尽量回避'] },
  { key: 're_7', dimension: 'relationships', type: 'text', text: '有没有一段关系你很后悔没有维护好？', hint: '' },
  { key: 're_8', dimension: 'relationships', type: 'choice', text: '别人向你倾诉时，你通常？', options: ['给建议', '只倾听', '看情况'] },

  // —— tastes (8) ——
  { key: 'ta_1', dimension: 'tastes', type: 'text', text: '你最近反复在听 / 看 / 读的是什么？', hint: '' },
  { key: 'ta_2', dimension: 'tastes', type: 'text', text: '一个你愿意安利给所有人的东西。', hint: '' },
  { key: 'ta_3', dimension: 'tastes', type: 'text', text: '哪个作品 / 人说出了你想说却没说出的话？', hint: '你的"嘴替"' },
  { key: 'ta_4', dimension: 'tastes', type: 'choice', text: '你更偏好的氛围？', options: ['热闹鲜艳', '安静素净', '混搭'] },
  { key: 'ta_5', dimension: 'tastes', type: 'choice', text: '旅行你更想要？', options: ['深度待一处', '打卡多地', '随性走'] },
  { key: 'ta_6', dimension: 'tastes', type: 'text', text: '有没有一个小众爱好？', hint: '' },
  { key: 'ta_7', dimension: 'tastes', type: 'text', text: '你愿意花大钱在什么上？', hint: '' },
  { key: 'ta_8', dimension: 'tastes', type: 'text', text: '什么样的审美会让你一眼心动？', hint: '' },

  // —— voice (8) ——
  { key: 'vo_1', dimension: 'voice', type: 'text', text: '你说话有没有口头禅？是什么？', hint: '' },
  { key: 'vo_2', dimension: 'voice', type: 'text', text: '你打字爱用语气词 / 表情 / 标点吗？举个例子。', hint: '比如"哈哈哈""……""啊这"' },
  { key: 'vo_3', dimension: 'voice', type: 'choice', text: '你更喜欢直接还是委婉的表达？', options: ['直接', '委婉', '看场合'] },
  { key: 'vo_4', dimension: 'voice', type: 'text', text: '你开玩笑的方式是怎样的？', hint: '冷幽默？自嘲？玩梗？' },
  { key: 'vo_5', dimension: 'voice', type: 'text', text: '你生气时说话会变成什么样？', hint: '' },
  { key: 'vo_6', dimension: 'voice', type: 'text', text: '有没有几个你常挂嘴边的词？', hint: '' },
  { key: 'vo_7', dimension: 'voice', type: 'choice', text: '你说话 / 写东西偏长还是偏短？', options: ['长篇大论', '言简意赅', '看心情'] },
  { key: 'vo_8', dimension: 'voice', type: 'text', text: '用你自己的语气，跟刚认识的人打个招呼试试。', hint: '直接把你会说的话打出来' },

  // —— stances (6) ——
  { key: 'st_1', dimension: 'stances', type: 'text', text: '你怎么看待"内卷"？', hint: '' },
  { key: 'st_2', dimension: 'stances', type: 'choice', text: '对 AI 取代人，你更偏？', options: ['乐观', '悲观', '复杂，说不清'] },
  { key: 'st_3', dimension: 'stances', type: 'text', text: '你怎么看"躺平"？', hint: '' },
  { key: 'st_4', dimension: 'stances', type: 'text', text: '婚姻和生育对你是必选项吗？', hint: '' },
  { key: 'st_5', dimension: 'stances', type: 'text', text: '你怎么看待网络上的争论？', hint: '' },
  { key: 'st_6', dimension: 'stances', type: 'text', text: '有没有一个你和大多数人观点相反的话题？', hint: '' },
];
