import { useRef, useState } from 'react';
import { Upload, X, Image as ImageIcon, Loader2 } from 'lucide-react';
import { compressImageFile } from '../services/storageService';

export default function ImageUploader({ images = [], onChange, maxImages = 6 }) {
  const inputRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [dragging, setDragging] = useState(false);

  const handleFiles = async (fileList) => {
    const files = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
    if (!files.length) return;
    const slotsLeft = maxImages - images.length;
    if (slotsLeft <= 0) return;

    setLoading(true);
    try {
      const toProcess = files.slice(0, slotsLeft);
      const compressed = await Promise.all(toProcess.map((f) => compressImageFile(f)));
      onChange([...images, ...compressed]);
    } catch (err) {
      console.error('Error procesando imágenes:', err);
    } finally {
      setLoading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const removeAt = (idx) => {
    onChange(images.filter((_, i) => i !== idx));
  };

  return (
    <div>
      <div
        onClick={() => images.length < maxImages && inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        style={{
          border: `2px dashed ${dragging ? 'var(--primary-500)' : 'var(--neutral-300)'}`,
          borderRadius: 'var(--radius-lg)',
          padding: '20px',
          textAlign: 'center',
          cursor: images.length < maxImages ? 'pointer' : 'not-allowed',
          background: dragging ? 'var(--primary-50)' : 'var(--neutral-50)',
          transition: 'all 150ms ease',
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => handleFiles(e.target.files)}
        />
        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <Loader2 size={18} className="animate-spin" style={{ color: 'var(--primary-600)' }} />
            <span style={{ fontSize: '0.86rem', fontWeight: 600 }}>Optimizando capturas...</span>
          </div>
        ) : (
          <>
            <Upload size={22} style={{ color: 'var(--primary-600)', marginBottom: 6 }} />
            <div style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--neutral-800)' }}>
              Arrastrá o hacé clic para cargar imágenes ecográficas ({images.length}/{maxImages})
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--neutral-500)', marginTop: 3 }}>
              Se comprimen automáticamente para que el PDF sea liviano al enviarlo por WhatsApp.
            </div>
          </>
        )}
      </div>

      {images.length > 0 && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
            gap: 12,
            marginTop: 14,
          }}
        >
          {images.map((src, idx) => (
            <div
              key={idx}
              style={{
                position: 'relative',
                borderRadius: 'var(--radius-md)',
                overflow: 'hidden',
                border: '1px solid var(--neutral-200)',
                background: '#000',
                aspectRatio: '4 / 3',
              }}
            >
              <img
                src={src}
                alt={`Captura ${idx + 1}`}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
              <span
                style={{
                  position: 'absolute',
                  bottom: 6,
                  left: 6,
                  background: 'rgba(0,0,0,0.72)',
                  color: '#fff',
                  fontSize: '0.68rem',
                  fontWeight: 600,
                  padding: '2px 7px',
                  borderRadius: 99,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <ImageIcon size={11} /> Img {idx + 1}
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  removeAt(idx);
                }}
                title="Quitar imagen"
                style={{
                  position: 'absolute',
                  top: 6,
                  right: 6,
                  width: 24,
                  height: 24,
                  borderRadius: '50%',
                  background: 'rgba(220,38,38,0.9)',
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <X size={13} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
