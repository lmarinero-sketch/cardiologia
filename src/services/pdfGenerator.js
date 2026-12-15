/**
 * Generador de Informes Médicos PDF — Dr. Mariano Luna
 * Estética clínica moderna en paleta rojo carmesí institucional:
 * - Membrete ejecutivo con ícono ECG vectorial, datos del médico y badge del estudio
 * - Ficha de paciente en tarjeta compacta de 2 columnas
 * - Tablas clínicas limpias con bordes suaves (#CBD5E1), filas alternas y énfasis en valores anormales
 * - Caja destacada para Conclusión Médica
 * - Paginación inteligente (sin páginas casi vacías) + pie de página con numeración "Página X de Y"
 */

import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { calculateAge, formatDateAR, DEFAULT_CONFIG } from '../data/clinicalPresets';

const DEFAULT_SIGNATURE_PATH = '/wCXyKHC - Imgur.png';
let cachedDefaultSignature = null;
let signaturePromise = null;

/**
 * Precarga la firma oficial del Dr. Mariano Luna (public/wCXyKHC - Imgur.png)
 * como DataURL para incrustarla en todos los informes PDF.
 */
export function ensureDefaultSignature() {
  if (cachedDefaultSignature) return Promise.resolve(cachedDefaultSignature);
  if (signaturePromise) return signaturePromise;

  signaturePromise = fetch(encodeURI(DEFAULT_SIGNATURE_PATH))
    .then((res) => (res.ok ? res.blob() : null))
    .then(
      (blob) =>
        new Promise((resolve) => {
          if (!blob) return resolve(null);
          const reader = new FileReader();
          reader.onloadend = () => {
            cachedDefaultSignature = typeof reader.result === 'string' ? reader.result : null;
            resolve(cachedDefaultSignature);
          };
          reader.onerror = () => resolve(null);
          reader.readAsDataURL(blob);
        })
    )
    .catch(() => null);

  return signaturePromise;
}

// Precarga automática al iniciar la app
if (typeof window !== 'undefined') {
  ensureDefaultSignature();
}

const COLORS = {
  crimsonDark: [127, 29, 29],     // #7F1D1D
  crimson: [185, 28, 28],         // #B91C1C
  crimsonSoft: [254, 242, 242],   // #FEF2F2
  crimsonBorder: [252, 165, 165], // #FCA5A5
  slate900: [15, 23, 42],         // #0F172A
  slate700: [51, 65, 85],         // #334155
  slate500: [100, 116, 139],      // #64748B
  slate200: [226, 232, 240],      // #E2E8F0
  slate100: [241, 245, 249],      // #F1F5F9
  slate50: [248, 250, 252],       // #F8FAFC
  white: [255, 255, 255],
};

function val(v, fallback = '—') {
  if (v === undefined || v === null || String(v).trim() === '') return fallback;
  return String(v);
}

function drawEcgIcon(doc, x, y, size = 10) {
  // Badge redondeado carmesí
  doc.setFillColor(...COLORS.crimson);
  doc.roundedRect(x, y, size, size, 2.2, 2.2, 'F');
  // Trazo ECG blanco
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(0.55);
  const midY = y + size * 0.54;
  doc.line(x + 1.5, midY, x + 3.2, midY);
  doc.line(x + 3.2, midY, x + 4.3, y + 2.4);
  doc.line(x + 4.3, y + 2.4, x + 5.7, y + size - 2.1);
  doc.line(x + 5.7, y + size - 2.1, x + 6.9, midY);
  doc.line(x + 6.9, midY, x + size - 1.5, midY);
}

