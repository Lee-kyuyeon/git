import type { BodyComposition } from './composition.ts';

type TrendStatus = 'insufficient' | 'review' | 'positive' | 'uncertain';
type Feedback = { greeting: string; praise: string; review: string; next: string };
/** Template feedback only: numbers come from the user's records, never from model output. */
export function owunFeedback(records: BodyComposition[], status: TrendStatus, now = new Date(), recentWorkouts = 0, tiredWorkouts = 0): Feedback {
  const today = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
  const byDate = new Map(records.filter(r => r.date <= today && Number.isFinite(Date.parse(r.date)) && Number.isFinite(r.fatKg) && Number.isFinite(r.muscleKg)).map(r => [r.date, r]));
  const sorted = [...byDate.values()].sort((a,b) => a.date.localeCompare(b.date));
  const last = sorted[sorted.length-1];
  const ageDays = last ? (Date.parse(`${today}T00:00:00Z`) - Date.parse(`${last.date}T00:00:00Z`)) / 86400000 : null;
  const first = last && sorted.find(r => { const days = (Date.parse(last.date) - Date.parse(r.date)) / 86400000; return days >= 28 && days <= 56; });
  const activityPraise = recentWorkouts > 0 ? `최근 2주 동안 운동을 ${recentWorkouts}회 기록했어. 꾸준히 살펴보는 모습이 좋아!` : '기록을 남겨줘서 고마워. 앞으로의 변화를 함께 살펴볼게!';
  const recovery = tiredWorkouts >= 2 ? '최근 피로하거나 힘들었던 운동이 반복됐어. 다음 운동은 강도를 낮추거나 충분히 쉬는 것도 좋은 선택이야.' : '무리해서 운동량을 늘리기보다 자세와 회복을 살피며 이어가자.';
  if (!last || !first || status === 'insufficient') return { greeting: '안녕! 오운이야. 함께 기록을 살펴보자.', praise: activityPraise, review: '비교할 체지방량·골격근량 기록이 아직 부족해. 4~8주 간격과 반복 측정을 보고 이야기해줄게.', next: recovery };
  if (status === 'uncertain') return { greeting: '오운이 기록을 살펴봤어!', praise: activityPraise, review: '수분과 측정 조건에 따라 수치가 달라질 수 있어서 아직 변화 방향을 단정하기 어려워.', next: '비슷한 시간과 조건으로 다시 측정하고, 운동 수행과 컨디션도 함께 살펴보자.' };
  const fat = last.fatKg! - first.fatKg!, muscle = last.muscleKg! - first.muscleKg!;
  const delta = (n: number) => `${n > 0 ? '+' : '−'}${Math.abs(n).toFixed(1)}kg`;
  const period = `${first.date}부터 ${last.date}까지`;
  const old = ageDays !== null && ageDays > 90 ? '오래된 기록이라 지금 상태는 새 측정으로 확인해야 해. ' : '';
  if (status === 'review') return {
    greeting: '오운이 기록을 꼼꼼히 봤어.',
    praise: fat < -0.5 ? `${period} 체지방량은 ${delta(fat)}이야. 변화를 살펴온 점이 좋아!` : activityPraise,
    review: `${old}같은 기간 골격근량 측정값은 ${delta(muscle)}이야. 감소 가능성이 있어 측정 조건, 식사, 회복과 운동 수행을 함께 점검하자.`,
    next: tiredWorkouts > 0 ? '피로 기록도 있어. 감량을 강화하기보다 회복과 충분한 식사를 먼저 살펴보자.' : '한 번의 인바디로 단정하지 말고 비슷한 조건에서 다시 측정해 보자.',
  };
  const improvements = [fat < -0.5 ? `체지방량 ${delta(fat)}` : '', muscle > 0.5 ? `골격근량 ${delta(muscle)}` : ''].filter(Boolean);
  const fatRise = fat > 0.5 ? `체지방량도 ${delta(fat)}이야. 한 수치만으로 좋고 나쁨을 단정하지 말고 목표와 장기 추세를 함께 보자.` : '수분과 측정 조건에 따른 차이는 계속 살펴보자.';
  return { greeting: '오운이 좋은 변화를 발견했어!', praise: `${period} ${improvements.join(' · ')} 추세야. 차곡차곡 기록하며 살펴본 점도 멋져!`, review: `${old}${fatRise}`, next: recovery };
}
