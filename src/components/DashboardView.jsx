import {
  Users,
  Activity,
  GitBranch,
  Footprints,
  MessageCircle,
  Plus,
  FileDown,
  Send,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { formatDateAR } from '../data/clinicalPresets';

export default function DashboardView({
  pacientes,
  ecoDoppler,
  vasosSanguineos,
  dopplerMMII,
  whatsappLogs,
  onNavigate,
  onNewStudy,
  onPreviewPdf,
  onSendWhatsApp,
}) {
  const pacienteMap = Object.fromEntries(pacientes.map((p) => [p.id, p]));

  const allStudies = [
    ...ecoDoppler.map((s) => ({ ...s, _tipo: 'eco_doppler', _label: 'Eco Doppler' })),
    ...vasosSanguineos.map((s) => ({ ...s, _tipo: 'vasos_sanguineos', _label: 'Vasos Sanguíneos' })),
    ...dopplerMMII.map((s) => ({ ...s, _tipo: 'doppler_mmii', _label: 'Doppler MMII' })),
  ].sort((a, b) => String(b.fecha || b.created_at).localeCompare(String(a.fecha || a.created_at)));

  const sentCount = whatsappLogs.filter((l) => l.estado === 'enviado').length;

  return (
    <div className="animate-fade-in">
      {/* KPIs */}
      <div className="kpi-grid">
        <div className="kpi-card" style={{ cursor: 'pointer' }} onClick={() => onNavigate('pacientes')}>
          <div>
            <div className="kpi-card__label">Pacientes</div>
            <div className="kpi-card__value">{pacientes.length}</div>
            <div className="kpi-card__sub">Padrón activo</div>
          </div>
          <div className="kpi-card__icon">
            <Users size={20} />
          </div>
        </div>

        <div className="kpi-card" style={{ cursor: 'pointer' }} onClick={() => onNavigate('eco_doppler')}>
          <div>
            <div className="kpi-card__label">Eco Doppler</div>
            <div className="kpi-card__value">{ecoDoppler.length}</div>
            <div className="kpi-card__sub">Transtorácicos M/B</div>
          </div>
          <div className="kpi-card__icon">
            <Activity size={20} />
          </div>
        </div>

        <div
          className="kpi-card"
          style={{ cursor: 'pointer' }}
          onClick={() => onNavigate('vasos_sanguineos')}
        >
          <div>
            <div className="kpi-card__label">Vasos y MMII</div>
            <div className="kpi-card__value">{vasosSanguineos.length + dopplerMMII.length}</div>
            <div className="kpi-card__sub">
              {vasosSanguineos.length} Cuello · {dopplerMMII.length} MMII
            </div>
          </div>
          <div className="kpi-card__icon">
            <GitBranch size={20} />
          </div>
        </div>

        <div className="kpi-card" style={{ cursor: 'pointer' }} onClick={() => onNavigate('whatsapp')}>
          <div>
            <div className="kpi-card__label">Informes WhatsApp</div>
            <div className="kpi-card__value">{sentCount}</div>
            <div className="kpi-card__sub">Enviados vía BuilderBot</div>
          </div>
          <div
            className="kpi-card__icon"
            style={{ background: 'var(--success-50)', color: 'var(--success-600)' }}
          >
            <MessageCircle size={20} />
          </div>
        </div>
      </div>

      {/* Accesos Rápidos de Carga (1 clic) */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card__header">
          <div className="card__title">Accesos Rápidos — Nuevo Registro</div>
          <span className="badge badge--red">Dr. Mariano Luna · MP 3795</span>
        </div>
        <div
          className="card__body"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
            gap: 12,
          }}
        >
          <button
            className="btn btn--primary"
            style={{ justifyContent: 'flex-start', padding: '12px 16px' }}
            onClick={() => onNewStudy('eco_doppler')}
          >
            <Activity size={18} />
            <span>+ Nuevo Eco Doppler</span>
          </button>

          <button
            className="btn btn--soft"
            style={{ justifyContent: 'flex-start', padding: '12px 16px' }}
            onClick={() => onNewStudy('vasos_sanguineos')}
          >
            <GitBranch size={18} />
            <span>+ Nuevo Vasos Sanguíneos</span>
          </button>

          <button
            className="btn btn--soft"
            style={{ justifyContent: 'flex-start', padding: '12px 16px' }}
            onClick={() => onNewStudy('doppler_mmii')}
          >
            <Footprints size={18} />
            <span>+ Nuevo Doppler MMII</span>
          </button>

          <button
            className="btn btn--secondary"
            style={{ justifyContent: 'flex-start', padding: '12px 16px' }}
            onClick={() => onNavigate('pacientes', { openNew: true })}
          >
            <Plus size={18} />
            <span>+ Registrar Paciente</span>
          </button>
        </div>
      </div>

      {/* Últimos Estudios */}
      <div className="card">
        <div className="card__header">
          <div className="card__title">Últimos Estudios Registrados</div>
          <span className="badge badge--gray">{allStudies.length} en total</span>
        </div>
        {allStudies.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state__icon">
              <Activity size={24} />
            </div>
            <p style={{ fontWeight: 600, color: 'var(--neutral-700)' }}>
              Todavía no hay estudios registrados
            </p>
            <p style={{ fontSize: '0.82rem', marginTop: 4 }}>
              Usá cualquiera de los accesos rápidos arriba para cargar el primer estudio.
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Paciente</th>
                  <th>Tipo de Estudio</th>
                  <th>Diagnóstico / Conclusión</th>
                  <th>WhatsApp</th>
                  <th style={{ textAlign: 'right' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {allStudies.slice(0, 10).map((st) => {
                  const pac = pacienteMap[st.paciente_id];
                  return (
                    <tr key={`${st._tipo}-${st.id}`}>
                      <td style={{ whiteSpace: 'nowrap', fontWeight: 600 }}>{formatDateAR(st.fecha)}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{pac?.nombre || 'Paciente eliminado'}</div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--neutral-500)' }}>
                          {pac?.obra_social || 'Sin OS'} {pac?.dni ? `· DNI ${pac.dni}` : ''}
                        </div>
                      </td>
                      <td>
                        <span className="badge badge--red">{st._label}</span>
                      </td>
                      <td style={{ maxWidth: 320 }}>
                        <div
                          style={{
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            color: 'var(--neutral-600)',
                          }}
                        >
                          {st.conclusion || st.diagnostico || '-'}
                        </div>
                      </td>
                      <td>
                        {st.whatsapp_estado === 'enviado' ? (
                          <span className="badge badge--green">
                            <CheckCircle2 size={12} /> Enviado
                          </span>
                        ) : (
                          <span className="badge badge--amber">
                            <Clock size={12} /> Pendiente
                          </span>
                        )}
                      </td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', gap: 6 }}>
                          <button
                            className="btn btn--secondary btn--sm"
                            onClick={() => onPreviewPdf(st._tipo, st, pac)}
                            title="Ver / Descargar PDF"
                          >
                            <FileDown size={14} /> PDF
                          </button>
                          <button
                            className="btn btn--whatsapp btn--sm"
                            onClick={() => onSendWhatsApp(st._tipo, st, pac)}
                            title="Enviar informe por WhatsApp"
                          >
                            <Send size={13} /> WhatsApp
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
