import { useState, useEffect } from 'react';
import { X, Send, Loader2, CheckCircle2, AlertTriangle, FileText } from 'lucide-react';
import {
  normalizeArgentinePhone,
  formatStudyWhatsAppMessage,
  sendWhatsAppViaBuilderBot,
} from '../services/builderbotApi';
import { buildStudyPdf, ensureDefaultSignature, getStudyPdfFileName } from '../services/pdfGenerator';
import { uploadPdfForWhatsApp } from '../services/storageService';
import { isSupabaseConfigured } from '../lib/supabase';
import { formatDateAR } from '../data/clinicalPresets';

const STUDY_LABELS = {
  eco_doppler: 'Eco Doppler Transtorácico',
  vasos_sanguineos: 'Eco Doppler de Vasos Sanguíneos',
  doppler_mmii: 'Eco Doppler Arterial de Miembros Inferiores',
};

export default function WhatsAppSendModal({ target, config, onClose, onSentSuccess, onNotify }) {
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [attachPdf, setAttachPdf] = useState(true);
  const [sending, setSending] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    if (!target) return;
    const { tipo, estudio, paciente } = target;
    setPhone(paciente?.telefono || '');
    setMediaUrl(estudio?.archivo_pdf_url || '');
    setMessage(
      formatStudyWhatsAppMessage({
        template: config.whatsapp_mensaje_default,
        pacienteNombre: paciente?.nombre,
        estudioLabel: STUDY_LABELS[tipo] || 'Estudio Cardiológico',
        fecha: formatDateAR(estudio?.fecha),
        conclusion: estudio?.conclusion,
      })
    );
    setStatusMsg('');
  }, [target, config]);

  if (!target) return null;

  const normalized = normalizeArgentinePhone(phone);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!normalized || normalized.length < 10) {
      onNotify('Ingresá un número de WhatsApp válido (ej: 2645438114).', 'error');
      return;
    }

    setSending(true);
    setStatusMsg('');
    try {
      let finalMediaUrl = mediaUrl.trim();

      // Si el usuario pidió adjuntar PDF y no hay URL previa, generarlo y subirlo a Storage
      if (attachPdf && !finalMediaUrl && isSupabaseConfigured) {
        setStatusMsg('Generando PDF y subiendo a Supabase Storage...');
        await ensureDefaultSignature();
        const doc = buildStudyPdf(target.tipo, target.estudio, target.paciente, config);
        const fileName = getStudyPdfFileName(target.tipo, target.paciente, target.estudio);
        const blob = doc.output('blob');
        const uploaded = await uploadPdfForWhatsApp(blob, fileName);
        if (uploaded.publicUrl) {
          finalMediaUrl = uploaded.publicUrl;
        }
      }

      setStatusMsg('Enviando mensaje vía BuilderBot Cloud...');
      await sendWhatsAppViaBuilderBot({
        number: normalized,
        content: message,
        mediaUrl: attachPdf ? finalMediaUrl : '',
        projectId: config.builderbot_project_id,
        apiKey: config.builderbot_api_key,
      });

      await onSentSuccess({
        tipo: target.tipo,
        estudio: target.estudio,
        paciente: target.paciente,
        telefono: normalized,
        mensaje: message,
        mediaUrl: finalMediaUrl,
        estado: 'enviado',
      });

      onNotify(`Informe enviado por WhatsApp a ${normalized}`, 'success');
      onClose();
    } catch (err) {
      const errMsg = err?.message || 'Error al enviar por BuilderBot';
      await onSentSuccess({
        tipo: target.tipo,
        estudio: target.estudio,
        paciente: target.paciente,
        telefono: normalized || phone,
        mensaje: message,
        mediaUrl,
        estado: 'error',
        errorDetalle: errMsg,
      });
      onNotify(errMsg, 'error');
      setStatusMsg('');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal__header">
          <div className="modal__title">
            <Send size={17} style={{ color: 'var(--whatsapp)' }} />
            <span>Enviar Informe por WhatsApp (BuilderBot)</span>
          </div>
          <button className="btn btn--secondary btn--icon" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSend}>
          <div className="modal__body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--neutral-50)',
                border: '1px solid var(--neutral-200)',
                fontSize: '0.83rem',
              }}
            >
              <strong>Paciente:</strong> {target.paciente?.nombre || 'Sin especificar'} ·{' '}
              <strong>Estudio:</strong> {STUDY_LABELS[target.tipo]}
            </div>

            <div className="field">
              <label className="field__label">
                <span>Número de WhatsApp *</span>
                {normalized && (
                  <span className="badge badge--green">
                    <CheckCircle2 size={11} /> Formato: {normalized}
                  </span>
                )}
              </label>
              <input
                className="input"
                required
                placeholder="Ej: 2645438114 o 5492645438114"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            <div className="field">
              <label className="field__label">Mensaje</label>
              <textarea
                className="textarea"
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </div>

            <div
              style={{
                padding: 12,
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--neutral-200)',
                background: 'var(--neutral-50)',
              }}
            >
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: '0.84rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={attachPdf}
                  onChange={(e) => setAttachPdf(e.target.checked)}
                />
                <FileText size={15} style={{ color: 'var(--primary-600)' }} />
                Adjuntar informe PDF (mediaUrl)
              </label>

              {attachPdf && (
                <div style={{ marginTop: 10 }}>
                  {isSupabaseConfigured ? (
                    <div style={{ fontSize: '0.78rem', color: 'var(--success-600)' }}>
                      Supabase Storage activo: el PDF se generará y subirá automáticamente como enlace
                      público para BuilderBot.
                    </div>
                  ) : (
                    <div
                      style={{
                        display: 'flex',
                        gap: 8,
                        fontSize: '0.77rem',
                        color: 'var(--warning-600)',
                        marginBottom: 8,
                      }}
                    >
                      <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: 2 }} />
                      <span>
                        Modo local activo: BuilderBot necesita una URL HTTPS pública en{' '}
                        <code>mediaUrl</code> para adjuntar el PDF. Conectá Supabase Storage para
                        hacerlo automático, o pegá una URL pública abajo (o dejalo vacío para enviar
                        solo el mensaje de texto).
                      </span>
                    </div>
                  )}
                  <input
                    className="input"
                    placeholder="https://... (opcional si Supabase Storage sube el PDF automáticamente)"
                    value={mediaUrl}
                    onChange={(e) => setMediaUrl(e.target.value)}
                  />
                </div>
              )}
            </div>

            {statusMsg && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: '0.82rem',
                  color: 'var(--primary-700)',
                  fontWeight: 600,
                }}
              >
                <Loader2 size={15} className="animate-spin" /> {statusMsg}
              </div>
            )}
          </div>

          <div className="modal__footer">
            <button type="button" className="btn btn--secondary" onClick={onClose} disabled={sending}>
              Cancelar
            </button>
            <button type="submit" className="btn btn--whatsapp" disabled={sending}>
              {sending ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
              <span>{sending ? 'Enviando...' : 'Enviar por WhatsApp'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
