/** Public exercise-media review notes only; never contains user or health data. */
export interface MediaReviewFinding {
  candidateId: string;
  outcome: 'matched' | 'mismatch' | 'uncertain';
  observation: string;
  displayNote?: string;
  guideCheck: 'pending' | 'partial';
  guideSource?: { name: string; url: string; scope: string };
}

export const MEDIA_REVIEW_FINDINGS: Readonly<Record<string, MediaReviewFinding>> = {
  pec_deck: { candidateId: 'v3xmPAR', outcome: 'matched', observation: '앉아 양쪽 펙덱 손잡이를 가슴 앞에서 모으는 반복 동작과 가슴 근육 표시를 확인했습니다.', guideCheck: 'pending' },
  parallel_dip: { candidateId: 'X6C6i5Y', outcome: 'matched', observation: 'GIF는 평행봉 손잡이를 잡고 몸을 내렸다 미는 맨몸 딥스입니다. 제공처 글 설명은 벤치 딥스로 실제 영상과 다릅니다.', displayNote: '영상은 평행봉 딥스예요. 어깨가 편안한 깊이까지만 내려가세요.', guideCheck: 'pending' },
  machine_preacher_curl: { candidateId: 'b6hQYMb', outcome: 'matched', observation: '팔 패드에 위팔을 지지하고 머신 손잡이를 당기는 시범을 확인했습니다.', guideCheck: 'pending' },
  machine_crunch: { candidateId: 'Wgaz7pm', outcome: 'matched', observation: '머신에 앉아 몸통을 말아 내리는 시범을 확인했습니다.', guideCheck: 'pending' },
  assisted_dip: { candidateId: 'J60bN17', outcome: 'matched', observation: '무릎을 보조 패드에 두고 손잡이를 밀어 딥스를 수행하는 시범을 확인했습니다.', guideCheck: 'pending' },
  smith_squat: { candidateId: 'jFtipLl', outcome: 'matched', observation: '스미스 머신에서 바를 어깨 뒤에 두고 스쿼트하는 시범을 확인했습니다.', guideCheck: 'pending' },
  smith_bench_press: { candidateId: 'trqKQv2', outcome: 'matched', observation: '벤치에 누워 스미스 머신 바를 가슴 방향으로 내렸다 미는 시범을 확인했습니다.', guideCheck: 'pending' },
  machine_seated_row: { candidateId: '7I6LNUG', outcome: 'matched', observation: '앉아서 로우 머신 손잡이를 몸통 방향으로 당기는 시범을 확인했습니다.', guideCheck: 'pending' },
  machine_lateral_raise: { candidateId: 'dRTfGZT', outcome: 'matched', observation: '앉아서 머신의 팔 패드를 옆으로 들어 올리는 시범을 확인했습니다.', guideCheck: 'pending' },
  machine_incline_press: { candidateId: 'o17Jfkt', outcome: 'mismatch', observation: 'API 이름은 인클라인 체스트 프레스지만 영상은 위에서 아래로 당기는 머신을 보여 연결하지 않았습니다.', guideCheck: 'pending' },
  assisted_pull_up: { candidateId: 'kiJ4Z2K', outcome: 'matched', observation: '보조 머신 패드에 무릎을 대고 손잡이를 잡아 몸을 당긴 뒤 내려오는 시범과 등 근육 표시를 확인했습니다. 이전 후보 5ipN0iE는 GIF가 404였습니다.', guideCheck: 'pending' },
  band_curl: {
    candidateId: '3omWx6P', outcome: 'matched',
    observation: '밴드를 발로 밟고 팔꿈치를 몸 옆에 두어 굽히는 동작을 확인했습니다. 시범은 양팔을 번갈아 수행합니다.',
    displayNote: '영상은 양팔을 번갈아 수행해요.',
    guideCheck: 'pending',
  },
  seated_leg_curl: {
    candidateId: 'Zg3XY7P', outcome: 'matched',
    observation: '앉아서 허벅지를 패드로 고정하고 발목 뒤의 패드를 무릎을 굽히며 당기는 동작을 확인했습니다. API의 햄스트링 분류도 앱 운동과 부합합니다.',
    guideCheck: 'pending',
  },
  single_arm_cable_row: {
    candidateId: 'vpp9Ku2', outcome: 'mismatch',
    observation: 'GIF는 벤치에 앉아 발을 바닥에 두고 케이블을 당기는 변형입니다. 앱은 발판을 사용하는 시티드 로우를 안내하므로 연결하지 않았습니다.',
    guideCheck: 'pending',
  },
  single_arm_pulldown: {
    candidateId: 'U5INZY6', outcome: 'mismatch',
    observation: 'GIF는 선 자세에서 팔을 거의 편 채 당기는 동작을 보여 줍니다. 앱은 무릎 패드에 앉아 팔꿈치를 굽히는 랫 풀다운을 안내하므로 연결하지 않았습니다.',
    guideCheck: 'pending',
  },
  side_plank: {
    candidateId: 'RKjH6Lt', outcome: 'mismatch',
    observation: 'GIF는 옆으로 지지한 상태에서 엉덩이를 올렸다 내리는 변형입니다. 앱은 일직선 자세를 유지하도록 안내하므로 연결하지 않았습니다.',
    guideCheck: 'pending',
  },
  single_leg_bridge: {
    candidateId: 'rmEukuS', outcome: 'mismatch',
    observation: 'GIF는 들어 올린 다리를 곧게 뻗는 브릿지입니다. 앱은 무릎을 가슴 쪽으로 당기는 변형을 안내하므로 연결하지 않았습니다.',
    guideCheck: 'pending',
  },
  farmer_carry: {
    candidateId: 'qPEzJjA', outcome: 'matched',
    observation: '덤벨을 양손에 들고 선 자세로 걷는 시범을 확인했습니다. API는 대퇴사두근을 주동근으로, 앱은 전완과 승모근을 주동근으로 분류하므로 자극 비중을 확정하지 않습니다.',
    guideCheck: 'pending',
  },
  cable_rear_delt_fly: {
    candidateId: 'P5p0j8B', outcome: 'matched',
    observation: '높은 케이블을 엇갈려 잡고 팔을 뒤·바깥으로 벌리는 시범을 확인했습니다. API의 동작 설명에는 가슴 앞에서 손잡이를 모은다는 내용이 있어 영상과 차이가 있습니다.',
    guideCheck: 'pending',
  },
  band_row: {
    candidateId: 'Nu7jqFE', outcome: 'mismatch',
    observation: 'GIF는 밴드를 사용하지만 등받이와 발판이 있는 별도 장비에 앉아 수행합니다. 앱은 밴드만으로 바닥에 앉거나 기둥에 걸어 수행하도록 안내하므로 연결하지 않았습니다.',
    guideCheck: 'pending',
  },
  dead_bug: {
    candidateId: 'iny3m5y', outcome: 'mismatch',
    observation: 'GIF는 팔을 위로 유지한 채 다리를 움직이는 변형으로 보입니다. 앱 안내는 반대쪽 팔과 다리를 함께 뻗는 동작이므로 연결하지 않았습니다.',
    guideCheck: 'pending',
  },
  rope_hammer_curl: {
    candidateId: 'HPlPoQA', outcome: 'matched',
    observation: '낮은 케이블 로프를 양손으로 잡고 팔꿈치를 몸 가까이에 둔 채 감아 올리는 시범을 확인했습니다. API의 케이블 기구와 이두근 분류도 앱 항목과 부합합니다.',
    guideCheck: 'pending',
  },
  cable_kickback: {
    candidateId: 'Kpajagk', outcome: 'matched',
    observation: '낮은 케이블을 발목에 연결하고 선 자세에서 다리를 뒤로 뻗는 시범을 확인했습니다. API의 상세 설명에는 누워 엉덩이를 들어 올리는 동작이 섞여 있어 영상과 다릅니다.',
    guideCheck: 'pending',
  },
  cable_lateral_raise: {
    candidateId: 'wEulIzp', outcome: 'matched',
    observation: '낮은 케이블을 반대쪽 손으로 잡고 팔을 옆으로 들어 올리는 원암 시범을 확인했습니다. API의 케이블 기구와 어깨 자극 부위도 앱 항목과 부합합니다.',
    guideCheck: 'pending',
  },
  single_leg_rdl: {
    candidateId: 'gKozT8X', outcome: 'mismatch',
    observation: 'GIF는 싱글 레그 힙힌지 동작이지만 덤벨을 사용합니다. 앱에는 맨몸 운동으로 등록되어 있어 연결하지 않았습니다.',
    guideCheck: 'pending',
  },
  low_cable_fly: {
    candidateId: 'FVmZVhk', outcome: 'matched',
    observation: '낮은 위치의 양쪽 케이블 손잡이를 잡고 팔꿈치를 약간 굽힌 채 가슴 앞쪽으로 모으는 동작을 확인했습니다. API의 케이블 기구와 가슴 근육 분류도 앱 항목과 부합합니다.',
    guideCheck: 'pending',
  },
  wood_chop: {
    candidateId: 'fhZQPlV', outcome: 'matched',
    observation: '높은 케이블을 양손으로 잡고 몸통을 돌리며 반대쪽 무릎 방향으로 대각선으로 당기는 동작을 확인했습니다. API의 기구와 복부 자극 부위도 앱 항목과 부합합니다.',
    guideCheck: 'pending',
  },
  chin_up: {
    candidateId: 'dVeWXf2', outcome: 'uncertain',
    observation: 'API는 손바닥이 몸을 향하는 친업을 설명하지만 GIF 요청이 404를 반환해 실제 자세를 확인하지 못했습니다. IU4QNJ6도 404였고, T2mxWqc와 YAk5dIw는 영상에서 손바닥 방향을 확실히 확인하기 어려웠습니다.',
    guideCheck: 'pending',
  },
  rope_pushdown: {
    candidateId: 'dU605di', outcome: 'matched',
    observation: '높은 케이블에 연결된 로프를 잡고 위팔을 몸 가까이 두며 팔꿈치를 펴는 동작을 확인했습니다. 측면 영상이라 로프 양끝이 벌어지는 정도는 분명하지 않습니다.',
    guideCheck: 'pending',
  },
  db_pullover: {
    candidateId: '9XjtHvS', outcome: 'matched',
    observation: '벤치에 누워 덤벨 하나를 양손으로 잡고 머리 뒤로 호를 그린 뒤 가슴 위로 되돌리는 동작을 확인했습니다. 앱은 광배근을 주동근으로, API는 가슴을 주동근·광배근을 보조근으로 분류하므로 자극 비중은 확정할 수 없습니다.',
    guideCheck: 'pending',
  },
  wrist_curl: {
    candidateId: 'D1xYJAU', outcome: 'matched',
    observation: '벤치 앞에서 무릎을 꿇고 팔뚝을 지지한 채 손바닥이 위로 향하도록 덤벨을 잡아 손목을 움직이는 시범을 확인했습니다. API의 앉은 자세 설명은 영상과 다릅니다.',
    guideCheck: 'pending',
  },
  cable_crunch: {
    candidateId: 'WW95auq', outcome: 'matched',
    observation: '높은 케이블 로프를 머리 옆에 잡고 무릎을 꿇은 채 몸통을 말아 내리는 시범을 확인했습니다. API의 케이블 기구와 복부 자극 부위도 앱 항목과 부합합니다.',
    guideCheck: 'pending',
  },
  band_lat_pulldown: {
    candidateId: '4LoWllp', outcome: 'matched',
    observation: '높은 곳에 고정한 밴드를 앉은 자세에서 팔꿈치를 굽혀 아래로 당기는 장면을 확인했습니다. API의 밴드 기구와 광배근 정보도 앱 운동과 부합합니다.',
    guideCheck: 'pending',
  },
  reverse_wrist_curl: {
    candidateId: '3tAXPQ6', outcome: 'matched',
    observation: '벤치 앞에 무릎을 꿇고 손등이 위를 향하도록 덤벨을 잡아 팔뚝을 벤치에 지지한 뒤 손목을 움직이는 장면을 확인했습니다. API 설명의 앉은 자세와 GIF는 서로 다릅니다.',
    guideCheck: 'pending',
  },
  concentration_curl: {
    candidateId: 'gvsWLQw', outcome: 'matched',
    observation: '벤치에 앉아 한쪽 위팔을 같은 쪽 허벅지 안쪽에 지지하고 덤벨을 감아 올리는 동작을 확인했습니다. API의 기구와 주동근도 앱 항목과 부합합니다.',
    guideCheck: 'pending',
  },
  crunch: {
    candidateId: 'TFqbd8t', outcome: 'uncertain',
    observation: 'API는 발을 바닥에 둔 크런치를 설명하지만 GIF에서는 발이 바닥에 놓였는지 확인하기 어려워 기존 안내와 같은지 확신할 수 없어 연결하지 않았습니다.',
    guideCheck: 'pending',
  },
  db_row: {
    candidateId: 'C0MA9bC', outcome: 'matched',
    observation: '벤치에 한 손과 같은 쪽 무릎을 지지하고 반대 손으로 덤벨을 옆구리 쪽으로 당기는 시범을 확인했습니다. API는 선 자세를 설명하므로 영상과 차이가 있습니다.',
    guideCheck: 'pending',
  },
  incline_db_press: {
    candidateId: 'ns0SIbU', outcome: 'matched',
    observation: '인클라인 벤치에서 덤벨 두 개를 가슴 옆으로 내렸다 위로 미는 동작을 확인했습니다. 시범 벤치의 각도는 앱 안내와 다를 수 있습니다.',
    displayNote: '영상의 벤치 각도는 예시예요. 앱 안내에 따라 각도를 조절하세요.',
    guideCheck: 'pending',
  },
  lat_pulldown: {
    candidateId: 'RVwzP10', outcome: 'matched',
    observation: '앉아서 케이블 바를 가슴 앞쪽으로 당기는 동작과 광배근 자극 정보를 확인했습니다. 영상에서는 무릎 패드가 보이지 않습니다.',
    displayNote: '영상 기구에는 무릎 패드가 보이지 않아요. 사용하는 기구에 패드가 있다면 몸에 맞게 조절하세요.',
    guideCheck: 'pending',
  },
  db_kickback: {
    candidateId: 'UmpPAAe', outcome: 'matched',
    observation: '덤벨만 사용해 선 자세에서 상체를 숙이고 위팔을 몸통 옆에 둔 채 팔꿈치를 펴는 시범을 확인했습니다.',
    guideCheck: 'pending',
  },
  chest_supported_row: {
    candidateId: '7vG5o25', outcome: 'matched',
    observation: '덤벨 두 개를 사용하고 가슴을 인클라인 벤치에 댄 채 팔꿈치를 몸통 쪽으로 당기는 장면을 확인했습니다.',
    guideCheck: 'pending',
  },
  front_raise: {
    candidateId: 'SxHteRW', outcome: 'matched',
    observation: '선 자세에서 덤벨을 앞쪽으로 드는 장면과 API의 양쪽을 번갈아 수행한다는 설명을 확인했습니다.',
    guideCheck: 'pending',
  },
  calf_raise: {
    candidateId: '6HmFgmx', outcome: 'matched',
    observation: '계단 위에 발 앞부분을 두고 뒤꿈치를 올렸다 내리는 동작을 확인했습니다. 영상은 손으로 지지하지 않으므로 균형이 필요하면 벽을 잡으세요.',
    guideCheck: 'partial',
    guideSource: { name: 'NHS', url: 'https://www.nhs.uk/live-well/exercise/strength-exercises/', scope: '바닥에서 뒤꿈치를 편안한 범위로 천천히 들어 올리는 일반 동작; 계단과 아래쪽 가동 범위는 해당 자료의 검토 범위 밖' },
  },
  front_squat: {
    candidateId: 'qi996YS', outcome: 'mismatch',
    observation: 'API 이름은 클린 그립이지만 확인한 GIF에는 팔을 교차해 바를 받치는 모습이 나타나 기존 안내와 달랐습니다. IeTIEqg는 팔꿈치가 낮아 보였고, zG0zs85도 팔을 교차한 변형을 보여 연결하지 않았습니다.',
    guideCheck: 'pending',
  },
  bw_squat: {
    candidateId: '6YUfHPL', outcome: 'mismatch',
    observation: '맨몸 스쿼트로 검색된 GIF가 뒷발을 벤치에 올린 스플릿 스쿼트를 보여 주었습니다. 다른 후보 MDFxU4b의 GIF는 404를 반환해 확인하지 못했습니다.',
    guideCheck: 'pending',
  },
};

/** Do not present evidence for a default GIF as evidence for another override. */
export function reviewFinding(id: string, activeId?: string): MediaReviewFinding | undefined {
  const finding = MEDIA_REVIEW_FINDINGS[id];
  if (!finding || (activeId && activeId !== finding.candidateId)) return undefined;
  return finding;
}
