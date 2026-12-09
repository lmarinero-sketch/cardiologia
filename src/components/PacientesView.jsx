import { useState, useMemo, useEffect } from 'react';
import {
  Search,
  Plus,
  Edit3,
  Trash2,
  Phone,
  Mail,
  User,
  X,
  FileDown,
  Send,
  Activity,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { OBRAS_SOCIALES, calculateAge, formatDateAR } from '../data/clinicalPresets';
import { normalizeArgentinePhone } from '../services/builderbotApi';

const EMPTY_PATIENT = {
  nombre: '',
  dni: '',
  fecha_nacimiento: '',
  genero: 'Masculino',
  telefono: '',
  email: '',
  direccion: '',
  obra_social: '',
  medico_cabecera: 'LUNA MARIANO',
};

export default function PacientesView({
  pacientes,
  ecoDoppler,
  vasosSanguineos,
  dopplerMMII,
  onSavePaciente,
  onDeletePaciente,
  onPreviewPdf,
  onSendWhatsApp,
  onNewStudyForPatient,
  autoOpenNew = false,
  onConsumeAutoOpen,
}) {
  const [query, setQuery] = useState('');
  const [filterOS, setFilterOS] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_PATIENT);
  const [saving, setSaving] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState(null);

  useEffect(() => {
    if (autoOpenNew) {
      setForm(EMPTY_PATIENT);
      setModalOpen(true);
      onConsumeAutoOpen?.();
    }
  }, [autoOpenNew, onConsumeAutoOpen]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return pacientes.filter((p) => {
      if (filterOS && p.obra_social !== filterOS) return false;
      if (!q) return true;
      return (
        (p.nombre || '').toLowerCase().includes(q) ||
        (p.dni || '').toLowerCase().includes(q) ||
        (p.telefono || '').toLowerCase().includes(q) ||
        (p.obra_social || '').toLowerCase().includes(q)
      );
    });
  }, [pacientes, query, filterOS]);

  const getPatientStudies = (pacienteId) => {
    return [
      ...ecoDoppler
        .filter((s) => s.paciente_id === pacienteId)
        .map((s) => ({ ...s, _tipo: 'eco_doppler', _label: 'Eco Doppler' })),
      ...vasosSanguineos
        .filter((s) => s.paciente_id === pacienteId)
        .map((s) => ({ ...s, _tipo: 'vasos_sanguineos', _label: 'Vasos Sanguíneos' })),
      ...dopplerMMII
        .filter((s) => s.paciente_id === pacienteId)
        .map((s) => ({ ...s, _tipo: 'doppler_mmii', _label: 'Doppler MMII' })),
    ].sort((a, b) => String(b.fecha || '').localeCompare(String(a.fecha || '')));
  };

  const handleOpenNew = () => {
    setForm(EMPTY_PATIENT);
    setModalOpen(true);
  };

  const handleOpenEdit = (p) => {
    setForm({ ...EMPTY_PATIENT, ...p });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.nombre.trim()) return;
    setSaving(true);
    try {
      const normalized = form.telefono ? normalizeArgentinePhone(form.telefono) : '';
      const saved = await onSavePaciente({
        ...form,
        nombre: form.nombre.trim(),
        telefono: normalized || form.telefono.trim(),
      });
      if (selectedPatient?.id === saved.id) {
        setSelectedPatient(saved);
      }
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const edadCalculada = calculateAge(form.fecha_nacimiento);

  return (
    <div className="animate-fade-in">
      <div className="toolbar">
        <div style={{ display: 'flex', gap: 10, flex: 1, flexWrap: 'wrap' }}>
          <div className="search-box">
            <Search size={16} className="search-box__icon" />
            <input
              className="search-box__input"
              placeholder="Buscar por nombre, DNI, teléfono u obra social..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <select
            className="select"
            style={{ width: 190 }}
            value={filterOS}
            onChange={(e) => setFilterOS(e.target.value)}
          >
            <option value="">Todas las Obras Sociales</option>
            {OBRAS_SOCIALES.map((os) => (
              <option key={os} value={os}>
                {os}
              </option>
            ))}
          </select>
        </div>
        <button className="btn btn--primary" onClick={handleOpenNew}>
          <Plus size={16} /> Nuevo Paciente
        </button>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Paciente</th>
                <th>DNI / Edad</th>
                <th>Obra Social</th>
                <th>WhatsApp / Contacto</th>
                <th>Estudios</th>
                <th style={{ textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 36, color: 'var(--neutral-500)' }}>
                    No se encontraron pacientes con ese criterio.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => {
                  const age = calculateAge(p.fecha_nacimiento);
                  const count = getPatientStudies(p.id).length;
                  return (
                    <tr
                      key={p.id}
                      style={{ cursor: 'pointer' }}
                      onClick={() => setSelectedPatient(p)}
                    >
                      <td>
                        <div style={{ fontWeight: 700 }}>{p.nombre}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--neutral-500)' }}>
                          {p.genero || '-'} · Dr. {p.medico_cabecera || '-'}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{p.dni || '-'}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--neutral-500)' }}>
                          {age !== '' ? `${age} años` : 'Sin F. Nac.'}
                        </div>
                      </td>
                      <td>
                        <span className="badge badge--gray">{p.obra_social || 'Particular'}</span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.82rem' }}>
                          <Phone size={13} style={{ color: 'var(--whatsapp)' }} />
                          <span>{p.telefono || 'Sin teléfono'}</span>
                        </div>
                        {p.email && (
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 6,
                              fontSize: '0.74rem',
                              color: 'var(--neutral-500)',
                              marginTop: 2,
                            }}
                          >
                            <Mail size={12} /> {p.email}
                          </div>
                        )}
                      </td>
                      <td>
                        <span className={`badge ${count > 0 ? 'badge--red' : 'badge--gray'}`}>
                          {count} estudio{count === 1 ? '' : 's'}
                        </span>
                      </td>
                      <td
                        style={{ textAlign: 'right', whiteSpace: 'nowrap' }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div style={{ display: 'inline-flex', gap: 6 }}>
                          <button
                            className="btn btn--soft btn--sm"
                            onClick={() => setSelectedPatient(p)}
                          >
                            Ficha
                          </button>
                          <button
                            className="btn btn--secondary btn--icon"
                            onClick={() => handleOpenEdit(p)}
                            title="Editar paciente"
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            className="btn btn--danger-ghost btn--icon"
                            onClick={() => {
                              if (window.confirm(`¿Eliminar a ${p.nombre}?`)) {
                                onDeletePaciente(p.id);
                                if (selectedPatient?.id === p.id) setSelectedPatient(null);
                              }
                            }}
                            title="Eliminar paciente"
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

      {/* Modal Ficha Unificada del Paciente */}
      {selectedPatient && (
        <div className="modal-backdrop" onClick={() => setSelectedPatient(null)}>
          <div className="modal modal--lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal__header">
              <div className="modal__title">
                <User size={18} style={{ color: 'var(--primary-600)' }} />
                <span>{selectedPatient.nombre}</span>
                {selectedPatient.obra_social && (
                  <span className="badge badge--red">{selectedPatient.obra_social}</span>
                )}
              </div>
              <button className="btn btn--secondary btn--icon" onClick={() => setSelectedPatient(null)}>
                <X size={16} />
              </button>
            </div>
            <div className="modal__body">
              <div
                className="form-grid--4"
                style={{
                  display: 'grid',
                  gap: 12,
                  padding: 14,
                  background: 'var(--neutral-50)',
                  borderRadius: 'var(--radius-lg)',
                  border: '1px solid var(--neutral-200)',
                  marginBottom: 16,
                }}
              >
                <div>
                  <div className="field__hint">DNI</div>
                  <div style={{ fontWeight: 700 }}>{selectedPatient.dni || '-'}</div>
                </div>
                <div>
                  <div className="field__hint">Edad / Género</div>
                  <div style={{ fontWeight: 700 }}>
                    {calculateAge(selectedPatient.fecha_nacimiento) !== ''
                      ? `${calculateAge(selectedPatient.fecha_nacimiento)} años`
                      : '-'}{' '}
                    · {selectedPatient.genero || '-'}
                  </div>
                </div>
                <div>
                  <div className="field__hint">WhatsApp</div>
                  <div style={{ fontWeight: 700 }}>{selectedPatient.telefono || '-'}</div>
                </div>
                <div>
                  <div className="field__hint">Médico de Cabecera</div>
                  <div style={{ fontWeight: 700 }}>{selectedPatient.medico_cabecera || '-'}</div>
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 8,
                  marginBottom: 12,
                }}
              >
                <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Activity size={16} style={{ color: 'var(--primary-600)' }} /> Historial Unificado de
                  Estudios
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <button
                    className="btn btn--primary btn--sm"
                    onClick={() => {
                      const p = selectedPatient;
                      setSelectedPatient(null);
                      onNewStudyForPatient('eco_doppler', p.id);
                    }}
                  >
                    + Eco Doppler
                  </button>
                  <button
                    className="btn btn--soft btn--sm"
                    onClick={() => {
                      const p = selectedPatient;
                      setSelectedPatient(null);
                      onNewStudyForPatient('vasos_sanguineos', p.id);
                    }}
                  >
                    + Vasos Sanguíneos
                  </button>
                  <button
                    className="btn btn--soft btn--sm"
                    onClick={() => {
                      const p = selectedPatient;
                      setSelectedPatient(null);
                      onNewStudyForPatient('doppler_mmii', p.id);
                    }}
                  >
                    + Doppler MMII
                  </button>
                </div>
              </div>

              {(() => {
                const list = getPatientStudies(selectedPatient.id);
                if (list.length === 0) {
                  return (
                    <div className="empty-state" style={{ padding: 28 }}>
                      Este paciente todavía no tiene estudios cargados.
                    </div>
                  );
                }
                return (
                  <div className="table-wrap">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Fecha</th>
                          <th>Estudio</th>
                          <th>Conclusión</th>
                          <th>WhatsApp</th>
                          <th style={{ textAlign: 'right' }}>Acciones</th>
                        </tr>
                      </thead>
                      <tbody>
                        {list.map((st) => (
                          <tr key={`${st._tipo}-${st.id}`}>
                            <td style={{ whiteSpace: 'nowrap', fontWeight: 600 }}>
                              {formatDateAR(st.fecha)}
                            </td>
                            <td>
                              <span className="badge badge--red">{st._label}</span>
                            </td>
                            <td style={{ maxWidth: 280 }}>{st.conclusion || '-'}</td>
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
                                  onClick={() => onPreviewPdf(st._tipo, st, selectedPatient)}
                                >
                                  <FileDown size={13} /> PDF
                                </button>
                                <button
                                  className="btn btn--whatsapp btn--sm"
                                  onClick={() => onSendWhatsApp(st._tipo, st, selectedPatient)}
                                >
                                  <Send size={13} /> Enviar
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* Modal Crear / Editar Paciente */}
      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal__header">
              <div className="modal__title">
                {form.id ? 'Editar Paciente' : 'Nuevo Paciente'}
              </div>
              <button className="btn btn--secondary btn--icon" onClick={() => setModalOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal__body">
                <div className="form-grid">
                  <div className="field field--full">
                    <label className="field__label">Nombre y Apellido *</label>
                    <input
                      className="input"
                      required
                      autoFocus
                      placeholder="Ej: NESTOR MESQUIDA"
                      value={form.nombre}
                      onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                    />
                  </div>

                  <div className="field">
                    <label className="field__label">DNI</label>
                    <input
                      className="input"
                      placeholder="Ej: 26511318"
                      value={form.dni}
                      onChange={(e) => setForm({ ...form, dni: e.target.value })}
                    />
                  </div>

                  <div className="field">
                    <label className="field__label">
                      <span>Fecha de Nacimiento</span>
                      {edadCalculada !== '' && (
                        <span className="badge badge--red">{edadCalculada} años</span>
                      )}
                    </label>
                    <input
                      type="date"
                      className="input"
                      value={form.fecha_nacimiento}
                      onChange={(e) => setForm({ ...form, fecha_nacimiento: e.target.value })}
                    />
                  </div>

                  <div className="field">
                    <label className="field__label">Género</label>
                    <div className="segmented">
                      {['Masculino', 'Femenino'].map((g) => (
                        <button
                          key={g}
                          type="button"
                          className={`segmented__btn ${
                            form.genero === g ? 'segmented__btn--active' : ''
                          }`}
                          onClick={() => setForm({ ...form, genero: g })}
                        >
                          {g}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="field">
                    <label className="field__label">Teléfono (WhatsApp)</label>
                    <input
                      className="input"
                      placeholder="Ej: 2645438114 o 5492645438114"
                      value={form.telefono}
                      onChange={(e) => setForm({ ...form, telefono: e.target.value })}
                    />
                    <span className="field__hint">
                      Se normaliza automáticamente a formato WhatsApp (549...).
                    </span>
                  </div>

                  <div className="field">
                    <label className="field__label">Obra Social</label>
                    <input
                      className="input"
                      list="obras-sociales-list"
                      placeholder="Seleccionar o escribir..."
                      value={form.obra_social}
                      onChange={(e) => setForm({ ...form, obra_social: e.target.value })}
                    />
                    <datalist id="obras-sociales-list">
                      {OBRAS_SOCIALES.map((os) => (
                        <option key={os} value={os} />
                      ))}
                    </datalist>
                  </div>

                  <div className="field">
                    <label className="field__label">Médico de Cabecera</label>
                    <input
                      className="input"
                      placeholder="Ej: LUNA MARIANO"
                      value={form.medico_cabecera}
                      onChange={(e) => setForm({ ...form, medico_cabecera: e.target.value })}
                    />
                  </div>

                  <div className="field">
                    <label className="field__label">Email</label>
                    <input
                      type="email"
                      className="input"
                      placeholder="correo@ejemplo.com"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                    />
                  </div>

                  <div className="field">
                    <label className="field__label">Dirección</label>
                    <input
                      className="input"
                      placeholder="Calle y numeración"
                      value={form.direccion}
                      onChange={(e) => setForm({ ...form, direccion: e.target.value })}
                    />
                  </div>
                </div>
              </div>
              <div className="modal__footer">
                <button type="button" className="btn btn--secondary" onClick={() => setModalOpen(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn--primary" disabled={saving}>
                  {saving ? 'Guardando...' : 'Guardar Paciente'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
