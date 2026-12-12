import type { AppData } from './store.tsx';

export function localDay(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
}
/** Only user-confirmed full days are compared: unlogged food is not zero intake. */
export function nutritionAdvice(data: Pick<AppData, 'meals' | 'mealDaysComplete' | 'profile' | 'compositionRecords' | 'sessions'>, now = new Date()) {
  const dates = Array.from({length: 7}, (_, n) => { const d = new Date(now); d.setDate(d.getDate() - n); return localDay(d); });
  const today = dates[0]!;
  const meals = (data.meals ?? []).filter(m => Number.isFinite(m.at) && Number.isFinite(m.protein) && m.protein >= 0);
  const todayMeals = meals.filter(m => localDay(new Date(m.at)) === today);
  const confirmed = dates.filter(day => data.mealDaysComplete?.[day] && meals.some(m => localDay(new Date(m.at)) === day));
  const totals = confirmed.map(day => meals.filter(m => localDay(new Date(m.at)) === day).reduce((sum,m) => sum + m.protein, 0));
  const average = totals.length >= 3 ? Math.round(totals.reduce((a,b) => a+b,0) / totals.length) : null;
  const latest = [...(data.compositionRecords ?? [])].filter(r => r.date <= today && Number.isFinite(r.weightKg) && r.weightKg! >= 20 && r.weightKg! <= 300).sort((a,b) => b.date.localeCompare(a.date))[0];
  const profileWeight = data.profile?.bodyWeightKg;
  const weight = latest?.weightKg ?? (profileWeight && profileWeight >= 20 && profileWeight <= 300 ? profileWeight : undefined);
  const exercised = data.sessions.some(s => s.endedAt && s.endedAt <= now.getTime() && s.endedAt >= now.getTime()-28*86400000);
  const range = weight && exercised ? { low: Math.round(weight * 1.4), high: Math.round(weight * 2) } : undefined;
  const messages = [todayMeals.length ? `오늘 기록한 단백질 ${Math.round(todayMeals.reduce((sum,m)=>sum+m.protein,0))}g · 기록된 음식만 합산했어요.` : '오늘 기록된 식단이 없어 섭취량은 판단할 수 없어요.', `최근 7일 중 식단을 모두 기록했다고 확인한 날은 ${confirmed.length}일이에요.`];
  if (average !== null) messages.push(`확인된 ${confirmed.length}일의 하루 평균 단백질은 약 ${average}g이에요. 기록·음식 양에 따른 추정치입니다.`);
  else messages.push('확인된 날이 3일 이상일 때만 단백질 섭취 추세를 비교해요.');
  if (!weight) messages.push('개인별 단백질 참고 범위는 체중 기록이 있어야 계산할 수 있어요.');
  else if (!exercised) messages.push('최근 운동 기록이 없어 운동하는 사람을 위한 단백질 범위 비교는 보류해요.');
  else if (range) {
    messages.push(`${latest ? `${latest.date} 체중` : '프로필 체중'} 기준 성인 운동자를 대상으로 한 단백질 참고 범위는 하루 약 ${range.low}~${range.high}g이에요. 개인 처방이나 필수 목표는 아닙니다.`);
    if (average !== null && average < range.low) messages.push('기록이 실제 식사 전체를 반영한다면 식사마다 달걀·생선·두부·콩류처럼 선호하는 단백질 식품을 곁들이는 방법을 고려해 보세요.');
    else if (average !== null) messages.push('확인된 기록이 참고 범위의 하한 이상이에요. 식사를 규칙적으로 유지하며 다양하게 구성해 보세요.');
  }
  messages.push('식사는 선호와 알레르기를 고려해 단백질 식품, 탄수화물 식품과 채소를 다양하게 조합해 보세요.');
  messages.push('식사를 과도하게 제한하거나 운동 소모량만으로 식사량을 정하지 마세요. 신장 질환, 임신·수유, 섭식 문제 등 개인 사정이 있으면 의료진이나 영양사와 범위를 상의하세요.');
  return { messages, average, range, confirmedDays: confirmed.length, todayProtein: todayMeals.length ? Math.round(todayMeals.reduce((sum,m)=>sum+m.protein,0)) : null };
}
