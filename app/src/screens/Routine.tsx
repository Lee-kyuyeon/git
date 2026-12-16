import { ALL_MUSCLES, EXERCISE_BY_ID, estimateSeconds } from '@core';
import { PlanManager } from '../components/PlanManager.tsx';
import { useStore } from '../store.tsx';
import { useGuide } from '../components/Guide.tsx';
import { GOAL_KO, MUSCLE_KO } from '../labels.ts';
import { dayPrimaryMuscles, displayRoutineName, locationDay, startSession, thisWeekVolume, underCovered } from '../logic.ts';

export function Routine({ openWorkout, editProfile, onBack }: { openWorkout: () => void; editProfile: () => void; onBack: () => void }) {
  const { data, update } = useStore();
  const guide = useGuide();
  const program = data.program!;
  const profile = data.profile!;
  const week = thisWeekVolume(data);
  const lacking = underCovered(program);

  return (
    <div className="screen">
      <div className="stack">
        <div className="row between">
          <div className="row"><button className="icon-btn" aria-label="뒤로" onClick={onBack}>‹</button><div className="title">전체 루틴</div></div>
          <button className="btn sm" disabled={!!data.active} onClick={editProfile}>다시 짜기</button>
        </div>
        <PlanManager />
        <h2>선택한 플랜 · {data.plans?.find((plan) => plan.id === data.selectedPlanId)?.name ?? '기존 플랜'}</h2>
        <div className="small muted">
          {GOAL_KO[data.plans?.find((plan) => plan.id === data.selectedPlanId)?.goal ?? profile.goal].label} · {data.plans?.find((plan) => plan.id === data.selectedPlanId)?.kind === 'custom' ? `${program.days.length}개 순환 운동일` : `주 ${program.days.length}회`} · {data.plans?.find((plan) => plan.id === data.selectedPlanId)?.minutesPerSession ?? profile.minutesPerSession}분
        </div>
        {lacking.length > 0 && (
          <div className="card small">현재 시간·기구·불편 부위 조건에서 {lacking.map((m) => MUSCLE_KO[m]).join(', ')} 운동량이 목표보다 적어요. 가능한 기구와 운동 시간을 확인해 주세요.</div>
        )}

        {program.days.map((_, i) => { const adapted = locationDay(data, i); const d = adapted.day; return (
          <div key={i} className="card">
            <div className="row between">
              <div>
                <b>{displayRoutineName(d.name, data.plans?.find((plan) => plan.id === data.selectedPlanId)?.kind === 'custom')}</b>
                <div className="tiny muted num">약 {Math.round(d.exercises.reduce((a, e) => a + estimateSeconds(e), 0) / 60)}분 · {dayPrimaryMuscles(d).map((m) => MUSCLE_KO[m]).join(' · ') || '운동 없음'}</div>
              </div>
              <button className="btn sm primary" disabled={!!data.active || !d.exercises.length} onClick={() => {
                update((x) => ({ ...x, active: startSession(x, i) }));
                openWorkout();
              }}>미리보기</button>
            </div>
            {!d.exercises.length && <p className="small muted" role="status">현재 조건에서 추천할 운동이 없어요. 기구와 불편 부위를 확인하고 휴식을 고려하세요.</p>}
            {(adapted.replaced > 0 || adapted.omitted > 0) && <p className="small muted" role="status">현재 장소에 맞춰 {adapted.replaced}개 대체 · {adapted.omitted}개 제외했어요. 저장된 플랜은 유지돼요.</p>}
            <div style={{ marginTop: 6 }}>
              {d.exercises.map((e) => {
                const ex = EXERCISE_BY_ID.get(e.exerciseId)!;
                return (
                  <button key={e.exerciseId} className="list-row" style={{ padding: '8px 0' }} onClick={() => guide.openExercise(e.exerciseId)}>
                    <span className="grow">{ex.nameKo} <span className="muted small">ⓘ</span> {e.caution && <span className="tag warn">가볍게</span>}</span>
                    <span className="small muted num">{e.sets}세트 · {e.repMin}-{e.repMax}회</span>
                  </button>
                );
              })}
            </div>
          </div>
        ); })}

        <div className="card">
          <div className="row between" style={{ marginBottom: 10 }}>
            <b>이번 주 부위별 운동량</b>
            <span className="tiny muted">세트 / 목표</span>
          </div>
          <div className="stack" style={{ gap: 8 }}>
            {ALL_MUSCLES.filter((m) => program.weeklyTargets[m] > 0).map((m) => {
              const t = program.weeklyTargets[m];
              const v = week[m];
              const pct = Math.min(100, (v / t) * 100);
              return (
                <div key={m}>
                  <div className="row between small"><span>{MUSCLE_KO[m]}</span><span className="muted num">{v} / {t}</span></div>
                  <div className={`bar ${pct >= 100 ? 'good' : ''}`}><div style={{ width: `${pct}%` }} /></div>
                </div>
              );
            })}
          </div>
          <p className="tiny muted" style={{ marginTop: 10 }}>보조 부위 0.5세트는 앱의 편의상 계산이며 실제 근육 활성도나 부하를 측정한 값이 아니에요. 운동 강도와 컨디션도 함께 살펴보세요.</p>
        </div>
      </div>
      {guide.layer}
    </div>
  );
}
