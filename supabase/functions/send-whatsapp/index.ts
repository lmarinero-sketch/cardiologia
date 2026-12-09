// Supabase Edge Function: send-whatsapp
// Proxy server-side para BuilderBot Cloud (evita CORS y protege API Key)

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SUPABASE_SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const ENV_PROJECT_ID = Deno.env.get('BUILDERBOT_PROJECT_ID') ?? '';
const ENV_API_KEY = Deno.env.get('BUILDERBOT_API_KEY') ?? '';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function formatPhoneForWhatsApp(rawPhone: string): string {
  let clean = String(rawPhone || '').replace(/\D/g, '');
  if (!clean) return '';
  if (clean.startsWith('549') && clean.length === 13) return clean;
  if (clean.startsWith('549') && clean.length > 13) clean = clean.slice(3);
  else if (clean.startsWith('54') && clean.length >= 12) clean = clean.slice(2);
  clean = clean.replace(/^0+/, '');
  if (clean.startsWith('15') && clean.length <= 10) clean = '264' + clean.slice(2);
  if (clean.length > 10 && clean.includes('15')) {
    const idx = clean.indexOf('15');
    if (idx >= 2 && idx <= 4) clean = clean.slice(0, idx) + clean.slice(idx + 2);
  }
  if (clean.length > 10) clean = clean.slice(0, 10);
  return clean.length === 10 ? '549' + clean : clean;
}

async function getBuilderBotCredentials(overrideProjectId?: string, overrideApiKey?: string) {
  if (overrideProjectId && overrideApiKey) {
    return { projectId: overrideProjectId, apiKey: overrideApiKey };
  }
  if (ENV_PROJECT_ID && ENV_API_KEY) {
    return { projectId: ENV_PROJECT_ID, apiKey: ENV_API_KEY };
  }
  if (SUPABASE_URL && SUPABASE_SERVICE_KEY) {
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
    const { data } = await supabase
      .from('cardio_config')
      .select('key, value')
      .in('key', ['builderbot_api_key', 'builderbot_project_id']);
    const map: Record<string, string> = {};
    (data || []).forEach((r: { key: string; value: string }) => {
      map[r.key] = r.value;
    });
    if (map.builderbot_project_id && map.builderbot_api_key) {
      return { projectId: map.builderbot_project_id, apiKey: map.builderbot_api_key };
    }
  }
  throw new Error('Faltan credenciales de BuilderBot Cloud');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const { number, content, mediaUrl, checkIfExists = false, projectId, apiKey } = body || {};

    if (!number || !content) {
      return new Response(
        JSON.stringify({ success: false, error: 'number y content son obligatorios' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const creds = await getBuilderBotCredentials(projectId, apiKey);
    const normalized = formatPhoneForWhatsApp(number);

    const payload = {
      messages: {
        content,
        ...(mediaUrl ? { mediaUrl } : {}),
      },
      number: normalized,
      checkIfExists: Boolean(checkIfExists),
    };

    const res = await fetch(`https://app.builderbot.cloud/api/v2/${creds.projectId}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-builderbot': creds.apiKey,
      },
      body: JSON.stringify(payload),
    });

    const text = await res.text();
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = { raw: text };
    }

    if (!res.ok) {
      return new Response(
        JSON.stringify({
          success: false,
          error: parsed?.message || parsed?.error || `Error BuilderBot HTTP ${res.status}`,
          details: parsed,
        }),
        { status: res.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(JSON.stringify({ success: true, data: parsed, number: normalized }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ success: false, error: err instanceof Error ? err.message : String(err) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
