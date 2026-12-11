# ExerciseDB 운동별 검토 상태

전체 133종: 기본 연결 100, 검색 서비스 오류 9, 검색 후보 확인 필요 11, 확인한 후보 불일치 13, 아직 조회하지 않음 0. 숫자는 사용자 설정을 제외한 기본 상태입니다.

'기존 검토'는 이전에 시범과 이름·기구·주동근을 대조해 연결한 상태이며, 이번 작업에서 모든 운동의 근거를 다시 확인했다는 뜻이 아닙니다. 구체적인 관찰을 기록한 항목의 원본 API 정보와 공식 운동 지침 대조 여부를 구분합니다. 자료 접근이 차단되거나 출처를 직접 확인하지 못하면 지침 대조는 대기로 남깁니다.

일부 검색은 제공자에서 HTTP 503 및 Cloudflare 오류 1102를 반환했습니다. Cloudflare에 따르면 1102는 Worker CPU 또는 메모리 한도 초과를 뜻하며 어느 쪽인지 외부에서 확인할 수 없습니다. '검색 후보'는 이름 검색만 성공한 상태이며 영상과 기구가 확인된 연결이 아닙니다. 불일치나 미조회는 데이터베이스에 일치 항목이 없다는 뜻이 아닙니다.

2026-12-11 도감 연결 점검: 공식 목록 API의 첫 페이지와 반환된 커서를 사용한 다음 페이지가 각각 HTTP 200으로 응답했고, 목록 응답에 `Access-Control-Allow-Origin: *`가 있었습니다. 목록은 1,500개로 보고됐습니다. 이는 해당 시점의 API 응답을 확인한 결과이며 모든 영상의 재생이나 일치 여부를 검증했다는 뜻은 아닙니다. 같은 점검에서 검색어에 따라 무관한 결과가 나오거나 503/1102가 발생해 검색 결과만으로는 연결하지 않았습니다.

2026-12-11에 목록을 소량씩 살펴 마지막 페이지의 `hasNextPage: false` 응답을 확인했습니다. 이는 목록에서 후보를 찾은 기록이며 모든 GIF를 검증했다는 의미는 아닙니다. 제공처 목록은 이후 변경될 수 있습니다.

