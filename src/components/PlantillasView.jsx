import { useState } from 'react';
import { Plus, Trash2, FileText } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

const TIPO_LABELS = {
  eco_doppler: 'Eco Doppler',
  vasos_sanguineos: 'Vasos Sanguíneos',
  doppler_mmii: 'Doppler MMII',
};

export default function PlantillasView({ plantillas, onSavePlantillas, onNotify }) {
  const [tipo, setTipo] = useState('eco_doppler');
  const [nombre, setNombre] = useState('');
  const [contenido, setContenido] = useState('');

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!nombre.trim() || !contenido.trim()) return;
    const next = [
      { id: uuidv4(), tipo, nombre: nombre.trim(), campo: 'conclusion', contenido: contenido.trim() },
      ...plantillas,
    ];
    await onSavePlantillas(next);
    setNombre('');
    setContenido('');
    onNotify('Plantilla clínica guardada', 'success');
  };

  const handleDelete = async (id) => {
    await onSavePlantillas(plantillas.filter((p) => p.id !== id));
    onNotify('Plantilla eliminada', 'info');
  };

  return (
    <div className="animate-fade-in" style={{ display: 'grid', gap: 18 }}>
      <div className="card">
        <div className="card__header">
          <div className="card__title">
            <Plus size={17} style={{ color: 'var(--primary-600)' }} /> Nueva Plantilla de Conclusión
          </div>
        </div>
        <form onSubmit={handleAdd} className="card__body">
          <div className="form-grid">
            <div className="field">
              <label className="field__label">Tipo de Estudio</label>
              <select className="select" value={tipo} onChange={(e) => setTipo(e.target.value)}>
                <option value="eco_doppler">Eco Doppler</option>
                <option value="vasos_sanguineos">Vasos Sanguíneos</option>
                <option value="doppler_mmii">Doppler MMII</option>
              </select>
            </div>
            <div className="field">
              <label className="field__label">Nombre corto del botón</label>
              <input
                className="input"
                required
                placeholder="Ej: Estenosis Aórtica Moderada"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
              />
            </div>
            <div className="field field--full">
              <label className="field__label">Texto de Conclusión</label>
              <textarea
                className="textarea"
                required
                rows={3}
                placeholder="Texto que se insertará con un clic en el estudio..."
                value={contenido}
                onChange={(e) => setContenido(e.target.value)}
              />
            </div>
          </div>
          <div style={{ marginTop: 12, display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn--primary btn--sm">
              <Plus size={15} /> Agregar Plantilla
            </button>
          </div>
        </form>
      </div>

      <div className="card">
        <div className="card__header">
          <div className="card__title">
            <FileText size={17} style={{ color: 'var(--primary-600)' }} /> Plantillas Activas
          </div>
          <span className="badge badge--gray">{plantillas.length}</span>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Estudio</th>
                <th>Nombre</th>
                <th>Contenido</th>
                <th style={{ textAlign: 'right' }}>Acción</th>
              </tr>
            </thead>
            <tbody>
              {plantillas.map((tpl) => (
                <tr key={tpl.id}>
                  <td>
                    <span className="badge badge--red">{TIPO_LABELS[tpl.tipo] || tpl.tipo}</span>
                  </td>
                  <td style={{ fontWeight: 600 }}>{tpl.nombre}</td>
                  <td style={{ color: 'var(--neutral-600)' }}>{tpl.contenido}</td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      className="btn btn--danger-ghost btn--icon"
                      onClick={() => handleDelete(tpl.id)}
                      title="Eliminar"
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
