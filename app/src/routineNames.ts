/** 기존 자동 루틴의 이름만 표시 단계에서 정리합니다. 사용자 지정 이름과 저장 데이터는 그대로 둡니다. */
export function displayRoutineName(name: string, custom = false): string {
  if (custom) return name;
  const oldNames: Record<string, string> = {
    '전신 A': '전신 근력 1', '전신 B': '전신 근력 2', '전신 C': '전신 근력 3',
    '상체 A': '상체 근력 1', '상체 B': '상체 근력 2',
    '하체 A': '하체 근력 1', '하체 B': '하체 근력 2',
    '푸시 A': '밀기 근력 1', '푸시 B': '밀기 근력 2',
    '풀 A': '당기기 근력 1', '풀 B': '당기기 근력 2',
    '레그 A': '하체 근력 1', '레그 B': '하체 근력 2',
  };
  return oldNames[name] ?? name;
}

