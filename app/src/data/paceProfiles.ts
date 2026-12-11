/** Starting cues for voluntary, controllable pacing; not measured movement or prescribed tempo. */
export type PaceProfile = { kind: 'reps'; seconds: number; cue: string; specific: boolean } | { kind: 'self'; cue: string };
const selfPaced: Record<string, string> = {
  plank: '플랭크는 횟수보다 자세를 유지하는 시간이 중요해요. 편하게 호흡하며 버티세요.',
  side_plank: '사이드 플랭크는 횟수보다 자세 유지 시간에 맞춰 진행하세요.',
  copenhagen_plank: '자세를 유지하는 운동이에요. 무리하지 않는 시간 동안 버티세요.',
  wall_sit: '월 싯은 반복 박자보다 자세 유지 시간에 맞춰 진행하세요.',
  farmer_carry: '걷는 운동은 반복 박자 대신 보폭과 자세를 유지하며 진행하세요.',
  band_monster_walk: '걸음 수와 자세에 집중해요. 반복 음성 박자는 제공하지 않아요.',
  db_split_squat: '한쪽씩 진행하고 직접 반대쪽으로 바꿔 주세요. 박자는 제공하지 않아요.',
  db_lunge: '좌우를 직접 확인하며 진행하세요. 박자는 제공하지 않아요.',
  reverse_lunge: '좌우를 직접 확인하며 진행하세요. 박자는 제공하지 않아요.',
  step_up: '좌우를 직접 확인하며 진행하세요. 박자는 제공하지 않아요.',
  single_leg_rdl: '한쪽씩 진행하고 직접 반대쪽으로 바꿔 주세요. 박자는 제공하지 않아요.',
  single_leg_bridge: '한쪽씩 진행하고 직접 반대쪽으로 바꿔 주세요. 박자는 제공하지 않아요.',
  single_arm_pulldown: '한쪽씩 진행하고 직접 반대쪽으로 바꿔 주세요. 박자는 제공하지 않아요.',
  single_arm_cable_row: '한쪽씩 진행하고 직접 반대쪽으로 바꿔 주세요. 박자는 제공하지 않아요.',
  kb_swing: '스윙은 자연스러운 고관절 움직임과 동작 통제가 중요해요. 고정 박자를 강요하지 않아요.',
};

const profiles: Record<string, readonly [number, string]> = {
  machine_chest_press: [3, '밀고, 돌아올 때는 천천히 조절해요.'],
  machine_shoulder_press: [3, '위로 밀고, 돌아올 때는 천천히 조절해요.'],
  lat_pulldown: [3, '당긴 뒤, 팔을 천천히 펴며 돌아와요.'],
  seated_cable_row: [3, '당긴 뒤, 천천히 팔을 펴며 돌아와요.'],
  bb_bench_press: [4, '바를 천천히 내리고, 안정적으로 밀어요.'],
  db_bench_press: [4, '덤벨을 천천히 내리고, 안정적으로 밀어요.'],
  incline_db_press: [4, '덤벨을 천천히 내리고, 안정적으로 밀어요.'],
  incline_bb_press: [4, '바를 천천히 내리고, 안정적으로 밀어요.'],
  bb_squat: [5, '천천히 앉고, 발로 바닥을 밀며 일어나요.'],
  bw_squat: [5, '천천히 앉고, 안정적으로 일어나요.'],
  leg_press: [5, '발판을 천천히 들이고, 안정적으로 밀어요.'],
  hack_squat: [5, '천천히 내려가고, 안정적으로 밀어 올라와요.'],
  rdl: [5, '엉덩이를 뒤로 보내며 천천히 내려가고 일어나요.'],
  db_rdl: [5, '엉덩이를 뒤로 보내며 천천히 내려가고 일어나요.'],
  leg_extension: [4, '다리를 펴고, 천천히 굽혀 돌아와요.'],
  leg_curl: [4, '다리를 굽히고, 천천히 펴서 돌아와요.'],
  seated_leg_curl: [4, '다리를 굽히고, 천천히 펴서 돌아와요.'],
  preacher_curl: [4, '팔을 굽히고, 천천히 펴서 돌아와요.'],
  db_curl: [4, '덤벨을 올리고, 천천히 내리세요.'],
  cable_curl: [4, '팔을 굽히고, 천천히 펴서 돌아와요.'],
  triceps_pushdown: [3, '아래로 펴고, 천천히 돌아와요.'],
  cable_fly: [4, '손잡이를 모으고, 천천히 돌아와요.'],
};

export function paceFor(exerciseId: string): PaceProfile {
  if (selfPaced[exerciseId]) return { kind: 'self', cue: selfPaced[exerciseId] };
  const profile = profiles[exerciseId];
  return profile
    ? { kind: 'reps', seconds: profile[0], cue: profile[1], specific: true }
    : { kind: 'reps', seconds: 4, cue: '편안하게 조절할 수 있는 속도로 움직여요. 이 종목의 별도 박자 안내는 확인 중이에요.', specific: false };
}

/** A conservative starting point, not a prediction of the user's actual movement. */
export function initialPace(exerciseId: string, saved: unknown, recentRpe?: number): number {
  if (typeof saved === 'number' && Number.isFinite(saved)) return Math.max(2, Math.min(8, Math.round(saved)));
  const profile = paceFor(exerciseId);
  const base = profile.kind === 'reps' ? profile.seconds : 4;
  return Math.min(8, base + (typeof recentRpe === 'number' && recentRpe >= 9 && recentRpe <= 10 ? 1 : 0));
}
