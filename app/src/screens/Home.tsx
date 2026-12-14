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
import { dayPrimaryMuscles, displayRoutineName, locationDay, nextDayIndex, recovery, startSession } from '../logic.ts';
import { CLASS_INFO, dayRegionGain, playerProgress, questsForWeek } from '../game.ts';
import { Locations } from '../components/Locations.tsx';

export function Home({ openWorkout, openRoutine, openHistory, openCoach, openFood, openWellness, openCardio }: { openWorkout: () => void; openRoutine: () => void; openHistory: () => void; openCoach: () => void; openFood: () => void; openWellness: () => void; openCardio: () => void }) {
  const { data, update } = useStore();
  const [pickDay, setPickDay] = useState(false);
  const [allQuests, setAllQuests] = useState(false);
  const guide = useGuide();
  const program = data.program!;
  const profile = data.profile!;
  const currentLocation = data.locations?.find((item) => item.id === data.activeLocationId);
  const selectedPlan = data.plans?.find((plan) => plan.id === data.selectedPlanId);
  const dayIdx = nextDayIndex(data);
  const adapted = locationDay(data, dayIdx);
  const day = adapted.day;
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
    if (idx !== null && !locationDay(data, idx).day.exercises.length) return;
    update((d) => ({ ...d, active: startSession(d, idx) }));
    setPickDay(false);
    openWorkout();
  };

  return (
    <div className="screen">
      <div className="stack">
        <header className="home-editorial-header">
          <div className="home-editorial-top"><span className="home-wordmark">오운<span aria-hidden="true">.</span></span><time>{new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' }).format(new Date())}</time></div>
          <div className="home-editorial-intro"><div><h1>오늘의 운동을<br /><span>함께 준비해요.</span></h1><p>나의 일정과 운동 기록을 바탕으로<br />오늘의 움직임을 살펴봐요.</p></div><OwunMascot size={72} /></div>
        </header>
        <details className="home-location">
          <summary><span>오늘 운동 장소 <b>{currentLocation?.name ?? '장소 선택'}</b></span><span>변경 ›</span></summary>
          <Locations />
        </details>
        {/* 오늘의 미션 */}
        {data.active ? (
          <button className="card gold tap" onClick={openWorkout}>
            <span className="tag">진행 중</span>
            <div className="h2" style={{ marginTop: 6 }}>{displayRoutineName(data.active.dayName, data.plans?.find((plan) => plan.id === data.active?.planId)?.kind === 'custom')}</div>
            <div className="small">이어서 하기 →</div>
          </button>
        ) : (
          <div className="card today-workout">
            <div className="row between">
              <h2 className="home-section-title">오늘의 운동</h2>
              <span className="routine-count num">약 {minutes}분 · {day.exercises.length}종목</span>
            </div>
            <div className="h2 routine-name">{displayRoutineName(day.name, selectedPlan?.kind === 'custom')}</div>
            <p className="small muted">나의 설정과 운동 기록을 바탕으로 준비했어요.</p>
            {(adapted.replaced > 0 || adapted.omitted > 0) && <p className="small muted" role="status">{currentLocation?.name ?? '현재 장소'}의 기구에 맞춰 {adapted.replaced > 0 ? `${adapted.replaced}개 운동을 대체했어요.` : ''} {adapted.omitted > 0 ? `대체 운동을 찾지 못한 ${adapted.omitted}개는 제외했어요.` : ''} 저장된 플랜은 그대로 유지돼요.</p>}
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
            <p className="split-explanation small muted">{program.split === 'fullBody' ? '전신 구성은 운동할 때마다 주요 부위를 고르게 다루기 위한 방식이에요.' : program.split === 'upperLower' ? '상체와 하체를 나누어 운동하는 구성입니다.' : '운동일마다 다른 부위를 중심으로 구성했어요.'} 어떤 방식이든 주간 운동량과 꾸준함이 중요해요.</p>
            <button className="split-link" onClick={openRoutine}>운동 구성과 분할 방식 살펴보기 →</button>
            <details className="home-more-workouts"><summary>다른 운동 방법 보기</summary><div className="row wrap">
              <button className="btn sm grow" onClick={() => setPickDay(true)}>다른 운동</button>
              <button className="btn sm grow" onClick={() => start(null)}>자유 운동</button>
              <button className="btn sm grow" onClick={openRoutine}>전체 루틴</button>
            </div></details>
          </div>
        )}

        <section className="home-day" aria-label="나의 하루">
          <div className="home-day-heading"><h2>나의 하루</h2><span>{new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' }).format(new Date())}</span></div>
          <button className="home-day-row home-meal-row" onClick={openFood}><span><b>식사</b><small>{meals.length ? `${meals.length}개 기록 · 영양 정보는 추정치예요` : '오늘 먹은 음식을 기록해요'}</small></span><strong>{meals.length ? `${mealTotal('kcal').toLocaleString()} kcal` : '기록하기'} <span aria-hidden="true">›</span></strong></button>
          {meals.length > 0 && <div className="macro-row" aria-label="기록된 영양소 합계"><span>탄수화물 <b>{mealTotal('carbs')}g</b></span><span>단백질 <b>{mealTotal('protein')}g</b></span><span>지방 <b>{mealTotal('fat')}g</b></span></div>}
          <button className="home-day-row" onClick={openCardio}><span><b>유산소</b><small>{todayCardio.length ? `오늘 ${todayCardio.length}회 · ${todayCardio.reduce((sum, item) => sum + item.minutes, 0)}분` : '필요한 날에 내 속도로 움직여요'}</small></span><span aria-hidden="true">›</span></button>
          <button className="home-day-row" onClick={openWellness}><span><b>컨디션</b><small>{health.todayDiary ? `${health.todayDiary.sleepHours !== undefined ? `수면 ${health.todayDiary.sleepHours}시간` : '수면 시간 미입력'}${health.todayDiary.tags.length ? ` · ${health.todayDiary.tags.join(' · ')}` : ''}` : '오늘의 컨디션을 기록해요'}</small></span><span aria-hidden="true">›</span></button>
          <button className="home-day-row" onClick={openHistory}><span><b>운동 기록</b><small>오늘 {todaySessions.length}회 · 운동 소모 추정 {workoutCalories.kcal === null ? '—' : `${workoutCalories.kcal} kcal`}{workoutCalories.incomplete ? ' · 일부 계산 불가' : ''}</small></span><span aria-hidden="true">›</span></button>
        </section>
        <div className="quick-actions">
          <button onClick={openCoach}><span><b>오운 코치</b><small>운동과 식사에 대해 물어보세요</small></span><span aria-hidden="true">›</span></button>
        </div>

        <details className="home-achievements"><summary>나의 성취와 주간 목표</summary>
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

        </details>
        {needBackup && (
          <div className="card flat small">
            💾 마지막 백업 후 7일이 지났어요. '나' 탭에서 백업 파일을 저장해 두세요.
          </div>
        )}
      </div>

      <Sheet open={pickDay} onClose={() => setPickDay(false)} title="어떤 운동을 할까요?">
        <div className="stack">
          {program.days.map((_, i) => { const d = locationDay(data, i).day; return (
            <button key={i} className="option" disabled={!d.exercises.length} onClick={() => start(i)}>
              <span className="grow">
                <b>{d.name}</b>
                <div className="small muted">{d.exercises.map((e) => EXERCISE_BY_ID.get(e.exerciseId)!.nameKo).join(' · ')}</div>
              </span>
            </button>
          ); })}
        </div>
      </Sheet>
      {guide.layer}
    </div>
  );
}
