import { alternativesFor, isAvailable, EXERCISE_BY_ID, validateCoachChange, type CoachChange } from '@core';
import { nextDayIndex } from './logic.ts';
import { analyzeComposition } from './composition.ts';
import { owunFeedback } from './owunFeedback.ts';
import { nutritionAdvice, localDay } from './nutritionAdvice.ts';
import { healthInsights } from './healthInsights.ts';
import type { AppData } from './store.tsx';

export function personalCoachSnapshot(d: AppData) {
  return JSON.stringify({ profile: d.profile, program: d.program, selectedPlanId: d.selectedPlanId, active: d.active, sessions: d.sessions, compositionRecords: d.compositionRecords, diary: d.diary, meals: d.meals, mealDaysComplete: d.mealDaysComplete, locations: d.locations, activeLocationId: d.activeLocationId });
}
/** Deterministic, bounded coaching based only on recorded data; no generative health advice. */
export function personalCoachReport(data: AppData, now = new Date()) {
  const analysis = analyzeComposition(data, now.getTime());
  let proposal: { index: number; change: CoachChange; description: string; reason: string } | undefined = analysis.proposal ? { index: analysis.proposal.index, change: { action: 'reduce', exerciseId: analysis.proposal.exerciseId, sets: analysis.proposal.sets }, description: analysis.proposal.description, reason: analysis.proposal.reason } : undefined;
  const wellbeing = healthInsights(data, now, 7);
  const diary = (data.diary ?? []).filter(d => d.date >= wellbeing.startKey && d.date <= wellbeing.endKey);
  const recoveryDays = diary.filter(d => d.tags.some(tag => ['피로','수면 부족','근육통'].includes(tag)) || (d.sleepHours !== undefined && d.sleepHours >= 0 && d.sleepHours < 5)).length;
  if (!proposal && !analysis.pain && !data.active && recoveryDays >= 2 && data.program && data.profile) {
    const index=nextDayIndex(data), day=data.program.days[index];
    const planned=day?.exercises.find(item => { const ex=EXERCISE_BY_ID.get(item.exerciseId); return item.sets > 1 && ex && isAvailable(ex,data.profile!) && !ex.stressedJoints.some(j=>data.profile!.injuries.includes(j)); });
    if (day && planned) {
      const change: CoachChange={action:'reduce',exerciseId:planned.exerciseId,sets:planned.sets-1};
      const check=validateCoachChange(change,day,data.profile);
      if (check.ok) proposal={index,change,description:check.description,reason:`최근 7일 중 ${recoveryDays}일에 피로·수면 부족·근육통 또는 짧은 수면을 기록했어요.`};
    }
  }
  if (!proposal && !analysis.pain && !data.active && data.program && data.profile) {
    const index = nextDayIndex(data); const day = data.program.days[index];
    if (day) for (const exercise of day.exercises) {
      const original = EXERCISE_BY_ID.get(exercise.exerciseId);
      if (!original || isAvailable(original, data.profile)) continue;
      for (const alternative of alternativesFor(exercise.exerciseId, data.profile)) {
        const change: CoachChange = { action: 'swap', exerciseId: exercise.exerciseId, replacementId: alternative.id };
        const check = validateCoachChange(change, day, data.profile);
        if (check.ok) { proposal = { index, change, description: check.description, reason: '현재 운동 장소의 기구에 맞춰 유사한 운동을 제안합니다.' }; break; }
      }
      if (proposal) break;
    }
  }
  const nutrition = nutritionAdvice(data, now);
  const feedback = owunFeedback(data.compositionRecords ?? [], analysis.trend.status, now, analysis.recentWorkouts, analysis.tiredWorkouts);
  const records = [...(data.compositionRecords ?? [])].filter(r => r.date <= localDay(now)).sort((a,b) => b.date.localeCompare(a.date));
  const latest = records[0];
  const selected = data.plans?.find(p => p.id === data.selectedPlanId);
  const goal = selected?.goal ?? data.profile?.goal;
  const goalText: Record<string,string> = { strength: '근력 향상', hypertrophy: '근육 증가', fatLoss: '체지방 관리', health: '건강과 지속성' };
  const location = data.locations?.find(l => l.id === data.activeLocationId);
  const measurements = latest ? [latest.weightKg != null && `체중 ${latest.weightKg}kg`, latest.muscleKg != null && `골격근량 ${latest.muscleKg}kg`, latest.fatKg != null && `체지방량 ${latest.fatKg}kg`, latest.fatPercent != null && `체지방률 ${latest.fatPercent}%`].filter(Boolean).join(' · ') : '';
  const lines = [
    '기록 기반 맞춤 코칭 (고정 규칙·기기 내 계산)',
    feedback.greeting,
    `잘하고 있어! ${feedback.praise}`,
    `함께 확인하자. ${feedback.review}`,
    `다음에는 이렇게 해보자. ${feedback.next}`,
    `목표: ${goal ? goalText[goal] ?? goal : '미설정'}${location ? ` · 운동 장소: ${location.name}` : ''}`,
    latest ? `최근 체성분 (${latest.date}): ${measurements || '수치 없음'}` : '체성분 기록이 없어 인바디 변화는 판단할 수 없어요.',
    analysis.trend.message,
    `운동 기록: ${analysis.signals.join(' · ')}`,
    wellbeing.sleepDays ? `최근 7일 수면: 기록한 ${wellbeing.sleepDays}일 평균 ${wellbeing.sleepAverage}시간 · 피로·불편 또는 5시간 미만 수면 기록 ${recoveryDays}일. 5시간은 앱의 보수적 참고 기준이에요.` : `최근 7일 수면 시간 기록은 없어요. 피로·불편 기록 ${recoveryDays}일이며, 입력되지 않은 상태는 추정하지 않아요.`,
    analysis.trend.status === 'review' ? '근육량 감소 가능성은 측정 조건·운동 수행·회복과 식사를 함께 검토하세요. 측정 한 번으로 단정하지 않아요.' : '체중만으로 성공 여부를 판단하거나 지방 변화가 멈췄다고 운동량을 무조건 늘리지 않아요.',
    '식단 확인', ...nutrition.messages,
    analysis.pain ? '불편한 동작을 멈추고 증상이 지속되거나 심하면 전문가와 상담하세요.' : '피로가 오래 지속되거나 생리 상태가 의미 있게 악화되면 감량 강화를 멈추고 전문가와 상담하세요.',
    proposal ? '아래에서 다음 운동의 변경안을 확인할 수 있어요.' : '현재 기록만으로 적용 가능한 운동 변경안은 없어요. 기존 루틴을 유지하거나 컨디션을 기록해 주세요.',
  ];
  return { text: lines.join('\n'), proposal };
}
