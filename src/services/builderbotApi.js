/**
 * BuilderBot Cloud WhatsApp API Service
 * Basado en el patrón de Sistema ADM-QUI (normalización argentina 549 + proxy anti-CORS)
 *
 * Endpoint BuilderBot Cloud:
 * POST https://app.builderbot.cloud/api/v2/{projectId}/messages
 * Header: x-api-builderbot: {apiKey}
 */

import { supabase, isSupabaseConfigured } from '../lib/supabase';

const DEFAULT_AREA_CODE = '264'; // San Juan, Argentina

export function normalizeArgentinePhone(phone) {
  if (!phone) return '';
  let clean = String(phone).replace(/\D/g, '');
  if (!clean) return '';

  if (clean.startsWith('549') && clean.length === 13) return clean;

  if (clean.startsWith('549') && clean.length > 13) {
    const inner = clean.slice(3);
    const idx15 = inner.indexOf('15');
    if (idx15 >= 2 && idx15 <= 4) {
      const cleaned = inner.slice(0, idx15) + inner.slice(idx15 + 2);
      if (cleaned.length === 10) return '549' + cleaned;
    }
    return '549' + inner.slice(0, 10);
  }

  if (clean.startsWith('54') && !clean.startsWith('549')) {
    clean = clean.slice(2);
  }

  clean = clean.replace(/^0+/, '');

  if (clean.startsWith('15') && clean.length <= 10) {
    clean = DEFAULT_AREA_CODE + clean.slice(2);
    return '549' + clean;
  }

  if (clean.length > 10 && clean.includes('15')) {
    const idx = clean.indexOf('15');
    if (idx >= 2 && idx <= 4) {
      clean = clean.slice(0, idx) + clean.slice(idx + 2);
    }
  }

  if (clean.length > 10) {
    clean = clean.slice(0, 10);
  }

  if (clean.length === 10 && !clean.startsWith('54')) {
    return '549' + clean;
  }

  return clean;
}

export function formatStudyWhatsAppMessage({ template, pacienteNombre, estudioLabel, fecha, conclusion }) {
  const base =
    template ||
    'Hola *{{paciente}}*, desde el consultorio del *Dr. Mariano Luna* le enviamos el informe de su estudio *{{estudio}}* realizado el {{fecha}}.\n\nAnte cualquier consulta, quedamos a su disposición.';

  let msg = base
    .replace(/\{\{paciente\}\}/gi, pacienteNombre || 'Paciente')
    .replace(/\{\{estudio\}\}/gi, estudioLabel || 'Estudio Cardiológico')
    .replace(/\{\{fecha\}\}/gi, fecha || '');

  if (conclusion && !msg.includes(conclusion) && msg.includes('{{conclusion}}')) {
    msg = msg.replace(/\{\{conclusion\}\}/gi, conclusion);
  }
  return msg;
}

/**
 * Envía un mensaje (texto + mediaUrl opcional) a través de BuilderBot Cloud.
 * Prioridad de transporte:
 * 1. Supabase Edge Function `send-whatsapp` (si Supabase está configurado)
 * 2. Proxy local de Vite `/api/builderbot/{projectId}/messages` (en `npm run dev`)
 * 3. Vercel Serverless Function `/api/send-whatsapp` (en producción)
 */
export async function sendWhatsAppViaBuilderBot({
  number,
  content,
  mediaUrl = '',
  checkIfExists = false,
  projectId,
  apiKey,
}) {
  const normalizedNumber = normalizeArgentinePhone(number);
  if (!normalizedNumber || normalizedNumber.length < 10) {
    throw new Error('Número de teléfono inválido. Verificá el formato (ej: 5492645438114).');
  }
  if (!content || !content.trim()) {
    throw new Error('El contenido del mensaje no puede estar vacío.');
  }

  const finalProjectId = projectId || import.meta.env.VITE_BUILDERBOT_PROJECT_ID || '';
  const finalApiKey = apiKey || import.meta.env.VITE_BUILDERBOT_API_KEY || '';
  if (!finalProjectId || !finalApiKey) {
    throw new Error('Faltan credenciales de BuilderBot Cloud (configuralas en Configuración o .env).');
  }

  // 1. Supabase Edge Function si Supabase está activo
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase.functions.invoke('send-whatsapp', {
        body: {
          number: normalizedNumber,
          content,
          ...(mediaUrl ? { mediaUrl } : {}),
          checkIfExists,
          projectId: finalProjectId,
          apiKey: finalApiKey,
        },
      });
      if (!error && data?.success) {
        return { success: true, number: normalizedNumber, via: 'supabase-edge', data: data.data };
      }
    } catch (e) {
      console.warn('[BuilderBot] Falló Edge Function, usando fallback proxy:', e);
    }
  }

  // 2. En desarrollo (Vite), usar proxy /api/builderbot (evita CORS al 100%)
  if (import.meta.env.DEV) {
    const payload = {
      messages: {
        content,
        ...(mediaUrl ? { mediaUrl } : {}),
      },
      number: normalizedNumber,
      checkIfExists: Boolean(checkIfExists),
    };

    const res = await fetch(`/api/builderbot/${finalProjectId}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-builderbot': finalApiKey,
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
      throw new Error(parsed?.message || parsed?.error || `BuilderBot respondió HTTP ${res.status}`);
    }

    return { success: true, number: normalizedNumber, via: 'vite-proxy', data: parsed };
  }

  // 3. Producción sin Supabase Edge: Vercel /api/send-whatsapp
  const res = await fetch('/api/send-whatsapp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      number: normalizedNumber,
      content,
      ...(mediaUrl ? { mediaUrl } : {}),
      checkIfExists,
      projectId: finalProjectId,
      apiKey: finalApiKey,
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) {
    throw new Error(data?.error || `Error al enviar WhatsApp (HTTP ${res.status})`);
  }

  return { success: true, number: normalizedNumber, via: 'vercel-api', data: data.data };
}
