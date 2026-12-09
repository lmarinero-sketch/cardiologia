import { useState, useMemo, useEffect } from 'react';
import {
  Search,
  Plus,
  Edit3,
  Trash2,
  FileDown,
  Send,
  Sparkles,
  ArrowLeft,
  Save,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import {
  NORMAL_VASOS_SANGUINEOS,
  getTodayISO,
  formatDateAR,
  calculateAge,
} from '../data/clinicalPresets';
import ImageUploader from './ImageUploader';

const EMPTY_VASOS = {
  paciente_id: '',
  fecha: getTodayISO(),
  regiones_evaluadas: '',
  hallazgos_morfologicos: '',
  tipo_flujo: '',
  grosor_miointimal_der: '',
  vps_carotida_interna_der: '',
  vpd_carotida_interna_der: '',
  grosor_miointimal_izq: '',
  vps_carotida_interna_izq: '',
  vpd_carotida_interna_izq: '',
  presencia_placas: '',
  porcentaje_obstruccion: '',
  conclusion: '',
  imagenes: [],
};

const TABS = [
  { id: 1, label: 'Datos Paciente' },
  { id: 2, label: 'Doppler Vasos Sanguíneos' },
  { id: 3, label: 'Imágenes' },
];

export default function VasosSanguineosView({
  estudios,
  pacientes,
  plantillas,
  onSave,
  onDelete,
  onPreviewPdf,
  onSendWhatsApp,
  onQuickCreatePatient,
  initialCreate = null,
  onConsumeInitialCreate,
}) {
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(false);
  const [tab, setTab] = useState(1);
  const [form, setForm] = useState(EMPTY_VASOS);
  const [saving, setSaving] = useState(false);

  const pacienteMap = useMemo(
    () => Object.fromEntries(pacientes.map((p) => [p.id, p])),
    [pacientes]
  );

  useEffect(() => {
    if (initialCreate) {
      setForm({
        ...EMPTY_VASOS,
        fecha: getTodayISO(),
        paciente_id: initialCreate.pacienteId || '',
      });
      setTab(1);
      setEditing(true);
      onConsumeInitialCreate?.();
    }
  }, [initialCreate, onConsumeInitialCreate]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return estudios.filter((s) => {
      if (!q) return true;
      const pac = pacienteMap[s.paciente_id];
      return (
        (pac?.nombre || '').toLowerCase().includes(q) ||
        (pac?.dni || '').toLowerCase().includes(q) ||
        (s.conclusion || '').toLowerCase().includes(q)
      );
    });
  }, [estudios, query, pacienteMap]);

  const vasosPlantillas = useMemo(
    () => plantillas.filter((t) => t.tipo === 'vasos_sanguineos'),
    [plantillas]
  );

  const handleSave = async (afterAction = null) => {
    if (!form.paciente_id) {
      alert('Seleccioná un paciente antes de guardar.');
      setTab(1);
      return;
    }
    setSaving(true);
    try {
      const saved = await onSave(form);
      const pac = pacienteMap[saved.paciente_id];
      setEditing(false);
      if (afterAction === 'pdf') onPreviewPdf('vasos_sanguineos', saved, pac);
      if (afterAction === 'whatsapp') onSendWhatsApp('vasos_sanguineos', saved, pac);
    } finally {
      setSaving(false);
    }
  };

  if (editing) {
    const selectedPac = pacienteMap[form.paciente_id];
    const age = calculateAge(selectedPac?.fecha_nacimiento);

    return (
      <div className="animate-fade-in">
        <div className="toolbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button className="btn btn--secondary btn--sm" onClick={() => setEditing(false)}>
              <ArrowLeft size={15} /> Volver
            </button>
            <h2 style={{ fontSize: '1.05rem', fontWeight: 700 }}>
              {form.id ? 'Editar Doppler Vasos Sanguíneos' : 'Nuevo Doppler Vasos Sanguíneos'}
            </h2>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn--soft btn--sm"
              onClick={() => setForm((prev) => ({ ...prev, ...NORMAL_VASOS_SANGUINEOS }))}
            >
              <Sparkles size={15} /> Cargar Valores Normales
            </button>
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              disabled={saving}
              onClick={() => handleSave('pdf')}
            >
              <FileDown size={15} /> Guardar y PDF
            </button>
            <button
              type="button"
              className="btn btn--whatsapp btn--sm"
              disabled={saving}
              onClick={() => handleSave('whatsapp')}
            >
              <Send size={14} /> Guardar y WhatsApp
            </button>
            <button
              type="button"
              className="btn btn--primary btn--sm"
              disabled={saving}
              onClick={() => handleSave(null)}
            >
              <Save size={15} /> {saving ? 'Guardando...' : 'Guardar'}
            </button>
          </div>
        </div>

        <div className="card">
          <div className="form-tabs">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`form-tab ${tab === t.id ? 'form-tab--active' : ''}`}
                onClick={() => setTab(t.id)}
              >
                <span className="form-tab__num">{t.id}</span>
                {t.label}
                {t.id === 3 && form.imagenes?.length > 0 && ` (${form.imagenes.length})`}
              </button>
            ))}
          </div>

          <div className="card__body">
            {tab === 1 && (
              <div className="form-grid">
                <div className="field field--full">
                  <label className="field__label">
                    <span>Paciente *</span>
                    <button
                      type="button"
                      className="preset-chip"
                      onClick={async () => {
                        const created = await onQuickCreatePatient?.();
                        if (created?.id) setForm((f) => ({ ...f, paciente_id: created.id }));
                      }}
                    >
                      + Nuevo Paciente rápido
                    </button>
                  </label>
                  <select
                    className="select"
                    value={form.paciente_id}
                    onChange={(e) => setForm({ ...form, paciente_id: e.target.value })}
                  >
                    <option value="">Seleccionar paciente...</option>
                    {pacientes.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nombre} {p.dni ? `— DNI ${p.dni}` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedPac && (
                  <div
                    className="field--full"
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: 16,
                      padding: '10px 14px',
                      background: 'var(--primary-50)',
                      border: '1px solid var(--primary-200)',
                      borderRadius: 'var(--radius-md)',
                      fontSize: '0.82rem',
                    }}
                  >
                    <span>
                      <strong>Sexo:</strong> {selectedPac.genero || '-'}
                    </span>
                    <span>
                      <strong>Edad:</strong> {age !== '' ? `${age} años` : '-'}
                    </span>
                    <span>
                      <strong>WhatsApp:</strong> {selectedPac.telefono || 'Sin cargar'}
                    </span>
                  </div>
                )}

                <div className="field">
                  <label className="field__label">Fecha</label>
                  <input
                    type="date"
                    className="input"
                    value={form.fecha}
                    onChange={(e) => setForm({ ...form, fecha: e.target.value })}
                  />
                </div>
              </div>
            )}

            {tab === 2 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="field">
                  <label className="field__label">Regiones Evaluadas</label>
                  <textarea
                    className="textarea"
                    rows={2}
                    value={form.regiones_evaluadas}
                    onChange={(e) => setForm({ ...form, regiones_evaluadas: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label className="field__label">Hallazgos Morfológicos</label>
                  <textarea
                    className="textarea"
                    rows={2}
                    value={form.hallazgos_morfologicos}
                    onChange={(e) => setForm({ ...form, hallazgos_morfologicos: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label className="field__label">Tipo de Flujo</label>
                  <textarea
                    className="textarea"
                    rows={3}
                    value={form.tipo_flujo}
                    onChange={(e) => setForm({ ...form, tipo_flujo: e.target.value })}
                  />
                </div>

                <div className="section-heading">Mediciones Carótida Interna — Lado Derecho</div>
                <div className="form-grid form-grid--3">
                  <div className="field">
                    <label className="field__label">Grosor Miointimal Der. (mm) · &lt;0.09</label>
                    <input
                      type="number"
                      step="0.01"
                      className="input"
                      value={form.grosor_miointimal_der}
                      onChange={(e) => setForm({ ...form, grosor_miointimal_der: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label className="field__label">VPS Carótida Interna Der. (cm/s)</label>
                    <input
                      type="number"
                      step="0.01"
                      className="input"
                      value={form.vps_carotida_interna_der}
                      onChange={(e) =>
                        setForm({ ...form, vps_carotida_interna_der: e.target.value })
                      }
                    />
                  </div>
                  <div className="field">
                    <label className="field__label">VPD Carótida Interna Der. (cm/s)</label>
                    <input
                      type="number"
                      step="0.01"
                      className="input"
                      value={form.vpd_carotida_interna_der}
                      onChange={(e) =>
                        setForm({ ...form, vpd_carotida_interna_der: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="section-heading">Mediciones Carótida Interna — Lado Izquierdo</div>
                <div className="form-grid form-grid--3">
                  <div className="field">
                    <label className="field__label">Grosor Miointimal Izq. (mm) · &lt;0.09</label>
                    <input
                      type="number"
                      step="0.01"
                      className="input"
                      value={form.grosor_miointimal_izq}
                      onChange={(e) => setForm({ ...form, grosor_miointimal_izq: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label className="field__label">VPS Carótida Interna Izq. (cm/s)</label>
                    <input
                      type="number"
                      step="0.01"
                      className="input"
                      value={form.vps_carotida_interna_izq}
                      onChange={(e) =>
                        setForm({ ...form, vps_carotida_interna_izq: e.target.value })
                      }
                    />
                  </div>
                  <div className="field">
                    <label className="field__label">VPD Carótida Interna Izq. (cm/s)</label>
                    <input
                      type="number"
                      step="0.01"
                      className="input"
                      value={form.vpd_carotida_interna_izq}
                      onChange={(e) =>
                        setForm({ ...form, vpd_carotida_interna_izq: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="form-grid">
                  <div className="field">
                    <label className="field__label">Presencia de Placas</label>
                    <input
                      className="input"
                      placeholder="Ej: NO PRESENTA PLACAS"
                      value={form.presencia_placas}
                      onChange={(e) => setForm({ ...form, presencia_placas: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label className="field__label">Porcentaje estimado de Obstrucción (%)</label>
                    <input
                      type="number"
                      step="1"
                      min="0"
                      max="100"
                      className="input"
                      value={form.porcentaje_obstruccion}
                      onChange={(e) => setForm({ ...form, porcentaje_obstruccion: e.target.value })}
                    />
                  </div>
                </div>

                <div className="field">
                  <label className="field__label">Conclusión</label>
                  <textarea
                    className="textarea"
                    rows={3}
                    value={form.conclusion}
                    onChange={(e) => setForm({ ...form, conclusion: e.target.value })}
                  />
                  {vasosPlantillas.length > 0 && (
                    <div className="preset-bar">
                      {vasosPlantillas.map((tpl) => (
                        <button
                          key={tpl.id}
                          type="button"
                          className="preset-chip"
                          onClick={() => setForm({ ...form, conclusion: tpl.contenido })}
                        >
                          + {tpl.nombre}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab === 3 && (
              <ImageUploader
                images={form.imagenes || []}
                onChange={(imgs) => setForm({ ...form, imagenes: imgs })}
              />
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <div className="toolbar">
        <div className="search-box">
          <Search size={16} className="search-box__icon" />
          <input
            className="search-box__input"
            placeholder="Buscar estudio de Vasos Sanguíneos..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <button
          className="btn btn--primary"
          onClick={() => {
            setForm({ ...EMPTY_VASOS, fecha: getTodayISO() });
            setTab(1);
            setEditing(true);
          }}
        >
          <Plus size={16} /> Nuevo Vasos Sanguíneos
        </button>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Paciente</th>
                <th>Grosor Miointimal (D / I)</th>
                <th>Conclusión</th>
                <th>WhatsApp</th>
                <th style={{ textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 36, color: 'var(--neutral-500)' }}>
                    No hay estudios de Vasos Sanguíneos registrados.
                  </td>
                </tr>
              ) : (
                filtered.map((st) => {
                  const pac = pacienteMap[st.paciente_id];
                  return (
                    <tr key={st.id}>
                      <td style={{ whiteSpace: 'nowrap', fontWeight: 600 }}>{formatDateAR(st.fecha)}</td>
                      <td>
                        <div style={{ fontWeight: 700 }}>{pac?.nombre || 'Paciente'}</div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--neutral-500)' }}>
                          {pac?.dni ? `DNI ${pac.dni}` : ''}
                        </div>
                      </td>
                      <td>
                        {st.grosor_miointimal_der || '-'} mm / {st.grosor_miointimal_izq || '-'} mm
                      </td>
                      <td style={{ maxWidth: 300 }}>{st.conclusion || '-'}</td>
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
                            onClick={() => onPreviewPdf('vasos_sanguineos', st, pac)}
                          >
                            <FileDown size={14} /> PDF
                          </button>
                          <button
                            className="btn btn--whatsapp btn--sm"
                            onClick={() => onSendWhatsApp('vasos_sanguineos', st, pac)}
                          >
                            <Send size={13} /> Enviar
                          </button>
                          <button
                            className="btn btn--secondary btn--icon"
                            onClick={() => {
                              setForm({ ...EMPTY_VASOS, ...st });
                              setTab(1);
                              setEditing(true);
                            }}
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            className="btn btn--danger-ghost btn--icon"
                            onClick={() => {
                              if (window.confirm('¿Eliminar este estudio?')) onDelete(st.id);
                            }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
