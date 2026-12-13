import type { CardioSession } from './store.tsx';
export const CARDIO_LABELS: Record<CardioSession['activity'], string> = { walk: '걷기', run: '러닝', bike: '실내 사이클', elliptical: '일립티컬', swim: '수영' };

/** A suggestion from today's inputs, not a medical prescription. */
export function cardioAdvice(input: { activity: CardioSession['activity']; minutes: number; tired: boolean; pain: boolean; strengthToday: boolean }): string {
  if (input.pain) return '통증이 있으면 해당 활동을 멈추고 휴식을 고려하세요. 심하거나 지속되면 전문가와 상담하세요.';
  if (input.tired) return '하체가 피곤하면 시간을 줄이거나 휴식하세요. 관절에 편하고 대화할 수 있는 강도를 선택해요.';
  const together = input.strengthToday ? ' 근력 운동과 같은 날이라면 근력 운동 후 또는 별도 시간에 배치하고 피로를 확인해요.' : '';
  return `${CARDIO_LABELS[input.activity]} ${input.minutes}분을 선택했어요. 편하게 대화할 수 있는 강도부터 시작하고 컨디션에 따라 조절하세요.${together}`;
}
