import { useState, useRef, useEffect, useMemo } from 'react';
import { Search, X, User, Plus, ChevronDown, Check } from 'lucide-react';
import { calculateAge } from '../data/clinicalPresets';

function normalizeText(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export default function PatientSearchSelect({
  pacientes = [],
  value = '',
  onChange,
  onQuickCreate,
  placeholder = 'Escribí nombre, DNI, obra social o teléfono...',
}) {
  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlightIdx, setHighlightIdx] = useState(0);

  const selectedPatient = useMemo(
    () => pacientes.find((p) => p.id === value) || null,
    [pacientes, value]
  );

  // Cerrar al hacer clic afuera
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filtered = useMemo(() => {
    const q = normalizeText(query).trim();
    if (!q) return pacientes.slice(0, 40);
    const terms = q.split(/\s+/).filter(Boolean);
    return pacientes
      .filter((p) => {
        const haystack = normalizeText(
          `${p.nombre || ''} ${p.dni || ''} ${p.obra_social || ''} ${p.telefono || ''}`
        );
        return terms.every((t) => haystack.includes(t));
      })
      .slice(0, 40);
  }, [pacientes, query]);

  useEffect(() => {
    setHighlightIdx(0);
  }, [query, open]);

  const handleSelect = (p) => {
    onChange?.(p.id);
    setOpen(false);
    setQuery('');
  };

  const handleKeyDown = (e) => {
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'Enter') {
        setOpen(true);
      }
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightIdx((i) => Math.min(i + 1, Math.max(filtered.length - 1, 0)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightIdx((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filtered[highlightIdx]) {
        handleSelect(filtered[highlightIdx]);
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
      setQuery('');
    }
  };

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%' }}>
      {/* Input / Trigger */}
      <div
        onClick={() => {
          setOpen(true);
          setTimeout(() => inputRef.current?.focus(), 0);
        }}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '7px 11px',
          borderRadius: 'var(--radius-md)',
          border: `1.5px solid ${open ? 'var(--primary-500)' : 'var(--neutral-300)'}`,
          boxShadow: open ? '0 0 0 3px rgba(220, 38, 38, 0.14)' : 'none',
          background: 'var(--neutral-0)',
          cursor: 'text',
          transition: 'all 150ms ease',
        }}
      >
        <Search size={16} style={{ color: open ? 'var(--primary-600)' : 'var(--neutral-400)', flexShrink: 0 }} />
        <input
          ref={inputRef}
          type="text"
          value={open ? query : selectedPatient ? `${selectedPatient.nombre}${selectedPatient.dni ? ` — DNI ${selectedPatient.dni}` : ''}` : ''}
          placeholder={
            open
              ? placeholder
              : selectedPatient
              ? selectedPatient.nombre
              : placeholder
          }
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!open) setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          style={{
            flex: 1,
            border: 'none',
            outline: 'none',
            background: 'transparent',
            color: 'var(--neutral-900)',
            fontSize: '0.88rem',
            fontWeight: !open && selectedPatient ? 600 : 400,
          }}
        />
        {selectedPatient && !open && (
          <span className="badge badge--red" style={{ flexShrink: 0 }}>
            {selectedPatient.obra_social || 'Particular'}
          </span>
        )}
        {(value || query) && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange?.('');
              setQuery('');
              setOpen(true);
              setTimeout(() => inputRef.current?.focus(), 0);
            }}
            title="Limpiar selección"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 22,
              height: 22,
              borderRadius: '50%',
              color: 'var(--neutral-400)',
            }}
          >
            <X size={14} />
          </button>
        )}
        <ChevronDown
          size={16}
          style={{
            color: 'var(--neutral-400)',
            transform: open ? 'rotate(180deg)' : 'none',
            transition: 'transform 150ms ease',
            flexShrink: 0,
          }}
        />
      </div>

      {/* Dropdown List */}
      {open && (
        <div
          className="animate-scale-in"
          style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            left: 0,
            right: 0,
            zIndex: 80,
            background: 'var(--neutral-0)',
            border: '1px solid var(--neutral-200)',
            borderRadius: 'var(--radius-lg)',
            boxShadow: 'var(--shadow-xl)',
            overflow: 'hidden',
          }}
        >
          {/* Meta header */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '7px 12px',
              background: 'var(--neutral-50)',
              borderBottom: '1px solid var(--neutral-200)',
              fontSize: '0.73rem',
              color: 'var(--neutral-500)',
            }}
          >
            <span>
              {query.trim()
                ? `${filtered.length} coincidencia${filtered.length === 1 ? '' : 's'}`
                : `Mostrando ${filtered.length} de ${pacientes.length} pacientes · Escribí para filtrar`}
            </span>
            <span>↑↓ Navegar · Enter Elegir</span>
          </div>

          {/* Options */}
          <div style={{ maxHeight: 280, overflowY: 'auto' }}>
            {filtered.length === 0 ? (
              <div style={{ padding: '22px 16px', textAlign: 'center', color: 'var(--neutral-500)' }}>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--neutral-700)' }}>
                  No se encontró ningún paciente para "{query}"
                </div>
                {onQuickCreate && (
                  <button
                    type="button"
                    className="btn btn--primary btn--sm"
                    style={{ marginTop: 10 }}
                    onClick={async () => {
                      setOpen(false);
                      const created = await onQuickCreate();
                      if (created?.id) onChange?.(created.id);
                    }}
                  >
                    <Plus size={14} /> Crear nuevo paciente ahora
                  </button>
                )}
              </div>
            ) : (
              filtered.map((p, idx) => {
                const isSelected = p.id === value;
                const isHighlighted = idx === highlightIdx;
                const age = calculateAge(p.fecha_nacimiento);
                return (
                  <div
                    key={p.id}
                    onMouseEnter={() => setHighlightIdx(idx)}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSelect(p);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '9px 12px',
                      cursor: 'pointer',
                      background: isSelected
                        ? 'var(--primary-50)'
                        : isHighlighted
                        ? 'var(--neutral-100)'
                        : 'transparent',
                      borderLeft: isSelected
                        ? '3px solid var(--primary-600)'
                        : '3px solid transparent',
                      borderBottom: '1px solid var(--neutral-100)',
                      transition: 'background 100ms ease',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                      <div
                        style={{
                          width: 30,
                          height: 30,
                          borderRadius: '50%',
                          background: isSelected ? 'var(--primary-600)' : 'var(--primary-50)',
                          color: isSelected ? '#fff' : 'var(--primary-700)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        {isSelected ? <Check size={15} /> : <User size={14} />}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            fontWeight: 700,
                            fontSize: '0.86rem',
                            color: 'var(--neutral-900)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {p.nombre}
                        </div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--neutral-500)' }}>
                          DNI {p.dni || '—'}
                          {age !== '' ? ` · ${age} años` : ''}
                          {p.telefono ? ` · Tel: ${p.telefono}` : ''}
                        </div>
                      </div>
                    </div>

                    <span className="badge badge--gray" style={{ flexShrink: 0 }}>
                      {p.obra_social || 'Particular'}
                    </span>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer Quick Create */}
          {onQuickCreate && filtered.length > 0 && (
            <div
              style={{
                padding: '8px 12px',
                borderTop: '1px solid var(--neutral-200)',
                background: 'var(--neutral-50)',
                display: 'flex',
                justifyContent: 'flex-end',
              }}
            >
              <button
                type="button"
                className="btn btn--soft btn--sm"
                onMouseDown={async (e) => {
                  e.preventDefault();
                  setOpen(false);
                  const created = await onQuickCreate();
                  if (created?.id) onChange?.(created.id);
                }}
              >
                <Plus size={14} /> Nuevo Paciente rápido
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
