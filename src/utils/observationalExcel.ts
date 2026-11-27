import * as XLSX from 'xlsx';
import {
  ObservationalBlockDef,
  ObservationalChapterDef,
  ObservationalCriterion,
  ObservationalMetadata,
} from '../types/gastrobar';
import {
  evaluateCriteriaGroup,
  evaluateGlobalDiagnosis,
} from './observationalMath';

export function downloadObservationalDiagnosisExcel(params: {
  metadata: ObservationalMetadata;
  chapters: ObservationalChapterDef[];
  blocks: ObservationalBlockDef[];
  criteria: ObservationalCriterion[];
}) {
  const { metadata, chapters, blocks, criteria } = params;
  const wb = XLSX.utils.book_new();
  const { global, chapterSummaries, lowScoreItems } = evaluateGlobalDiagnosis(
    chapters,
    criteria
  );

  // Sheet 1: Portada, Escala y Resumen por Capítulos
  const sheet1Rows: (string | number)[][] = [
    [metadata.institutionHeader],
    [metadata.centerName],
    [metadata.programName],
    ['INSTRUMENTO SST - DIAGNÓSTICO OBSERVACIONAL'],
    [],
    ['NOMBRE DE LA EMPRESA:', metadata.companyName],
    ['RESPONSABLE DE DILIGENCIAMIENTO:', metadata.responsible],
    ['FECHA DE INSPECCIÓN:', metadata.inspectionDate],
    ['ALCANCE DE INSPECCIÓN (ÁREA O PROCESO):', metadata.scope],
    ['ACTIVIDAD ECONÓMICA / CLASE DE RIESGO ARL:', metadata.economicActivityAndArl],
    ['N.° DE TRABAJADORES (DIRECTOS / CONTRATISTAS / VISITANTES):', metadata.workersSummary],
    ['SEDES, TURNOS Y HORARIOS DE TRABAJO:', metadata.sitesAndShifts],
    [],
    [
      'INDICACIONES:',
      'Todo el diagnóstico se realiza por observación directa. Los criterios marcados «Sí» en «¿Crítico?» no pueden promediarse: si se califican con 1 o 2, el bloque y el capítulo se reportan CRÍTICO.',
    ],
    [],
    ['ESCALA DE CALIFICACIÓN'],
    ['Valor', 'Categoría', 'Significado'],
    [4, 'Adecuado', 'Condición controlada, no genera molestia ni riesgo perceptible'],
    [3, 'Aceptable', 'Condición dentro de lo tolerable, con detalles menores de mejora'],
    [2, 'Deficiente', 'Condición perceptible como incómoda o de riesgo moderado, requiere intervención'],
    [1, 'Crítico', 'Condición evidente de riesgo alto, requiere acción inmediata'],
    ['NA', 'No Aplica', 'El factor no está presente en el puesto/área evaluada'],
    [],
    ['INTERPRETACIÓN DEL ÍNDICE'],
    ['Mínimo', 'Categoría', 'Acción requerida'],
    ['85%', 'ADECUADO', 'Mantener los controles y verificar periódicamente.'],
    ['70%', 'ACEPTABLE', 'Mejoras menores; programarlas en el plan de trabajo.'],
    ['50%', 'DEFICIENTE', 'Requiere intervención: definir acción, responsable y fecha en el plan de acción.'],
    ['0%', 'CRÍTICO', 'Acción inmediata. Si hay riesgo grave e inminente, suspender la tarea hasta controlarlo.'],
    [],
    ['RESUMEN EJECUTIVO POR CAPÍTULOS'],
    [
      'Capítulo',
      'Puntaje Obtenido',
      'Puntaje Máximo',
      'Criterios Aplicables',
      'Índice (%)',
      'Regla Criticidad',
      'Categoría Final',
    ],
    ...chapterSummaries.map(({ chapter, summary }) => [
      chapter.title,
      summary.obtainedPoints,
      summary.maxPoints,
      summary.applicableCount,
      summary.percentage !== null ? `${summary.percentage}%` : 'Sin calificar',
      summary.hasCriticalBreach ? 'SÍ (Criterio crítico 1 o 2)' : 'No',
      summary.category,
    ]),
    [
      'TOTAL GLOBAL DIAGNÓSTICO',
      global.obtainedPoints,
      global.maxPoints,
      global.applicableCount,
      global.percentage !== null ? `${global.percentage}%` : 'Sin calificar',
      global.hasCriticalBreach ? 'SÍ' : 'No',
      global.category,
    ],
  ];

  const ws1 = XLSX.utils.aoa_to_sheet(sheet1Rows);
  ws1['!cols'] = [
    { wch: 48 },
    { wch: 20 },
    { wch: 18 },
    { wch: 20 },
    { wch: 14 },
    { wch: 28 },
    { wch: 18 },
  ];
  XLSX.utils.book_append_sheet(wb, ws1, '1_Portada_y_Resumen');

  // Sheet 2: Instrumento Completo (Replica fiel del formato del documento)
  const sheet2Rows: (string | number)[][] = [
    ['INSTRUMENTO SST - DIAGNÓSTICO OBSERVACIONAL', metadata.companyName, `Fecha: ${metadata.inspectionDate}`],
    [],
    [
      '#',
      'Criterio',
      '¿Cómo observarlo?',
      '1',
      '2',
      '3',
      '4',
      'NA',
      'OBSERVACIONES',
      'Puntaje',
      '¿Crítico?',
    ],
  ];

  for (const ch of chapters) {
    sheet2Rows.push([ch.title]);
    const chBlocks = blocks.filter((b) => b.chapterId === ch.id);
    for (const blk of chBlocks) {
      sheet2Rows.push([blk.title]);
      const blkItems = criteria.filter((c) => c.blockId === blk.id);
      for (const item of blkItems) {
        sheet2Rows.push([
          item.id,
          item.criterion,
          item.howToObserve,
          item.score === 1 ? 'X' : '',
          item.score === 2 ? 'X' : '',
          item.score === 3 ? 'X' : '',
          item.score === 4 ? 'X' : '',
          item.score === 'NA' ? 'X' : '',
          item.observations,
          item.score === 'NA' ? '' : item.score,
          item.isCriticalFlag ? 'Sí' : '',
        ]);
      }
      const blkEval = evaluateCriteriaGroup(blkItems);
      sheet2Rows.push([
        '',
        `SUMATORIA DE BLOQUE (${blk.id}):`,
        blkEval.applicableCount > 0
          ? `Puntaje: ${blkEval.obtainedPoints} de ${blkEval.maxPoints} (${blkEval.applicableCount} criterios aplicables)`
          : 'Sin calificar',
        '',
        '',
        '',
        '',
        '',
        blkEval.percentage !== null ? `${blkEval.percentage}%` : 'Sin calificar',
        blkEval.obtainedPoints,
        blkEval.category,
      ]);
    }
    const chItems = criteria.filter((c) => c.chapterId === ch.id);
    const chEval = evaluateCriteriaGroup(chItems);
    sheet2Rows.push([
      '',
      `SUMATORIA TOTAL DEL CAPÍTULO ${ch.id}:`,
      chEval.applicableCount > 0
        ? `Puntaje: ${chEval.obtainedPoints} de ${chEval.maxPoints} (${chEval.applicableCount} criterios aplicables)`
        : 'Sin calificar',
      '',
      '',
      '',
      '',
      '',
      chEval.percentage !== null ? `${chEval.percentage}%` : 'Sin calificar',
      chEval.obtainedPoints,
      chEval.category,
    ]);
    sheet2Rows.push([]);
  }

  const ws2 = XLSX.utils.aoa_to_sheet(sheet2Rows);
  ws2['!cols'] = [
    { wch: 10 },
    { wch: 46 },
    { wch: 44 },
    { wch: 5 },
    { wch: 5 },
    { wch: 5 },
    { wch: 5 },
    { wch: 6 },
    { wch: 48 },
    { wch: 10 },
    { wch: 14 },
  ];
  XLSX.utils.book_append_sheet(wb, ws2, '2_Instrumento_Completo');

  // Sheet 3: Hallazgos Críticos (1) y Deficientes (2) para Plan de Acción
  const sheet3Rows: (string | number)[][] = [
    ['HALLAZGOS PRIORITARIOS PARA PLAN DE ACCIÓN Y MATRIZ GTC 45', metadata.companyName],
    [],
    [
      'Código #',
      'Capítulo',
      'Bloque',
      'Criterio',
      'Puntaje',
      'Prioridad',
      '¿Criterio Crítico?',
      'Observación de Visita',
    ],
    ...lowScoreItems
      .slice()
      .sort((a, b) => Number(a.score) - Number(b.score))
      .map((item) => {
        const ch = chapters.find((c) => c.id === item.chapterId);
        const blk = blocks.find((b) => b.id === item.blockId);
        return [
          item.id,
          ch?.title ?? '',
          blk?.title ?? '',
          item.criterion,
          item.score,
          item.score === 1 || item.isCriticalFlag
            ? 'ACCIÓN INMEDIATA (CRÍTICO)'
            : 'INTERVENCIÓN (DEFICIENTE)',
          item.isCriticalFlag ? 'Sí' : 'No',
          item.observations || 'Sin observación registrada',
        ];
      }),
  ];
  const ws3 = XLSX.utils.aoa_to_sheet(sheet3Rows);
  ws3['!cols'] = [
    { wch: 10 },
    { wch: 32 },
    { wch: 32 },
    { wch: 48 },
    { wch: 10 },
    { wch: 28 },
    { wch: 16 },
    { wch: 48 },
  ];
  XLSX.utils.book_append_sheet(wb, ws3, '3_Hallazgos_Prioritarios');

  // Sheet 4: Resumen Detallado por Bloques
  const sheet4Rows: (string | number)[][] = [
    ['RESUMEN POR BLOQUES DE VERIFICACIÓN', metadata.companyName],
    [],
    [
      'Bloque',
      'Capítulo',
      'Puntaje Obtenido',
      'Puntaje Máximo',
      'Criterios Aplicables',
      'Índice (%)',
      'Regla Criticidad',
      'Categoría',
    ],
    ...blocks.map((blk) => {
      const ch = chapters.find((c) => c.id === blk.chapterId);
      const blkEval = evaluateCriteriaGroup(
        criteria.filter((c) => c.blockId === blk.id)
      );
      return [
        blk.title,
        ch?.title ?? '',
        blkEval.obtainedPoints,
        blkEval.maxPoints,
        blkEval.applicableCount,
        blkEval.percentage !== null ? `${blkEval.percentage}%` : 'Sin calificar',
        blkEval.hasCriticalBreach ? 'Sí' : 'No',
        blkEval.category,
      ];
    }),
  ];
  const ws4 = XLSX.utils.aoa_to_sheet(sheet4Rows);
  ws4['!cols'] = [
    { wch: 40 },
    { wch: 36 },
    { wch: 16 },
    { wch: 16 },
    { wch: 18 },
    { wch: 14 },
    { wch: 16 },
    { wch: 16 },
  ];
  XLSX.utils.book_append_sheet(wb, ws4, '4_Resumen_Bloques');

  const safeCompany = metadata.companyName
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  XLSX.writeFile(
    wb,
    `INSTRUMENTO_SST_Diagnostico_Observacional_${safeCompany}.xlsx`
  );
}
