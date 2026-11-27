import {
  ObservationalCategory,
  ObservationalChapterDef,
  ObservationalCriterion,
} from '../types/gastrobar';

export interface ObservationalEvalSummary {
  obtainedPoints: number;
  maxPoints: number;
  applicableCount: number;
  percentage: number | null;
  hasCriticalBreach: boolean;
  category: ObservationalCategory;
}

export function classifyPercentage(
  percentage: number | null,
  hasCriticalBreach: boolean
): ObservationalCategory {
  if (percentage === null) {
    return 'Sin calificar';
  }
  if (hasCriticalBreach || percentage < 50) {
    return 'CRÍTICO';
  }
  if (percentage < 70) {
    return 'DEFICIENTE';
  }
  if (percentage < 85) {
    return 'ACEPTABLE';
  }
  return 'ADECUADO';
}

export function evaluateCriteriaGroup(
  items: ObservationalCriterion[]
): ObservationalEvalSummary {
  let obtainedPoints = 0;
  let applicableCount = 0;
  let hasCriticalBreach = false;

  for (const item of items) {
    if (item.score !== 'NA') {
      applicableCount += 1;
      obtainedPoints += item.score;
      if (item.isCriticalFlag && (item.score === 1 || item.score === 2)) {
        hasCriticalBreach = true;
      }
    }
  }

  const maxPoints = applicableCount * 4;
  const percentage =
    applicableCount > 0 ? Math.round((obtainedPoints / maxPoints) * 100) : null;
  const category = classifyPercentage(percentage, hasCriticalBreach);

  return {
    obtainedPoints,
    maxPoints,
    applicableCount,
    percentage,
    hasCriticalBreach,
    category,
  };
}

export function evaluateGlobalDiagnosis(
  chapters: ObservationalChapterDef[],
  criteria: ObservationalCriterion[]
) {
  const global = evaluateCriteriaGroup(criteria);
  const chapterSummaries = chapters.map((ch) => {
    const chItems = criteria.filter((c) => c.chapterId === ch.id);
    return {
      chapter: ch,
      summary: evaluateCriteriaGroup(chItems),
    };
  });

  const criticalChaptersCount = chapterSummaries.filter(
    (c) => c.summary.category === 'CRÍTICO'
  ).length;
  const deficientChaptersCount = chapterSummaries.filter(
    (c) => c.summary.category === 'DEFICIENTE'
  ).length;
  const lowScoreItems = criteria.filter(
    (c) => c.score === 1 || c.score === 2
  );

  return {
    global,
    chapterSummaries,
    criticalChaptersCount,
    deficientChaptersCount,
    lowScoreItems,
  };
}
