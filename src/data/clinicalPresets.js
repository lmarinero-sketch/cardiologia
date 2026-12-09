export const OBRAS_SOCIALES = [
  'PAMI',
  'Sancor',
  'OSECAC',
  'Jerarquicos',
  'OSPAC',
  'AmaSalud',
  'PROVINCIA',
  'SWISS MEDICAL',
  'PARTICULAR',
  'OSDE',
  'DAMSU',
  'OSDEPYN',
  'MEDIFE',
  'COE',
  'OMINT',
  'GALENO',
  'OSPE',
];

export const DIAGNOSTICOS_ECO = [
  'CONTROL',
  'HIPERTENSION ARTERIAL',
  'ARRITMIAS VENTRICULARES',
  'CHEQUEO',
  'DISNEA',
  'SINCOPE',
  'DISLIPEMIA',
  'TABAQUISTA',
  'Estenosis aórtica',
  'Insuficiencia aórtica',
  'Estenosis Mitral',
  'Prolapso de la válvula mitral',
  'CA DE MAMA',
  'CONTROL CIA',
  'TU CABEZA Y CUELLO',
  'CARDIOPATIA CONGENITA OPERADA',
  'diabetes mellitus',
];

export const INSUFICIENCIA_OPTIONS = [
  'No presenta',
  'Mínima',
  'Leve',
  'Moderada',
  'Severa',
];

export const FUNCION_OPTIONS = [
  'Normal',
  'Levemente deteriorada',
  'Moderadamente deteriorada',
  'Severamente deteriorada',
];

export const FUNCION_DIASTOLICA_OPTIONS = [
  'Normal',
  'Alteración de la relajación (Grado I)',
  'Patrón pseudonormal (Grado II)',
  'Patrón restrictivo (Grado III)',
  'Indeterminada',
];

export const TIPO_ONDA_MMII_OPTIONS = [
  'Trifásica',
  'Bifásica',
  'Monofásica',
  'Ausente',
];

export const TIPO_FLUJO_OPTIONS = [
  'Laminar',
  'Turbulento',
  'Acelerado',
  'Ausente',
];

export const DEFAULT_CONFIG = {
  servicio_titulo: 'Servicio de Ultrasonido Cardiovascular',
  medico_nombre: 'Dr. Mariano Luna',
  medico_especialidad: 'ESPECIALISTA EN CARDIOLOGIA',
  medico_matricula: 'MP 3795',
  equipo_utilizado: 'Ecógrafo PHILIPS Affinity de alta gama',
  nota_pie_pdf:
    'Nota: Estimado colega las fotos de este estudio se encuentran grabadas en mi ecógrafo. Si las necesita no dude en pedirlas',
  firma_imagen: '',
  builderbot_project_id: import.meta.env.VITE_BUILDERBOT_PROJECT_ID || '',
  builderbot_api_key: import.meta.env.VITE_BUILDERBOT_API_KEY || '',
  whatsapp_mensaje_default:
    'Hola *{{paciente}}*, desde el consultorio del *Dr. Mariano Luna* le enviamos el informe de su estudio *{{estudio}}* realizado el {{fecha}}.\n\nAnte cualquier consulta, quedamos a su disposición.',
};

export const NORMAL_ECO_DOPPLER = {
  valvula_mitral: 'Normal',
  valvula_aortica: 'Normal',
  valvula_tricuspide: 'Normal',
  valvula_pulmonar: 'Normal',
  dtd_vi: '46',
  ds_vi: '29',
  fey: '65',
  septum_iv: '9',
  pared_posterior: '9',
  indice_masa_vi: '78',
  espesor_parietal_relativo: '0.39',
  motilidad_parietal: 'NORMAL',
  funcion_sistolica_vi: 'Normal',
  auricula_izquierda: '34',
  area_ai: '16',
  raiz_aorta: '31',
  ventriculo_derecho: '22',
  funcion_sistolica_vd: 'Normal',
  onda_e: '80',
  onda_a: '65',
  onda_e_prima: '10',
  onda_a_prima: '9',
  relacion_e_e_prima: '8.0',
  insuficiencia_mitral: 'No presenta',
  funcion_diastolica_vi: 'Normal',
  velocidad_pico_aortica: '1.2',
  grad_max_aortico: '6',
  grad_medio_aortico: '3',
  area_valvular_aortica: '2.8',
  insuficiencia_aortica: 'No presenta',
  insuficiencia_tricuspide: 'Mínima',
  presion_sistolica_pulmonar: '24',
  insuficiencia_pulmonar: 'No presenta',
  eco_bidimensional:
    'Ventrículo izquierdo de diámetros y espesores parietales conservados, sin alteraciones de la motilidad parietal en reposo. Función sistólica global conservada (FEY conservada). Aurícula izquierda de tamaño normal. Cavidades derechas de dimensiones y función conservadas. Válvulas cardíacas de morfología y apertura normal. Tabiques interauricular e interventricular íntegros. Pericardio libre.',
  eco_doppler_color:
    'Flujo transmitral con patrón de llenado normal. Presiones de llenado del VI normales. Flujo transaórtico laminar con velocidades y gradientes dentro de límites fisiológicos. Insuficiencia tricuspídea mínima fisiológica que permite estimar PSP normal.',
  conclusion: 'ECOCARDIOGRAMA DOPPLER COLOR DENTRO DE LÍMITES NORMALES.',
};