function addHeaderAndPatientCard(doc, paciente, estudio, config, studyTitle, badgeText) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 15;
  const contentW = pageWidth - margin * 2;

  // 1. Barra superior de acento carmesí (2.5mm)
  doc.setFillColor(...COLORS.crimson);
  doc.rect(0, 0, pageWidth, 2.8, 'F');

  // 2. Membrete clínico
  const headerY = 9;
  drawEcgIcon(doc, margin, headerY, 10.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.setTextColor(...COLORS.slate900);
  doc.text(config.servicio_titulo || DEFAULT_CONFIG.servicio_titulo, margin + 13.5, headerY + 4.8);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(...COLORS.slate500);
  const doctorLine = `${config.medico_nombre || DEFAULT_CONFIG.medico_nombre}  ·  ${
    config.medico_especialidad || DEFAULT_CONFIG.medico_especialidad
  }  ·  ${config.medico_matricula || DEFAULT_CONFIG.medico_matricula}`;
  doc.text(doctorLine, margin + 13.5, headerY + 9.4);

  // Badge del estudio a la derecha
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  const badgeW = Math.max(doc.getTextWidth(badgeText) + 8, 34);
  const badgeX = pageWidth - margin - badgeW;
  doc.setFillColor(...COLORS.crimsonSoft);
  doc.setDrawColor(...COLORS.crimsonBorder);
  doc.setLineWidth(0.3);
  doc.roundedRect(badgeX, headerY + 0.5, badgeW, 6.2, 1.8, 1.8, 'FD');
  doc.setTextColor(...COLORS.crimson);
  doc.text(badgeText, badgeX + badgeW / 2, headerY + 4.7, { align: 'center' });

  // Fecha debajo del badge
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(...COLORS.slate500);
  doc.text(`Fecha: ${formatDateAR(estudio?.fecha)}`, pageWidth - margin, headerY + 10.2, {
    align: 'right',
  });

  // Línea separadora sutil
  let y = 23.5;
  doc.setDrawColor(...COLORS.slate200);
  doc.setLineWidth(0.35);
  doc.line(margin, y, pageWidth - margin, y);
  y += 4;

  // 3. Tarjeta de Datos del Paciente (2 columnas compactas)
  const cardH = estudio?.diagnostico ? 26 : 21;
  doc.setFillColor(...COLORS.slate50);
  doc.setDrawColor(...COLORS.slate200);
  doc.setLineWidth(0.3);
  doc.roundedRect(margin, y, contentW, cardH, 2.2, 2.2, 'FD');

  // Acento lateral izquierdo de la tarjeta
  doc.setFillColor(...COLORS.crimson);
  doc.roundedRect(margin, y, 1.4, cardH, 0.7, 0.7, 'F');

  const col1X = margin + 5;
  const col2X = margin + contentW * 0.54;
  const edad = calculateAge(paciente?.fecha_nacimiento);

  const drawField = (x, fy, label, value, maxW = 82) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(...COLORS.slate500);
    doc.text(label, x, fy);
    const lw = doc.getTextWidth(label) + 1.8;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...COLORS.slate900);
    const text = doc.splitTextToSize(String(value), Math.max(20, maxW - lw))[0] || '—';
    doc.text(text, x + lw, fy);
  };

  drawField(col1X, y + 6, 'PACIENTE:', val(paciente?.nombre, 'Sin especificar'), 92);
  drawField(col2X, y + 6, 'DNI:', val(paciente?.dni), 76);

  drawField(
    col1X,
    y + 11.8,
    'OBRA SOCIAL:',
    val(paciente?.obra_social, 'Particular'),
    92
  );
  drawField(
    col2X,
    y + 11.8,
    'EDAD / SEXO:',
    `${edad !== '' ? `${edad} años` : '—'} · ${val(paciente?.genero)}`,
    76
  );

  drawField(col1X, y + 17.6, 'MÉDICO DERIVANTE:', val(paciente?.medico_cabecera), 92);
  drawField(
    col2X,
    y + 17.6,
    'EQUIPO:',
    (config.equipo_utilizado || DEFAULT_CONFIG.equipo_utilizado).replace(/^Ecógrafo\s+/i, ''),
    76
  );

  if (estudio?.diagnostico) {
    drawField(col1X, y + 23.2, 'DIAGNÓSTICO / MOTIVO:', val(estudio.diagnostico), contentW - 10);
  }

  y += cardH + 6.5;

  // 4. Título de sección del estudio
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...COLORS.crimsonDark);
  doc.text(studyTitle, margin, y);

  // Subrayado corto estilizado
  doc.setDrawColor(...COLORS.crimson);
  doc.setLineWidth(0.6);
  doc.line(margin, y + 1.5, margin + 28, y + 1.5);

  return y + 5.5;
}

