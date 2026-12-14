import { EXERCISE_BY_ID, compositionTrend, isAvailable, validateCoachChange } from '@core';
import { nextDayIndex } from './logic.ts';
import type { AppData } from './store.tsx';

export interface BodyComposition {
  id: string; date: string; weightKg?: number; muscleKg?: number; fatKg?: number; fatPercent?: number;
  waterL?: number; note?: string;
}
export function analyzeComposition(data: AppData, now = Date.now()) {
  const today = new Date(now); const currentDay = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;
  const byDate = new Map((data.compositionRecords ?? []).filter(r => r.date <= currentDay && r.fatKg != null && r.muscleKg != null).map(r => [r.date, { date: r.date, fatKg: r.fatKg!, muscleKg: r.muscleKg!, weightKg: r.weightKg }]));
  const records = [...byDate.values()].sort((a,b) => a.date.localeCompare(b.date));
  let trend = compositionTrend(records);
  const latestDate = records[records.length - 1]?.date;
  if (latestDate && now - Date.parse(`${latestDate}T00:00:00`) > 56 * 86400000) trend = { status: 'insufficient', message: '마지막 체성분 측정이 오래되어 현재 추세 판단을 보류합니다. 최근 측정과 조건을 확인하세요.' };
  if (records.length >= 3 && trend.status !== 'insufficient') {
    const latest = records[records.length - 1]!;
    const recentRecords = records.filter(r => (Date.parse(latest.date) - Date.parse(r.date)) / 86400000 <= 56);
    const first = recentRecords[0]!, previous = recentRecords[recentRecords.length - 2]!;
    const abruptMuscle = Math.abs(latest.muscleKg - previous.muscleKg) > 0.5 && Math.abs(previous.muscleKg - first.muscleKg) <= 0.5;
    const abruptFat = Math.abs(latest.fatKg - previous.fatKg) > 0.5 && Math.abs(previous.fatKg - first.fatKg) <= 0.5;
    const sustainedFatLoss = previous.fatKg < first.fatKg - 0.5;
    const sustainedMuscleGain = previous.muscleKg > first.muscleKg + 0.5;
    const unconfirmedMuscle = abruptMuscle && !(latest.muscleKg > previous.muscleKg && sustainedFatLoss);
    const unconfirmedFat = abruptFat && !(latest.fatKg < previous.fatKg && sustainedMuscleGain);
    if (unconfirmedMuscle || unconfirmedFat) trend = { status: 'uncertain', message: '최근 한 번의 변화가 커서 측정 조건을 확인하고 추가 측정을 기다려요.' };
  }
  const recent = data.sessions.filter(s => s.endedAt && s.endedAt <= now && s.endedAt >= now - 14 * 86400000);
  const tiring = recent.filter(s => s.readiness === 'tired' || s.feeling === 'hard');
  const ordered = [...recent].sort((a,b) => (b.endedAt ?? 0) - (a.endedAt ?? 0));
  const firstExercise = ordered.flatMap(session => session.exercises).find(ex => ex.sets.some(set => set.done && !set.isWarmup && set.weightKg > 0));
  const performance = firstExercise ? (() => {
    const history = ordered.flatMap(session => session.exercises.filter(ex => ex.exerciseId === firstExercise.exerciseId).map(ex => ex.sets.find(set => set.done && !set.isWarmup && set.weightKg > 0)).filter(Boolean));
    if (history.length < 2) return undefined;
    return `${EXERCISE_BY_ID.get(firstExercise.exerciseId)?.nameKo ?? '같은 운동'} 최근 ${history[0]!.weightKg}kg × ${history[0]!.reps}회 · 이전 ${history[1]!.weightKg}kg × ${history[1]!.reps}회`;
  })() : undefined;
  const pain = recent.some(s => (s.discomfortEvents?.length ?? 0) > 0 || s.exercises.some(e => e.discomfort));
  const recentSets = recent.flatMap(s => s.exercises.flatMap(e => e.sets.filter(set => set.done && !set.isWarmup)));
  const signals = [`최근 2주 완료 운동 ${recent.length}회`, `완료한 본세트 ${recentSets.length}세트`, `${tiring.length}회 피로·힘듦 기록`];

  const measured = (data.compositionRecords ?? []).filter(r => r.date <= currentDay && Number.isFinite(Date.parse(r.date))).sort((a,b) => a.date.localeCompare(b.date));
  const newest = measured[measured.length - 1];
  const prior = newest && [...measured].reverse().find(r => r.date < newest.date && (Date.parse(newest.date) - Date.parse(r.date)) / 86400000 <= 56);
  if (newest && prior && newest.waterL != null && prior.waterL != null) signals.push('최근 측정에 체수분 기록이 있어요. 수분량과 측정 조건을 함께 비교하세요.');
  if (newest?.note || prior?.note) signals.push('측정 조건 메모가 있어요. 최근 기록의 메모를 비교해 주세요.');

  if (performance) signals.push(performance);
  if (pain) signals.push('최근 운동 중 불편 기록이 있어 해당 동작을 중단하고 확인하세요.');
  let proposal: { index: number; exerciseId: string; sets: number; description: string; reason: string } | undefined;
  if (!pain && (tiring.length >= 2 || (trend.status === 'review' && tiring.length >= 1)) && data.program && data.profile && !data.active) {
    const index = nextDayIndex(data); const day = data.program.days[index];
    const candidate = day?.exercises.find(e => { const ex=EXERCISE_BY_ID.get(e.exerciseId); return e.sets > 1 && ex && isAvailable(ex, data.profile!) && !ex.stressedJoints.some(j => data.profile!.injuries.includes(j)); });
    if (day && candidate) {
      const change = { action: 'reduce', exerciseId: candidate.exerciseId, sets: candidate.sets - 1 };
      const result = validateCoachChange(change, day, data.profile);
      if (result.ok) proposal = { index, exerciseId: candidate.exerciseId, sets: change.sets, description: result.description, reason: tiring.length >= 2 ? '최근 2주에 피로·힘듦 기록이 2회 이상입니다.' : '근육량 감소 가능성과 최근 피로 기록이 함께 있어 회복을 검토합니다.' };
    }
  }
  return { trend, signals, pain, proposal, recentWorkouts: recent.length, tiredWorkouts: tiring.length };
}
