import { Menu, Search, Sun, Moon, PlusCircle } from 'lucide-react';

const VIEW_META = {
  inicio: { title: 'Panel Principal', subtitle: 'Servicio de Ultrasonido Cardiovascular' },
  pacientes: { title: 'Pacientes', subtitle: 'Padrón e historia clínica unificada' },
  eco_doppler: { title: 'Eco Doppler', subtitle: 'Ecocardiograma Transtorácico Modo M/B + Doppler Color' },
  vasos_sanguineos: { title: 'Doppler Vasos Sanguíneos', subtitle: 'Carótidas y Vertebrales' },
  doppler_mmii: { title: 'Doppler MMII', subtitle: 'Doppler Arterial de Miembros Inferiores' },
  whatsapp: { title: 'Envíos WhatsApp', subtitle: 'BuilderBot Cloud · Trazabilidad de informes' },
  plantillas: { title: 'Plantillas Clínicas', subtitle: 'Textos rápidos para acelerar la carga médica' },
  config: { title: 'Configuración', subtitle: 'BuilderBot Cloud, Profesional y Equipos' },
};

export default function Topbar({
  activeView,
  darkMode,
  onToggleDark,
  onOpenMobileMenu,
  onOpenCommandPalette,
  onQuickNewStudy,
}) {
  const meta = VIEW_META[activeView] || VIEW_META.inicio;

  return (
    <header className="topbar">
      <div className="topbar__left">
        <button className="topbar__mobile-btn" onClick={onOpenMobileMenu} aria-label="Abrir menú">
          <Menu size={20} />
        </button>
        <h1 className="topbar__title">{meta.title}</h1>
        <span className="topbar__subtitle">{meta.subtitle}</span>
      </div>

      <div className="topbar__right">
        <button
          className="topbar__search-trigger"
          onClick={onOpenCommandPalette}
          title="Búsqueda rápida (Ctrl+K)"
        >
          <Search size={14} />
          <span>Buscar paciente o estudio...</span>
          <span className="topbar__kbd">Ctrl K</span>
        </button>

        <button className="btn btn--primary btn--sm" onClick={onQuickNewStudy}>
          <PlusCircle size={15} />
          <span>Nuevo Estudio</span>
        </button>

        <button
          className="topbar__icon-btn"
          onClick={onToggleDark}
          title={darkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
        >
          {darkMode ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </div>
    </header>
  );
}
