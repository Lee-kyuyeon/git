import { EXERCISES } from './exercises.ts';
import { estimateSeconds } from './routineGenerator.ts';
import type { Joint, PlannedExercise } from './types.ts';

/** Conservative, reversible session adjustments; never diagnose pain or compensate for missed sessions. */
export function adjustSession(plans: PlannedExercise[], context: { minutes?: number; tired?: boolean; painfulJoints?: Joint[]; returnAfterBreak?: boolean }): { plans: PlannedExercise[]; reasons: string[] } {
  const reasons: string[] = [];
  const painful = context.painfulJoints ?? [];
  let result = plans.filter((p) => {
    const ex = EXERCISES.find((e) => e.id === p.exerciseId);
    return ex && !ex.stressedJoints.some((j) => painful.includes(j));
  }).map((p) => ({ ...p }));
  if (result.length !== plans.length) reasons.push('선택한 통증 부위에 부담이 큰 동작을 제외했습니다. 통증이 지속되면 전문가와 상담하세요.');
  if (context.tired || context.returnAfterBreak) {
    result = result.map((p) => ({ ...p, sets: Math.max(1, p.sets - 1), targetRpe: Math.min(p.targetRpe, 7) }));
    reasons.push(context.returnAfterBreak ? '긴 운동 공백 후 복귀를 위해 세트와 목표 강도를 줄였습니다.' : '피로를 고려해 세트와 목표 강도를 줄였습니다.');
  }
  if (context.minutes !== undefined && Number.isFinite(context.minutes)) {
    let remaining = Math.max(0, context.minutes) * 60;
    result = result.flatMap((p) => {
      const adjusted = { ...p };
      while (adjusted.sets > 1 && estimateSeconds(adjusted) > remaining) adjusted.sets--;
      const seconds = estimateSeconds(adjusted);
      if (seconds > remaining) return [];
      remaining -= seconds;
      return [adjusted];
    });
    reasons.push('입력한 시간에 맞춰 세트와 종목을 줄였습니다. 준비 시간은 별도로 확보하세요.');
  }
  return { plans: result, reasons };
}

export interface CompositionRecord { date: string; fatKg: number; muscleKg: number; weightKg?: number }
/** Directional comparison, not an automatic training or nutrition prescription. */
export function compositionTrend(records: CompositionRecord[]): { status: 'insufficient' | 'review' | 'positive' | 'uncertain'; message: string } {
  const unique = new Map<string, CompositionRecord>();
  for (const record of records) if (Number.isFinite(Date.parse(record.date)) && Number.isFinite(record.fatKg) && Number.isFinite(record.muscleKg)) unique.set(record.date.slice(0, 10), record);
  const sorted = [...unique.values()].sort((a,b) => Date.parse(a.date) - Date.parse(b.date));
  if (sorted.length < 3) return { status: 'insufficient', message: '측정이 부족해 판단을 보류합니다.' };
  const last = sorted[sorted.length - 1]!;
  const recent = sorted.filter((r) => (Date.parse(last.date) - Date.parse(r.date)) / 86400000 <= 56);
  if (recent.length < 3) return { status: 'insufficient', message: '최근 4~8주의 반복 측정이 부족합니다.' };
  const candidates = sorted.filter((r) => { const days = (Date.parse(last.date) - Date.parse(r.date)) / 86400000; return days >= 28 && days <= 56; });
  if (!candidates.length) return { status: 'insufficient', message: '4~8주 간격의 측정이 부족합니다.' };
  const first = candidates[0]!;
  const fat = last.fatKg - first.fatKg, muscle = last.muscleKg - first.muscleKg;
  // Thresholds are pragmatic noise guards, not validated measurement error limits.
  if (muscle < -0.5) return { status: 'review', message: '근육량 감소 가능성이 있습니다. 측정 조건과 회복·영양·수행 기록을 함께 확인하세요.' };
  if (fat > 0.5 && muscle > 0.5) return { status: 'uncertain', message: '근육량과 체지방량이 함께 증가했어요. 목표와 측정 조건을 고려해 추세를 살펴보세요.' };
  if (fat < -0.5 || muscle > 0.5) return { status: 'positive', message: '긍정적인 변화 가능성이 있습니다. 수분과 측정 조건을 확인하며 추세를 관찰하세요.' };
  return { status: 'uncertain', message: '측정 변동 범위를 고려해 판단을 보류합니다.' };
}
