<div align="center">
  <img src="./public/logogrow.png" alt="Grow Labs" width="110" />

  # Cardiología — Dr. Mariano Luna

  **Sistema Clínico de Ultrasonido Cardiovascular, Generación de Informes PDF y Envío Automático por WhatsApp**

  ![Vite](https://img.shields.io/badge/Vite-6.4-646CFF?style=for-the-badge&logo=vite&logoColor=white)
  ![React](https://img.shields.io/badge/React-19-149ECA?style=for-the-badge&logo=react&logoColor=white)
  ![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL%20%2B%20Storage-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)
  ![BuilderBot](https://img.shields.io/badge/BuilderBot-Cloud%20v2%20WhatsApp-16A34A?style=for-the-badge&logo=whatsapp&logoColor=white)
  ![jsPDF](https://img.shields.io/badge/jsPDF-Informes%20Cl%C3%ADnicos-DC2626?style=for-the-badge)

  *Desarrollado por **Grow Labs** para el Consultorio Cardiológico del Dr. Mariano Luna (MP 3795)*
</div>

---

## Capturas del Sistema

### Panel Principal (Dashboard Clínico)
Interfaz limpia y clínica con sidebar colapsable en paleta roja cardiológica, KPIs en vivo, accesos directos a 1 clic, buscador global (`Ctrl + K`) y modo claro/oscuro.

![Dashboard Principal](./docs/screenshots/dashboard.png)

### Carga Rápida de Estudios (Eco Doppler Modo M/B + Doppler Color)
Pestañas directas no bloqueantes, botón **"Cargar Valores Normales"** en 1 clic, cálculo automático de `Relación E/E´`, chips de plantillas editables y carga Drag & Drop de hasta 6 imágenes ecográficas con compresión automática.

![Formulario Eco Doppler](./docs/screenshots/eco_doppler_form.png)

### Informe Médico PDF Oficial
Generación instantánea en formato A4 con membrete *Servicio de Ultrasonido Cardiovascular*, ficha compacta de paciente, tablas clínicas con resaltado automático de valores anormales, caja destacada de conclusión, grilla de capturas ecográficas y firma oficial del Dr. Mariano Luna (`MP 3795`).

![Vista Previa del Informe PDF](./docs/screenshots/pdf_preview.png)

---

## Arquitectura del Sistema

```mermaid
flowchart LR
    subgraph Client["Frontend Web (Vite + React 19)"]
        UI["Dashboard / Pacientes / 3 Módulos Doppler"]
        PDF["Motor jsPDF + AutoTable"]
        IMG["Compresor de Imágenes Ecográficas"]
    end

    subgraph Cloud["Supabase (PostgreSQL + Storage)"]
        DB[("Tablas cardio_*\n(Pacientes, Estudios, Logs, Plantillas)")]
        ST[("Storage Público\ncardio-estudios-media")]
        EF["Edge Function\nsend-whatsapp"]
    end

    subgraph Proxy["Proxy Anti-CORS"]
        VP["Vite Dev Proxy / Vercel API"]
    end

    subgraph WA["BuilderBot Cloud v2"]
        BOT["API /api/v2/{projectId}/messages"]
        PAT["WhatsApp del Paciente"]
    end

    UI <--> DB
    UI --> IMG --> PDF
    PDF -->|"Sube PDF público"| ST
    ST -->|"URL HTTPS (mediaUrl)"| EF
    ST -->|"URL HTTPS (mediaUrl)"| VP
    EF --> BOT
    VP --> BOT
    BOT -->|"Texto + PDF adjunto"| PAT
```

---

## Flujo de Emisión y Envío por WhatsApp

```mermaid
sequenceDiagram
    actor Medico as Dr. Mariano Luna
    participant App as Sistema Cardiología
    participant Storage as Supabase Storage
    participant Proxy as Proxy / Edge Function
    participant Bot as BuilderBot Cloud
    actor Paciente as Paciente (WhatsApp)

    Medico->>App: Completa estudio y pulsa "Guardar y WhatsApp"
    App->>App: Genera PDF clínico (membrete + mediciones + firma)
    App->>Storage: Sube PDF a bucket público cardio-estudios-media
    Storage-->>App: Devuelve URL HTTPS pública (mediaUrl)
    App->>Proxy: POST { number: "549...", content, mediaUrl }
    Proxy->>Bot: POST /api/v2/{projectId}/messages (x-api-builderbot)
    Bot->>Paciente: Entrega mensaje personalizado + Informe PDF
    Bot-->>App: Confirmación HTTP 200
    App->>App: Registra auditoría en cardio_whatsapp_logs
```

---

## Modelo de Datos (`cardio_*`)

```mermaid
erDiagram
    cardio_pacientes ||--o{ cardio_eco_doppler : "realiza"
    cardio_pacientes ||--o{ cardio_vasos_sanguineos : "realiza"
    cardio_pacientes ||--o{ cardio_doppler_mmii : "realiza"
    cardio_pacientes ||--o{ cardio_whatsapp_logs : "recibe"

    cardio_pacientes {
        uuid id PK
        text nombre
        text dni
        date fecha_nacimiento
        text genero
        text telefono
        text obra_social
        text medico_cabecera
    }

    cardio_eco_doppler {
        uuid id PK
        uuid paciente_id FK
        date fecha
        text diagnostico
        numeric fey
        text eco_bidimensional
        text eco_doppler_color
        text conclusion
        jsonb imagenes
        text archivo_pdf_url
        text whatsapp_estado
    }

    cardio_vasos_sanguineos {
        uuid id PK
        uuid paciente_id FK
        date fecha
        numeric grosor_miointimal_der
        numeric vps_carotida_interna_der
        numeric grosor_miointimal_izq
        numeric vps_carotida_interna_izq
        text presencia_placas
        text conclusion
        jsonb imagenes
        text archivo_pdf_url
        text whatsapp_estado
    }

    cardio_doppler_mmii {
        uuid id PK
        uuid paciente_id FK
        date fecha
        text arterias_evaluadas_ld
        text tipo_onda_flujo_ld
        text arterias_evaluadas_li
        text tipo_onda_flujo_li
        text conclusion
        jsonb imagenes
        text archivo_pdf_url
        text whatsapp_estado
    }

    cardio_whatsapp_logs {
        uuid id PK
        uuid paciente_id FK
        text telefono
        text mensaje
        text media_url
        text estado
        timestamptz created_at
    }
```

---

## Módulos Principales

| Módulo | Funcionalidades Clave |
|---|---|
| **Inicio (Dashboard)** | KPIs en tiempo real, accesos rápidos a 1 clic y tabla de últimos estudios con vista previa PDF y envío por WhatsApp. |
| **Pacientes** | Padrón con filtros por Obra Social, cálculo automático de edad, normalización telefónica argentina (`549...`), alta rápida inline y **Ficha Unificada** con historial de todos los estudios. |
| **Eco Doppler** | Ecocardiograma Transtorácico Modo M/B + Doppler Color (5 secciones), preset *"Valores Normales"*, cálculo automático de `E/E´` y hasta 6 capturas. |
| **Vasos Sanguíneos** | Doppler de Carótidas y Vertebrales con mediciones bilaterales (Grosor Miointimal, VPS, VPD), presencia de placas y % de obstrucción. |
| **Doppler MMII** | Doppler Arterial de Miembros Inferiores estructurado por Lado Derecho (LD) y Lado Izquierdo (LI) con tipo de onda y flujo. |
| **Envíos WhatsApp** | Integración lista con **BuilderBot Cloud v2** y auditoría de envíos (`Enviado` / `Error`, timestamp y link al PDF). |
| **Plantillas y Configuración** | Gestión de textos rápidos por tipo de estudio, configuración de BuilderBot, membrete, ecógrafo y firma digital. |

---

## Instalación y Puesta en Marcha

### 1. Clonar e instalar dependencias
```bash
git clone https://github.com/lmarinero-sketch/cardiologia.git
cd cardiologia
npm install
```

### 2. Configurar variables de entorno
Copiá `.env.example` a `.env` y completá tus credenciales:

```env
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu-anon-key

VITE_BUILDERBOT_PROJECT_ID=tu-project-id
VITE_BUILDERBOT_API_KEY=tu-api-key
BUILDERBOT_PROJECT_ID=tu-project-id
BUILDERBOT_API_KEY=tu-api-key
```

### 3. Inicializar Base de Datos en Supabase
Ejecutá el script SQL [`supabase/migrations/001_init_cardiologia.sql`](./supabase/migrations/001_init_cardiologia.sql) en el SQL Editor de tu proyecto de Supabase. Esto crea las tablas `cardio_*` y el bucket público `cardio-estudios-media`.

### 4. Ejecutar en desarrollo
```bash
npm run dev
```

### 5. Build de producción (Vercel / Static)
```bash
npm run build
```
En producción (Vercel), la función serverless [`api/send-whatsapp.js`](./api/send-whatsapp.js) actúa como proxy seguro hacia BuilderBot Cloud evitando CORS y protegiendo la API Key.

---

<div align="center">
  <sub>Hecho por <strong>Grow Labs</strong></sub>
</div>
