import 'dotenv/config';

const key = process.env.DEEPSEEK_API_KEY;
for (const model of ['deepseek-v4-flash', 'deepseek-v4-pro']) {
  const r = await fetch('https://api.deepseek.com/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      messages: [{ role: 'user', content: '只回复：你好' }],
      stream: true,
    }),
  });
  console.log(model, 'status', r.status);
  const text = await r.text();
  const lines = text.split('\n').filter((l) => l.includes('data:')).slice(0, 5);
  console.log(lines.join('\n'));
  console.log('---');
}
