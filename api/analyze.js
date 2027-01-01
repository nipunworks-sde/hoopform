export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const { code, hand, frames } = req.body || {};
  if (!process.env.APP_CODE || code !== process.env.APP_CODE) return res.status(401).json({ error: 'Wrong passcode.' });
  if (!Array.isArray(frames) || !frames.length || frames.length > 16) return res.status(400).json({ error: 'Bad video data.' });

  const prompt = `You are a basketball shooting coach. These are frames in time order from one shot by a ${hand === 'Left' ? 'left' : 'right'}-handed shooter.
Check stance, knee bend, elbow alignment, release point, arc, follow-through and balance. Explain each fix with physics (force transfer, projectile motion, backspin, centre of mass) in simple words.
Only judge what is visible. Do not invent exact angles or speeds. If this is not a basketball shot or the view is too poor, say so in summary and return empty lists.
Reply as JSON: {"summary":string,"good":[string],"fixes":[{"issue":string,"fix":string,"physics":string,"drill":string}]} with at most 3 fixes.`;

  const parts = [{ text: prompt }];
  for (const f of frames) parts.push({ text: `t=${f.t}s` }, { inline_data: { mime_type: 'image/jpeg', data: f.data } });

  const model = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
      body: JSON.stringify({ contents: [{ parts }], generationConfig: { responseMimeType: 'application/json' } }),
    });
    const data = await r.json();
    if (!r.ok) {
      console.error(data);
      return res.status(502).json({ error: r.status === 429 || r.status === 503 ? 'AI is busy. Try again in a minute.' : `AI error ${r.status}. Check key and model.` });
    }
    const text = data.candidates[0].content.parts.map(p => p.text || '').join('');
    res.status(200).json(JSON.parse(text));
  } catch (e) {
    console.error(e);
    res.status(502).json({ error: 'Could not get feedback. Try again.' });
  }
}
