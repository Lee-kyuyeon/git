import type { Exercise } from './types.ts';
import type { ExerciseGuide } from './exerciseGuide.ts';

type Seed = Omit<Exercise, 'lowerBody' | 'cues'> & { cues?: string[] };

/** Specific equipment must be confirmed. These additions stay in the catalogue
 * until their routine-generation and progression rules have been reviewed. */
export const GYM_SEEDS: Seed[] = [
  { id: 'smith_squat', nameKo: '스미스 머신 스쿼트', nameEn: 'Smith Machine Squat', primary: ['quads', 'glutes'], secondary: ['hamstrings', 'core'], equipment: ['smithMachine'], mechanic: 'compound', difficulty: 2, stressedJoints: ['knee', 'lowerBack'], lengthBias: 'mid', catalogOnly: true },
  { id: 'smith_bench_press', nameKo: '스미스 머신 벤치프레스', nameEn: 'Smith Machine Bench Press', primary: ['chest'], secondary: ['triceps', 'frontDelts'], equipment: ['smithMachine', 'bench'], mechanic: 'compound', difficulty: 2, stressedJoints: ['shoulder', 'wrist'], lengthBias: 'mid', catalogOnly: true },
  { id: 'machine_incline_press', nameKo: '인클라인 체스트 프레스 머신', nameEn: 'Machine Incline Chest Press', primary: ['chest'], secondary: ['frontDelts', 'triceps'], equipment: ['inclineChestMachine'], mechanic: 'compound', difficulty: 1, stressedJoints: ['shoulder'], lengthBias: 'mid', catalogOnly: true },
  { id: 'machine_seated_row', nameKo: '시티드 로우 머신', nameEn: 'Machine Seated Row', primary: ['upperBack', 'lats'], secondary: ['biceps', 'rearDelts'], equipment: ['seatedRowMachine'], mechanic: 'compound', difficulty: 1, stressedJoints: [], lengthBias: 'mid', catalogOnly: true },
  { id: 'machine_lateral_raise', nameKo: '레터럴 레이즈 머신', nameEn: 'Machine Lateral Raise', primary: ['sideDelts'], secondary: [], equipment: ['lateralRaiseMachine'], mechanic: 'isolation', difficulty: 1, stressedJoints: ['shoulder'], lengthBias: 'mid', catalogOnly: true },
  { id: 'assisted_pull_up', nameKo: '어시스트 풀업', nameEn: 'Assisted Pull-up', primary: ['lats'], secondary: ['biceps', 'upperBack'], equipment: ['assistedMachine'], mechanic: 'compound', difficulty: 2, stressedJoints: ['shoulder', 'elbow'], lengthBias: 'mid', catalogOnly: true },
  { id: 'machine_preacher_curl', nameKo: '프리처 컬 머신', nameEn: 'Machine Preacher Curl', primary: ['biceps'], secondary: ['forearms'], equipment: ['preacherCurlMachine'], mechanic: 'isolation', difficulty: 1, stressedJoints: ['elbow'], lengthBias: 'mid', catalogOnly: true },
  { id: 'machine_crunch', nameKo: '크런치 머신', nameEn: 'Machine Crunch', primary: ['core'], secondary: [], equipment: ['crunchMachine'], mechanic: 'isolation', difficulty: 1, stressedJoints: ['lowerBack'], lengthBias: 'mid', catalogOnly: true },
  { id: 'assisted_dip', nameKo: '어시스트 딥스', nameEn: 'Assisted Dip', primary: ['triceps'], secondary: ['chest', 'frontDelts'], equipment: ['assistedMachine'], mechanic: 'compound', difficulty: 2, stressedJoints: ['shoulder', 'elbow'], lengthBias: 'mid', catalogOnly: true },
  { id: 'total_hip_extension', nameKo: '토탈 힙 머신 힙 익스텐션', nameEn: 'Standing Rotary Hip Extension', primary: ['glutes'], secondary: ['hamstrings'], equipment: ['totalHipMachine'], mechanic: 'isolation', difficulty: 1, stressedJoints: ['hip', 'lowerBack'], lengthBias: 'mid', catalogOnly: true, source: 'Matrix Rotary Hip: https://www.youtube.com/watch?v=XaJXAbYDqtU' },
  { id: 'total_hip_abduction', nameKo: '토탈 힙 머신 힙 어브덕션', nameEn: 'Standing Rotary Hip Abduction', primary: ['glutes'], secondary: [], equipment: ['totalHipMachine'], mechanic: 'isolation', difficulty: 1, stressedJoints: ['hip'], lengthBias: 'mid', catalogOnly: true, source: 'Matrix Rotary Hip: https://www.youtube.com/watch?v=XaJXAbYDqtU' },
];

