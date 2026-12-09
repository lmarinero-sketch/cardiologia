import { useState } from 'react';
import {
  Home,
  Users,
  HeartPulse,
  Activity,
  GitBranch,
  Footprints,
  MessageCircle,
  FileText,
  Settings,
  PanelLeftClose,
  PanelLeft,
  ChevronDown,
  Stethoscope,
} from 'lucide-react';

export default function Sidebar({
  collapsed,
  onToggle,
  activeView,
  onViewChange,
  mobileOpen,
  onCloseMobile,
  counts = {},
  isSupabaseConnected = false,
}) {
  const [estudiosOpen, setEstudiosOpen] = useState(true);

  const studyItems = [
    { id: 'eco_doppler', label: 'Eco Doppler', icon: Activity, count: counts.eco_doppler },
    { id: 'vasos_sanguineos', label: 'Vasos Sanguíneos', icon: GitBranch, count: counts.vasos_sanguineos },
    { id: 'doppler_mmii', label: 'Doppler MMII', icon: Footprints, count: counts.doppler_mmii },
  ];

  const isStudyActive = studyItems.some((i) => i.id === activeView);

  const handleSelect = (id) => {
    onViewChange(id);
    if (mobileOpen && onCloseMobile) onCloseMobile();
  };

  return (
    <>
      {mobileOpen && <div className="sidebar-backdrop" onClick={onCloseMobile} />}
      <aside
        className={`sidebar ${collapsed ? 'sidebar--collapsed' : ''} ${
          mobileOpen ? 'sidebar--mobile-open' : ''
        }`}
      >
        {/* Brand Header */}
        <div className="sidebar__brand">
          <div className="sidebar__logo">
            <div
              className="sidebar__logo-badge"
              style={{
                background: '#ffffff',
                padding: '3px',
                overflow: 'hidden',
              }}
            >
              <img
                src="/logogrow.png"
                alt="Grow Labs"
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
            </div>
            {!collapsed && (
              <div className="sidebar__brand-text">
                <span className="sidebar__brand-name">Cardiología</span>
                <span className="sidebar__brand-sub">Dr. Mariano Luna</span>
              </div>
            )}
          </div>
          <button
            className="sidebar__toggle"
            onClick={onToggle}
            title={collapsed ? 'Expandir menú' : 'Colapsar menú'}
          >
            {collapsed ? <PanelLeft size={18} /> : <PanelLeftClose size={18} />}
          </button>
        </div>

        {/* Navigation */}
        <nav className="sidebar__nav">
          {!collapsed && <div className="sidebar__section-label">Principal</div>}

          <button
            className={`sidebar__item ${activeView === 'inicio' ? 'sidebar__item--active' : ''}`}
            onClick={() => handleSelect('inicio')}
            title={collapsed ? 'Inicio' : undefined}
          >
            <Home size={19} className="sidebar__item-icon" />
            {!collapsed && <span className="sidebar__item-label">Inicio</span>}
            {activeView === 'inicio' && <div className="sidebar__item-indicator" />}
          </button>

          <button
            className={`sidebar__item ${activeView === 'pacientes' ? 'sidebar__item--active' : ''}`}
            onClick={() => handleSelect('pacientes')}
            title={collapsed ? 'Pacientes' : undefined}
          >
            <Users size={19} className="sidebar__item-icon" />
            {!collapsed && (
              <>
                <span className="sidebar__item-label">Pacientes</span>
                {typeof counts.pacientes === 'number' && (
                  <span className="sidebar__item-badge">{counts.pacientes}</span>
                )}
              </>
            )}
            {activeView === 'pacientes' && <div className="sidebar__item-indicator" />}
          </button>

          {!collapsed && <div className="sidebar__section-label">Estudios Clínicos</div>}

          {/* Acordeón Estudios (estilo ADM-QUI) */}
          {!collapsed ? (
            <div>
              <button
                className={`sidebar__item ${isStudyActive ? 'sidebar__item--active' : ''}`}
                onClick={() => setEstudiosOpen((prev) => !prev)}
              >
                <Stethoscope size={19} className="sidebar__item-icon" />
                <span className="sidebar__item-label">Estudios Doppler</span>
                <ChevronDown
                  size={15}
                  className={`sidebar__chevron ${estudiosOpen ? 'sidebar__chevron--open' : ''}`}
                />
                {isStudyActive && <div className="sidebar__item-indicator" />}
              </button>
              <div
                className="sidebar__accordion"
                style={{ maxHeight: estudiosOpen ? '200px' : '0px', opacity: estudiosOpen ? 1 : 0 }}
              >
                {studyItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeView === item.id;
                  return (
                    <button
                      key={item.id}
                      className={`sidebar__item sidebar__item--sub ${
                        active ? 'sidebar__item--active' : ''
                      }`}
                      onClick={() => handleSelect(item.id)}
                    >
                      <Icon size={16} className="sidebar__item-icon" />
                      <span className="sidebar__item-label">{item.label}</span>
                      {typeof item.count === 'number' && (
                        <span className="sidebar__item-badge">{item.count}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            studyItems.map((item) => {
              const Icon = item.icon;
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  className={`sidebar__item ${active ? 'sidebar__item--active' : ''}`}
                  onClick={() => handleSelect(item.id)}
                  title={item.label}
                >
                  <Icon size={19} className="sidebar__item-icon" />
                  {active && <div className="sidebar__item-indicator" />}
                </button>
              );
            })
          )}

          {!collapsed && <div className="sidebar__section-label">Comunicación y Sistema</div>}

          <button
            className={`sidebar__item ${activeView === 'whatsapp' ? 'sidebar__item--active' : ''}`}
            onClick={() => handleSelect('whatsapp')}
            title={collapsed ? 'Envíos WhatsApp' : undefined}
          >
            <MessageCircle size={19} className="sidebar__item-icon" />
            {!collapsed && (
              <>
                <span className="sidebar__item-label">Envíos WhatsApp</span>
                {typeof counts.whatsapp === 'number' && counts.whatsapp > 0 && (
                  <span className="sidebar__item-badge">{counts.whatsapp}</span>
                )}
              </>
            )}
            {activeView === 'whatsapp' && <div className="sidebar__item-indicator" />}
          </button>

          <button
            className={`sidebar__item ${activeView === 'plantillas' ? 'sidebar__item--active' : ''}`}
            onClick={() => handleSelect('plantillas')}
            title={collapsed ? 'Plantillas Clínicas' : undefined}
          >
            <FileText size={19} className="sidebar__item-icon" />
            {!collapsed && <span className="sidebar__item-label">Plantillas</span>}
            {activeView === 'plantillas' && <div className="sidebar__item-indicator" />}
          </button>

          <button
            className={`sidebar__item ${activeView === 'config' ? 'sidebar__item--active' : ''}`}
            onClick={() => handleSelect('config')}
            title={collapsed ? 'Configuración' : undefined}
          >
            <Settings size={19} className="sidebar__item-icon" />
            {!collapsed && <span className="sidebar__item-label">Configuración</span>}
            {activeView === 'config' && <div className="sidebar__item-indicator" />}
          </button>
        </nav>

        {/* Footer */}
        <div className="sidebar__footer">
          {!collapsed && (
            <div className="sidebar__footer-info">
              <p className="sidebar__footer-by">Hecho por Grow Labs</p>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
