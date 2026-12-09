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
  DIAGNOSTICOS_ECO,
  INSUFICIENCIA_OPTIONS,
  FUNCION_OPTIONS,
  FUNCION_DIASTOLICA_OPTIONS,
  NORMAL_ECO_DOPPLER,
  getTodayISO,
  formatDateAR,
  calculateAge,
} from '../data/clinicalPresets';
import ImageUploader from './ImageUploader';

const EMPTY_ECO = {
  paciente_id: '',
  fecha: getTodayISO(),
  diagnostico: 'CONTROL',
  valvula_mitral: 'Normal',
  valvula_aortica: 'Normal',
  valvula_tricuspide: 'Normal',
  valvula_pulmonar: 'Normal',
  dtd_vi: '',
  ds_vi: '',
  fey: '',
  septum_iv: '',
  pared_posterior: '',
  indice_masa_vi: '',
  espesor_parietal_relativo: '',
  motilidad_parietal: 'NORMAL',
  funcion_sistolica_vi: 'Normal',
  auricula_izquierda: '',
  area_ai: '',
  raiz_aorta: '',
  ventriculo_derecho: '',
  funcion_sistolica_vd: 'Normal',
  onda_e: '',
  onda_a: '',
  onda_e_prima: '',
  onda_a_prima: '',
  relacion_e_e_prima: '',
  insuficiencia_mitral: 'No presenta',
  funcion_diastolica_vi: 'Normal',
  velocidad_pico_aortica: '',
  grad_max_aortico: '',
  grad_medio_aortico: '',
  area_valvular_aortica: '',
  insuficiencia_aortica: 'No presenta',
  insuficiencia_tricuspide: 'Mínima',
  presion_sistolica_pulmonar: '',
  insuficiencia_pulmonar: 'No presenta',
  eco_bidimensional: '',
  eco_doppler_color: '',
  conclusion: '',
  imagenes: [],
};

const TABS = [
  { id: 1, label: 'Paciente' },
  { id: 2, label: 'Modo M/B' },
  { id: 3, label: 'Doppler' },
  { id: 4, label: 'Consideraciones' },
  { id: 5, label: 'Imágenes' },
];

