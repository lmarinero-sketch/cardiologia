import { supabase, isSupabaseConfigured } from '../lib/supabase';

const BUCKET_NAME = 'cardio-estudios-media';

/**
 * Comprime una imagen ecográfica en el navegador para que el PDF sea liviano
 * y se envíe rápidamente por WhatsApp.
 */
export function compressImageFile(file, maxWidth = 1000, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen'));
    reader.onload = (ev) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Archivo de imagen inválido'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Sube un PDF (Blob) a Supabase Storage público para obtener una URL HTTPS
 * compatible con BuilderBot Cloud (messages.mediaUrl).
 */
export async function uploadPdfForWhatsApp(pdfBlob, fileName) {
  if (!isSupabaseConfigured || !supabase) {
    return {
      uploaded: false,
      publicUrl: null,
      reason:
        'Supabase Storage no está configurado todavía. Configurá VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY para subir el PDF automáticamente y obtener un enlace público para WhatsApp.',
    };
  }

  const safeName = `${Date.now()}_${fileName.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const path = `pdfs/${safeName}`;

  const { error } = await supabase.storage.from(BUCKET_NAME).upload(path, pdfBlob, {
    contentType: 'application/pdf',
    upsert: true,
  });

  if (error) {
    throw new Error(`Error subiendo PDF a Storage: ${error.message}`);
  }

  const { data } = supabase.storage.from(BUCKET_NAME).getPublicUrl(path);
  return {
    uploaded: true,
    publicUrl: data.publicUrl,
  };
}