function ensureSpace(doc, y, needed) {
  if (y + needed > 274) {
    doc.addPage();
    // Barra superior de acento en páginas siguientes
    const pageWidth = doc.internal.pageSize.getWidth();
    doc.setFillColor(...COLORS.crimson);
    doc.rect(0, 0, pageWidth, 2.2, 'F');
    return 14;
  }
  return y;
}

function addNarrativeSection(doc, title, text, y, margin = 15) {
  if (!text || !String(text).trim()) return y;
  const pageWidth = doc.internal.pageSize.getWidth();
  const maxWidth = pageWidth - margin * 2;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.4);
  const lines = doc.splitTextToSize(String(text).trim(), maxWidth);
  const blockH = 5.5 + lines.length * 4.1 + 3;

  y = ensureSpace(doc, y, Math.min(blockH, 32));

  // Título sutil
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.6);
  doc.setTextColor(...COLORS.crimsonDark);
  doc.text(title.toUpperCase(), margin, y);
  y += 4.3;

  // Cuerpo
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.4);
  doc.setTextColor(...COLORS.slate700);
  lines.forEach((line) => {
    if (y > 276) {
      doc.addPage();
      doc.setFillColor(...COLORS.crimson);
      doc.rect(0, 0, pageWidth, 2.2, 'F');
      y = 14;
    }
    doc.text(line, margin, y);
    y += 4.05;
  });

  return y + 3.2;
}

function addConclusionCallout(doc, text, y, margin = 15) {
  if (!text || !String(text).trim()) return y;
  const pageWidth = doc.internal.pageSize.getWidth();
  const contentW = pageWidth - margin * 2;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  const lines = doc.splitTextToSize(String(text).trim(), contentW - 10);
  const boxH = 8 + lines.length * 4.4 + 3.5;

  y = ensureSpace(doc, y, boxH + 4);

  // Caja destacada de Conclusión
  doc.setFillColor(...COLORS.crimsonSoft);
  doc.setDrawColor(...COLORS.crimsonBorder);
  doc.setLineWidth(0.35);
  doc.roundedRect(margin, y, contentW, boxH, 2, 2, 'FD');

  // Barra lateral izquierda carmesí
  doc.setFillColor(...COLORS.crimson);
  doc.roundedRect(margin, y, 1.8, boxH, 0.8, 0.8, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...COLORS.crimson);
  doc.text('CONCLUSIÓN', margin + 5.5, y + 5.3);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  doc.setTextColor(...COLORS.slate900);
  let ly = y + 10.2;
  lines.forEach((line) => {
    doc.text(line, margin + 5.5, ly);
    ly += 4.4;
  });

  return y + boxH + 6;
}

