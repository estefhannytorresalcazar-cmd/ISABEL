import {
  Gtc45NcValue,
  Gtc45NdValue,
  Gtc45NeValue,
  Gtc45RiskEntry,
  Gtc45RiskLevel,
} from '../types/gastrobar';

export interface Gtc45Evaluation {
  np: number;
  npInterpretation: 'Muy Alto (MA)' | 'Alto (A)' | 'Medio (M)' | 'Bajo (B)';
  nr: number;
  level: Gtc45RiskLevel;
  levelMeaning: string;
  acceptability: string;
}

export function evaluateGtc45Risk(
  nd: Gtc45NdValue,
  ne: Gtc45NeValue,
  nc: Gtc45NcValue
): Gtc45Evaluation {
  const np = nd * ne;

  let npInterpretation: Gtc45Evaluation['npInterpretation'] = 'Bajo (B)';
  if (np >= 24) {
    npInterpretation = 'Muy Alto (MA)';
  } else if (np >= 10) {
    npInterpretation = 'Alto (A)';
  } else if (np >= 6) {
    npInterpretation = 'Medio (M)';
  }

  const nr = np * nc;

  let level: Gtc45RiskLevel = 'IV';
  let levelMeaning =
    'Mantener las medidas de control existentes, pero se deberían considerar soluciones o mejoras periódicas.';
  let acceptability = 'Aceptable';

  if (nr >= 600) {
    level = 'I';
    levelMeaning =
      'Situación crítica. Suspender actividades hasta que el riesgo esté bajo control. Intervención urgente.';
    acceptability = 'No Aceptable';
  } else if (nr >= 150) {
    level = 'II';
    levelMeaning =
      'Corregir y adoptar medidas de control de inmediato. Control específico obligatorio.';
    acceptability = 'No Aceptable o Aceptable con Control Específico';
  } else if (nr >= 40) {
    level = 'III';
    levelMeaning =
      'Mejorar si es posible. Sería conveniente justificar la intervención y su rentabilidad.';
    acceptability = 'Mejorable';
  }

  return {
    np,
    npInterpretation,
    nr,
    level,
    levelMeaning,
    acceptability,
  };
}

export function getLevelSortWeight(level: Gtc45RiskLevel): number {
  switch (level) {
    case 'I':
      return 1;
    case 'II':
      return 2;
    case 'III':
      return 3;
    case 'IV':
      return 4;
  }
}

export function sortRisksByPriority(risks: Gtc45RiskEntry[]): Gtc45RiskEntry[] {
  return [...risks].sort((a, b) => {
    const evA = evaluateGtc45Risk(a.nd, a.ne, a.nc);
    const evB = evaluateGtc45Risk(b.nd, b.ne, b.nc);
    if (evB.nr !== evA.nr) return evB.nr - evA.nr;
    return getLevelSortWeight(evA.level) - getLevelSortWeight(evB.level);
  });
}

export const ND_OPTIONS: { value: Gtc45NdValue; label: string; desc: string }[] = [
  { value: 10, label: '10 · Muy Alto (MA)', desc: 'Se han detectado peligros con alta eficacia de daño o sin controles.' },
  { value: 6, label: '6 · Alto (A)', desc: 'Se han detectado peligros que pueden dar lugar a consecuencias significativas.' },
  { value: 2, label: '2 · Medio (M)', desc: 'Se han detectado peligros de menor eficacia o controles moderados.' },
  { value: 0, label: '0 · Bajo (B)', desc: 'No se ha detectado anomalía destacable alguna.' },
];

export const NE_OPTIONS: { value: Gtc45NeValue; label: string; desc: string }[] = [
  { value: 4, label: '4 · Continua (EC)', desc: 'La situación de exposición se presenta sin interrupción o varias veces en la jornada.' },
  { value: 3, label: '3 · Frecuente (EF)', desc: 'La situación de exposición se presenta varias veces durante la jornada laboral por tiempos cortos.' },
  { value: 2, label: '2 · Ocasional (EO)', desc: 'La situación de exposición se presenta alguna vez durante la jornada y por un periodo corto.' },
  { value: 1, label: '1 · Esporádica (EE)', desc: 'La situación de exposición se presenta de manera eventual.' },
];

export const NC_OPTIONS: { value: Gtc45NcValue; label: string; desc: string }[] = [
  { value: 100, label: '100 · Mortal o Catastrófico (M)', desc: 'Muerte o daños catastróficos irreparables.' },
  { value: 60, label: '60 · Muy Grave (MG)', desc: 'Lesiones o enfermedades graves irreparables (incapacidad permanente parcial o invalidez).' },
  { value: 25, label: '25 · Grave (G)', desc: 'Lesiones o enfermedades con incapacidad laboral temporal (ILT).' },
  { value: 10, label: '10 · Leve (L)', desc: 'Lesiones o enfermedades que no requieren incapacidad.' },
];