export const NORMAL_VASOS_SANGUINEOS = {
  regiones_evaluadas:
    'Se exploraron en ambos lados del cuello, izquierda y derecha, las arterias Carótidas Común (CCA), Externa (ECA), Interna (ICA) y Vertebrales.',
  hallazgos_morfologicos:
    'Se observó engrosamiento mio-intimal normal, sin evidencias de placas.',
  tipo_flujo:
    'El análisis de la onda espectral de ambos sistemas carotídeos mostró un flujo anterógrado laminar y velocidades dentro de límites normales.\nLa onda espectral de ambas arterias vertebrales mostró flujo anterógrado con espectro de onda y velocidades normales.',
  grosor_miointimal_der: '0.08',
  vps_carotida_interna_der: '60.00',
  vpd_carotida_interna_der: '22.00',
  grosor_miointimal_izq: '0.08',
  vps_carotida_interna_izq: '65.00',
  vpd_carotida_interna_izq: '24.00',
  presencia_placas: 'NO PRESENTA PLACAS',
  porcentaje_obstruccion: '0',
  conclusion: 'ESTUDIO DENTRO DE LÍMITES NORMALES',
};

export const NORMAL_DOPPLER_MMII = {
  arterias_evaluadas_ld:
    'Arteria Femoral Común, Femoral Superficial, Poplítea, Tibial Anterior, Tibial Posterior y Pedia.',
  hallazgos_morfologicos_ld:
    'Paredes arteriales regulares, calibre conservado, sin evidencias de placas ateromatosas hemodinámicamente significativas.',
  tipo_onda_flujo_ld: 'Trifásica',
  tipo_flujo_ld: 'Laminar',
  arterias_evaluadas_li:
    'Arteria Femoral Común, Femoral Superficial, Poplítea, Tibial Anterior, Tibial Posterior y Pedia.',
  hallazgos_morfologicos_li:
    'Paredes arteriales regulares, calibre conservado, sin evidencias de placas ateromatosas hemodinámicamente significativas.',
  tipo_onda_flujo_li: 'Trifásica',
  tipo_flujo_li: 'Laminar',
  conclusion: 'ECO DOPPLER ARTERIAL DE MIEMBROS INFERIORES DENTRO DE LÍMITES NORMALES.',
};

export const DEFAULT_PLANTILLAS = [
  {
    id: 'tpl-eco-normal',
    tipo: 'eco_doppler',
    nombre: 'Eco Doppler Normal',
    campo: 'conclusion',
    contenido: 'ECOCARDIOGRAMA DOPPLER COLOR DENTRO DE LÍMITES NORMALES.',
  },
  {
    id: 'tpl-eco-hta',
    tipo: 'eco_doppler',
    nombre: 'Cardiopatía Hipertensiva Leve',
    campo: 'conclusion',
    contenido:
      'Hipertrofia concéntrica leve del ventrículo izquierdo con función sistólica global conservada. Alteración de la relajación diastólica (Grado I).',
  },
  {
    id: 'tpl-vasos-normal',
    tipo: 'vasos_sanguineos',
    nombre: 'Vasos de Cuello Normal',
    campo: 'conclusion',
    contenido: 'ESTUDIO DENTRO DE LÍMITES NORMALES. SIN PLACAS NI ESTENOSIS.',
  },
  {
    id: 'tpl-vasos-atero',
    tipo: 'vasos_sanguineos',
    nombre: 'Ateromatosis Carotídea No Significativa',
    campo: 'conclusion',
    contenido:
      'Ateromatosis carotídea bilateral leve sin estenosis hemodinámicamente significativa (< 50%).',
  },
  {
    id: 'tpl-mmii-normal',
    tipo: 'doppler_mmii',
    nombre: 'Doppler MMII Normal',
    campo: 'conclusion',
    contenido: 'ECO DOPPLER ARTERIAL DE MIEMBROS INFERIORES DENTRO DE LÍMITES NORMALES.',
  },
];

export function calculateAge(fechaNacimiento) {
  if (!fechaNacimiento) return '';
  const dob = new Date(fechaNacimiento + 'T00:00:00');
  if (Number.isNaN(dob.getTime())) return '';
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  return age >= 0 && age < 130 ? age : '';
}

export function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDateAR(isoDate) {
  if (!isoDate) return '-';
  const parts = String(isoDate).slice(0, 10).split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}
