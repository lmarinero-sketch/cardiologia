/**
 * Capa de datos unificada (Supabase cardio_* + Fallback IndexedDB local)
 * Sanitiza automáticamente campos DATE y NUMERIC vacíos ("" → null) para PostgreSQL.
 */

import { get, set } from 'idb-keyval';
import { v4 as uuidv4 } from 'uuid';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { DEFAULT_CONFIG, DEFAULT_PLANTILLAS } from '../data/clinicalPresets';

const KEYS = {
  pacientes: 'cardio_pacientes_v1',
  eco_doppler: 'cardio_eco_doppler_v1',
  vasos_sanguineos: 'cardio_vasos_sanguineos_v1',
  doppler_mmii: 'cardio_doppler_mmii_v1',
  whatsapp_logs: 'cardio_whatsapp_logs_v1',
  plantillas: 'cardio_plantillas_v1',
  config: 'cardio_config_v1',
};

const TABLE_MAP = {
  pacientes: 'cardio_pacientes',
  eco_doppler: 'cardio_eco_doppler',
  vasos_sanguineos: 'cardio_vasos_sanguineos',
  doppler_mmii: 'cardio_doppler_mmii',
  whatsapp_logs: 'cardio_whatsapp_logs',
};

const NUMERIC_FIELDS = new Set([
  'dtd_vi',
  'ds_vi',
  'fey',
  'septum_iv',
  'pared_posterior',
  'indice_masa_vi',
  'espesor_parietal_relativo',
  'auricula_izquierda',
  'area_ai',
  'raiz_aorta',
  'ventriculo_derecho',
  'onda_e',
  'onda_a',
  'onda_e_prima',
  'onda_a_prima',
  'velocidad_pico_aortica',
  'grad_max_aortico',
  'grad_medio_aortico',
  'area_valvular_aortica',
  'presion_sistolica_pulmonar',
  'grosor_miointimal_der',
  'vps_carotida_interna_der',
  'vpd_carotida_interna_der',
  'grosor_miointimal_izq',
  'vps_carotida_interna_izq',
  'vpd_carotida_interna_izq',
  'porcentaje_obstruccion',
]);

const DATE_FIELDS = new Set(['fecha_nacimiento', 'fecha', 'whatsapp_enviado_at']);

function sanitizeForPostgres(record) {
  const clean = {};
  for (const [k, v] of Object.entries(record)) {
    if (k.startsWith('_')) continue; // Omitir campos efímeros de UI (_tipo, _label)
    if (NUMERIC_FIELDS.has(k)) {
      if (v === '' || v === null || v === undefined) {
        clean[k] = null;
      } else {
        const num = Number(String(v).replace(',', '.'));
        clean[k] = Number.isNaN(num) ? null : num;
      }
    } else if (DATE_FIELDS.has(k)) {
      clean[k] = v === '' || v === undefined ? null : v;
    } else {
      clean[k] = v;
    }
  }
  return clean;
}

async function listCollection(collection) {
  if (isSupabaseConfigured && supabase && TABLE_MAP[collection]) {
    const orderCol = collection === 'pacientes' ? 'nombre' : 'created_at';
    const ascending = collection === 'pacientes';
    const { data, error } = await supabase
      .from(TABLE_MAP[collection])
      .select('*')
      .order(orderCol, { ascending });
    if (error) throw error;
    return data || [];
  }
  return (await get(KEYS[collection])) || [];
}