export default function EcoDopplerView({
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
  const [filterDiag, setFilterDiag] = useState('');
  const [editing, setEditing] = useState(false);
  const [tab, setTab] = useState(1);
  const [form, setForm] = useState(EMPTY_ECO);
  const [saving, setSaving] = useState(false);

  const pacienteMap = useMemo(
    () => Object.fromEntries(pacientes.map((p) => [p.id, p])),
    [pacientes]
  );

  useEffect(() => {
    if (initialCreate) {
      setForm({
        ...EMPTY_ECO,
        fecha: getTodayISO(),
        paciente_id: initialCreate.pacienteId || '',
      });
      setTab(1);
      setEditing(true);
      onConsumeInitialCreate?.();
    }
  }, [initialCreate, onConsumeInitialCreate]);

  // Cálculo automático de Relación E/E'
  useEffect(() => {
    const eVal = parseFloat(form.onda_e);
    const epVal = parseFloat(form.onda_e_prima);
    if (!Number.isNaN(eVal) && !Number.isNaN(epVal) && epVal > 0) {
      const ratio = (eVal / epVal).toFixed(1);
      if (ratio !== form.relacion_e_e_prima) {
        setForm((prev) => ({ ...prev, relacion_e_e_prima: ratio }));
      }
    }
  }, [form.onda_e, form.onda_e_prima]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return estudios.filter((s) => {
      if (filterDiag && (s.diagnostico || '') !== filterDiag) return false;
      if (!q) return true;
      const pac = pacienteMap[s.paciente_id];
      return (
        (pac?.nombre || '').toLowerCase().includes(q) ||
        (pac?.dni || '').toLowerCase().includes(q) ||
        (s.diagnostico || '').toLowerCase().includes(q) ||
        (s.conclusion || '').toLowerCase().includes(q)
      );
    });
  }, [estudios, query, filterDiag, pacienteMap]);

  const ecoPlantillas = useMemo(
    () => plantillas.filter((t) => t.tipo === 'eco_doppler'),
    [plantillas]
  );

  const handleLoadNormal = () => {
    setForm((prev) => ({
      ...prev,
      ...NORMAL_ECO_DOPPLER,
    }));
  };

  const handleSave = async (afterAction = null) => {
    if (!form.paciente_id) {
      alert('Seleccioná un paciente antes de guardar el estudio.');
      setTab(1);
      return;
    }
    setSaving(true);
    try {
      const saved = await onSave(form);
      const pac = pacienteMap[saved.paciente_id];
      setEditing(false);
      if (afterAction === 'pdf') onPreviewPdf('eco_doppler', saved, pac);
      if (afterAction === 'whatsapp') onSendWhatsApp('eco_doppler', saved, pac);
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
              {form.id ? 'Editar Eco Doppler' : 'Nuevo Eco Doppler Transtorácico'}
            </h2>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn--soft btn--sm" onClick={handleLoadNormal}>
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
                {t.id === 5 && form.imagenes?.length > 0 && (
                  <span style={{ opacity: 0.85 }}>({form.imagenes.length})</span>
                )}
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
                        {p.nombre} {p.dni ? `— DNI ${p.dni}` : ''}{' '}
                        {p.obra_social ? `(${p.obra_social})` : ''}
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
                      <strong>Obra Social:</strong> {selectedPac.obra_social || '-'}
                    </span>
                    <span>
                      <strong>WhatsApp:</strong> {selectedPac.telefono || 'Sin cargar'}
                    </span>
                  </div>
                )}

                <div className="field">
                  <label className="field__label">Fecha del Estudio</label>
                  <input
                    type="date"
                    className="input"
                    value={form.fecha}
                    onChange={(e) => setForm({ ...form, fecha: e.target.value })}
                  />
                </div>

                <div className="field">
                  <label className="field__label">Diagnóstico / Motivo</label>
                  <input
                    className="input"
                    list="diagnosticos-eco-list"
                    placeholder="Seleccionar o escribir diagnóstico..."
                    value={form.diagnostico}
                    onChange={(e) => setForm({ ...form, diagnostico: e.target.value })}
                  />
                  <datalist id="diagnosticos-eco-list">
                    {DIAGNOSTICOS_ECO.map((d) => (
                      <option key={d} value={d} />
                    ))}
                  </datalist>
                </div>
              </div>
            )}

            {tab === 2 && (
              <div>
                <div className="section-heading">Válvulas (Modo M/B)</div>
                <div className="form-grid form-grid--4">
                  {[
                    ['valvula_mitral', 'Válvula Mitral'],
                    ['valvula_aortica', 'Válvula Aórtica'],
                    ['valvula_tricuspide', 'Válvula Tricúspide'],
                    ['valvula_pulmonar', 'Válvula Pulmonar'],
                  ].map(([key, label]) => (
                    <div className="field" key={key}>
                      <label className="field__label">{label}</label>
                      <div className="segmented">
                        {['Normal', 'Anormal'].map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            className={`segmented__btn ${
                              form[key] === opt
                                ? opt === 'Normal'
                                  ? 'segmented__btn--active-ok'
                                  : 'segmented__btn--active'
                                : ''
                            }`}
                            onClick={() => setForm({ ...form, [key]: opt })}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="section-heading">Ventrículo Izquierdo y Aurícula Izquierda</div>
                <div className="form-grid form-grid--4">
                  {[
                    ['dtd_vi', 'Diámetro Tele Diastólico (mm)'],
                    ['ds_vi', 'Diámetro Sistólico (mm)'],
                    ['fey', 'FEY (%)'],
                    ['septum_iv', 'Septum Interventricular (mm)'],
                    ['pared_posterior', 'Pared Posterior (mm)'],
                    ['indice_masa_vi', 'Índice de Masa VI (gr/m²)'],
                    ['espesor_parietal_relativo', 'Espesor Parietal Relativo'],
                    ['auricula_izquierda', 'Aurícula Izquierda (mm)'],
                    ['area_ai', 'ÁREA AI (cm²)'],
                    ['raiz_aorta', 'Raíz de Aorta (mm)'],
                  ].map(([key, label]) => (
                    <div className="field" key={key}>
                      <label className="field__label">{label}</label>
                      <input
                        type="number"
                        step="0.01"
                        className="input"
                        value={form[key]}
                        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                      />
                    </div>
                  ))}

                  <div className="field">
                    <label className="field__label">Motilidad Parietal</label>
                    <div className="segmented">
                      {['NORMAL', 'ANORMAL'].map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          className={`segmented__btn ${
                            form.motilidad_parietal === opt
                              ? opt === 'NORMAL'
                                ? 'segmented__btn--active-ok'
                                : 'segmented__btn--active'
                              : ''
                          }`}
                          onClick={() => setForm({ ...form, motilidad_parietal: opt })}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="field">
                    <label className="field__label">Función Sistólica VI</label>
                    <select
                      className="select"
                      value={form.funcion_sistolica_vi}
                      onChange={(e) => setForm({ ...form, funcion_sistolica_vi: e.target.value })}
                    >
                      {FUNCION_OPTIONS.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="section-heading">Ventrículo Derecho</div>
                <div className="form-grid">
                  <div className="field">
                    <label className="field__label">Ventrículo Derecho (mm)</label>
                    <input
                      type="number"
                      step="0.1"
                      className="input"
                      value={form.ventriculo_derecho}
                      onChange={(e) => setForm({ ...form, ventriculo_derecho: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label className="field__label">Función Sistólica VD</label>
                    <select
                      className="select"
                      value={form.funcion_sistolica_vd}
                      onChange={(e) => setForm({ ...form, funcion_sistolica_vd: e.target.value })}
                    >
                      {FUNCION_OPTIONS.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}

            {tab === 3 && (
              <div>
                <div className="section-heading">Válvula Mitral</div>
                <div className="form-grid form-grid--4">
                  <div className="field">
                    <label className="field__label">Onda E (cm/s)</label>
                    <input
                      type="number"
                      step="0.1"
                      className="input"
                      value={form.onda_e}
                      onChange={(e) => setForm({ ...form, onda_e: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label className="field__label">Onda A (cm/s)</label>
                    <input
                      type="number"
                      step="0.1"
                      className="input"
                      value={form.onda_a}
                      onChange={(e) => setForm({ ...form, onda_a: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label className="field__label">Onda E´ (cm/s)</label>
                    <input
                      type="number"
                      step="0.1"
                      className="input"
                      value={form.onda_e_prima}
                      onChange={(e) => setForm({ ...form, onda_e_prima: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label className="field__label">Onda A´ (cm/s)</label>
                    <input
                      type="number"
                      step="0.1"
                      className="input"
                      value={form.onda_a_prima}
                      onChange={(e) => setForm({ ...form, onda_a_prima: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label className="field__label">Relación E/E´ (auto)</label>
                    <input
                      className="input"
                      value={form.relacion_e_e_prima}
                      onChange={(e) => setForm({ ...form, relacion_e_e_prima: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label className="field__label">Insuficiencia Mitral</label>
                    <select
                      className="select"
                      value={form.insuficiencia_mitral}
                      onChange={(e) => setForm({ ...form, insuficiencia_mitral: e.target.value })}
                    >
                      {INSUFICIENCIA_OPTIONS.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field" style={{ gridColumn: 'span 2' }}>
                    <label className="field__label">Función Diastólica del VI</label>
                    <select
                      className="select"
                      value={form.funcion_diastolica_vi}
                      onChange={(e) => setForm({ ...form, funcion_diastolica_vi: e.target.value })}
                    >
                      {FUNCION_DIASTOLICA_OPTIONS.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="section-heading">Válvula Aórtica</div>
                <div className="form-grid form-grid--4">
                  <div className="field">
                    <label className="field__label">Velocidad Pico (m/s)</label>
                    <input
                      type="number"
                      step="0.01"
                      className="input"
                      value={form.velocidad_pico_aortica}
                      onChange={(e) => setForm({ ...form, velocidad_pico_aortica: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label className="field__label">Grad Máx (mmHg)</label>
                    <input
                      type="number"
                      step="0.1"
                      className="input"
                      value={form.grad_max_aortico}
                      onChange={(e) => setForm({ ...form, grad_max_aortico: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label className="field__label">Grad Medio (mmHg)</label>
                    <input
                      type="number"
                      step="0.1"
                      className="input"
                      value={form.grad_medio_aortico}
                      onChange={(e) => setForm({ ...form, grad_medio_aortico: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label className="field__label">Área Valvular Aórtica (cm²)</label>
                    <input
                      type="number"
                      step="0.01"
                      className="input"
                      value={form.area_valvular_aortica}
                      onChange={(e) => setForm({ ...form, area_valvular_aortica: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label className="field__label">Insuficiencia Aórtica</label>
                    <select
                      className="select"
                      value={form.insuficiencia_aortica}
                      onChange={(e) => setForm({ ...form, insuficiencia_aortica: e.target.value })}
                    >
                      {INSUFICIENCIA_OPTIONS.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="section-heading">Válvula Tricúspide y Pulmonar</div>
                <div className="form-grid form-grid--3">
                  <div className="field">
                    <label className="field__label">Insuficiencia Tricúspide</label>
                    <select
                      className="select"
                      value={form.insuficiencia_tricuspide}
                      onChange={(e) => setForm({ ...form, insuficiencia_tricuspide: e.target.value })}
                    >
                      {INSUFICIENCIA_OPTIONS.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label className="field__label">Presión Sistólica Pulmonar (mmHg)</label>
                    <input
                      type="number"
                      step="0.1"
                      className="input"
                      value={form.presion_sistolica_pulmonar}
                      onChange={(e) =>
                        setForm({ ...form, presion_sistolica_pulmonar: e.target.value })
                      }
                    />
                  </div>
                  <div className="field">
                    <label className="field__label">Insuficiencia Pulmonar</label>
                    <select
                      className="select"
                      value={form.insuficiencia_pulmonar}
                      onChange={(e) => setForm({ ...form, insuficiencia_pulmonar: e.target.value })}
                    >
                      {INSUFICIENCIA_OPTIONS.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}

            {tab === 4 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div className="field">
                  <label className="field__label">Eco Bidimensional</label>
                  <textarea
                    className="textarea"
                    rows={4}
                    value={form.eco_bidimensional}
                    onChange={(e) => setForm({ ...form, eco_bidimensional: e.target.value })}
                  />
                </div>

                <div className="field">
                  <label className="field__label">Eco Doppler Color</label>
                  <textarea
                    className="textarea"
                    rows={3}
                    value={form.eco_doppler_color}
                    onChange={(e) => setForm({ ...form, eco_doppler_color: e.target.value })}
                  />
                </div>

                <div className="field">
                  <label className="field__label">Conclusión</label>
                  <textarea
                    className="textarea"
                    rows={3}
                    value={form.conclusion}
                    onChange={(e) => setForm({ ...form, conclusion: e.target.value })}
                  />
                  {ecoPlantillas.length > 0 && (
                    <div className="preset-bar">
                      {ecoPlantillas.map((tpl) => (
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

            {tab === 5 && (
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
        <div style={{ display: 'flex', gap: 10, flex: 1, flexWrap: 'wrap' }}>
          <div className="search-box">
            <Search size={16} className="search-box__icon" />
            <input
              className="search-box__input"
              placeholder="Buscar por paciente, DNI, diagnóstico o conclusión..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <select
            className="select"
            style={{ width: 210 }}
            value={filterDiag}
            onChange={(e) => setFilterDiag(e.target.value)}
          >
            <option value="">Todos los Diagnósticos</option>
            {DIAGNOSTICOS_ECO.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
        <button
          className="btn btn--primary"
          onClick={() => {
            setForm({ ...EMPTY_ECO, fecha: getTodayISO() });
            setTab(1);
            setEditing(true);
          }}
        >
          <Plus size={16} /> Nuevo Eco Doppler
        </button>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Paciente</th>
                <th>Diagnóstico</th>
                <th>FEY / Conclusión</th>
                <th>WhatsApp</th>
                <th style={{ textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 36, color: 'var(--neutral-500)' }}>
                    No hay estudios Eco Doppler que coincidan con el filtro.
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
                          {pac?.obra_social || 'Particular'}
                        </div>
                      </td>
                      <td>
                        <span className="badge badge--red">{st.diagnostico || 'Sin diagnóstico'}</span>
                      </td>
                      <td style={{ maxWidth: 320 }}>
                        {st.fey && (
                          <span style={{ fontWeight: 700, marginRight: 6 }}>FEY {st.fey}% ·</span>
                        )}
                        <span style={{ color: 'var(--neutral-600)' }}>{st.conclusion || '-'}</span>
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
                            onClick={() => onPreviewPdf('eco_doppler', st, pac)}
                          >
                            <FileDown size={14} /> PDF
                          </button>
                          <button
                            className="btn btn--whatsapp btn--sm"
                            onClick={() => onSendWhatsApp('eco_doppler', st, pac)}
                          >
                            <Send size={13} /> Enviar
                          </button>
                          <button
                            className="btn btn--secondary btn--icon"
                            onClick={() => {
                              setForm({ ...EMPTY_ECO, ...st });
                              setTab(1);
                              setEditing(true);
                            }}
                            title="Editar"
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            className="btn btn--danger-ghost btn--icon"
                            onClick={() => {
                              if (window.confirm('¿Eliminar este estudio Eco Doppler?')) {
                                onDelete(st.id);
                              }
                            }}
                            title="Eliminar"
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
