-- ============================================================================
-- Sistema de Cardiología — Dr. Mariano Luna (Grow Labs)
-- Tablas aisladas con prefijo cardio_* + Storage público cardio-estudios-media
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Pacientes
CREATE TABLE IF NOT EXISTS public.cardio_pacientes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nombre TEXT NOT NULL,
  dni TEXT,
  fecha_nacimiento DATE,
  genero TEXT CHECK (genero IN ('Femenino', 'Masculino') OR genero IS NULL),
  telefono TEXT,
  email TEXT,
  direccion TEXT,
  obra_social TEXT,
  medico_cabecera TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cardio_pacientes_nombre ON public.cardio_pacientes (nombre);
CREATE INDEX IF NOT EXISTS idx_cardio_pacientes_dni ON public.cardio_pacientes (dni);

-- 2. Estudios Eco Doppler (Transtorácico Modo M/B + Doppler)
CREATE TABLE IF NOT EXISTS public.cardio_eco_doppler (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  paciente_id UUID NOT NULL REFERENCES public.cardio_pacientes(id) ON DELETE CASCADE,
  fecha DATE NOT NULL DEFAULT CURRENT_DATE,
  diagnostico TEXT,
  valvula_mitral TEXT DEFAULT 'Normal',
  valvula_aortica TEXT DEFAULT 'Normal',
  valvula_tricuspide TEXT DEFAULT 'Normal',
  valvula_pulmonar TEXT DEFAULT 'Normal',
  dtd_vi NUMERIC,
  ds_vi NUMERIC,
  fey NUMERIC,
  septum_iv NUMERIC,
  pared_posterior NUMERIC,
  indice_masa_vi NUMERIC,
  espesor_parietal_relativo NUMERIC,
  motilidad_parietal TEXT DEFAULT 'NORMAL',
  funcion_sistolica_vi TEXT DEFAULT 'Normal',
  auricula_izquierda NUMERIC,
  area_ai NUMERIC,
  raiz_aorta NUMERIC,
  ventriculo_derecho NUMERIC,
  funcion_sistolica_vd TEXT DEFAULT 'Normal',
  onda_e NUMERIC,
  onda_a NUMERIC,
  onda_e_prima NUMERIC,
  onda_a_prima NUMERIC,
  relacion_e_e_prima TEXT,
  insuficiencia_mitral TEXT DEFAULT 'No presenta',
  funcion_diastolica_vi TEXT DEFAULT 'Normal',
  velocidad_pico_aortica NUMERIC,
  grad_max_aortico NUMERIC,
  grad_medio_aortico NUMERIC,
  area_valvular_aortica NUMERIC,
  insuficiencia_aortica TEXT DEFAULT 'No presenta',
  insuficiencia_tricuspide TEXT DEFAULT 'Mínima',
  presion_sistolica_pulmonar NUMERIC,
  insuficiencia_pulmonar TEXT DEFAULT 'No presenta',
  eco_bidimensional TEXT,
  eco_doppler_color TEXT,
  conclusion TEXT,
  imagenes JSONB DEFAULT '[]'::jsonb,
  archivo_pdf_url TEXT,
  whatsapp_estado TEXT DEFAULT 'pendiente',
  whatsapp_enviado_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cardio_eco_paciente ON public.cardio_eco_doppler (paciente_id);
CREATE INDEX IF NOT EXISTS idx_cardio_eco_fecha ON public.cardio_eco_doppler (fecha DESC);

-- 3. Estudios Doppler Vasos Sanguíneos (Carótidas y Vertebrales)
CREATE TABLE IF NOT EXISTS public.cardio_vasos_sanguineos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  paciente_id UUID NOT NULL REFERENCES public.cardio_pacientes(id) ON DELETE CASCADE,
  fecha DATE NOT NULL DEFAULT CURRENT_DATE,
  regiones_evaluadas TEXT,
  hallazgos_morfologicos TEXT,
  tipo_flujo TEXT,
  grosor_miointimal_der NUMERIC,
  vps_carotida_interna_der NUMERIC,
  vpd_carotida_interna_der NUMERIC,
  grosor_miointimal_izq NUMERIC,
  vps_carotida_interna_izq NUMERIC,
  vpd_carotida_interna_izq NUMERIC,
  presencia_placas TEXT,
  porcentaje_obstruccion NUMERIC,
  conclusion TEXT,
  imagenes JSONB DEFAULT '[]'::jsonb,
  archivo_pdf_url TEXT,
  whatsapp_estado TEXT DEFAULT 'pendiente',
  whatsapp_enviado_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cardio_vasos_paciente ON public.cardio_vasos_sanguineos (paciente_id);
CREATE INDEX IF NOT EXISTS idx_cardio_vasos_fecha ON public.cardio_vasos_sanguineos (fecha DESC);

-- 4. Estudios Doppler MMII (Arterial de Miembros Inferiores)
CREATE TABLE IF NOT EXISTS public.cardio_doppler_mmii (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  paciente_id UUID NOT NULL REFERENCES public.cardio_pacientes(id) ON DELETE CASCADE,
  fecha DATE NOT NULL DEFAULT CURRENT_DATE,
  arterias_evaluadas_ld TEXT,
  hallazgos_morfologicos_ld TEXT,
  tipo_onda_flujo_ld TEXT,
  tipo_flujo_ld TEXT DEFAULT 'Laminar',
  arterias_evaluadas_li TEXT,
  hallazgos_morfologicos_li TEXT,
  tipo_onda_flujo_li TEXT,
  tipo_flujo_li TEXT DEFAULT 'Laminar',
  conclusion TEXT,
  imagenes JSONB DEFAULT '[]'::jsonb,
  archivo_pdf_url TEXT,
  whatsapp_estado TEXT DEFAULT 'pendiente',
  whatsapp_enviado_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cardio_mmii_paciente ON public.cardio_doppler_mmii (paciente_id);
CREATE INDEX IF NOT EXISTS idx_cardio_mmii_fecha ON public.cardio_doppler_mmii (fecha DESC);

-- 5. Historial de envíos WhatsApp (BuilderBot Cloud)
CREATE TABLE IF NOT EXISTS public.cardio_whatsapp_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  paciente_id UUID REFERENCES public.cardio_pacientes(id) ON DELETE SET NULL,
  paciente_nombre TEXT,
  estudio_id UUID,
  estudio_tipo TEXT,
  telefono TEXT NOT NULL,
  mensaje TEXT NOT NULL,
  media_url TEXT,
  estado TEXT NOT NULL DEFAULT 'enviado',
  error_detalle TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cardio_wa_logs_created ON public.cardio_whatsapp_logs (created_at DESC);

-- 6. Plantillas clínicas rápidas
CREATE TABLE IF NOT EXISTS public.cardio_plantillas (
  id TEXT PRIMARY KEY,
  tipo TEXT NOT NULL,
  nombre TEXT NOT NULL,
  campo TEXT DEFAULT 'conclusion',
  contenido TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Configuración de la aplicación (BuilderBot, firma, médico, etc.)
CREATE TABLE IF NOT EXISTS public.cardio_config (
  key TEXT PRIMARY KEY,
  value TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Permisos de acceso para cliente (PostgREST)
GRANT ALL ON TABLE public.cardio_pacientes TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.cardio_eco_doppler TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.cardio_vasos_sanguineos TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.cardio_doppler_mmii TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.cardio_whatsapp_logs TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.cardio_plantillas TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.cardio_config TO anon, authenticated, service_role;

-- 8. Bucket público para PDFs e imágenes ecográficas (requerido por BuilderBot mediaUrl)
INSERT INTO storage.buckets (id, name, public)
VALUES ('cardio-estudios-media', 'cardio-estudios-media', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Public Read cardio-estudios-media'
  ) THEN
    CREATE POLICY "Public Read cardio-estudios-media"
      ON storage.objects FOR SELECT
      USING (bucket_id = 'cardio-estudios-media');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Public Insert cardio-estudios-media'
  ) THEN
    CREATE POLICY "Public Insert cardio-estudios-media"
      ON storage.objects FOR INSERT
      WITH CHECK (bucket_id = 'cardio-estudios-media');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Public Update cardio-estudios-media'
  ) THEN
    CREATE POLICY "Public Update cardio-estudios-media"
      ON storage.objects FOR UPDATE
      USING (bucket_id = 'cardio-estudios-media');
  END IF;
END $$;
