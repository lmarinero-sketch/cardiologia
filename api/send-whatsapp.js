// Vercel Serverless Function: /api/send-whatsapp
// Proxy server-side para BuilderBot Cloud (evita CORS y protege la API Key)

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  try {
    const {
      number,
      content,
      mediaUrl,
      checkIfExists = false,
      projectId: overrideProjectId,
      apiKey: overrideApiKey,
    } = req.body || {};

    const projectId = overrideProjectId || process.env.BUILDERBOT_PROJECT_ID || process.env.VITE_BUILDERBOT_PROJECT_ID;
    const apiKey = overrideApiKey || process.env.BUILDERBOT_API_KEY || process.env.VITE_BUILDERBOT_API_KEY;

    if (!projectId || !apiKey) {
      return res.status(400).json({
        success: false,
        error: 'Faltan credenciales de BuilderBot (BUILDERBOT_PROJECT_ID / BUILDERBOT_API_KEY)',
      });
    }

    if (!number || !content) {
      return res.status(400).json({
        success: false,
        error: 'Los campos number y content son obligatorios',
      });
    }

    const payload = {
      messages: {
        content,
        ...(mediaUrl ? { mediaUrl } : {}),
      },
      number: String(number).replace(/\D/g, ''),
      checkIfExists: Boolean(checkIfExists),
    };

    const url = `https://app.builderbot.cloud/api/v2/${projectId}/messages`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-builderbot': apiKey,
      },
      body: JSON.stringify(payload),
    });

    const text = await response.text();
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = { raw: text };
    }

    if (!response.ok) {
      return res.status(response.status).json({
        success: false,
        error: parsed?.message || parsed?.error || `BuilderBot respondió HTTP ${response.status}`,
        details: parsed,
      });
    }

    return res.status(200).json({ success: true, data: parsed });
  } catch (err) {
    return res.status(500).json({
      success: false,
      error: err?.message || 'Error interno enviando WhatsApp',
    });
  }
}
