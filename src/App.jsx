import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  Info,
  Search,
  Activity,
  GitBranch,
  Footprints,
  Users,
  X,
} from 'lucide-react';
import './App.css';
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import DashboardView from './components/DashboardView';
import PacientesView from './components/PacientesView';
import EcoDopplerView from './components/EcoDopplerView';
import VasosSanguineosView from './components/VasosSanguineosView';
import DopplerMMIIView from './components/DopplerMMIIView';
import WhatsAppLogsView from './components/WhatsAppLogsView';
import PlantillasView from './components/PlantillasView';
import ConfigView from './components/ConfigView';
import PdfPreviewModal from './components/PdfPreviewModal';
import WhatsAppSendModal from './components/WhatsAppSendModal';
import { dataService } from './services/dataService';
import { isSupabaseConfigured } from './lib/supabase';
import { DEFAULT_CONFIG, OBRAS_SOCIALES, calculateAge } from './data/clinicalPresets';
import { normalizeArgentinePhone } from './services/builderbotApi';

export default function App() {
  const [activeView, setActiveView] = useState('inicio');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('cardio_dark') === '1');

  // Data state
  const [pacientes, setPacientes] = useState([]);
  const [ecoDoppler, setEcoDoppler] = useState([]);
  const [vasosSanguineos, setVasosSanguineos] = useState([]);
  const [dopplerMMII, setDopplerMMII] = useState([]);
  const [whatsappLogs, setWhatsappLogs] = useState([]);
  const [plantillas, setPlantillas] = useState([]);
  const [config, setConfig] = useState(DEFAULT_CONFIG);

  // Modals & helpers
  const [pdfTarget, setPdfTarget] = useState(null);
  const [whatsappTarget, setWhatsappTarget] = useState(null);
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState('');
  const [quickStudyPickerOpen, setQuickStudyPickerOpen] = useState(false);
  const [pendingCreate, setPendingCreate] = useState(null); // { tipo, pacienteId }
  const [autoOpenNewPatient, setAutoOpenNewPatient] = useState(false);
  const [quickPatientResolver, setQuickPatientResolver] = useState(null);
  const [quickPatientForm, setQuickPatientForm] = useState({
    nombre: '',
    dni: '',
    fecha_nacimiento: '',
    telefono: '',
    obra_social: '',
    genero: 'Masculino',
  });
  const [toasts, setToasts] = useState([]);

  const notify = useCallback((message, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  // Theme
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light');
    localStorage.setItem('cardio_dark', darkMode ? '1' : '0');
  }, [darkMode]);

  // Initial load
  const loadAll = useCallback(async () => {
    try {
      const [p, eco, vasos, mmii, logs, tpls, cfg] = await Promise.all([
        dataService.getPacientes(),
        dataService.getEcoDoppler(),
        dataService.getVasosSanguineos(),
        dataService.getDopplerMMII(),
        dataService.getWhatsAppLogs(),
        dataService.getPlantillas(),
        dataService.getConfig(),
      ]);
      setPacientes(p);
      setEcoDoppler(eco);
      setVasosSanguineos(vasos);
      setDopplerMMII(mmii);
      setWhatsappLogs(logs);
      setPlantillas(tpls);
      setConfig(cfg);
    } catch (err) {
      notify(`Error cargando datos: ${err.message}`, 'error');
    }
  }, [notify]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Ctrl+K shortcut
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandQuery('');
        setCommandOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setCommandOpen(false);
        setQuickStudyPickerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // CRUD handlers
  const handleSavePaciente = async (p) => {
    const saved = await dataService.savePaciente(p);
    setPacientes((prev) => {
      const exists = prev.some((x) => x.id === saved.id);
      return exists ? prev.map((x) => (x.id === saved.id ? saved : x)) : [saved, ...prev];
    });
    notify(`Paciente ${saved.nombre} guardado`, 'success');
    return saved;
  };

  const handleDeletePaciente = async (id) => {
    await dataService.deletePaciente(id);
    setPacientes((prev) => prev.filter((p) => p.id !== id));
    notify('Paciente eliminado', 'info');
  };

  const handleSaveEco = async (item) => {
    const saved = await dataService.saveEcoDoppler(item);
    setEcoDoppler((prev) => {
      const exists = prev.some((x) => x.id === saved.id);
      return exists ? prev.map((x) => (x.id === saved.id ? saved : x)) : [saved, ...prev];
    });
    notify('Eco Doppler guardado', 'success');
    return saved;
  };

  const handleDeleteEco = async (id) => {
    await dataService.deleteEcoDoppler(id);
    setEcoDoppler((prev) => prev.filter((x) => x.id !== id));
    notify('Eco Doppler eliminado', 'info');
  };

  const handleSaveVasos = async (item) => {
    const saved = await dataService.saveVasosSanguineos(item);
    setVasosSanguineos((prev) => {
      const exists = prev.some((x) => x.id === saved.id);
      return exists ? prev.map((x) => (x.id === saved.id ? saved : x)) : [saved, ...prev];
    });
    notify('Doppler Vasos Sanguíneos guardado', 'success');
    return saved;
  };

  const handleDeleteVasos = async (id) => {
    await dataService.deleteVasosSanguineos(id);
    setVasosSanguineos((prev) => prev.filter((x) => x.id !== id));
    notify('Estudio eliminado', 'info');
  };

  const handleSaveMMII = async (item) => {
    const saved = await dataService.saveDopplerMMII(item);
    setDopplerMMII((prev) => {
      const exists = prev.some((x) => x.id === saved.id);
      return exists ? prev.map((x) => (x.id === saved.id ? saved : x)) : [saved, ...prev];
    });
    notify('Doppler MMII guardado', 'success');
    return saved;
  };

  const handleDeleteMMII = async (id) => {
    await dataService.deleteDopplerMMII(id);
    setDopplerMMII((prev) => prev.filter((x) => x.id !== id));
    notify('Estudio MMII eliminado', 'info');
  };

  const handleWhatsAppSent = async ({
    tipo,
    estudio,
    paciente,
    telefono,
    mensaje,
    mediaUrl,
    estado,
    errorDetalle,
  }) => {
    const log = await dataService.addWhatsAppLog({
      paciente_id: paciente?.id || null,
      paciente_nombre: paciente?.nombre || '',
      estudio_id: estudio?.id || null,
      estudio_tipo: tipo,
      telefono,
      mensaje,
      media_url: mediaUrl || '',
      estado,
      error_detalle: errorDetalle || '',
    });
    setWhatsappLogs((prev) => [log, ...prev]);

    if (estado === 'enviado' && estudio?.id) {
      const updatedFields = {
        ...estudio,
        whatsapp_estado: 'enviado',
        whatsapp_enviado_at: new Date().toISOString(),
        ...(mediaUrl ? { archivo_pdf_url: mediaUrl } : {}),
      };
      if (tipo === 'eco_doppler') await handleSaveEco(updatedFields);
      if (tipo === 'vasos_sanguineos') await handleSaveVasos(updatedFields);
      if (tipo === 'doppler_mmii') await handleSaveMMII(updatedFields);
    }
  };

  const handleNavigate = (view, opts = {}) => {
    setActiveView(view);
    if (view === 'pacientes' && opts.openNew) {
      setAutoOpenNewPatient(true);
    }
  };

  const handleNewStudy = (tipo, pacienteId = '') => {
    setActiveView(tipo);
    setPendingCreate({ tipo, pacienteId, ts: Date.now() });
  };

  const handleQuickCreatePatient = () => {
    return new Promise((resolve) => {
      setQuickPatientForm({
        nombre: '',
        dni: '',
        fecha_nacimiento: '',
        telefono: '',
        obra_social: '',
        genero: 'Masculino',
      });
      setQuickPatientResolver(() => resolve);
    });
  };

  const submitQuickPatient = async (e) => {
    e.preventDefault();
    if (!quickPatientForm.nombre.trim()) return;
    const saved = await handleSavePaciente({
      ...quickPatientForm,
      nombre: quickPatientForm.nombre.trim(),
      telefono: quickPatientForm.telefono
        ? normalizeArgentinePhone(quickPatientForm.telefono)
        : '',
      medico_cabecera: 'LUNA MARIANO',
    });
    quickPatientResolver?.(saved);
    setQuickPatientResolver(null);
  };

  const commandResults = useMemo(() => {
    const q = commandQuery.trim().toLowerCase();
    if (!q) return pacientes.slice(0, 6);
    return pacientes
      .filter(
        (p) =>
          (p.nombre || '').toLowerCase().includes(q) ||
          (p.dni || '').toLowerCase().includes(q) ||
          (p.obra_social || '').toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [pacientes, commandQuery]);

  return (
    <div className="app">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed((c) => !c)}
        activeView={activeView}
        onViewChange={handleNavigate}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        isSupabaseConnected={isSupabaseConfigured}
        counts={{
          pacientes: pacientes.length,
          eco_doppler: ecoDoppler.length,
          vasos_sanguineos: vasosSanguineos.length,
          doppler_mmii: dopplerMMII.length,
          whatsapp: whatsappLogs.length,
        }}
      />

      <div className={`main ${sidebarCollapsed ? 'main--expanded' : ''}`}>
        <Topbar
          activeView={activeView}
          darkMode={darkMode}
          onToggleDark={() => setDarkMode((d) => !d)}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenCommandPalette={() => {
            setCommandQuery('');
            setCommandOpen(true);
          }}
          onQuickNewStudy={() => setQuickStudyPickerOpen(true)}
        />

        <main className="content">
          {activeView === 'inicio' && (
            <DashboardView
              pacientes={pacientes}
              ecoDoppler={ecoDoppler}
              vasosSanguineos={vasosSanguineos}
              dopplerMMII={dopplerMMII}
              whatsappLogs={whatsappLogs}
              onNavigate={handleNavigate}
              onNewStudy={handleNewStudy}
              onPreviewPdf={(tipo, estudio, paciente) =>
                setPdfTarget({ tipo, estudio, paciente })
              }
              onSendWhatsApp={(tipo, estudio, paciente) =>
                setWhatsappTarget({ tipo, estudio, paciente })
              }
            />
          )}

          {activeView === 'pacientes' && (
            <PacientesView
              pacientes={pacientes}
              ecoDoppler={ecoDoppler}
              vasosSanguineos={vasosSanguineos}
              dopplerMMII={dopplerMMII}
              onSavePaciente={handleSavePaciente}
              onDeletePaciente={handleDeletePaciente}
              onPreviewPdf={(tipo, estudio, paciente) =>
                setPdfTarget({ tipo, estudio, paciente })
              }
              onSendWhatsApp={(tipo, estudio, paciente) =>
                setWhatsappTarget({ tipo, estudio, paciente })
              }
              onNewStudyForPatient={(tipo, pacienteId) => handleNewStudy(tipo, pacienteId)}
              autoOpenNew={autoOpenNewPatient}
              onConsumeAutoOpen={() => setAutoOpenNewPatient(false)}
            />
          )}

          {activeView === 'eco_doppler' && (
            <EcoDopplerView
              estudios={ecoDoppler}
              pacientes={pacientes}
              plantillas={plantillas}
              onSave={handleSaveEco}
              onDelete={handleDeleteEco}
              onPreviewPdf={(tipo, estudio, paciente) =>
                setPdfTarget({ tipo, estudio, paciente })
              }
              onSendWhatsApp={(tipo, estudio, paciente) =>
                setWhatsappTarget({ tipo, estudio, paciente })
              }
              onQuickCreatePatient={handleQuickCreatePatient}
              initialCreate={pendingCreate?.tipo === 'eco_doppler' ? pendingCreate : null}
              onConsumeInitialCreate={() => setPendingCreate(null)}
            />
          )}

          {activeView === 'vasos_sanguineos' && (
            <VasosSanguineosView
              estudios={vasosSanguineos}
              pacientes={pacientes}
              plantillas={plantillas}
              onSave={handleSaveVasos}
              onDelete={handleDeleteVasos}
              onPreviewPdf={(tipo, estudio, paciente) =>
                setPdfTarget({ tipo, estudio, paciente })
              }
              onSendWhatsApp={(tipo, estudio, paciente) =>
                setWhatsappTarget({ tipo, estudio, paciente })
              }
              onQuickCreatePatient={handleQuickCreatePatient}
              initialCreate={pendingCreate?.tipo === 'vasos_sanguineos' ? pendingCreate : null}
              onConsumeInitialCreate={() => setPendingCreate(null)}
            />
          )}

          {activeView === 'doppler_mmii' && (
            <DopplerMMIIView
              estudios={dopplerMMII}
              pacientes={pacientes}
              plantillas={plantillas}
              onSave={handleSaveMMII}
              onDelete={handleDeleteMMII}
              onPreviewPdf={(tipo, estudio, paciente) =>
                setPdfTarget({ tipo, estudio, paciente })
              }
              onSendWhatsApp={(tipo, estudio, paciente) =>
                setWhatsappTarget({ tipo, estudio, paciente })
              }
              onQuickCreatePatient={handleQuickCreatePatient}
              initialCreate={pendingCreate?.tipo === 'doppler_mmii' ? pendingCreate : null}
              onConsumeInitialCreate={() => setPendingCreate(null)}
            />
          )}

          {activeView === 'whatsapp' && <WhatsAppLogsView logs={whatsappLogs} />}

          {activeView === 'plantillas' && (
            <PlantillasView
              plantillas={plantillas}
              onSavePlantillas={async (list) => {
                await dataService.savePlantillas(list);
                setPlantillas(list);
              }}
              onNotify={notify}
            />
          )}

          {activeView === 'config' && (
            <ConfigView
              config={config}
              onSaveConfig={async (cfg) => {
                const saved = await dataService.saveConfig(cfg);
                setConfig(saved);
              }}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      {/* Modal Selector Rápido Nuevo Estudio */}
      {quickStudyPickerOpen && (
        <div className="modal-backdrop" onClick={() => setQuickStudyPickerOpen(false)}>
          <div className="modal" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal__header">
              <div className="modal__title">Seleccionar Tipo de Estudio</div>
              <button
                className="btn btn--secondary btn--icon"
                onClick={() => setQuickStudyPickerOpen(false)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="modal__body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button
                className="btn btn--primary"
                style={{ justifyContent: 'flex-start', padding: '12px 16px' }}
                onClick={() => {
                  setQuickStudyPickerOpen(false);
                  handleNewStudy('eco_doppler');
                }}
              >
                <Activity size={18} /> Eco Doppler Transtorácico (Modo M/B + Doppler)
              </button>
              <button
                className="btn btn--soft"
                style={{ justifyContent: 'flex-start', padding: '12px 16px' }}
                onClick={() => {
                  setQuickStudyPickerOpen(false);
                  handleNewStudy('vasos_sanguineos');
                }}
              >
                <GitBranch size={18} /> Doppler Vasos Sanguíneos (Carótidas y Vertebrales)
              </button>
              <button
                className="btn btn--soft"
                style={{ justifyContent: 'flex-start', padding: '12px 16px' }}
                onClick={() => {
                  setQuickStudyPickerOpen(false);
                  handleNewStudy('doppler_mmii');
                }}
              >
                <Footprints size={18} /> Doppler Arterial de Miembros Inferiores (MMII)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Command Palette (Ctrl+K) */}
      {commandOpen && (
        <div className="modal-backdrop" onClick={() => setCommandOpen(false)}>
          <div className="modal" style={{ maxWidth: 540 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--neutral-200)' }}>
              <div className="search-box" style={{ maxWidth: '100%' }}>
                <Search size={16} className="search-box__icon" />
                <input
                  className="search-box__input"
                  autoFocus
                  placeholder="Buscar paciente por nombre o DNI para iniciar estudio..."
                  value={commandQuery}
                  onChange={(e) => setCommandQuery(e.target.value)}
                />
              </div>
            </div>
            <div className="modal__body" style={{ padding: 10 }}>
              {commandResults.length === 0 ? (
                <div style={{ padding: 20, textAlign: 'center', color: 'var(--neutral-500)' }}>
                  Sin resultados.
                </div>
              ) : (
                commandResults.map((p) => (
                  <div
                    key={p.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 10px',
                      borderRadius: 'var(--radius-md)',
                      gap: 8,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>{p.nombre}</div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--neutral-500)' }}>
                        DNI {p.dni || '-'} · {p.obra_social || 'Particular'}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 5 }}>
                      <button
                        className="btn btn--soft btn--sm"
                        onClick={() => {
                          setCommandOpen(false);
                          handleNewStudy('eco_doppler', p.id);
                        }}
                      >
                        + Eco
                      </button>
                      <button
                        className="btn btn--soft btn--sm"
                        onClick={() => {
                          setCommandOpen(false);
                          handleNewStudy('vasos_sanguineos', p.id);
                        }}
                      >
                        + Vasos
                      </button>
                      <button
                        className="btn btn--soft btn--sm"
                        onClick={() => {
                          setCommandOpen(false);
                          handleNewStudy('doppler_mmii', p.id);
                        }}
                      >
                        + MMII
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Alta rápida de paciente desde un estudio */}
      {quickPatientResolver && (
        <div
          className="modal-backdrop"
          onClick={() => {
            quickPatientResolver(null);
            setQuickPatientResolver(null);
          }}
        >
          <div className="modal" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal__header">
              <div className="modal__title">
                <Users size={17} style={{ color: 'var(--primary-600)' }} /> Alta Rápida de Paciente
              </div>
              <button
                className="btn btn--secondary btn--icon"
                onClick={() => {
                  quickPatientResolver(null);
                  setQuickPatientResolver(null);
                }}
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={submitQuickPatient}>
              <div className="modal__body">
                <div className="form-grid">
                  <div className="field field--full">
                    <label className="field__label">Nombre y Apellido *</label>
                    <input
                      className="input"
                      required
                      autoFocus
                      value={quickPatientForm.nombre}
                      onChange={(e) =>
                        setQuickPatientForm({ ...quickPatientForm, nombre: e.target.value })
                      }
                    />
                  </div>
                  <div className="field">
                    <label className="field__label">DNI</label>
                    <input
                      className="input"
                      value={quickPatientForm.dni}
                      onChange={(e) =>
                        setQuickPatientForm({ ...quickPatientForm, dni: e.target.value })
                      }
                    />
                  </div>
                  <div className="field">
                    <label className="field__label">
                      <span>Fecha de Nacimiento</span>
                      {calculateAge(quickPatientForm.fecha_nacimiento) !== '' && (
                        <span className="badge badge--red">
                          {calculateAge(quickPatientForm.fecha_nacimiento)} años
                        </span>
                      )}
                    </label>
                    <input
                      type="date"
                      className="input"
                      value={quickPatientForm.fecha_nacimiento}
                      onChange={(e) =>
                        setQuickPatientForm({
                          ...quickPatientForm,
                          fecha_nacimiento: e.target.value,
                        })
                      }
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
                            quickPatientForm.genero === g ? 'segmented__btn--active' : ''
                          }`}
                          onClick={() =>
                            setQuickPatientForm({ ...quickPatientForm, genero: g })
                          }
                        >
                          {g}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="field">
                    <label className="field__label">Teléfono WhatsApp</label>
                    <input
                      className="input"
                      placeholder="2645438114"
                      value={quickPatientForm.telefono}
                      onChange={(e) =>
                        setQuickPatientForm({ ...quickPatientForm, telefono: e.target.value })
                      }
                    />
                  </div>
                  <div className="field field--full">
                    <label className="field__label">Obra Social</label>
                    <input
                      className="input"
                      list="quick-os-list"
                      value={quickPatientForm.obra_social}
                      onChange={(e) =>
                        setQuickPatientForm({ ...quickPatientForm, obra_social: e.target.value })
                      }
                    />
                    <datalist id="quick-os-list">
                      {OBRAS_SOCIALES.map((os) => (
                        <option key={os} value={os} />
                      ))}
                    </datalist>
                  </div>
                </div>
              </div>
              <div className="modal__footer">
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={() => {
                    quickPatientResolver(null);
                    setQuickPatientResolver(null);
                  }}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn--primary">
                  Crear y Seleccionar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Vista Previa PDF */}
      <PdfPreviewModal
        target={pdfTarget}
        config={config}
        onClose={() => setPdfTarget(null)}
        onOpenWhatsApp={(tipo, estudio, paciente) =>
          setWhatsappTarget({ tipo, estudio, paciente })
        }
      />

      {/* Modal Envío WhatsApp BuilderBot */}
      <WhatsAppSendModal
        target={whatsappTarget}
        config={config}
        onClose={() => setWhatsappTarget(null)}
        onSentSuccess={handleWhatsAppSent}
        onNotify={notify}
      />

      {/* Toasts */}
      <div className="toast-container">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast--${t.type}`}>
            {t.type === 'success' && <CheckCircle2 size={17} style={{ color: 'var(--success-600)' }} />}
            {t.type === 'error' && <AlertCircle size={17} style={{ color: 'var(--danger-600)' }} />}
            {t.type === 'info' && <Info size={17} style={{ color: 'var(--primary-600)' }} />}
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
