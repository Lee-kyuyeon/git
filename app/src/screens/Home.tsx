import { todayWorkoutCalories } from '../nutrition.ts';
import { healthInsights } from '../healthInsights.ts';
import { trainingSchedule } from '../schedule.ts';
import { OwunMascot } from '../components/OwunMascot.tsx';
import { useState } from 'react';
import { EXERCISE_BY_ID, REGIONS, estimateSeconds, rankOf, startOfWeek, weekCleared, type Region } from '@core';
import { useStore } from '../store.tsx';
import { Sheet } from '../components/ui.tsx';
import { useGuide } from '../components/Guide.tsx';
import { MUSCLE_KO } from '../labels.ts';
import { dayPrimaryMuscles, nextDayIndex, recovery, startSession } from '../logic.ts';
import { CLASS_INFO, dayRegionGain, playerProgress, questsForWeek } from '../game.ts';
import { Locations } from '../components/Locations.tsx';

export function Home({ openWorkout, openRoutine, openCoach, openFood, openWellness, openCardio }: { openWorkout: () => void; openRoutine: () => void; openCoach: () => void; openFood: () => void; openWellness: () => void; openCardio: () => void }) {
  const { data, update } = useStore();
  const [pickDay, setPickDay] = useState(false);
  const [allQuests, setAllQuests] = useState(false);
  const guide = useGuide();
  const program = data.program!;
  const profile = data.profile!;
  const currentLocation = data.locations?.find((item) => item.id === data.activeLocationId);
  const dayIdx = nextDayIndex(data);
  const day = program.days[dayIdx]!;
  const player = playerProgress(data);
  const rank = rankOf(player.level);
  const quests = questsForWeek(data);
  const cleared = weekCleared(quests);
  const daysLeft = 7 - Math.floor((Date.now() - startOfWeek(new Date()).getTime()) / 864e5);
  const rec = recovery(data);
  const tired = dayPrimaryMuscles(day).filter((m) => rec[m] < 60 && m !== 'forearms');
  const gain = dayRegionGain(day.exercises);
  const minutes = Math.round(day.exercises.reduce((a, e) => a + estimateSeconds(e), 0) / 60);
  const needBackup = data.sessions.length > 0 && (!data.settings.lastBackupAt || Date.now() - data.settings.lastBackupAt > 7 * 864e5);
  const today = new Date().toDateString();
  const meals = (data.meals ?? []).filter((m) => new Date(m.at).toDateString() === today);
  const todaySessions = data.sessions.filter((s) => s.endedAt && new Date(s.startedAt).toDateString() === today);
  const todayCardio = (data.cardioSessions ?? []).filter((s) => new Date(s.at).toDateString() === today);
  const workoutCalories = todayWorkoutCalories(data.sessions, profile.bodyWeightKg);
  const health = healthInsights(data);
  const schedule = trainingSchedule(profile.availableDays);
  const concern = !!health.todayDiary && ((health.todayDiary.sleepHours !== undefined && health.todayDiary.sleepHours < 5) || health.todayDiary.tags.some(tag => ['피로', '수면 부족', '근육통'].includes(tag)));
  const mealTotal = (key: 'kcal' | 'protein' | 'carbs' | 'fat') => Math.round(meals.reduce((sum, meal) => sum + meal[key], 0));

  const start = (idx: number | null) => {
    if (idx !== null && !program.days[idx]?.exercises.length) return;
    update((d) => ({ ...d, active: startSession(d, idx) }));
    setPickDay(false);
    openWorkout();
  };

  return (
    <div className="screen">
      <div className="stack">
        <header className="home-header">
          <div><span className="home-brand">OWUN</span><h1>오늘도 나답게<span> ✦</span></h1><p>작은 기록이 쌓여 나를 바꿔요</p></div>
          <div className="home-header-side"><OwunMascot size={58} /><button className="home-header-action" onClick={openWellness} aria-label="하루 일기 열기">✎</button></div>
        </header>
        <details className="home-location">
          <summary><span>오늘 운동 장소 <b>{currentLocation?.name ?? '장소 선택'}</b></span><span>변경 ›</span></summary>
          <Locations />
        </details>
        {/* 오늘의 미션 */}
        {data.active ? (
          <button className="card gold tap" onClick={openWorkout}>
            <span className="tag">진행 중</span>
            <div className="h2" style={{ marginTop: 6 }}>{data.active.dayName}</div>
            <div className="small">이어서 하기 →</div>
          </button>
        ) : (
          <div className="card today-workout">
            <div className="row between">
              <div><span className="home-section-kicker">TODAY'S ROUTINE</span><h2 className="home-section-title">오늘의 운동</h2></div>
              <span className="routine-count num">약 {minutes}분 · {day.exercises.length}종목</span>
            </div>
            <div className="h2 routine-name">{day.name}</div>
            <p className="small muted">나의 설정과 운동 기록을 바탕으로 준비했어요.</p>
            <div className="row wrap" style={{ gap: 6, marginTop: 6 }}>
              {(Object.keys(gain) as Region[]).filter((r) => (gain[r] ?? 0) >= 1).map((r) => (
                <span key={r} className="tag accent">{REGIONS[r].name}</span>
              ))}
            </div>
            {concern && <p className="home-recovery-note">오늘 기록한 컨디션을 살펴 가벼운 운동이나 휴식도 고려해 주세요.</p>}
            {!concern && schedule.scheduledToday === false && <p className="home-recovery-note">오늘은 선택한 운동 요일이 아니에요. 원할 때 운동할 수 있어요.</p>}
            {tired.length > 0 && (
              <p className="small" style={{ marginTop: 8, color: 'var(--warn)', fontWeight: 700 }}>
                {tired.map((m) => `${MUSCLE_KO[m]} 회복 참고 ${rec[m]}%`).join(', ')} · 최근 기록과 시간으로 계산한 추정치이며 실제 회복을 측정하지 않아요. 오늘의 통증과 컨디션을 우선해 주세요.
              </p>
            )}
            {!day.exercises.length && <p className="home-recovery-note" role="status">현재 기구와 불편 부위 조건에서 추천할 운동이 없어요. 휴식을 고려하고 설정을 확인해 주세요. 통증이 지속되거나 심해지면 전문가와 상담하세요.</p>}
            <button className="btn primary block" style={{ marginTop: 12 }} disabled={!day.exercises.length} onClick={() => start(dayIdx)}>{health.todaySessions ? '다음 운동 미리보기' : '오늘 운동 확인하기'}</button>
            <div className="home-exercise-list" style={{ marginTop: 8 }}>
              {day.exercises.slice(0, 3).map((e) => (
                <button key={e.exerciseId} className="list-row" style={{ padding: '8px 0' }} onClick={() => guide.openExercise(e.exerciseId)}>
                  <span className="exercise-order">{day.exercises.indexOf(e) + 1}</span><span className="grow small">{EXERCISE_BY_ID.get(e.exerciseId)!.nameKo} {e.caution && <span className="tag warn">가볍게</span>}</span>
                  <span className="tiny muted num">{e.sets}세트 · {e.repMin}-{e.repMax}회</span>
                  <span className="muted small">ⓘ</span>
                </button>
              ))}
              {day.exercises.length > 3 && (
                <div className="small muted" style={{ padding: '8px 0 0' }}>외 {day.exercises.length - 3}종목 · 미리보기에서 모두 확인하고 바꿀 수 있어요</div>
              )}
            </div>
            <details className="home-more-workouts"><summary>다른 운동 방법 보기</summary><div className="row wrap">
              <button className="btn sm grow" onClick={() => setPickDay(true)}>다른 운동</button>
              <button className="btn sm grow" onClick={() => start(null)}>자유 운동</button>
              <button className="btn sm grow" onClick={openRoutine}>전체 루틴</button>
            </div></details>
          </div>
        )}

        <section className="card daily-plan" aria-label="오운의 오늘 계획"><div className="row between"><div><span className="home-section-kicker">TODAY WITH OWUN</span><h2 className="home-section-title">오운의 오늘 계획</h2></div></div>
          <div className="daily-plan-item"><b>유산소</b><span>{todayCardio.length ? `오늘 ${todayCardio.length}회 · ${todayCardio.reduce((sum, item) => sum + item.minutes, 0)}분 기록했어요.` : '필요한 날에 내 속도로 움직여요.'}</span><button onClick={openCardio}>{todayCardio.length ? '기록 보기' : '계획·기록'} ›</button></div>
          <div className="daily-plan-item"><b>식사</b><span>{health.todayFood ? `오늘 음식 ${health.todayFood}개 기록 · 빠진 식사가 있는지 확인해요.` : '아직 기록이 없어요. 먹은 음식을 간편하게 적어봐요.'}</span><button onClick={openFood}>기록하기 ›</button></div>
          <div className="daily-plan-item"><b>회복</b><span>{health.todayDiary ? `${health.todayDiary.sleepHours !== undefined ? `기록한 수면 ${health.todayDiary.sleepHours}시간` : '수면 시간 미입력'}${health.todayDiary.tags.length ? ` · ${health.todayDiary.tags.join(' · ')}` : ''}` : '오늘 컨디션 기록이 없어요.'}</span><button onClick={openWellness}>확인하기 ›</button></div>
          <p className="tiny muted">현재 저장된 기록 기준의 안내예요. 기록이 없으면 추정하지 않아요.</p></section>

        <div className="day-overview">
          <div className="day-overview-top"><div><span className="day-eyebrow">MY DAILY LOG</span><h2>나의 하루</h2></div><span className="day-date">{new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' }).format(new Date())}</span></div>
          <div className="day-nutrition"><span>오늘 기록한 식단</span><strong>{meals.length ? mealTotal('kcal').toLocaleString() : '—'} <small>kcal</small></strong><span>{meals.length ? `${meals.length}개의 음식 기록 · 영양 정보는 추정치예요` : '식사를 기록하면 이곳에서 볼 수 있어요'}</span></div>
          {meals.length > 0 && <div className="macro-row" aria-label="기록된 영양소 합계"><span>탄수화물 <b>{mealTotal('carbs')}g</b></span><span>단백질 <b>{mealTotal('protein')}g</b></span><span>지방 <b>{mealTotal('fat')}g</b></span></div>}
          <p className="small day-exercise-calories">운동 소모 · 추정 <b>{workoutCalories.kcal === null ? '—' : `${workoutCalories.kcal} kcal`}</b>{workoutCalories.incomplete && <span> · 일부 계산 불가</span>}</p>
          <div className="overview-grid">
            <button onClick={openFood}><span>식단 기록</span><b>{meals.length}개</b><em>사진 · 음식</em></button>
            <button onClick={data.active ? openWorkout : openRoutine}><span>운동 기록</span><b>{todaySessions.length}회</b><em>{data.active ? '운동 중' : '나의 루틴'}</em></button>
            <button onClick={openWellness}><span>나의 컨디션</span><b>하루 일기</b><em>기록하기</em></button>
          </div>
        </div>
        <div className="quick-actions">
          <button onClick={openCoach}><span className="quick-icon lilac">✦</span><span><b>AI 코치</b><small>오늘의 궁금한 점</small></span><span aria-hidden="true">›</span></button>
        </div>

        {/* 플레이어 카드 */}
        <div className="card hero">
          <div className="row between">
            <div className="row">
              <span style={{ fontSize: 40 }}>{CLASS_INFO[profile.goal].emoji}</span>
              <div>
                <div className="h2">{CLASS_INFO[profile.goal].name}</div>
                <div className="small muted">{rank.name} · 최고 연속 {player.bestStreak}주</div>
              </div>
            </div>
            <span className={`lv rank-${rank.color}`}>Lv.{player.level}</span>
          </div>
          <div className="xp-bar" style={{ marginTop: 12 }}><div style={{ width: `${(player.into / player.need) * 100}%` }} /></div>
          <div className="tiny muted num" style={{ marginTop: 4 }}>{player.into} / {player.need} XP</div>
        </div>

        {/* 주간 퀘스트 */}
        <div className="card">
          <div className="row between">
            <b>📜 이번 주 퀘스트 <span className="muted num">{quests.filter((q) => q.done).length}/{quests.length}</span></b>
            <span className={`tag ${cleared ? 'good' : ''}`}>{cleared ? '클리어!' : `${daysLeft}일 남음`}</span>
          </div>
          <div style={{ marginTop: 6 }}>
            {/* 기본은 남은 퀘스트 중 진행률 높은 3개만 (홈을 짧게) */}
            {(allQuests ? quests : quests.filter((q) => !q.done).sort((a, b) => b.progress / b.target - a.progress / a.target).slice(0, 3)).map((q) => (
              <div key={q.id} className={`quest ${q.done ? 'done' : ''}`}>
                <span className="box">{q.done ? '✓' : ''}</span>
                <div className="grow">
                  <div className="row between">
                    <span className="small bold q-title">{q.title}</span>
                    <span className="tiny muted num">{Math.min(q.progress, q.target)}/{q.target}</span>
                  </div>
                  {!q.done && <div className="xp-bar accent" style={{ height: 8, marginTop: 4 }}><div style={{ width: `${Math.min(100, (q.progress / q.target) * 100)}%` }} /></div>}
                </div>
                <span className="tag gold">+{q.xp}</span>
              </div>
            ))}
          </div>
          <button className="btn ghost sm block" style={{ marginTop: 4 }} onClick={() => setAllQuests((v) => !v)}>
            {allQuests ? '접기 ▲' : `전체 퀘스트 보기 (${quests.length}) ▼`}
          </button>
          {allQuests && <p className="tiny muted">출석 + 부위 퀘스트 4개를 깨면 주간 클리어 (+200XP)</p>}
        </div>

        {needBackup && (
          <div className="card flat small">
            💾 마지막 백업 후 7일이 지났어요. '나' 탭에서 백업 파일을 저장해 두세요.
          </div>
        )}
      </div>

      <Sheet open={pickDay} onClose={() => setPickDay(false)} title="어떤 운동을 할까요?">
        <div className="stack">
          {program.days.map((d, i) => (
            <button key={i} className="option" disabled={!d.exercises.length} onClick={() => start(i)}>
              <span className="grow">
                <b>{d.name}</b>
                <div className="small muted">{d.exercises.map((e) => EXERCISE_BY_ID.get(e.exerciseId)!.nameKo).join(' · ')}</div>
              </span>
            </button>
          ))}
        </div>
      </Sheet>
      {guide.layer}
    </div>
  );
}
