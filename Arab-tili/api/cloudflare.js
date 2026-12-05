export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: { message: 'Faqat POST so‘rovi ruxsat etilgan' } });
  }

  try {
    const bodyData = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const { accountId, token, mode = 'chat', messages, prompt, base64 } = bodyData;

    const cleanAccountId = String(accountId || '').trim();
    const cleanToken = String(token || '').trim();

    if (!cleanAccountId || !cleanToken) {
      return res.status(400).json({ error: { message: 'Cloudflare Account ID va API Token kerak' } });
    }

    let model = '@cf/meta/llama-3.1-8b-instruct';
    let cfBody = {};

    if (mode === 'audio') {
      if (!base64) {
        return res.status(400).json({ error: { message: 'Ovozli fayl topilmadi' } });
      }
      model = '@cf/openai/whisper-large-v3-turbo';
      cfBody = { audio: base64 };
    } else if (mode === 'vision') {
      if (!base64) {
        return res.status(400).json({ error: { message: 'Rasm fayli topilmadi' } });
      }
      model = '@cf/meta/llama-3.2-11b-vision-instruct';
      const imgUrl = base64.startsWith('data:') ? base64 : ('data:image/jpeg;base64,' + base64);
      cfBody = {
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: prompt || 'Rasmdagi matnni o‘qi' },
              { type: 'image_url', image_url: { url: imgUrl } }
            ]
          }
        ]
      };
    } else {
      cfBody = {
        messages: Array.isArray(messages) && messages.length
          ? messages
          : [{ role: 'user', content: prompt || 'Salom' }]
      };
    }

    const cfRes = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(cleanAccountId)}/ai/run/${model}`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${cleanToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(cfBody)
      }
    );

    const data = await cfRes.json().catch(() => ({}));

    if (!cfRes.ok || data.success === false) {
      const msg =
        (data.errors && data.errors[0] && data.errors[0].message) ||
        (data.error && data.error.message) ||
        `Cloudflare xatosi (HTTP ${cfRes.status})`;
      return res.status(cfRes.status || 500).json({ error: { message: msg } });
    }

    const result = data.result || {};
    const text =
      result.response ||
      result.text ||
      (result.choices && result.choices[0] && result.choices[0].message && result.choices[0].message.content) ||
      '';

    return res.status(200).json({ text });
  } catch (err) {
    return res.status(500).json({ error: { message: err.message || 'Server xatosi' } });
  }
}
