import { useEffect, useState } from 'react';
import { X, FileDown, Send, FileText } from 'lucide-react';
import { buildStudyPdf, ensureDefaultSignature, getStudyPdfFileName } from '../services/pdfGenerator';

export default function PdfPreviewModal({ target, config, onClose, onOpenWhatsApp }) {
  const [pdfState, setPdfState] = useState({ url: '', fileName: 'informe.pdf', key: '' });

  useEffect(() => {
    if (!target) {
      setPdfState({ url: '', fileName: 'informe.pdf', key: '' });
      return;
    }

    let cancelled = false;
    let createdUrl = '';

    (async () => {
      await ensureDefaultSignature();
      if (cancelled) return;
      const { tipo, estudio, paciente } = target;
      const doc = buildStudyPdf(tipo, estudio, paciente, config);
      const name = getStudyPdfFileName(tipo, paciente, estudio);
      const blob = doc.output('blob');
      createdUrl = URL.createObjectURL(blob);
      const key = `${tipo}-${estudio?.id || 'new'}-${Date.now()}`;
      setPdfState({ url: createdUrl, fileName: name, key });
    })();

    return () => {
      cancelled = true;
      if (createdUrl) {
        const toRevoke = createdUrl;
        setTimeout(() => URL.revokeObjectURL(toRevoke), 1500);
      }
    };
  }, [target, config]);

  if (!target) return null;

  const handleDownload = () => {
    if (!pdfState.url) return;
    const a = document.createElement('a');
    a.href = pdfState.url;
    a.download = pdfState.fileName;
    a.click();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal modal--lg" style={{ height: '90vh' }} onClick={(e) => e.stopPropagation()}>
        <div className="modal__header">
          <div className="modal__title">
            <FileText size={18} style={{ color: 'var(--primary-600)' }} />
            <span>Vista Previa — {pdfState.fileName}</span>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn--secondary btn--sm" onClick={handleDownload}>
              <FileDown size={15} /> Descargar PDF
            </button>
            <button
              className="btn btn--whatsapp btn--sm"
              onClick={() => {
                onClose();
                onOpenWhatsApp(target.tipo, target.estudio, target.paciente);
              }}
            >
              <Send size={14} /> Enviar por WhatsApp
            </button>
            <button className="btn btn--secondary btn--icon" onClick={onClose}>
              <X size={16} />
            </button>
          </div>
        </div>
        <div className="modal__body" style={{ padding: 0, background: '#334155' }}>
          {pdfState.url && (
            <iframe
              key={pdfState.key}
              src={pdfState.url}
              title={`Vista previa ${pdfState.fileName}`}
              style={{ width: '100%', height: '100%', border: 'none', minHeight: '72vh' }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