async function upsertRecord(collection, record) {
  const now = new Date().toISOString();
  const base = {
    ...record,
    id: record.id || uuidv4(),
    created_at: record.created_at || now,
  };
  if (collection !== 'whatsapp_logs') {
    base.updated_at = now;
  }

  if (isSupabaseConfigured && supabase && TABLE_MAP[collection]) {
    const payload = sanitizeForPostgres(base);
    const { data, error } = await supabase
      .from(TABLE_MAP[collection])
      .upsert(payload)
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  const list = (await get(KEYS[collection])) || [];
  const idx = list.findIndex((i) => i.id === base.id);
  const next = idx >= 0 ? list.map((i) => (i.id === base.id ? base : i)) : [base, ...list];
  await set(KEYS[collection], next);
  return base;
}

async function deleteRecord(collection, id) {
  if (isSupabaseConfigured && supabase && TABLE_MAP[collection]) {
    const { error } = await supabase.from(TABLE_MAP[collection]).delete().eq('id', id);
    if (error) throw error;
    return true;
  }
  const list = (await get(KEYS[collection])) || [];
  await set(
    KEYS[collection],
    list.filter((i) => i.id !== id)
  );
  return true;
}

export const dataService = {
  // Pacientes
  getPacientes: () => listCollection('pacientes'),
  savePaciente: (p) => upsertRecord('pacientes', p),
  deletePaciente: (id) => deleteRecord('pacientes', id),

  // Eco Doppler
  getEcoDoppler: () => listCollection('eco_doppler'),
  saveEcoDoppler: (e) => upsertRecord('eco_doppler', e),
  deleteEcoDoppler: (id) => deleteRecord('eco_doppler', id),

  // Vasos Sanguíneos
  getVasosSanguineos: () => listCollection('vasos_sanguineos'),
  saveVasosSanguineos: (v) => upsertRecord('vasos_sanguineos', v),
  deleteVasosSanguineos: (id) => deleteRecord('vasos_sanguineos', id),

  // Doppler MMII
  getDopplerMMII: () => listCollection('doppler_mmii'),
  saveDopplerMMII: (m) => upsertRecord('doppler_mmii', m),
  deleteDopplerMMII: (id) => deleteRecord('doppler_mmii', id),

  // WhatsApp Logs
  getWhatsAppLogs: () => listCollection('whatsapp_logs'),
  addWhatsAppLog: (log) => upsertRecord('whatsapp_logs', log),

  // Plantillas
  async getPlantillas() {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('cardio_plantillas')
        .select('*')
        .order('created_at', { ascending: false });
      if (!error && Array.isArray(data) && data.length > 0) {
        return data;
      }
      if (!error && Array.isArray(data) && data.length === 0) {
        // Inicializar plantillas por defecto en Supabase la primera vez
        await supabase.from('cardio_plantillas').upsert(DEFAULT_PLANTILLAS);
        return DEFAULT_PLANTILLAS;
      }
    }
    const list = await get(KEYS.plantillas);
    return Array.isArray(list) && list.length > 0 ? list : DEFAULT_PLANTILLAS;
  },

  async savePlantillas(list) {
    if (isSupabaseConfigured && supabase) {
      // Sincronizar reemplazo simple: upsert actuales y borrar eliminadas
      const { data: existing } = await supabase.from('cardio_plantillas').select('id');
      const keepIds = new Set(list.map((t) => t.id));
      const toDelete = (existing || []).map((r) => r.id).filter((id) => !keepIds.has(id));
      if (toDelete.length > 0) {
        await supabase.from('cardio_plantillas').delete().in('id', toDelete);
      }
      if (list.length > 0) {
        const { error } = await supabase.from('cardio_plantillas').upsert(list);
        if (error) throw error;
      }
      return list;
    }
    await set(KEYS.plantillas, list);
    return list;
  },

  // Config
  async getConfig() {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('cardio_config').select('key, value');
      if (!error && Array.isArray(data) && data.length > 0) {
        const map = {};
        data.forEach((r) => {
          map[r.key] = r.value;
        });
        return { ...DEFAULT_CONFIG, ...map };
      }
    }
    const saved = (await get(KEYS.config)) || {};
    return { ...DEFAULT_CONFIG, ...saved };
  },

  async saveConfig(cfg) {
    const merged = { ...DEFAULT_CONFIG, ...cfg };
    if (isSupabaseConfigured && supabase) {
      const now = new Date().toISOString();
      const rows = Object.entries(merged).map(([key, value]) => ({
        key,
        value: value === null || value === undefined ? '' : String(value),
        updated_at: now,
      }));
      const { error } = await supabase.from('cardio_config').upsert(rows);
      if (error) throw error;
      return merged;
    }
    await set(KEYS.config, merged);
    return merged;
  },
};
