import {
  PsychosocialDomainScores,
  PsychosocialFormType,
  PsychosocialRiskLevel,
} from '../types/gastrobar';

export interface BaremoRange {
  sinRiesgoMax: number;
  bajoMax: number;
  medioMax: number;
  altoMax: number;
}

const INTRALABORAL_FORMA_A_BAREMO: BaremoRange = {
  sinRiesgoMax: 19.7,
  bajoMax: 25.8,
  medioMax: 31.5,
  altoMax: 38.0,
};

const INTRALABORAL_FORMA_B_BAREMO: BaremoRange = {
  sinRiesgoMax: 20.6,
  bajoMax: 26.0,
  medioMax: 31.2,
  altoMax: 38.7,
};

const EXTRALABORAL_FORMA_A_BAREMO: BaremoRange = {
  sinRiesgoMax: 11.3,
  bajoMax: 16.9,
  medioMax: 22.6,
  altoMax: 29.0,
};

const EXTRALABORAL_FORMA_B_BAREMO: BaremoRange = {
  sinRiesgoMax: 12.9,
  bajoMax: 17.7,
  medioMax: 24.2,
  altoMax: 32.3,
};

const GENERAL_FORMA_A_BAREMO: BaremoRange = {
  sinRiesgoMax: 18.8,
  bajoMax: 24.4,
  medioMax: 29.5,
  altoMax: 35.4,
};

const GENERAL_FORMA_B_BAREMO: BaremoRange = {
  sinRiesgoMax: 19.9,
  bajoMax: 24.8,
  medioMax: 29.5,
  altoMax: 35.4,
};

const STRESS_FORMA_A_BAREMO: BaremoRange = {
  sinRiesgoMax: 7.8,
  bajoMax: 12.6,
  medioMax: 17.7,
  altoMax: 25.0,
};

const STRESS_FORMA_B_BAREMO: BaremoRange = {
  sinRiesgoMax: 6.5,
  bajoMax: 11.8,
  medioMax: 17.0,
  altoMax: 23.4,
};

const DOMAIN_BAREMOS_A: Record<
  'leadership' | 'control' | 'demands' | 'rewards',
  BaremoRange
> = {
  leadership: { sinRiesgoMax: 9.1, bajoMax: 17.7, medioMax: 25.6, altoMax: 34.8 },
  control: { sinRiesgoMax: 10.7, bajoMax: 19.0, medioMax: 29.8, altoMax: 40.5 },
  demands: { sinRiesgoMax: 28.5, bajoMax: 35.0, medioMax: 41.5, altoMax: 47.5 },
  rewards: { sinRiesgoMax: 4.5, bajoMax: 11.4, medioMax: 20.5, altoMax: 29.5 },
};

const DOMAIN_BAREMOS_B: Record<
  'leadership' | 'control' | 'demands' | 'rewards',
  BaremoRange
> = {
  leadership: { sinRiesgoMax: 8.3, bajoMax: 17.5, medioMax: 26.7, altoMax: 38.3 },
  control: { sinRiesgoMax: 19.4, bajoMax: 26.4, medioMax: 34.7, altoMax: 43.1 },
  demands: { sinRiesgoMax: 26.9, bajoMax: 33.3, medioMax: 37.8, altoMax: 44.2 },
  rewards: { sinRiesgoMax: 2.5, bajoMax: 10.0, medioMax: 17.5, altoMax: 27.5 },
};

export function classifyBaremoScore(
  score: number,
  baremo: BaremoRange
): PsychosocialRiskLevel {
  if (score <= baremo.sinRiesgoMax) return 'Sin riesgo';
  if (score <= baremo.bajoMax) return 'Riesgo bajo';
  if (score <= baremo.medioMax) return 'Riesgo medio';
  if (score <= baremo.altoMax) return 'Riesgo alto';
  return 'Riesgo muy alto';
}

