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
  NORMAL_DOPPLER_MMII,
  TIPO_ONDA_MMII_OPTIONS,
  TIPO_FLUJO_OPTIONS,
  getTodayISO,
  formatDateAR,
  calculateAge,
} from '../data/clinicalPresets';
import ImageUploader from './ImageUploader';

const EMPTY_MMII = {
  paciente_id: '',
  fecha: getTodayISO(),
  arterias_evaluadas_ld: '',
  hallazgos_morfologicos_ld: '',
  tipo_onda_flujo_ld: 'Trifásica',
  tipo_flujo_ld: 'Laminar',
  arterias_evaluadas_li: '',
  hallazgos_morfologicos_li: '',
  tipo_onda_flujo_li: 'Trifásica',
  tipo_flujo_li: 'Laminar',
  conclusion: '',
  imagenes: [],
};

const TABS = [
  { id: 1, label: 'Datos Paciente' },
  { id: 2, label: 'Doppler MMII (LD y LI)' },
  { id: 3, label: 'Imágenes' },
];

export default function DopplerMMIIView({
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
  const [form, setForm] = useState(EMPTY_MMII);
  const [saving, setSaving] = useState(false);

  const pacienteMap = useMemo(
    () => Object.fromEntries(pacientes.map((p) => [p.id, p])),
    [pacientes]
  );

  useEffect(() => {
    if (initialCreate) {
      setForm({
        ...EMPTY_MMII,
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

  const mmiiPlantillas = useMemo(
    () => plantillas.filter((t) => t.tipo === 'doppler_mmii'),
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
      if (afterAction === 'pdf') onPreviewPdf('doppler_mmii', saved, pac);
      if (afterAction === 'whatsapp') onSendWhatsApp('doppler_mmii', saved, pac);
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
              {form.id ? 'Editar Doppler MMII' : 'Nuevo Doppler Miembros Inferiores'}
            </h2>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn--soft btn--sm"
              onClick={() => setForm((prev) => ({ ...prev, ...NORMAL_DOPPLER_MMII }))}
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
              <div>
                <div className="section-heading">Miembro Inferior Derecho (LD)</div>
                <div className="form-grid">
                  <div className="field field--full">
                    <label className="field__label">Arterias Evaluadas (LD)</label>
                    <textarea
                      className="textarea"
                      rows={2}
                      value={form.arterias_evaluadas_ld}
                      onChange={(e) => setForm({ ...form, arterias_evaluadas_ld: e.target.value })}
                    />
                  </div>
                  <div className="field field--full">
                    <label className="field__label">Hallazgos Morfológicos (LD)</label>
                    <textarea
                      className="textarea"
                      rows={2}
                      value={form.hallazgos_morfologicos_ld}
                      onChange={(e) =>
                        setForm({ ...form, hallazgos_morfologicos_ld: e.target.value })
                      }
                    />
                  </div>
                  <div className="field">
                    <label className="field__label">Tipo de Onda de Flujo (LD)</label>
                    <select
                      className="select"
                      value={form.tipo_onda_flujo_ld}
                      onChange={(e) => setForm({ ...form, tipo_onda_flujo_ld: e.target.value })}
                    >
                      {TIPO_ONDA_MMII_OPTIONS.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label className="field__label">Tipo de Flujo (LD)</label>
                    <select
                      className="select"
                      value={form.tipo_flujo_ld}
                      onChange={(e) => setForm({ ...form, tipo_flujo_ld: e.target.value })}
                    >
                      {TIPO_FLUJO_OPTIONS.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="section-heading">Miembro Inferior Izquierdo (LI)</div>
                <div className="form-grid">
                  <div className="field field--full">
                    <label className="field__label">Arterias Evaluadas (LI)</label>
                    <textarea
                      className="textarea"
                      rows={2}
                      value={form.arterias_evaluadas_li}
                      onChange={(e) => setForm({ ...form, arterias_evaluadas_li: e.target.value })}
                    />
                  </div>
                  <div className="field field--full">
                    <label className="field__label">Hallazgos Morfológicos (LI)</label>
                    <textarea
                      className="textarea"
                      rows={2}
                      value={form.hallazgos_morfologicos_li}
                      onChange={(e) =>
                        setForm({ ...form, hallazgos_morfologicos_li: e.target.value })
                      }
                    />
                  </div>
                  <div className="field">
                    <label className="field__label">Tipo de Onda de Flujo (LI)</label>
                    <select
                      className="select"
                      value={form.tipo_onda_flujo_li}
                      onChange={(e) => setForm({ ...form, tipo_onda_flujo_li: e.target.value })}
                    >
                      {TIPO_ONDA_MMII_OPTIONS.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label className="field__label">Tipo de Flujo (LI)</label>
                    <select
                      className="select"
                      value={form.tipo_flujo_li}
                      onChange={(e) => setForm({ ...form, tipo_flujo_li: e.target.value })}
                    >
                      {TIPO_FLUJO_OPTIONS.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="section-heading">Conclusión</div>
                <div className="field">
                  <textarea
                    className="textarea"
                    rows={3}
                    value={form.conclusion}
                    onChange={(e) => setForm({ ...form, conclusion: e.target.value })}
                  />
                  {mmiiPlantillas.length > 0 && (
                    <div className="preset-bar">
                      {mmiiPlantillas.map((tpl) => (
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
            placeholder="Buscar estudio Doppler MMII..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <button
          className="btn btn--primary"
          onClick={() => {
            setForm({ ...EMPTY_MMII, fecha: getTodayISO() });
            setTab(1);
            setEditing(true);
          }}
        >
          <Plus size={16} /> Nuevo Doppler MMII
        </button>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Paciente</th>
                <th>Flujo (LD / LI)</th>
                <th>Conclusión</th>
                <th>WhatsApp</th>
                <th style={{ textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 36, color: 'var(--neutral-500)' }}>
                    No hay estudios Doppler MMII registrados.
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
                        {st.tipo_flujo_ld || '-'} / {st.tipo_flujo_li || '-'}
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
                            onClick={() => onPreviewPdf('doppler_mmii', st, pac)}
                          >
                            <FileDown size={14} /> PDF
                          </button>
                          <button
                            className="btn btn--whatsapp btn--sm"
                            onClick={() => onSendWhatsApp('doppler_mmii', st, pac)}
                          >
                            <Send size={13} /> Enviar
                          </button>
                          <button
                            className="btn btn--secondary btn--icon"
                            onClick={() => {
                              setForm({ ...EMPTY_MMII, ...st });
                              setTab(1);
                              setEditing(true);
                            }}
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            className="btn btn--danger-ghost btn--icon"
                            onClick={() => {
                              if (window.confirm('¿Eliminar este estudio MMII?')) onDelete(st.id);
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
