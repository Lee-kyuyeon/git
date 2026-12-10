# 운동 데이터셋 조사 및 검수 현황

조사일: 2026-12-08 (UTC). 저장소 기본 브랜치 HEAD에 고정한 스냅샷이다. 표본 접근 성공은 전체 미디어의 존재, 정확성 또는 재배포 권한을 뜻하지 않는다.

| 원천 및 조사 커밋 | 실제 구조와 범위 | 권리와 적용 판단 | 접근 표본 |
| --- | --- | --- | --- |
| [hasaneyldrm/exercises-dataset](https://github.com/hasaneyldrm/exercises-dataset/tree/7455efae41b330c265e7cd4b78dfa848e7ce5ebd) | `data/exercises.json` 1,324개, `images/`, `videos/` GIF. 한국어 설명 포함. | [LICENSE](https://github.com/hasaneyldrm/exercises-dataset/blob/7455efae41b330c265e7cd4b78dfa848e7ce5ebd/LICENSE), [NOTICE](https://github.com/hasaneyldrm/exercises-dataset/blob/7455efae41b330c265e7cd4b78dfa848e7ce5ebd/NOTICE.md): 코드·데이터 MIT, 미디어는 Gym visual 소유이며 자체 라이선스가 필요할 수 있음. 별도 권리 미확보로 미디어 제외. | GIF 하나 HTTP 200, `image/gif` |
| [RepDB/exercise-dataset](https://github.com/RepDB/exercise-dataset/tree/240f80216db18050f19d9cd8402ca126476d2b96) | `exercises.json` 708개, `images/flat` WebP, `premium-samples` 애니메이션 | [데이터 라이선스](https://github.com/RepDB/exercise-dataset/blob/240f80216db18050f19d9cd8402ca126476d2b96/LICENSE-DATA.md): 정지 이미지는 출처 표시 조건의 앱 내 사용 허용, 데이터셋 재배포 금지. 샘플 애니메이션은 평가 전용. 이미지 대조 검수 전이므로 가져오지 않음. MIT인 `LICENSE-CODE`를 미디어에 적용하면 안 됨. | 정지 WebP 하나 HTTP 200, `image/webp` |
| [harshvishu/free-exercise-db-with-videos](https://github.com/harshvishu/free-exercise-db-with-videos/tree/8df685fb8ed07dc2e35f6f81da9dcdc7219109c6) | `data/exercises.json` 317개, 영상은 외부 URL, `scripts/` 내려받기 도구 | [README의 License / Credits](https://github.com/harshvishu/free-exercise-db-with-videos/blob/8df685fb8ed07dc2e35f6f81da9dcdc7219109c6/README.md): MIT는 코드와 메타데이터에 명시. 영상은 유지관리자의 권리로 재배포된다고만 적혀 있어 제3자의 재사용 허가를 확인하지 못함. 영상 제외. | 첫 MP4 URL HEAD HTTP 401. 전체 URL이 막혔다는 의미는 아님. |
| [yuhonas/free-exercise-db](https://github.com/yuhonas/free-exercise-db/tree/1932bd844ae839ec2d9bcdc95be43f49636ee0d4) | `dist/exercises.json` 880개, `exercises/<id>/0.jpg`, `1.jpg` 정지 이미지. 영상 아님. | [Unlicense](https://github.com/yuhonas/free-exercise-db/blob/1932bd844ae839ec2d9bcdc95be43f49636ee0d4/LICENSE.md)를 표기하나, README는 기존 외부 데이터에서 재구성했다고 밝힘. 개별 이미지 권리 연쇄 및 운동 일치 확인 전 가져오지 않음. | 정지 JPEG 하나 HTTP 200, `image/jpeg` |

## 앱에 적용한 검수 상태

기존 124종의 한국어·영어 이름, 기구, 주동근·보조근과 기존 설명은 `core/src/exercises*.ts`, `core/src/exerciseGuide.ts`에 있다. [운동별 현황](exercise-review-status.json)은 기존 데이터를 중복 수입하지 않고 각 항목의 확인 상태를 기록한다. 현재 네 저장소의 자료는 배포용으로 가져오지 않았다.

ACE [맨몸 스쿼트](https://www.acefitness.org/resources/everyone/exercise-library/135/bodyweight-squat/) 원문의 준비·내려가기·올라가기·호흡을 기존 안내와 대조했고 수행 순서와 호흡을 보완했다. 해당 한 종목의 일부만 확인한 것이며 근육·시범 영상이나 나머지 운동을 검증했다는 뜻은 아니다. ACE [전체 자료실](https://www.acefitness.org/resources/everyone/exercise-library/)과 [Precor 공식 근력기구 자료실](https://www.precor.com/en-US/movements/strength)은 연결을 확인했다. 모델별 기구 조절 지침은 별도 검수가 필요하다. NSCA의 유료 자료는 구매·접근하지 않았다.

## 추가 반영 기준

1. 개별 레코드의 기구, 자세, 운동 방향과 실제 미디어의 시작·끝·전체 반복을 확인하고 정확히 같은 변형인지 기록한다. 이름만 일치하는 자동 매핑은 후보에 불과하다.
2. 원저작권자의 제3자 배포·변환 허가, 필수 출처 표시와 라이선스 원문을 확보한다. 별도 허가가 필요한 자료와 평가용 애니메이션은 제외한다.
3. ACE 또는 해당 운동의 제조사 공식 자료를 종목별로 확인하고 URL, 확인한 항목과 날짜를 기록한다. 특정 제조사 조절값을 다른 기구에 일반화하지 않는다.
4. 한국어 번역과 근육·호흡·실수·주의사항을 원문과 대조한다. 정보가 없으면 비워 두고 검증 대기로 표시한다.
5. 권리와 동작 검수가 끝난 영상만 로컬에 저장하고 무음 반복 재생과 크기·코덱·오프라인 동작을 시험한다. 업스트림 데이터셋 전체를 무심코 복제하지 않는다.

이 문서는 의료·운동 전문가의 전체 운동 검토를 대체하지 않는다.

2026-12-08에 [ACE 시티드 체스트프레스](https://www.acefitness.org/resources/everyone/exercise-library/188/seated-chest-press/)와 [ACE 시티드 숄더프레스](https://www.acefitness.org/resources/everyone/exercise-library/186/seated-shoulder-press/)의 일반적인 준비 자세·동작 순서를 기존 안내와 대조했다. 손잡이 높이, 등·발·손목 위치, 팔꿈치 방향, 통제된 복귀를 보완했다. ACE 자료에 따른 일반 안내이며 사용자의 KAESUN TALON 실제 모델의 조절 범위, 기구 구조 또는 전문가의 검증을 확인한 것은 아니다. 모델별 설치 안내와 시범 미디어의 추가 확인이 필요하다.

추가로 [ACE 시티드 랫풀다운](https://www.acefitness.org/resources/everyone/exercise-library/158/seated-lat-pulldown/)과 [ACE 케이블 트라이셉스 푸시다운](https://www.acefitness.org/resources/everyone/exercise-library/185/triceps-pushdowns/)의 일반적인 준비 자세·수행 순서와 기존 안내를 대조했다. 허벅지 패드와 당기는 위치, 바가 목 뒤로 가지 않는 점, 손목·팔꿈치 정렬 및 천천히 돌아오는 동작을 반영했다. 실제 기구의 모델별 조절 방법과 시범 자료의 검증은 별도로 남아 있다.
