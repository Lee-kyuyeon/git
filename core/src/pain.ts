/** 운동 중 통증은 점수만으로 안전하다고 판단하지 않습니다. */
export type PainAction = { action: 'stop'; message: string };

export function painDuringSet(_score: number): PainAction {
  return { action: 'stop', message: '이 동작을 멈추세요. 통증이 지속되거나 심하면 의료 전문가와 상담하세요.' };
}

/** 다음 날 아침 통증이 운동 전보다 악화됐으면 다음 세션에서 해당 종목을 교체 제안 */
export function painNextDay(before: number, nextMorning: number): 'keep' | 'swap' {
  return nextMorning - before >= 2 ? 'swap' : 'keep';
}

/** 앱 첫 실행과 불편 부위 선택 시 보여줄 고지 */
export const PAIN_DISCLAIMER =
  '이 앱은 의료 서비스가 아닙니다. 날카로운 통증, 붓기, 저림, 힘이 빠지는 느낌이 있으면 즉시 중단하고 진료를 받으세요.';