function addImagesAndSignature(doc, imagenes, config, currentY) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 15;
  const contentW = pageWidth - margin * 2;
  const validImages = (imagenes || []).filter(Boolean).slice(0, 6);

  let y = currentY;

  // Imágenes ecográficas (tamaño grande y adaptativo para aprovechar toda la hoja A4)
  if (validImages.length > 0) {
    doc.addPage();
    doc.setFillColor(...COLORS.crimson);
    doc.rect(0, 0, pageWidth, 2.2, 'F');
    y = 12;

    const imgMargin = 10;
    const imgContentW = pageWidth - imgMargin * 2;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...COLORS.crimsonDark);
    doc.text('REGISTRO FOTOGRÁFICO DEL ESTUDIO', imgMargin, y);
    y += 4.5;

    const count = validImages.length;
    const cols = count <= 2 ? 1 : 2;
    const gap = 4;
    const cellW = cols === 1 ? imgContentW : (imgContentW - gap) / 2;
    const cellH = count === 1 ? 128 : count === 2 ? 102 : count <= 4 ? 86 : 72;

    validImages.forEach((imgData, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = imgMargin + col * (cellW + gap);
      const imgY = y + row * (cellH + gap);

      doc.setFillColor(15, 23, 42);
      doc.setDrawColor(...COLORS.slate200);
      doc.setLineWidth(0.35);
      doc.roundedRect(x, imgY, cellW, cellH, 1.8, 1.8, 'FD');

      try {
        const format = imgData.includes('image/png') ? 'PNG' : 'JPEG';
        doc.addImage(imgData, format, x + 0.8, imgY + 0.8, cellW - 1.6, cellH - 1.6, undefined, 'FAST');
      } catch {
        doc.setFontSize(8);
        doc.setTextColor(255, 255, 255);
        doc.text(`Captura ${idx + 1}`, x + cellW / 2, imgY + cellH / 2, { align: 'center' });
      }
    });

    const totalRows = Math.ceil(count / cols);
    y = y + totalRows * (cellH + gap) + 5;
  }

  // Bloque de firma y nota (en la misma página si entra, sin crear páginas casi vacías)
  y = ensureSpace(doc, y, 44);

  // Nota al pie para colegas (izquierda) y Firma digital oficial (derecha)
  const sigBoxW = 60;
  const sigCenterX = pageWidth - margin - sigBoxW / 2;
  const noteMaxW = contentW - sigBoxW - 10;

  // Nota para colegas a la izquierda
  doc.setFillColor(...COLORS.slate50);
  doc.setDrawColor(...COLORS.slate200);
  doc.setLineWidth(0.25);
  const nota = config.nota_pie_pdf || DEFAULT_CONFIG.nota_pie_pdf;
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.8);
  const notaLines = doc.splitTextToSize(nota, noteMaxW - 6);
  const noteBoxH = Math.max(18, notaLines.length * 3.8 + 7);
  doc.roundedRect(margin, y + 9, noteMaxW, noteBoxH, 1.8, 1.8, 'FD');
  doc.setTextColor(...COLORS.slate700);
  doc.text(notaLines, margin + 3.5, y + 14.2);

  // Firma digital a la derecha (usa la cargada en Config o la oficial public/wCXyKHC - Imgur.png)
  const customSig = config.firma_imagen;
  const sigToUse = customSig || cachedDefaultSignature;

  if (sigToUse) {
    try {
      const fmt = sigToUse.includes('image/png') ? 'PNG' : 'JPEG';
      // La firma oficial (wCXyKHC - Imgur.png) ya incluye sello "Dr. Mariano Luna · MP 3795"
      const imgW = 56;
      const imgH = customSig ? 22 : 38;
      doc.addImage(sigToUse, fmt, sigCenterX - imgW / 2, y, imgW, imgH, undefined, 'FAST');

      // Solo dibujar el texto debajo si el usuario subió una firma personalizada sin sello
      if (customSig) {
        let sigY = y + imgH + 2;
        doc.setDrawColor(...COLORS.slate500);
        doc.setLineWidth(0.35);
        doc.line(sigCenterX - 26, sigY, sigCenterX + 26, sigY);
        sigY += 4.2;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(...COLORS.slate900);
        doc.text(config.medico_nombre || DEFAULT_CONFIG.medico_nombre, sigCenterX, sigY, {
          align: 'center',
        });
        sigY += 3.8;
        doc.setFontSize(7);
        doc.setTextColor(...COLORS.crimson);
        doc.text(
          config.medico_especialidad || DEFAULT_CONFIG.medico_especialidad,
          sigCenterX,
          sigY,
          { align: 'center' }
        );
        sigY += 3.4;
        doc.setTextColor(...COLORS.slate500);
        doc.text(config.medico_matricula || DEFAULT_CONFIG.medico_matricula, sigCenterX, sigY, {
          align: 'center',
        });
      }
      return;
    } catch {
      // fallback a texto debajo
    }
  }

  // Fallback si la imagen aún no cargó
  let sigY = y + 14;
  doc.setDrawColor(...COLORS.slate500);
  doc.setLineWidth(0.35);
  doc.line(sigCenterX - 26, sigY, sigCenterX + 26, sigY);
  sigY += 4.2;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...COLORS.slate900);
  doc.text(config.medico_nombre || DEFAULT_CONFIG.medico_nombre, sigCenterX, sigY, {
    align: 'center',
  });
  sigY += 3.8;
  doc.setFontSize(7);
  doc.setTextColor(...COLORS.crimson);
  doc.text(config.medico_especialidad || DEFAULT_CONFIG.medico_especialidad, sigCenterX, sigY, {
    align: 'center',
  });
  sigY += 3.4;
  doc.setTextColor(...COLORS.slate500);
  doc.text(config.medico_matricula || DEFAULT_CONFIG.medico_matricula, sigCenterX, sigY, {
    align: 'center',
  });
}