- 바벨 벤치프레스 (Barbell Bench Press; `bb_bench_press`) — 연결 EIeI8Vf (기존 검토)
- 덤벨 벤치프레스 (Dumbbell Bench Press; `db_bench_press`) — 연결 SpYC0Kp (기존 검토)
- 인클라인 덤벨 프레스 (Incline Dumbbell Press; `incline_db_press`) — 연결 ns0SIbU · [시범 정보](https://oss.exercisedb.dev/api/v1/exercises/ns0SIbU): 인클라인 벤치에서 덤벨을 가슴 옆으로 내렸다 미는 동작 확인. 영상과 안내의 벤치 각도 차이는 운동 화면에 표시. 이전 후보 B3Rxp6L은 플라이로 제외. 공식 운동 지침 대조 대기.
- 머신 체스트프레스 (Machine Chest Press; `machine_chest_press`) — 연결 DOoWcnA (기존 검토)
- 푸시업 (Push-up; `push_up`) — 연결 I4hDWkc (기존 검토)
- 케이블 플라이 (Cable Fly; `cable_fly`) — 연결 xLYSdtg (기존 검토)
- 덤벨 플라이 (Dumbbell Fly; `db_fly`) — 연결 yz9nUhF (기존 검토)
- 밴드 체스트프레스 (Band Chest Press; `band_chest_press`) — 검색 후보 · 자세 확인 필요
- 풀업 (Pull-up; `pull_up`) — 연결 lBDjFxJ (기존 검토)
- 랫 풀다운 (Lat Pulldown; `lat_pulldown`) — 연결 RVwzP10 · [시범 정보](https://oss.exercisedb.dev/api/v1/exercises/RVwzP10): 앉아 바를 가슴 앞쪽으로 당기는 동작 확인. 시범에서 무릎 패드가 보이지 않는 차이는 운동 화면에 표시. 이전 LEprlgG 및 qdRxqCj 후보는 동작 불일치, 0MlxeMn은 404. 공식 운동 지침 대조 대기.
- 밴드 랫 풀다운 (Band Lat Pulldown; `band_lat_pulldown`) — 연결 4LoWllp · 후보 [4LoWllp](https://oss.exercisedb.dev/api/v1/exercises/4LoWllp): 높은 곳에 고정한 밴드를 앉은 자세에서 아래로 당기는 장면과 API의 밴드 기구·광배근 정보를 확인함. 공식 운동 지침 대조 대기.
- 덤벨 풀오버 (Dumbbell Pullover; `db_pullover`) — 연결 9XjtHvS · 후보 [9XjtHvS](https://oss.exercisedb.dev/api/v1/exercises/9XjtHvS): 벤치에 누워 덤벨 하나를 양손으로 잡고 머리 뒤로 내렸다 가슴 위로 되돌리는 동작을 확인함. 앱은 광배근을 주동근으로, API는 가슴을 주동근·광배근을 보조근으로 분류하므로 자극 비중은 확정할 수 없음. 공식 운동 지침 대조 대기.
- 스트레이트 암 풀다운 (Straight-arm Pulldown; `straight_arm_pulldown`) — 연결 x69MAlq (기존 검토)
- 바벨 로우 (Barbell Row; `bb_row`) — 연결 eZyBC3j (기존 검토)
- 원암 덤벨 로우 (One-arm Dumbbell Row; `db_row`) — 연결 C0MA9bC · 후보 [C0MA9bC](https://oss.exercisedb.dev/api/v1/exercises/C0MA9bC): 벤치에 한 손과 같은 쪽 무릎을 지지하고 반대 손으로 덤벨을 당기는 GIF 확인. API는 선 자세를 설명하여 영상과 다름. 이전 후보 [v2DfH14](https://oss.exercisedb.dev/api/v1/exercises/v2DfH14)는 고정 기구를 잡고 몸을 당기는 영상이라 제외. 공식 운동 지침 대조 대기.
- 시티드 케이블 로우 (Seated Cable Row; `seated_cable_row`) — 연결 SJqRxOt (기존 검토)
- 밴드 로우 (Band Row; `band_row`) — 확인한 후보 불일치 · 재검색 필요 · 후보 [Nu7jqFE](https://oss.exercisedb.dev/api/v1/exercises/Nu7jqFE): 밴드를 쓰지만 GIF는 등받이와 발판이 있는 별도 장비를 사용해 앱 안내와 다름. 공식 운동 지침 대조 대기.
- 인버티드 로우 (Inverted Row; `inverted_row`) — 연결 bZGHsAZ (기존 검토)
- 덤벨 슈러그 (Dumbbell Shrug; `db_shrug`) — 연결 NJzBsGJ (기존 검토)
- 오버헤드 프레스 (Overhead Press; `ohp`) — 검색 후보 · 자세 확인 필요
- 덤벨 숄더프레스 (Dumbbell Shoulder Press; `db_shoulder_press`) — 연결 znQUdHY (기존 검토)
- 머신 숄더프레스 (Machine Shoulder Press; `machine_shoulder_press`) — 연결 vqsbmL0 (기존 검토)
- 파이크 푸시업 (Pike Push-up; `pike_push_up`) — 검색 후보 · 자세 확인 필요
- 덤벨 사이드 레터럴 레이즈 (Dumbbell Lateral Raise; `db_lateral_raise`) — 연결 DsgkuIt (기존 검토)
- 케이블 레터럴 레이즈 (Cable Lateral Raise; `cable_lateral_raise`) — 연결 wEulIzp · 후보 [wEulIzp](https://oss.exercisedb.dev/api/v1/exercises/wEulIzp): 낮은 케이블을 반대쪽 손으로 잡고 옆으로 들어 올리는 원암 시범을 확인함. 이전 후보 goJ6ezq는 양쪽 케이블 변형이었고 myJeTAe는 GIF가 404였음. 공식 운동 지침 대조 대기.
- 밴드 레터럴 레이즈 (Band Lateral Raise; `band_lateral_raise`) — 검색 후보 · 자세 확인 필요
- 페이스 풀 (Face Pull; `face_pull`) — 검색 후보 · 자세 확인 필요
- 벤트오버 리어 델트 플라이 (Bent-over Rear Delt Fly; `rear_delt_fly`) — 연결 EAs3xL9 (기존 검토)
- 리버스 펙덱 (Reverse Pec Deck; `reverse_pec_deck`) — 연결 myfUsKf (기존 검토)
- 밴드 풀 어파트 (Band Pull-apart; `band_pull_apart`) — 검색 서비스 오류 · 재검토 필요
- 덤벨 컬 (Dumbbell Curl; `db_curl`) — 연결 NbVPDMW (기존 검토)
- 인클라인 덤벨 컬 (Incline Dumbbell Curl; `incline_db_curl`) — 연결 ae9UoXQ (기존 검토)
- 해머 컬 (Hammer Curl; `hammer_curl`) — 연결 2NpxjC1 (기존 검토)
- 케이블 컬 (Cable Curl; `cable_curl`) — 연결 G08RZcQ (기존 검토)
- 밴드 컬 (Band Curl; `band_curl`) — 연결 3omWx6P · [시범 정보](https://oss.exercisedb.dev/api/v1/exercises/3omWx6P): 밴드를 밟고 팔꿈치를 굽히는 시범. 양팔을 번갈아 수행하는 차이는 운동 화면에 표시. 공식 운동 지침 대조 대기.
- 트라이셉스 푸시다운 (Triceps Pushdown; `triceps_pushdown`) — 연결 3ZflifB (기존 검토)
- 오버헤드 케이블 익스텐션 (Overhead Cable Extension; `overhead_cable_ext`) — 연결 2IxROQ1 (기존 검토)
- 덤벨 오버헤드 익스텐션 (Dumbbell Overhead Extension; `db_overhead_ext`) — 연결 JhYSVwT (기존 검토)
- 내로우 푸시업 (Close-grip Push-up; `close_grip_push_up`) — 연결 x6KpKpq (기존 검토)
- 벤치 딥스 (Bench Dip; `bench_dip`) — 연결 RrLske5 (기존 검토)
- 밴드 푸시다운 (Band Pushdown; `band_pushdown`) — 검색 서비스 오류 · 재검토 필요
- 바벨 백스쿼트 (Barbell Back Squat; `bb_squat`) — 연결 qXTaZnJ (기존 검토)
- 고블릿 스쿼트 (Goblet Squat; `goblet_squat`) — 연결 yn8yg1r (기존 검토)
- 레그 프레스 (Leg Press; `leg_press`) — 연결 10Z2DXU (기존 검토)
- 불가리안 스플릿 스쿼트 (Bulgarian Split Squat; `db_split_squat`) — 연결 qx4fgX7 (기존 검토)
- 덤벨 런지 (Dumbbell Lunge; `db_lunge`) — 연결 RRWFUcw (기존 검토)
- 맨몸 스쿼트 (Bodyweight Squat; `bw_squat`) — 확인한 후보 불일치 · 재검색 필요 · 후보 [6YUfHPL](https://oss.exercisedb.dev/api/v1/exercises/6YUfHPL): 맨몸 스쿼트로 검색된 GIF가 뒷발을 벤치에 올린 스플릿 스쿼트를 보여 주었습니다. 다른 후보 [MDFxU4b](https://oss.exercisedb.dev/api/v1/exercises/MDFxU4b)는 GIF가 404를 반환해 확인 불가. 공식 운동 지침 대조 대기.
- 박스 스쿼트 (얕은 깊이) (Box Squat (partial depth); `box_squat`) — 검색 서비스 오류 · 재검토 필요
- 월 싯 (Wall Sit; `wall_sit`) — 검색 후보 · 자세 확인 필요
- 레그 익스텐션 (Leg Extension; `leg_extension`) — 연결 my33uHU (기존 검토)
- 루마니안 데드리프트 (Romanian Deadlift; `rdl`) — 연결 wQ2c4XD (기존 검토)
- 덤벨 루마니안 데드리프트 (Dumbbell RDL; `db_rdl`) — 연결 rR0LJzx (기존 검토)
- 싱글 레그 루마니안 데드리프트 (Single-leg RDL; `single_leg_rdl`) — 확인한 후보 불일치 · 재검색 필요 · 후보 [gKozT8X](https://oss.exercisedb.dev/api/v1/exercises/gKozT8X): 싱글 레그 힙힌지지만 덤벨을 사용하므로 맨몸 운동인 앱 항목에 연결하지 않음. 공식 운동 지침 대조 대기.
- 시티드 레그 컬 (Seated Leg Curl; `seated_leg_curl`) — 연결 Zg3XY7P · [시범 정보](https://oss.exercisedb.dev/api/v1/exercises/Zg3XY7P): 앉아 허벅지 고정 패드와 발목 뒤 패드를 사용해 무릎을 굽히는 동작을 확인. 공식 운동 지침 대조 대기.
- 라잉 레그 컬 (Lying Leg Curl; `leg_curl`) — 연결 17lJ1kr (기존 검토)
- 밴드 굿모닝 (Band Good Morning; `band_good_morning`) — 검색 서비스 오류 · 재검토 필요
- 글루트 브릿지 (Glute Bridge; `glute_bridge`) — 연결 u0cNiij (기존 검토)
- 바벨 힙 쓰러스트 (Barbell Hip Thrust; `hip_thrust`) — 검색 서비스 오류 · 재검토 필요
- 힙 어덕션 머신 (Hip Adduction Machine; `hip_adduction`) — 연결 oHsrypV (기존 검토)
- 코펜하겐 플랭크 (Copenhagen Plank; `copenhagen_plank`) — 검색 서비스 오류 · 재검토 필요
- 카프 레이즈 (Calf Raise; `calf_raise`) — 연결 6HmFgmx (기존 검토) · 후보 [6HmFgmx](https://oss.exercisedb.dev/api/v1/exercises/6HmFgmx): 계단 위에 발 앞부분을 두고 뒤꿈치를 올렸다 내리는 동작을 확인했습니다. 영상은 손으로 지지하지 않으므로 균형이 필요하면 벽을 잡으세요. 공식 자료 일부 대조: [NHS](https://www.nhs.uk/live-well/exercise/strength-exercises/) — 바닥에서 뒤꿈치를 편안한 범위로 천천히 들어 올리는 일반 동작; 계단과 아래쪽 가동 범위는 해당 자료의 검토 범위 밖.
- 플랭크 (Plank; `plank`) — 검색 후보 · 자세 확인 필요
- 데드버그 (Dead Bug; `dead_bug`) — 확인한 후보 불일치 · 재검색 필요 · 후보 [iny3m5y](https://oss.exercisedb.dev/api/v1/exercises/iny3m5y): 팔을 위에 유지한 채 다리를 움직이는 변형으로 보여 반대쪽 팔과 다리를 함께 뻗는 앱 안내와 다름. 공식 운동 지침 대조 대기.
- 케이블 크런치 (Cable Crunch; `cable_crunch`) — 연결 WW95auq · 후보 [WW95auq](https://oss.exercisedb.dev/api/v1/exercises/WW95auq): 높은 케이블 로프를 머리 옆에 잡고 무릎을 꿇은 채 몸통을 말아 내리는 시범을 확인함. 이전 후보 CUmLRTA는 GIF가 404였음. 공식 운동 지침 대조 대기.
- 행잉 니 레이즈 (Hanging Knee Raise; `hanging_knee_raise`) — 확인한 후보 불일치 · 재검색 필요
- 파머스 워크 (Farmer's Carry; `farmer_carry`) — 연결 qPEzJjA · 후보 [qPEzJjA](https://oss.exercisedb.dev/api/v1/exercises/qPEzJjA): 덤벨을 양손에 들고 걷는 시범을 확인함. API는 대퇴사두근을 주동근으로, 앱은 전완과 승모근을 주동근으로 분류하므로 자극 비중은 확정할 수 없음. 공식 운동 지침 대조 대기.
- 인클라인 바벨 벤치프레스 (Incline Barbell Bench Press; `incline_bb_press`) — 연결 3TZduzM (기존 검토)
- 펙덱 플라이 (버터플라이) (Pec Deck Fly; `pec_deck`) — 연결 v3xmPAR · [시범 정보](https://oss.exercisedb.dev/api/v1/exercises/v3xmPAR): 앉은 자세에서 머신 손잡이를 가슴 앞에서 모으는 반복과 가슴 근육 표시를 확인. 공식 운동 지침 대조 대기.
- 로우 케이블 크로스오버 (Low Cable Crossover; `low_cable_fly`) — 연결 FVmZVhk · 후보 [FVmZVhk](https://oss.exercisedb.dev/api/v1/exercises/FVmZVhk): 낮은 양쪽 케이블 손잡이를 가슴 앞쪽으로 모으는 동작을 확인함. 공식 운동 지침 대조 대기.
- 인클라인 푸시업 (Incline Push-up; `incline_push_up`) — 연결 B1EVP9F (기존 검토)
- 디클라인 푸시업 (발 올리고) (Feet-elevated Push-up; `decline_push_up`) — 연결 i5cEhka (기존 검토)
- 친업 (Chin-up; `chin_up`) — 검색 후보 · 자세 확인 필요 · 후보 [dVeWXf2](https://oss.exercisedb.dev/api/v1/exercises/dVeWXf2): 손바닥이 몸을 향하는 친업으로 설명하지만 GIF 요청이 404를 반환해 실제 자세 확인 불가. 다른 후보 [IU4QNJ6](https://oss.exercisedb.dev/api/v1/exercises/IU4QNJ6)의 GIF도 404를 반환했고, [T2mxWqc](https://oss.exercisedb.dev/api/v1/exercises/T2mxWqc)와 [YAk5dIw](https://oss.exercisedb.dev/api/v1/exercises/YAk5dIw)는 영상에서 손바닥 방향 확인이 어려움. 공식 운동 지침 대조 대기.
- 클로즈 그립 랫 풀다운 (Close-grip Lat Pulldown; `close_grip_pulldown`) — 검색 서비스 오류 · 재검토 필요
- 원암 랫 풀다운 (Single-arm Lat Pulldown; `single_arm_pulldown`) — 확인한 후보 불일치 · 재검색 필요 · 후보 [U5INZY6](https://oss.exercisedb.dev/api/v1/exercises/U5INZY6): 서서 팔을 거의 편 채 당기는 영상으로 무릎 패드에 앉아 팔꿈치를 굽히는 앱 안내와 다름. 공식 운동 지침 대조 대기.
- 벤트오버 덤벨 로우 (Bent-over Dumbbell Row; `db_bent_row`) — 연결 BJ0Hz5L (기존 검토)
- T바 로우 (T-Bar Row; `t_bar_row`) — 검색 서비스 오류 · 재검토 필요
- 체스트 서포티드 덤벨 로우 (Chest-supported Dumbbell Row; `chest_supported_row`) — 연결 7vG5o25 (기존 검토) · 후보 [7vG5o25](https://oss.exercisedb.dev/api/v1/exercises/7vG5o25): 덤벨 두 개를 사용하고 가슴을 인클라인 벤치에 댄 채 팔꿈치를 몸통 쪽으로 당기는 장면을 확인했습니다. 공식 운동 지침 대조 대기.
- 원암 시티드 케이블 로우 (Single-arm Seated Cable Row; `single_arm_cable_row`) — 확인한 후보 불일치 · 재검색 필요 · 후보 [vpp9Ku2](https://oss.exercisedb.dev/api/v1/exercises/vpp9Ku2): 벤치에 앉아 발을 바닥에 두는 변형으로 발판을 사용하는 앱 안내와 다름. 공식 운동 지침 대조 대기.
- 머신 하이 로우 (Machine High Row; `machine_high_row`) — 연결 nZZZy9m (기존 검토)
- 바벨 데드리프트 (Barbell Deadlift; `deadlift`) — 연결 ila4NZS (기존 검토)
- 백 익스텐션 (Back Extension; `back_extension`) — 확인한 후보 불일치 · 재검색 필요
- 아놀드 프레스 (Arnold Press; `arnold_press`) — 연결 Xy4jlWA (기존 검토)
- 덤벨 프론트 레이즈 (Dumbbell Front Raise; `front_raise`) — 연결 SxHteRW (기존 검토) · 후보 [SxHteRW](https://oss.exercisedb.dev/api/v1/exercises/SxHteRW): 선 자세에서 덤벨을 앞쪽으로 드는 장면과 API의 양쪽을 번갈아 수행한다는 설명을 확인했습니다. 공식 운동 지침 대조 대기.
- 케이블 리어 델트 플라이 (Cable Rear Delt Fly; `cable_rear_delt_fly`) — 연결 P5p0j8B · 후보 [P5p0j8B](https://oss.exercisedb.dev/api/v1/exercises/P5p0j8B): 높은 케이블을 엇갈려 잡고 팔을 뒤·바깥으로 벌리는 시범을 확인함. API의 가슴 앞에서 모으라는 설명은 영상과 차이가 있음. 공식 운동 지침 대조 대기.
- 업라이트 로우 (Upright Row; `upright_row`) — 연결 UDlhcO8 (기존 검토)
- 밴드 외회전 (Band External Rotation; `band_external_rotation`) — 검색 후보 · 자세 확인 필요
- 바벨 컬 (Barbell Curl; `bb_curl`) — 연결 25GPyDY (기존 검토)
- 프리처 컬 (Preacher Curl; `preacher_curl`) — 연결 qOgPVf6 (기존 검토)
- 컨센트레이션 컬 (Concentration Curl; `concentration_curl`) — 연결 gvsWLQw · 후보 [gvsWLQw](https://oss.exercisedb.dev/api/v1/exercises/gvsWLQw): 벤치에 앉아 위팔을 같은 쪽 허벅지 안쪽에 지지하고 덤벨을 감아 올리는 동작과 API의 기구 및 주동근을 확인함. 공식 운동 지침 대조 대기.
- 로프 해머 컬 (Rope Hammer Curl; `rope_hammer_curl`) — 연결 HPlPoQA · 후보 [HPlPoQA](https://oss.exercisedb.dev/api/v1/exercises/HPlPoQA): 낮은 케이블 로프를 양손으로 잡고 팔꿈치를 몸 가까이에 둔 채 감아 올리는 시범을 확인함. 공식 운동 지침 대조 대기.
- 리버스 바벨 컬 (Reverse Barbell Curl; `reverse_curl`) — 연결 xNrS20v (기존 검토)
- 클로즈 그립 벤치프레스 (Close-grip Bench Press; `close_grip_bench`) — 연결 J6Dx1Mu (기존 검토)
- 라잉 트라이셉스 익스텐션 (스컬 크러셔) (Skull Crusher; `skull_crusher`) — 연결 h8LFzo9 (기존 검토)
- 평행봉 딥스 (Parallel Bar Dip; `parallel_dip`) — 연결 X6C6i5Y · [시범 정보](https://oss.exercisedb.dev/api/v1/exercises/X6C6i5Y): 영상의 평행봉 맨몸 딥스와 가슴·삼두 강조를 확인. API의 글 설명은 벤치 딥스를 설명하므로 영상과 불일치. 어깨가 편안한 깊이를 안내. 공식 운동 지침 대조 대기.
- 덤벨 킥백 (Dumbbell Kickback; `db_kickback`) — 연결 UmpPAAe · 후보 [UmpPAAe](https://oss.exercisedb.dev/api/v1/exercises/UmpPAAe): 덤벨만 사용해 서서 상체를 숙이고 팔꿈치를 펴는 시범 확인. 이전 후보 W6PxUkg는 벤치가 필요한 변형으로 제외. 공식 운동 지침 대조 대기.
- 로프 푸시다운 (Rope Pushdown; `rope_pushdown`) — 연결 dU605di · 후보 [dU605di](https://oss.exercisedb.dev/api/v1/exercises/dU605di): 높은 케이블의 로프를 잡고 팔꿈치를 펴는 장면을 확인함. 측면 영상이라 로프 양끝이 벌어지는 정도는 분명하지 않음. 공식 운동 지침 대조 대기.
- 프론트 스쿼트 (Front Squat; `front_squat`) — 확인한 후보 불일치 · 재검색 필요 · 후보 [qi996YS](https://oss.exercisedb.dev/api/v1/exercises/qi996YS): API 이름은 클린 그립이지만 확인한 GIF에는 팔을 교차해 바를 받치는 모습이 나타나 기존 안내와 달랐습니다. 다른 후보 [IeTIEqg](https://oss.exercisedb.dev/api/v1/exercises/IeTIEqg)는 팔꿈치가 낮아 보였고, [zG0zs85](https://oss.exercisedb.dev/api/v1/exercises/zG0zs85)도 팔을 교차한 변형을 보여 연결하지 않았습니다. 공식 운동 지침 대조 대기.
- 핵 스쿼트 (머신) (Hack Squat; `hack_squat`) — 연결 Qa55kX1 (기존 검토)
- 덤벨 스텝업 (Dumbbell Step-up; `step_up`) — 연결 aXtJhlg (기존 검토)
- 덤벨 리버스 런지 (Dumbbell Reverse Lunge; `reverse_lunge`) — 연결 SSsBDwB (기존 검토)
- 바벨 굿모닝 (Barbell Good Morning; `bb_good_morning`) — 연결 XlZ4lAC (기존 검토)
- 노르딕 햄스트링 컬 (Nordic Hamstring Curl; `nordic_curl`) — 검색 서비스 오류 · 재검토 필요
- 케틀벨 스윙 (Kettlebell Swing; `kb_swing`) — 연결 UHJlbu3 (기존 검토)
- 스모 데드리프트 (Sumo Deadlift; `sumo_deadlift`) — 연결 KgI0tqW (기존 검토)
- 싱글 레그 글루트 브릿지 (Single-leg Glute Bridge; `single_leg_bridge`) — 확인한 후보 불일치 · 재검색 필요 · 후보 [rmEukuS](https://oss.exercisedb.dev/api/v1/exercises/rmEukuS): 들어 올린 다리를 곧게 뻗는 변형으로 무릎을 가슴 쪽으로 당기는 앱 안내와 다름. 공식 운동 지침 대조 대기.
- 케이블 킥백 (Cable Glute Kickback; `cable_kickback`) — 연결 Kpajagk · 후보 [Kpajagk](https://oss.exercisedb.dev/api/v1/exercises/Kpajagk): 낮은 케이블을 발목에 연결하고 선 자세에서 다리를 뒤로 뻗는 시범을 확인함. API 설명에는 누워 엉덩이를 드는 동작이 섞여 영상과 다름. 이전 후보 HEJ6DIX는 삼두 킥백이어서 제외함. 공식 운동 지침 대조 대기.
- 케이블 풀 스루 (Cable Pull-through; `cable_pull_through`) — 연결 OM46QHm (기존 검토)
- 힙 어브덕션 머신 (Hip Abduction Machine; `hip_abduction`) — 연결 CHpahtl (기존 검토)
- 밴드 몬스터 워크 (Band Monster Walk; `band_monster_walk`) — 확인한 후보 불일치 · 재검색 필요
- 케이블 힙 어덕션 (Cable Hip Adduction; `cable_adduction`) — 연결 hBGWILP (기존 검토)
- 시티드 카프 레이즈 (Seated Calf Raise; `seated_calf_raise`) — 연결 bOOdeyc (기존 검토)
- 스탠딩 카프 레이즈 (머신) (Standing Calf Raise Machine; `machine_calf_raise`) — 연결 ykUOVze (기존 검토)
- 덤벨 카프 레이즈 (Dumbbell Calf Raise; `db_calf_raise`) — 연결 dPmaUaU (기존 검토)
- 바벨 슈러그 (Barbell Shrug; `bb_shrug`) — 연결 dG7tG5y (기존 검토)
- 바벨 롤아웃 (Barbell Ab Rollout; `ab_rollout`) — 연결 7M66AVi (기존 검토)
- 크런치 (Crunch; `crunch`) — 검색 후보 · 자세 확인 필요 · 후보 [TFqbd8t](https://oss.exercisedb.dev/api/v1/exercises/TFqbd8t): API는 발을 바닥에 둔 크런치를 설명하지만 GIF에서는 발이 바닥에 놓였는지 확인하기 어려워 기존 안내와 같은지 확신할 수 없어 연결하지 않음. 공식 운동 지침 대조 대기.
- 리버스 크런치 (Reverse Crunch; `reverse_crunch`) — 연결 nCU1Ekp (기존 검토)
- 러시안 트위스트 (Russian Twist; `russian_twist`) — 연결 XVDdcoj (기존 검토)
- 사이드 플랭크 (Side Plank; `side_plank`) — 확인한 후보 불일치 · 재검색 필요 · 후보 [RKjH6Lt](https://oss.exercisedb.dev/api/v1/exercises/RKjH6Lt): 엉덩이를 올렸다 내리는 변형으로 자세 유지 중심인 앱 안내와 다름. 공식 운동 지침 대조 대기.
- 팔로프 프레스 (Pallof Press; `pallof_press`) — 검색 후보 · 자세 확인 필요
- 라잉 레그 레이즈 (Lying Leg Raise; `lying_leg_raise`) — 연결 WhuFnR7 (기존 검토)
- 케이블 우드찹 (Cable Wood Chop; `wood_chop`) — 연결 fhZQPlV · 후보 [fhZQPlV](https://oss.exercisedb.dev/api/v1/exercises/fhZQPlV): 높은 케이블을 양손으로 잡고 몸통을 돌려 반대쪽 무릎 방향으로 대각선으로 당기는 동작을 확인함. 공식 운동 지침 대조 대기.
- 덤벨 리스트 컬 (Dumbbell Wrist Curl; `wrist_curl`) — 연결 D1xYJAU · 후보 [D1xYJAU](https://oss.exercisedb.dev/api/v1/exercises/D1xYJAU): 벤치 앞에서 무릎을 꿇고 손바닥을 위로 향해 덤벨을 잡아 손목을 움직이는 시범을 확인함. API의 앉은 자세 설명은 영상과 다름. 이전 후보 7AnZtSv의 GIF는 404로 확인 불가. 공식 운동 지침 대조 대기.
- 리버스 리스트 컬 (Reverse Wrist Curl; `reverse_wrist_curl`) — 연결 3tAXPQ6 · 후보 [3tAXPQ6](https://oss.exercisedb.dev/api/v1/exercises/3tAXPQ6): 벤치 앞에 무릎을 꿇고 손등이 위를 향하도록 덤벨을 잡아 팔뚝을 벤치에 지지하고 손목을 움직이는 GIF 확인. API의 앉은 자세 설명과 영상은 서로 다름. 공식 운동 지침 대조 대기.

## 추가 기구 운동

- 스미스 머신 스쿼트 (`smith_squat`) — 연결 jFtipLl · 시범 동작 확인, 공식 운동 지침 대조 대기.
- 스미스 머신 벤치프레스 (`smith_bench_press`) — 연결 trqKQv2 · 시범 동작 확인, 공식 운동 지침 대조 대기.
- 시티드 로우 머신 (`machine_seated_row`) — 연결 7I6LNUG · 시범 동작 확인, 공식 운동 지침 대조 대기.
- 레터럴 레이즈 머신 (`machine_lateral_raise`) — 연결 dRTfGZT · 시범 동작 확인, 공식 운동 지침 대조 대기.
- 인클라인 체스트 프레스 머신 (`machine_incline_press`) — 후보 o17Jfkt는 실제 영상이 당기는 운동이라 미연결.
- 어시스트 풀업 (`assisted_pull_up`) — 연결 kiJ4Z2K · [시범 정보](https://oss.exercisedb.dev/api/v1/exercises/kiJ4Z2K): 보조 패드에 무릎을 대고 손잡이를 잡아 당기는 운동과 등 근육 표시를 확인. 이전 후보 5ipN0iE는 GIF 404. 공식 운동 지침 대조 대기.
- 프리처 컬 머신 (`machine_preacher_curl`) — 연결 b6hQYMb · 시범 동작 확인, 공식 운동 지침 대조 대기.
- 크런치 머신 (`machine_crunch`) — 연결 Wgaz7pm · 시범 동작 확인, 공식 운동 지침 대조 대기.
- 어시스트 딥스 (`assisted_dip`) — 연결 J60bN17 · 시범 동작 확인, 공식 운동 지침 대조 대기.

2026-12-11 추가 검토: 평행봉 딥스의 대체 자료로 [wger Goulart 영상](https://wger.de/api/v2/video/240/)을 사용한다. 영상은 CC BY-SA 4.0이며 무음·크기 축소 후 반복 재생한다. 실제 사람이 수행하는 시범이며 근육 강조 애니메이션은 아니다. 외부 API 오류로 나머지 운동의 일치 여부는 확인하지 못했다.
