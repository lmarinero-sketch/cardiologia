import { CheckCircle2, XCircle, ExternalLink, MessageCircle } from 'lucide-react';

export default function WhatsAppLogsView({ logs }) {
  return (
    <div className="animate-fade-in">
      <div className="card">
        <div className="card__header">
          <div className="card__title">
            <MessageCircle size={18} style={{ color: 'var(--whatsapp)' }} />
            <span>Historial de Envíos — BuilderBot Cloud</span>
          </div>
          <span className="badge badge--gray">{logs.length} registros</span>
        </div>

        {logs.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state__icon">
              <MessageCircle size={24} />
            </div>
            <p style={{ fontWeight: 600, color: 'var(--neutral-700)' }}>
              Todavía no se enviaron informes por WhatsApp
            </p>
            <p style={{ fontSize: '0.82rem', marginTop: 4 }}>
              Cada envío realizado desde Eco Doppler, Vasos Sanguíneos o MMII quedará auditado aquí.
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Fecha / Hora</th>
                  <th>Paciente</th>
                  <th>Teléfono</th>
                  <th>Mensaje</th>
                  <th>PDF</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td style={{ whiteSpace: 'nowrap', fontSize: '0.8rem' }}>
                      {new Date(log.created_at).toLocaleString('es-AR')}
                    </td>
                    <td style={{ fontWeight: 600 }}>{log.paciente_nombre || '-'}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: '0.82rem' }}>{log.telefono}</td>
                    <td style={{ maxWidth: 320, fontSize: '0.8rem', color: 'var(--neutral-600)' }}>
                      {log.mensaje}
                      {log.error_detalle && (
                        <div style={{ color: 'var(--danger-600)', marginTop: 3 }}>
                          Error: {log.error_detalle}
                        </div>
                      )}
                    </td>
                    <td>
                      {log.media_url ? (
                        <a
                          href={log.media_url}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn--secondary btn--sm"
                        >
                          <ExternalLink size={12} /> Ver PDF
                        </a>
                      ) : (
                        <span style={{ color: 'var(--neutral-400)', fontSize: '0.78rem' }}>Solo texto</span>
                      )}
                    </td>
                    <td>
                      {log.estado === 'enviado' ? (
                        <span className="badge badge--green">
                          <CheckCircle2 size={12} /> Enviado
                        </span>
                      ) : (
                        <span className="badge badge--red">
                          <XCircle size={12} /> Error
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