export function computePsychosocialEvaluation(params: {
  formType: PsychosocialFormType;
  leadershipScore: number;
  controlScore: number;
  demandsScore: number;
  rewardsScore: number;
  extralaboralScore: number;
  stressScore: number;
  evaluationDate: string;
}): {
  domainScores: PsychosocialDomainScores;
  intralaboralScore: number;
  intralaboralLevel: PsychosocialRiskLevel;
  extralaboralLevel: PsychosocialRiskLevel;
  generalScore: number;
  generalLevel: PsychosocialRiskLevel;
  stressLevel: PsychosocialRiskLevel;
  requiresSve: boolean;
  nextEvaluationDate: string;
} {
  const isFormaA = params.formType.startsWith('Forma A');
  const domBaremos = isFormaA ? DOMAIN_BAREMOS_A : DOMAIN_BAREMOS_B;

  const leadershipLevel = classifyBaremoScore(params.leadershipScore, domBaremos.leadership);
  const controlLevel = classifyBaremoScore(params.controlScore, domBaremos.control);
  const demandsLevel = classifyBaremoScore(params.demandsScore, domBaremos.demands);
  const rewardsLevel = classifyBaremoScore(params.rewardsScore, domBaremos.rewards);

  // Ponderación aproximada según número de ítems oficiales por dominio en Forma A / Forma B
  const intralaboralScore = Number(
    (isFormaA
      ? params.leadershipScore * 0.33 +
        params.controlScore * 0.17 +
        params.demandsScore * 0.41 +
        params.rewardsScore * 0.09
      : params.leadershipScore * 0.31 +
        params.controlScore * 0.19 +
        params.demandsScore * 0.4 +
        params.rewardsScore * 0.1
    ).toFixed(1)
  );

  const intralaboralLevel = classifyBaremoScore(
    intralaboralScore,
    isFormaA ? INTRALABORAL_FORMA_A_BAREMO : INTRALABORAL_FORMA_B_BAREMO
  );

  const extralaboralLevel = classifyBaremoScore(
    params.extralaboralScore,
    isFormaA ? EXTRALABORAL_FORMA_A_BAREMO : EXTRALABORAL_FORMA_B_BAREMO
  );

  // Ponderación oficial del Puntaje Total General (Intralaboral ~79.8% Forma A / 75.8% Forma B + Extralaboral)
  const generalScore = Number(
    (isFormaA
      ? intralaboralScore * 0.798 + params.extralaboralScore * 0.202
      : intralaboralScore * 0.758 + params.extralaboralScore * 0.242
    ).toFixed(1)
  );

  const generalLevel = classifyBaremoScore(
    generalScore,
    isFormaA ? GENERAL_FORMA_A_BAREMO : GENERAL_FORMA_B_BAREMO
  );

  const stressLevel = classifyBaremoScore(
    params.stressScore,
    isFormaA ? STRESS_FORMA_A_BAREMO : STRESS_FORMA_B_BAREMO
  );

  const highLevels: PsychosocialRiskLevel[] = ['Riesgo alto', 'Riesgo muy alto'];
  const requiresSve =
    highLevels.includes(intralaboralLevel) ||
    highLevels.includes(generalLevel) ||
    highLevels.includes(stressLevel);

  // Resolución 2764 de 2022 Art. 3: anual si el riesgo intralaboral es Alto o Muy Alto; cada 2 años si es Medio, Bajo o Sin riesgo
  const baseDate = params.evaluationDate
    ? new Date(`${params.evaluationDate}T12:00:00`)
    : new Date();
  const yearsToAdd = highLevels.includes(intralaboralLevel) ? 1 : 2;
  const nextDate = new Date(baseDate);
  nextDate.setFullYear(nextDate.getFullYear() + yearsToAdd);
  const nextEvaluationDate = nextDate.toISOString().slice(0, 10);

  return {
    domainScores: {
      leadershipScore: Number(params.leadershipScore.toFixed(1)),
      leadershipLevel,
      controlScore: Number(params.controlScore.toFixed(1)),
      controlLevel,
      demandsScore: Number(params.demandsScore.toFixed(1)),
      demandsLevel,
      rewardsScore: Number(params.rewardsScore.toFixed(1)),
      rewardsLevel,
    },
    intralaboralScore,
    intralaboralLevel,
    extralaboralLevel,
    generalScore,
    generalLevel,
    stressLevel,
    requiresSve,
    nextEvaluationDate,
  };
}

export function getRiskLevelColorMeta(level: PsychosocialRiskLevel): {
  textClass: string;
  barClass: string;
  surfaceClass: string;
  shortLabel: string;
} {
  switch (level) {
    case 'Riesgo muy alto':
      return {
        textClass: 'text-red-700',
        barClass: 'bg-red-700',
        surfaceClass: 'bg-red-50 border-red-200',
        shortLabel: 'Muy Alto',
      };
    case 'Riesgo alto':
      return {
        textClass: 'text-orange-700',
        barClass: 'bg-orange-600',
        surfaceClass: 'bg-orange-50 border-orange-200',
        shortLabel: 'Alto',
      };
    case 'Riesgo medio':
      return {
        textClass: 'text-amber-700',
        barClass: 'bg-amber-500',
        surfaceClass: 'bg-amber-50 border-amber-200',
        shortLabel: 'Medio',
      };
    case 'Riesgo bajo':
      return {
        textClass: 'text-emerald-700',
        barClass: 'bg-emerald-600',
        surfaceClass: 'bg-emerald-50 border-emerald-200',
        shortLabel: 'Bajo',
      };
    case 'Sin riesgo':
      return {
        textClass: 'text-zinc-700',
        barClass: 'bg-zinc-500',
        surfaceClass: 'bg-zinc-100 border-zinc-200',
        shortLabel: 'Sin Riesgo',
      };
  }
}
