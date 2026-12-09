import { useState, useEffect } from 'react';
import { Save, Send, Upload, CheckCircle2, Loader2, Shield, Stethoscope } from 'lucide-react';
import { sendWhatsAppViaBuilderBot } from '../services/builderbotApi';
import { compressImageFile } from '../services/storageService';
import { isSupabaseConfigured } from '../lib/supabase';

export default function ConfigView({ config, onSaveConfig, onNotify }) {
  const [form, setForm] = useState(config);
  const [saving, setSaving] = useState(false);
  const [testPhone, setTestPhone] = useState('5492645438114');
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    setForm(config);
  }, [config]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveConfig(form);
      onNotify('Configuración guardada correctamente', 'success');
    } finally {
      setSaving(false);
    }
  };

  const handleSignatureUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await compressImageFile(file, 600, 0.9);
    setForm((prev) => ({ ...prev, firma_imagen: dataUrl }));
  };

  const handleTestBuilderBot = async () => {
    if (!testPhone.trim()) return;
    setTesting(true);
    try {
      const res = await sendWhatsAppViaBuilderBot({
        number: testPhone,
        content:
          '✅ *Prueba de conexión — Sistema Cardiología (Dr. Mariano Luna)*\n\nBuilderBot Cloud conectado correctamente.',
        projectId: form.builderbot_project_id,
        apiKey: form.builderbot_api_key,
      });
      onNotify(`Mensaje de prueba enviado a ${res.number} (vía ${res.via})`, 'success');
    } catch (err) {
      onNotify(`Error probando BuilderBot: ${err.message}`, 'error');
    } finally {
      setTesting(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="animate-fade-in" style={{ display: 'grid', gap: 18 }}>
      {/* BuilderBot Cloud */}
      <div className="card">
        <div className="card__header">
          <div className="card__title">
            <Shield size={17} style={{ color: 'var(--whatsapp)' }} /> Conexión BuilderBot Cloud
            (WhatsApp)
          </div>
          <span className="badge badge--green">
            <CheckCircle2 size={12} /> Endpoint v2 Listo
          </span>
        </div>
        <div className="card__body">
          <div className="form-grid">
            <div className="field">
              <label className="field__label">Project / Bot ID</label>
              <input
                className="input"
                value={form.builderbot_project_id || ''}
                onChange={(e) => setForm({ ...form, builderbot_project_id: e.target.value })}
              />
            </div>
            <div className="field">
              <label className="field__label">API Key (x-api-builderbot)</label>
              <input
                className="input"
                type="password"
                value={form.builderbot_api_key || ''}
                onChange={(e) => setForm({ ...form, builderbot_api_key: e.target.value })}
              />
            </div>
            <div className="field field--full">
              <label className="field__label">
                Plantilla de mensaje por defecto (variables: {'{{paciente}}'}, {'{{estudio}}'},{' '}
                {'{{fecha}}'})
              </label>
              <textarea
                className="textarea"
                rows={3}
                value={form.whatsapp_mensaje_default || ''}
                onChange={(e) => setForm({ ...form, whatsapp_mensaje_default: e.target.value })}
              />
            </div>
          </div>

          <div
            style={{
              marginTop: 14,
              padding: 12,
              borderRadius: 'var(--radius-md)',
              background: 'var(--neutral-50)',
              border: '1px solid var(--neutral-200)',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              flexWrap: 'wrap',
            }}
          >
            <input
              className="input"
              style={{ maxWidth: 240 }}
              placeholder="Teléfono de prueba (549...)"
              value={testPhone}
              onChange={(e) => setTestPhone(e.target.value)}
            />
            <button
              type="button"
              className="btn btn--whatsapp btn--sm"
              disabled={testing}
              onClick={handleTestBuilderBot}
            >
              {testing ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
              <span>{testing ? 'Enviando prueba...' : 'Enviar WhatsApp de Prueba'}</span>
            </button>
            <span style={{ fontSize: '0.76rem', color: 'var(--neutral-500)' }}>
              Storage PDFs:{' '}
              <strong>
                {isSupabaseConfigured ? 'Supabase conectado' : 'Local (configurar .env para nube)'}
              </strong>
            </span>
          </div>
        </div>
      </div>

      {/* Datos del Médico y PDF */}
      <div className="card">
        <div className="card__header">
          <div className="card__title">
            <Stethoscope size={17} style={{ color: 'var(--primary-600)' }} /> Membrete del PDF y Firma
            Digital
          </div>
        </div>
        <div className="card__body">
          <div className="form-grid">
            <div className="field">
              <label className="field__label">Título del Servicio</label>
              <input
                className="input"
                value={form.servicio_titulo || ''}
                onChange={(e) => setForm({ ...form, servicio_titulo: e.target.value })}
              />
            </div>
            <div className="field">
              <label className="field__label">Equipo Utilizado</label>
              <input
                className="input"
                value={form.equipo_utilizado || ''}
                onChange={(e) => setForm({ ...form, equipo_utilizado: e.target.value })}
              />
            </div>
            <div className="field">
              <label className="field__label">Nombre del Profesional</label>
              <input
                className="input"
                value={form.medico_nombre || ''}
                onChange={(e) => setForm({ ...form, medico_nombre: e.target.value })}
              />
            </div>
            <div className="field">
              <label className="field__label">Especialidad</label>
              <input
                className="input"
                value={form.medico_especialidad || ''}
                onChange={(e) => setForm({ ...form, medico_especialidad: e.target.value })}
              />
            </div>
            <div className="field">
              <label className="field__label">Matrícula Profesional</label>
              <input
                className="input"
                value={form.medico_matricula || ''}
                onChange={(e) => setForm({ ...form, medico_matricula: e.target.value })}
              />
            </div>
            <div className="field">
              <label className="field__label">Imagen de Firma Digital (PNG/JPG)</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <label className="btn btn--secondary btn--sm" style={{ cursor: 'pointer' }}>
                  <Upload size={14} /> Subir firma
                  <input type="file" accept="image/*" hidden onChange={handleSignatureUpload} />
                </label>
                <img
                  src={form.firma_imagen || encodeURI('/wCXyKHC - Imgur.png')}
                  alt="Firma del Dr. Mariano Luna"
                  style={{
                    height: 44,
                    background: '#fff',
                    padding: '2px 6px',
                    border: '1px solid var(--neutral-200)',
                    borderRadius: 6,
                  }}
                />
              </div>
            </div>
            <div className="field field--full">
              <label className="field__label">Nota al pie del informe PDF</label>
              <input
                className="input"
                value={form.nota_pie_pdf || ''}
                onChange={(e) => setForm({ ...form, nota_pie_pdf: e.target.value })}
              />
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button type="submit" className="btn btn--primary" disabled={saving}>
          <Save size={16} /> {saving ? 'Guardando...' : 'Guardar Configuración'}
        </button>
      </div>
    </form>
  );
}