export const GYM_GUIDES: Record<string, ExerciseGuide> = {
  total_hip_extension: { setup: ['기구의 회전축을 고관절 높이에 맞추고, 기구 안내에 따라 허벅지 뒷면 무릎 위쪽에 패드를 둔다', '손잡이를 잡고 지지하는 다리로 안정적으로 선다'], steps: ['허리를 꺾지 않고 엉덩이 힘으로 운동하는 다리를 뒤로 민다', '천천히 되돌리고 반대쪽도 같은 횟수로 수행한다. 반복 수는 한쪽 기준이다'], feel: '엉덩이 뒤쪽', mistakes: ['허리를 과하게 젖힘', '골반을 돌리거나 반동을 씀'] },
  total_hip_abduction: { setup: ['기구의 회전축을 고관절 높이에 맞추고, 기구 안내에 따라 허벅지 바깥쪽 무릎 위에 패드를 둔다', '손잡이를 잡고 골반과 몸통을 안정시킨다'], steps: ['몸통을 기울이지 않고 운동하는 다리를 옆으로 벌린다', '편안한 범위에서 천천히 돌아오고 반대쪽도 같은 횟수로 수행한다. 반복 수는 한쪽 기준이다'], feel: '엉덩이 바깥쪽', mistakes: ['골반을 들어 올리거나 몸통을 기울임', '반동으로 패드를 밀어 올림'] },
  smith_squat: { setup: ['안전 걸쇠와 지지대를 조절하고 빈 봉부터 시작한다', '바를 어깨 뒤에 놓고 발을 편한 너비로 둔다'], steps: ['복부를 지지하고 엉덩이와 무릎을 굽혀 편안한 깊이까지 내려간다', '발 전체로 밀어 일어나고 마친 뒤 걸쇠를 잠근다'], feel: '허벅지 앞과 엉덩이', mistakes: ['안전 걸쇠를 확인하지 않음', '통증을 참고 깊이를 강요함'] },
  smith_bench_press: { setup: ['벤치와 안전 지지대를 기구에 맞게 조절하고 빈 봉부터 연습한다', '누워 발을 지면에 두고 손목을 세워 봉을 잡는다'], steps: ['편안한 범위에서 바를 가슴 방향으로 천천히 내린다', '밀어 올리고 마친 뒤 걸쇠를 잠근다'], feel: '가슴과 팔 뒤쪽', mistakes: ['벤치나 안전 지지대 위치를 확인하지 않음', '바를 튕김'] },
  machine_incline_press: { setup: ['등받이에 앉아 손잡이가 편안한 가슴 높이에 오도록 좌석을 조절한다'], steps: ['몸통을 지지하며 손잡이를 부드럽게 밀어낸다', '어깨가 편안한 범위에서 천천히 돌아온다'], feel: '가슴과 어깨 앞쪽', mistakes: ['어깨를 으쓱함', '무리하게 깊이 내림'] },
  machine_seated_row: { setup: ['좌석과 가슴 패드가 있다면 몸에 맞게 조절하고 손잡이를 잡는다'], steps: ['몸통을 지지하며 팔꿈치를 뒤로 당긴다', '반동 없이 팔을 천천히 뻗어 돌아간다'], feel: '등과 팔 앞쪽', mistakes: ['상체를 크게 젖혀 반동을 씀'] },
  machine_lateral_raise: { setup: ['좌석 높이를 조절하고 기구의 패드나 손잡이에 팔을 편안하게 둔다'], steps: ['어깨를 으쓱하지 않고 팔을 옆으로 들어 올린다', '천천히 내려 시작 자세로 돌아온다'], feel: '어깨 바깥쪽', mistakes: ['무게를 반동으로 들어 올림', '통증이 있는데 높이를 강요함'] },
  assisted_pull_up: { setup: ['기구 사용법을 확인하고 발판 또는 무릎 패드와 보조 중량을 조절한다', '손잡이를 잡고 몸을 안정시킨다'], steps: ['팔꿈치를 아래로 당기며 편안한 범위로 몸을 올린다', '흔들리지 않게 팔을 천천히 펴고 내려온다'], feel: '등과 팔 앞쪽', mistakes: ['발판에서 급히 내려옴', '몸을 크게 흔듦'] },
  machine_preacher_curl: { setup: ['좌석과 팔 패드를 조절해 위팔을 편안하게 지지하고 손잡이를 잡는다'], steps: ['위팔을 지지한 채 팔꿈치를 굽힌다', '반동 없이 천천히 편안한 범위로 내린다'], feel: '팔 앞쪽', mistakes: ['팔을 패드에서 들거나 팔꿈치를 강하게 잠금'] },
  machine_crunch: { setup: ['좌석과 패드를 조절하고 손잡이를 편안하게 잡는다'], steps: ['복부에 힘을 주며 갈비뼈를 골반 쪽으로 부드럽게 말아 내린다', '몸통을 천천히 되돌린다'], feel: '복부', mistakes: ['팔로만 당김', '통증을 참고 범위를 강요함'] },
  assisted_dip: { setup: ['보조 중량을 조절하고 기구 사용법에 따라 발판이나 무릎 패드에 오른다'], steps: ['몸을 안정시킨 채 팔꿈치를 굽혀 어깨가 편안한 범위로 내려간다', '손잡이를 밀어 올라오고 안전하게 발판에서 내려온다'], feel: '팔 뒤와 가슴', mistakes: ['어깨가 불편한데 깊게 내려감', '발판에서 급하게 내려옴'] },
};