function addPageFooters(doc, config) {
  const totalPages = doc.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;

  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(...COLORS.slate200);
    doc.setLineWidth(0.25);
    doc.line(margin, pageHeight - 11, pageWidth - margin, pageHeight - 11);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(...COLORS.slate500);
    doc.text(
      `${config.servicio_titulo || DEFAULT_CONFIG.servicio_titulo} · ${
        config.equipo_utilizado || DEFAULT_CONFIG.equipo_utilizado
      }`,
      margin,
      pageHeight - 6.8
    );
    doc.text(`Página ${i} de ${totalPages}`, pageWidth - margin, pageHeight - 6.8, {
      align: 'right',
    });
  }
}

function styleAbnormalCell(data) {
  if (data.section === 'body' && (data.column.index === 1 || data.column.index === 3)) {
    const raw = String(data.cell.raw || '').toLowerCase();
    if (
      raw.includes('anormal') ||
      raw.includes('deterioro') ||
      raw.includes('moderada') ||
      raw.includes('severa') ||
      raw.includes('alteración') ||
      raw.includes('alteracion')
    ) {
      data.cell.styles.textColor = COLORS.crimson;
      data.cell.styles.fontStyle = 'bold';
    }
  }
}

/**
 * Genera el jsPDF estético para cualquiera de los 3 tipos de estudio
 * @param {'eco_doppler' | 'vasos_sanguineos' | 'doppler_mmii'} tipo
 */
export function buildStudyPdf(tipo, estudio, paciente, config = DEFAULT_CONFIG) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const margin = 15;

  const tableCommon = {
    theme: 'grid',
    margin: { left: margin, right: margin },
    styles: {
      font: 'helvetica',
      fontSize: 7.9,
      cellPadding: { top: 1.7, right: 2.6, bottom: 1.7, left: 2.6 },
      lineColor: COLORS.slate200,
      lineWidth: 0.25,
      textColor: COLORS.slate900,
    },
    alternateRowStyles: {
      fillColor: COLORS.slate50,
    },
    didParseCell: styleAbnormalCell,
  };

  let y = 20;

  if (tipo === 'vasos_sanguineos') {
    y = addHeaderAndPatientCard(
      doc,
      paciente,
      estudio,
      config,
      'Eco Doppler de Vasos Sanguíneos (Carótidas y Vertebrales)',
      'VASOS SANGUÍNEOS'
    );

    y = addNarrativeSection(doc, 'Regiones Evaluadas', estudio.regiones_evaluadas, y);
    y = addNarrativeSection(doc, 'Hallazgos Morfológicos', estudio.hallazgos_morfologicos, y);
    y = addNarrativeSection(doc, 'Tipo de Flujo', estudio.tipo_flujo, y);

    autoTable(doc, {
      ...tableCommon,
      startY: y,
      head: [['Parámetro Evaluado', 'Valor Obtenido', 'Referencia']],
      headStyles: {
        fillColor: COLORS.crimson,
        textColor: COLORS.white,
        fontStyle: 'bold',
        fontSize: 8,
      },
      body: [
        ['Grosor Miointimal Derecho (mm)', val(estudio.grosor_miointimal_der), 'Normal < 0,09 mm'],
        ['VPS Carótida Interna Derecha (cm/s)', val(estudio.vps_carotida_interna_der), '—'],
        ['VPD Carótida Interna Derecha (cm/s)', val(estudio.vpd_carotida_interna_der), '—'],
        ['Grosor Miointimal Izquierdo (mm)', val(estudio.grosor_miointimal_izq), 'Normal < 0,09 mm'],
        ['VPS Carótida Interna Izquierda (cm/s)', val(estudio.vps_carotida_interna_izq), '—'],
        ['VPD Carótida Interna Izquierda (cm/s)', val(estudio.vpd_carotida_interna_izq), '—'],
        ['Presencia de Placas', val(estudio.presencia_placas), '—'],
        [
          'Porcentaje Estimado de Obstrucción',
          estudio.porcentaje_obstruccion !== '' &&
          estudio.porcentaje_obstruccion !== null &&
          estudio.porcentaje_obstruccion !== undefined
            ? `${estudio.porcentaje_obstruccion}%`
            : '—',
          '—',
        ],
      ],
      columnStyles: {
        0: { fontStyle: 'bold', textColor: COLORS.slate700, cellWidth: 78 },
        1: { fontStyle: 'bold', cellWidth: 52 },
        2: { fontStyle: 'italic', textColor: COLORS.slate500 },
      },
    });

    y = doc.lastAutoTable.finalY + 6;
    y = addConclusionCallout(doc, estudio.conclusion, y);
  } else if (tipo === 'doppler_mmii') {
    y = addHeaderAndPatientCard(
      doc,
      paciente,
      estudio,
      config,
      'Eco Doppler Arterial de Miembros Inferiores',
      'DOPPLER MMII'
    );

    autoTable(doc, {
      ...tableCommon,
      startY: y,
      head: [['Parámetro', 'Miembro Inferior Derecho (LD)', 'Miembro Inferior Izquierdo (LI)']],
      headStyles: {
        fillColor: COLORS.crimson,
        textColor: COLORS.white,
        fontStyle: 'bold',
        fontSize: 8,
      },
      body: [
        ['Arterias Evaluadas', val(estudio.arterias_evaluadas_ld), val(estudio.arterias_evaluadas_li)],
        ['Hallazgos Morfológicos', val(estudio.hallazgos_morfologicos_ld), val(estudio.hallazgos_morfologicos_li)],
        ['Tipo de Onda de Flujo', val(estudio.tipo_onda_flujo_ld), val(estudio.tipo_onda_flujo_li)],
        ['Tipo de Flujo', val(estudio.tipo_flujo_ld), val(estudio.tipo_flujo_li)],
      ],
      columnStyles: {
        0: { fontStyle: 'bold', textColor: COLORS.slate700, cellWidth: 42 },
      },
    });

    y = doc.lastAutoTable.finalY + 7;
    y = addConclusionCallout(doc, estudio.conclusion, y);
  } else {
    y = addHeaderAndPatientCard(
      doc,
      paciente,
      estudio,
      config,
      'Ecocardiograma Transtorácico Modo M/B y Doppler Color',
      'ECO DOPPLER COLOR'
    );

    autoTable(doc, {
      ...tableCommon,
      startY: y,
      head: [['Modo M/B — Válvulas y Cavidades', 'Resultado', 'Mediciones VI / VD', 'Valor']],
      headStyles: {
        fillColor: COLORS.crimson,
        textColor: COLORS.white,
        fontStyle: 'bold',
        fontSize: 8,
      },
      body: [
        ['Válvula Mitral', val(estudio.valvula_mitral), 'DTD VI (mm)', val(estudio.dtd_vi)],
        ['Válvula Aórtica', val(estudio.valvula_aortica), 'DS VI (mm)', val(estudio.ds_vi)],
        [
          'Válvula Tricúspide',
          val(estudio.valvula_tricuspide),
          'FEY (%)',
          estudio.fey !== '' && estudio.fey !== null && estudio.fey !== undefined
            ? `${estudio.fey}%`
            : '—',
        ],
        ['Válvula Pulmonar', val(estudio.valvula_pulmonar), 'Septum IV (mm)', val(estudio.septum_iv)],
        ['Motilidad Parietal', val(estudio.motilidad_parietal), 'Pared Posterior (mm)', val(estudio.pared_posterior)],
        ['Función Sistólica VI', val(estudio.funcion_sistolica_vi), 'Índice Masa VI (gr/m²)', val(estudio.indice_masa_vi)],
        ['Aurícula Izquierda (mm)', val(estudio.auricula_izquierda), 'Espesor Parietal Rel.', val(estudio.espesor_parietal_relativo)],
        ['Área AI (cm²)', val(estudio.area_ai), 'Raíz de Aorta (mm)', val(estudio.raiz_aorta)],
        ['Ventrículo Derecho (mm)', val(estudio.ventriculo_derecho), 'Función Sistólica VD', val(estudio.funcion_sistolica_vd)],
      ],
      columnStyles: {
        0: { fontStyle: 'bold', textColor: COLORS.slate700, cellWidth: 48 },
        1: { cellWidth: 42 },
        2: { fontStyle: 'bold', textColor: COLORS.slate700, cellWidth: 48 },
        3: { cellWidth: 42 },
      },
    });

    y = doc.lastAutoTable.finalY + 4;

    autoTable(doc, {
      ...tableCommon,
      startY: y,
      head: [['Doppler — Válvula Mitral', 'Valor', 'Doppler — Aorta / Tricúspide', 'Valor']],
      headStyles: {
        fillColor: COLORS.crimsonDark,
        textColor: COLORS.white,
        fontStyle: 'bold',
        fontSize: 8,
      },
      body: [
        ['Onda E (cm/s)', val(estudio.onda_e), 'Aórtica — Vel. Pico (m/s)', val(estudio.velocidad_pico_aortica)],
        ['Onda A (cm/s)', val(estudio.onda_a), 'Aórtica — Grad. Máx (mmHg)', val(estudio.grad_max_aortico)],
        ['Onda E´ (cm/s)', val(estudio.onda_e_prima), 'Aórtica — Grad. Medio (mmHg)', val(estudio.grad_medio_aortico)],
        ['Onda A´ (cm/s)', val(estudio.onda_a_prima), 'Área Valvular Aórtica (cm²)', val(estudio.area_valvular_aortica)],
        ['Relación E/E´', val(estudio.relacion_e_e_prima), 'Insuficiencia Aórtica', val(estudio.insuficiencia_aortica)],
        ['Insuficiencia Mitral', val(estudio.insuficiencia_mitral), 'Insuficiencia Tricúspide', val(estudio.insuficiencia_tricuspide)],
        ['Función Diastólica VI', val(estudio.funcion_diastolica_vi), 'PSP (mmHg)', val(estudio.presion_sistolica_pulmonar)],
        ['Insuficiencia Pulmonar', val(estudio.insuficiencia_pulmonar), '', ''],
      ],
      columnStyles: {
        0: { fontStyle: 'bold', textColor: COLORS.slate700, cellWidth: 48 },
        1: { cellWidth: 42 },
        2: { fontStyle: 'bold', textColor: COLORS.slate700, cellWidth: 48 },
        3: { cellWidth: 42 },
      },
    });

    y = doc.lastAutoTable.finalY + 5.5;
    y = addNarrativeSection(doc, 'Eco Bidimensional', estudio.eco_bidimensional, y);
    y = addNarrativeSection(doc, 'Eco Doppler Color', estudio.eco_doppler_color, y);
    y = addConclusionCallout(doc, estudio.conclusion, y);
  }

  addImagesAndSignature(doc, estudio.imagenes, config, y);
  addPageFooters(doc, config);

  return doc;
}

export function getStudyPdfFileName(tipo, paciente, estudio) {
  const prefix =
    tipo === 'eco_doppler'
      ? 'EcoDoppler'
      : tipo === 'vasos_sanguineos'
      ? 'DopplerVasos'
      : 'DopplerMMII';
  const name = (paciente?.nombre || 'Paciente').replace(/[^a-zA-Z0-9]+/g, '_');
  const date = (estudio?.fecha || '').replace(/-/g, '');
  return `${prefix}_${name}_${date || 'informe'}.pdf`;
}
