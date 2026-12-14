import { recoveryConcern as needsRecovery } from '../readiness.ts';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  EXERCISE_BY_ID, GUIDES, NON_REP_EXERCISES, adjustSession, alternativesFor, estimateSeconds, incrementFor, isAvailable, isBodyweightExercise, sameMovementPattern, setXp, warmupSets, weightUnitLabel,
  type Exercise, type Joint, type Muscle,
} from '@core';
import { useStore, type LoggedSet, type Session, type SessionExercise } from '../store.tsx';
import { NumInput, Sheet, Stepper } from '../components/ui.tsx';
import { ExerciseCoach } from '../components/ExerciseCoach.tsx';
import { ExerciseDbInline } from '../components/ExerciseDbInline.tsx';
import { ExerciseThumbnail } from '../components/ExerciseThumbnail.tsx';
import { OwunMascot } from '../components/OwunMascot.tsx';
import { PaceCoach } from '../components/PaceCoach.tsx';
import { useLocalWorkoutCoach } from '../components/useLocalWorkoutCoach.ts';
import { localModelSession } from '../data/localModelSession.ts';
import { latestRecordedSets } from '../data/workoutHistory.ts';
import { pointersAfterExerciseSplit, undoRecordedSet } from '../data/workoutSet.ts';
import { sessionXp } from '../game.ts';
import { JOINT_KO, MUSCLE_KO, RPE_OPTIONS } from '../labels.ts';
import { buildExercise, completedSessions, fmtKg, freePlan, lastTwo, profileForSession, sessionHasJointConflict } from '../logic.ts';
import { beep, speak, unlockAudio, useNow, useWakeLock } from '../hooks.ts';

const InlineGuide = lazy(() => import('../components/ExerciseSheets.tsx').then((m) => ({ default: m.InlineGuide })));
const ExerciseDetail = lazy(() => import('../components/ExerciseSheets.tsx').then((m) => ({ default: m.ExerciseDetail })));
const ExercisePicker = lazy(() => import('../components/ExerciseSheets.tsx').then((m) => ({ default: m.ExercisePicker })));

function ProgressionCheck({ onApply }: { onApply: (increment: number) => void }) {
  const [stable, setStable] = useState(false);
  const [range, setRange] = useState(false);
  const [noPain, setNoPain] = useState(false);
  const [step, setStep] = useState('');
  const increment = Number(step);
  return <div className="suggestion small"><b>증량 검토</b><p>지난 기록에서 반복 목표를 채웠어요. 기본값은 기존 무게 유지입니다.</p>
    <label><input type="checkbox" checked={stable} onChange={e => setStable(e.target.checked)} /> 자세가 안정적이었어요</label>
    <label><input type="checkbox" checked={range} onChange={e => setRange(e.target.checked)} /> 편안한 가동범위를 유지했어요</label>
    <label><input type="checkbox" checked={noPain} onChange={e => setNoPain(e.target.checked)} /> 통증 없이 수행했어요</label>
    <label>기구에서 실제 가능한 증량 (kg) <input type="number" min="0.1" max="20" step="any" inputMode="decimal" value={step} onChange={e => setStep(e.target.value)} /></label>
    <p>실제 최소 단위를 확인하고 무리가 있다면 무게를 유지하세요.</p>
    <button className="btn sm" disabled={!stable || !range || !noPain || !Number.isFinite(increment) || increment <= 0 || increment > 20} onClick={() => onApply(increment)}>확인하고 증량 적용</button>
  </div>;
}


/*
 * 운동 화면 3단계 (역설계 앱 참고)
 * 1) 미리보기: 오늘 할 종목·예상 시간·추천 무게를 보고 바꾸기/빼기 후 시작 (플랜핏)
 * 2) 한 종목씩 보기(기본): 지금 할 세트만 크게, +/− 로 무게·횟수, 세트 완료 → 휴식 중 난이도 기록 (플랜핏·짐워크)
 * 3) 전체 목록 보기: 표 형태로 빠르게 기록 (플릭)
 */
export function Workout({ onMinimize, onFinished }: { onMinimize: () => void; onFinished: (id: string) => void }) {
  const { data, update } = useStore();
  const s = data.active!;
  const safetyProfile = profileForSession(data.profile, s);
  const now = useNow(1000);
  // 초 단위로 표시하는 타이머만 운동 화면을 다시 그립니다.
  const done = useMemo(() => completedSessions(data), [data.sessions]);
  const exIds = s.exercises.map((e) => e.exerciseId).join(',');
  const prevByEx = useMemo(() => new Map(exIds.split(',').map((id) => [id, lastTwo(done, id)[0]])), [done, exIds]);
  const [rpeFor, setRpeFor] = useState<{ ei: number; si: number } | null>(null);
  const [swapFor, setSwapFor] = useState<{ ei: number; id: string } | null>(null);
  const [noteFor, setNoteFor] = useState<string | null>(null);
  const [noteText, setNoteText] = useState('');
  const noteOriginal = useRef('');
  const [noteError, setNoteError] = useState(false);
  const openNote = (id: string) => { noteOriginal.current = data.notes[id] ?? ''; setNoteText(noteOriginal.current); setNoteError(false); setNoteFor(id); };
  const [infoFor, setInfoFor] = useState<{ ei: number; id: string } | null>(null);
  const [picker, setPicker] = useState(false);
  const [adjustedOnce, setAdjustedOnce] = useState(false);
  const [recoveryApplied, setRecoveryApplied] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [discomfortFor, setDiscomfortFor] = useState<number | null>(null);
  const [focusPanel, setFocusPanel] = useState<'menu' | 'adjust' | 'sets' | null>(null);
  const [howOpen, setHowOpen] = useState<Set<number>>(() => new Set());
  const [pop, setPop] = useState<{ k: number; text: string } | null>(null);
  const view = data.settings.workoutView ?? 'focus';
  const activeIndex = Math.min(Math.max(0, s.focusIndex ?? Math.max(0, s.exercises.findIndex((e) => e.sets.some((set) => !set.done)))), Math.max(0, s.exercises.length - 1));
  const activeExercise = s.exercises[activeIndex];
  const recentRpe = [...(activeExercise?.sets ?? [])].reverse().find((set) => set.done && !set.isWarmup && set.rpe != null)?.rpe
    ?? [...(prevByEx.get(activeExercise?.exerciseId ?? '') ?? [])].reverse().find((set) => set.rpe != null)?.rpe;
  const localCoach = useLocalWorkoutCoach(s.begun !== false && view === 'focus' && data.settings.localWorkoutCoachDisabled === false, activeExercise?.exerciseId ?? '', recentRpe);
  const xpNow = sessionXp(s).total;
  const alerted = useRef<number | undefined>(undefined);
  useWakeLock(s.begun !== false);

  const patch = (fn: (s: Session) => Session) => update((d) => (d.active ? { ...d, active: fn(d.active) } : d));
  const patchSet = (ei: number, si: number, p: Partial<LoggedSet>) => patch((x) => ({
    ...x, exercises: x.exercises.map((e, i) => i !== ei ? e : { ...e, sets: e.sets.map((st, j) => j !== si ? st : { ...st, ...p }) }),
  }));
  /** 본세트 값을 바꾸면, 아직 안 한 뒤 세트 중 같은 값이던 세트에도 반영 (한 번 입력으로 끝) */
  const editValue = (ei: number, si: number, field: 'weightKg' | 'reps', value: number) => patch((x) => ({
    ...x, exercises: x.exercises.map((e, i) => {
      if (i !== ei) return e;
      const src = e.sets[si]!;
      const old = src[field];
      return {
        ...e, sets: e.sets.map((st, j) => {
          if (j === si) return { ...st, [field]: value };
          if (j > si && !src.isWarmup && !st.isWarmup && !st.done && st[field] === old) return { ...st, [field]: value };
          return st;
        }),
      };
    }),
  }));
  // Starting or switching view resets the screen; set transitions must not interrupt scrolling.
  useEffect(() => { window.scrollTo(0, 0); }, [s.begun, data.settings.workoutView]);

  const toggleHow = (ei: number) => setHowOpen((o) => { const n = new Set(o); if (n.has(ei)) n.delete(ei); else n.add(ei); return n; });

  // 휴식 종료 알림 (종료 시각 기준이라 화면을 껐다 켜도 정확)
  const restLeft = s.restEndsAt ? Math.ceil((s.restEndsAt - now) / 1000) : 0;
  const resting = !!s.restEndsAt && restLeft > 0;
  useEffect(() => {
    if (!s.restEndsAt || restLeft > 0 || alerted.current === s.restEndsAt) return;
    alerted.current = s.restEndsAt;
    if (data.settings.sound) beep(3);
    if (data.settings.voice) speak('휴식 끝. 다음 세트 시작하세요');
    patch((x) => ({ ...x, restEndsAt: undefined }));
  }, [restLeft, s.restEndsAt]);

  const complete = (ei: number, si: number, rpe?: number) => {
    unlockAudio();
    const e = s.exercises[ei]!;
    // Old active sessions may predate the time/distance recording safeguard.
    if (NON_REP_EXERCISES.has(e.exerciseId) && !e.sets[si]?.done) return;
    const st = e.sets[si]!;
    if (st.done && rpe === undefined) {
      patch((x) => undoRecordedSet(x, ei, si));
      return;
    }
    const finalRpe = rpe ?? st.rpe;
    const ex = EXERCISE_BY_ID.get(e.exerciseId);
    if (ex && !st.isWarmup && !st.done) {
      const gained = setXp({ exercise: ex, rpe: finalRpe });
      const total = Object.values(gained).reduce((a, b) => a + (b ?? 0), 0);
      const k = Date.now();
      setPop({ k, text: `+${total} XP · ${ex.primary.map((m) => MUSCLE_KO[m]).join('·')}` });
      window.setTimeout(() => setPop((p) => (p?.k === k ? null : p)), 900);
    }
    if (st.done) { patchSet(ei, si, { rpe: finalRpe }); return; } // 이미 한 세트의 난이도만 바꿈
    const lastOfEx = e.sets.every((x, j) => j === si || x.done);
    const isLastEx = ei === s.exercises.length - 1;
    const rest = st.isWarmup ? 60 : e.plan.restSec;
    patch((x) => ({
      ...x,
      exercises: x.exercises.map((y, i) => i !== ei ? y : { ...y, sets: y.sets.map((z, j) => j !== si ? z : { ...z, done: true, rpe: finalRpe }) }),
      lastDone: { ei, si },
      // 이 종목의 마지막 세트면 다음 종목으로 넘어감 (휴식은 그대로 진행)
      focusIndex: lastOfEx && !isLastEx ? ei + 1 : x.focusIndex,
      restEndsAt: lastOfEx && isLastEx ? undefined : Date.now() + rest * 1000,
      restTotal: rest,
    }));
  };

  // 목록 보기: ✓ 길게 누르면 난이도 선택
  const press = useRef<{ t?: number; longAt: number }>({ longAt: 0 });
  const onDown = (ei: number, si: number) => {
    press.current.t = window.setTimeout(() => { press.current.longAt = Date.now(); setRpeFor({ ei, si }); navigator.vibrate?.(15); }, 450);
  };
  const onCancel = () => window.clearTimeout(press.current.t);
  const onClick = (ei: number, si: number) => {
    window.clearTimeout(press.current.t);
    if (Date.now() - press.current.longAt < 1000) return;
    complete(ei, si);
  };

  const elapsed = Math.floor((now - s.startedAt) / 1000);
  const totalWork = s.exercises.reduce((a, e) => a + e.sets.filter((x) => !x.isWarmup).length, 0);
  const doneWork = s.exercises.reduce((a, e) => a + e.sets.filter((x) => !x.isWarmup && x.done).length, 0);

  const finish = () => {
    const id = s.id;
    update((d) => d.active ? {
      ...d,
      active: undefined,
      sessions: [...d.sessions, {
        ...d.active, endedAt: Date.now(), restEndsAt: undefined,
        exercises: d.active.exercises.filter((e) => e.sets.some((x) => x.done)),
      }],
    } : d);
    onFinished(id);
  };
  const cancel = () => { update((d) => ({ ...d, active: undefined })); onMinimize(); };

  const swapExercise = (ei: number, newId: string) => patch((x) => {
    const currentProfile = profileForSession(data.profile, x);
    const candidate = EXERCISE_BY_ID.get(newId);
    if (!candidate || !currentProfile || !isAvailable(candidate, currentProfile) || candidate.stressedJoints.some((joint) => currentProfile.injuries.includes(joint))) return x;
    if (!x.exercises[ei]?.sets.some((st) => !st.done && !st.isWarmup)) return x;
    return {
    ...x, ...pointersAfterExerciseSplit(x, ei),
    exercises: x.exercises.flatMap((y, i) => {
      if (i !== ei) return [y];
      const doneSets = y.sets.filter((st) => st.done);
      const remaining = Math.max(1, y.sets.filter((st) => !st.done && !st.isWarmup).length);
      const next = buildExercise({ ...freePlan(newId, data.profile), sets: remaining, repMin: y.plan.repMin, repMax: y.plan.repMax, restSec: y.plan.restSec }, done, data.profile);
      // 이미 끝낸 세트는 원래 종목에 남기고, 남은 세트만 새 종목으로 (기록 손실 방지)
      return doneSets.length ? [{ ...y, sets: doneSets }, next] : [next];
    }),
  }; });
  const addSet = (ei: number) => patch((x) => ({
    ...x, exercises: x.exercises.map((y, i) => {
      if (i !== ei) return y;
      const lastSet = y.sets[y.sets.length - 1];
      return { ...y, sets: [...y.sets, { weightKg: lastSet?.weightKg ?? 0, reps: lastSet?.reps ?? y.plan.repMin, done: false }] };
    }),
  }));

  const applySuggestion = (ei: number, increment: number) => patch((x) => ({
    ...x, exercises: x.exercises.map((e, i) => {
      if (i !== ei || !e.suggestion || e.sets.some((st) => st.done)) return e;
      const ex = EXERCISE_BY_ID.get(e.exerciseId)!;
      const currentProfile = profileForSession(data.profile, x);
      if (!currentProfile || ex.stressedJoints.some(joint => currentProfile.injuries.includes(joint))) return e;
      const previous = e.sets.find((st) => !st.isWarmup)?.weightKg ?? 0;
      if (!Number.isFinite(increment) || increment <= 0 || increment > 20 || previous <= 0) return e;
      const next = { ...e.suggestion, weightKg: Math.round((previous + increment) * 1000) / 1000, reason: '자세와 통증, 기구의 증량 단위를 확인해 직접 적용한 목표예요.' };
      const warm = ex.mechanic === 'compound' && next.weightKg >= 40
        ? warmupSets(next.weightKg, incrementFor(ex)).map((w) => ({ ...w, done: false })) : [];
      return { ...e, sets: [...warm, ...e.sets.filter((st) => !st.isWarmup).map((st) => ({ ...st, weightKg: next.weightKg, reps: next.targetReps }))], reason: next.reason, suggestion: undefined };
    }),
  }));
  const markDiscomfort = (ei: number) => {
    patch((x) => ({ ...x, restEndsAt: undefined,
      discomfortEvents: x.exercises[ei] && !x.exercises[ei].discomfort
        ? [...(x.discomfortEvents ?? []), { exerciseId: x.exercises[ei].exerciseId, at: Date.now() }]
        : x.discomfortEvents,
      exercises: x.exercises.map((e, i) => i === ei ? { ...e, discomfort: true } : e) }));
    setDiscomfortFor(ei);
  };
  const skipExercise = (ei: number) => {
    patch((x) => ({ ...x, focusIndex: Math.min(ei + 1, x.exercises.length - 1), exercises: x.exercises.map((e, i) => i === ei ? { ...e, skipped: true, sets: e.sets.filter((st) => st.done) } : e) }));
    setDiscomfortFor(null);
  };

  const sheets = (
    <>
      <Sheet open={discomfortFor !== null} onClose={() => setDiscomfortFor(null)} title="불편하거나 아픈가요?">
        <div className="stack">
          <p>이 동작을 멈추세요. 통증이 심하거나 지속되면 의료 전문가와 상담하세요.</p>
          <p className="small">불편한 부위 (선택) · 부위를 모르면 운동을 건너뛰거나 마치고 상태를 확인해 주세요.</p>
          <div className="row wrap">{(Object.keys(JOINT_KO) as Joint[]).map((joint) => {
            const id = discomfortFor === null ? undefined : s.exercises[discomfortFor]?.exerciseId;
            const event = [...(s.discomfortEvents ?? [])].reverse().find((item) => item.exerciseId === id);
            return <button key={joint} className={`chip ${event?.joints?.includes(joint) ? 'on' : ''}`} aria-pressed={!!event?.joints?.includes(joint)} onClick={() => patch((x) => { const events = [...(x.discomfortEvents ?? [])]; const index = events.map((item) => item.exerciseId).lastIndexOf(id ?? ''); if (index < 0) return x; const joints = events[index]!.joints ?? []; events[index] = { ...events[index]!, joints: joints.includes(joint) ? joints.filter((j) => j !== joint) : [...joints, joint] }; return { ...x, discomfortEvents: events }; })}>{JOINT_KO[joint]}</button>;
          })}</div>
          <button className="btn primary block" disabled={discomfortFor === null || ![...(s.discomfortEvents ?? [])].reverse().find((event) => event.exerciseId === s.exercises[discomfortFor]?.exerciseId)?.joints?.length} onClick={() => { if (discomfortFor !== null) { const ei = discomfortFor; setDiscomfortFor(null); setInfoFor({ ei, id: s.exercises[ei]!.exerciseId }); } }}>대체 운동 보기</button>
          <button className="btn block" onClick={() => { if (discomfortFor !== null) skipExercise(discomfortFor); }}>이 종목 건너뛰기</button>
          <button className="btn block" onClick={() => { setDiscomfortFor(null); setConfirmEnd(true); }}>운동 마치기</button>
          <button className="btn ghost block" onClick={() => { if (discomfortFor !== null) patch((x) => {
            const id = x.exercises[discomfortFor]?.exerciseId;
            const events = [...(x.discomfortEvents ?? [])];
            const index = events.map((event) => event.exerciseId).lastIndexOf(id ?? '');
            if (index >= 0) events.splice(index, 1);
            return { ...x, discomfortEvents: events, exercises: x.exercises.map((e, i) => i === discomfortFor ? { ...e, discomfort: false } : e) };
          }); setDiscomfortFor(null); }}>잘못 눌렀어요</button>
        </div>
      </Sheet>
      <Sheet open={!!rpeFor} onClose={() => setRpeFor(null)} title="이번 세트 어땠어요?">
        <div className="stack">
          {RPE_OPTIONS.map((o) => (
            <button key={o.rpe} className="option" onClick={() => { if (rpeFor) complete(rpeFor.ei, rpeFor.si, o.rpe); setRpeFor(null); }}>
              <span className="grow"><b>{o.label}</b><div className="small muted">{o.hint}</div></span>
            </button>
          ))}
          <p className="small muted">기록한 난이도로 다음 무게를 정해요.</p>
        </div>
      </Sheet>
      <Sheet open={!!swapFor} onClose={() => setSwapFor(null)} title="운동 대체">
        <div className="stack">
          <p className="small muted">보유 기구와 주요 근육, 앱에 지정된 일부 동작 분류를 고려한 후보예요. 동작과 부담은 다를 수 있으니 직접 확인해 주세요. 완료한 세트는 원래 종목에 남아요.</p>
          <p className="small muted">오늘 선택한 불편 부위도 고려해요. 분류에 빠진 부위가 있을 수 있어요. 통증이 생기면 멈추세요.</p>
          {swapFor && safetyProfile && alternativesFor(swapFor.id, safetyProfile).filter((alt) => !alt.catalogOnly && isAvailable(alt, safetyProfile) && !alt.stressedJoints.some((joint) => safetyProfile.injuries.includes(joint))).slice(0, 8).map((alt) => <button key={alt.id} className="workout-menu-row" onClick={() => { swapExercise(swapFor.ei, alt.id); setSwapFor(null); }}><span>{alt.nameKo}{!sameMovementPattern(swapFor.id, alt.id) && <small> · 동작 유사성 확인 필요</small>}</span><span>바꾸기 ›</span></button>)}
          {swapFor && (!safetyProfile || !alternativesFor(swapFor.id, safetyProfile).some((alt) => !alt.catalogOnly && isAvailable(alt, safetyProfile) && !alt.stressedJoints.some((joint) => safetyProfile.injuries.includes(joint)))) && <p>조건에 맞는 대체 운동이 없어요. 휴식을 고려해 주세요.</p>}
        </div>
      </Sheet>
      <Sheet open={!!noteFor} onClose={() => setNoteFor(null)} title="기록 · 메모">
        <div className="stack">
          <div><b>최근 운동 기록</b>{noteFor && latestRecordedSets(done, noteFor).length > 0 ? <p className="small muted">{latestRecordedSets(done, noteFor).map((set) => `${set.weightKg ? `${fmtKg(set.weightKg)}kg` : '맨몸 또는 무게 미입력'} × ${set.reps}회`).join(' · ')}</p> : <p className="small muted">아직 기록이 없어요.</p>}</div>
          <label htmlFor="exercise-note"><b>운동 메모</b></label>
          <textarea id="exercise-note" rows={4} value={noteText} onChange={(ev) => setNoteText(ev.target.value)} placeholder="예: 팔꿈치 45도, 의자 높이 4번" />
          <p className="small muted">다음에 이 종목을 할 때 맨 위에 보여요.</p>
          {noteError && <div role="alert"><p>다른 화면에서 이 메모를 수정했어요. 작성 중인 내용을 복사한 뒤 최신 메모를 불러와 확인하세요.</p><button className="btn sm" onClick={() => { const latest = data.notes[noteFor!] ?? ''; noteOriginal.current = latest; setNoteText(latest); setNoteError(false); }}>최신 메모 불러오기</button></div>}
          <button className="btn primary block" onClick={() => {
            const id = noteFor!;
            if ((data.notes[id] ?? '') !== noteOriginal.current && (data.notes[id] ?? '') !== noteText.trim()) { setNoteError(true); return; }
            update((d) => ({ ...d, notes: { ...d.notes, [id]: noteText.trim() } }));
            setNoteFor(null);
          }}>저장</button>
        </div>
      </Sheet>
      {pop && <div key={pop.k} className="xp-pop">{pop.text}</div>}
      <Suspense fallback={null}>
        <ExerciseDetail id={infoFor?.id ?? null} safetyProfile={safetyProfile} onClose={() => setInfoFor(null)}
          onSwap={(newId) => { swapExercise(infoFor!.ei, newId); setInfoFor(null); }} />
        <ExercisePicker open={picker} profile={safetyProfile} onClose={() => setPicker(false)} onPick={(id) => {
          patch((x) => ({ ...x, exercises: [...x.exercises, buildExercise(freePlan(id, data.profile), done, data.profile)] }));
          setPicker(false);
        }} />
      </Suspense>
      <Sheet open={confirmEnd} onClose={() => setConfirmEnd(false)} title={doneWork < totalWork ? `${totalWork - doneWork}세트가 남았어요` : '운동을 마칠까요?'}>
        <div className="stack">
          <button className="btn primary block" disabled={doneWork === 0} onClick={finish}>운동 완료</button>
          <button className="btn block" onClick={() => setConfirmEnd(false)}>계속하기</button>
          <button className="btn ghost block" onClick={cancel}>기록하지 않고 종료</button>
        </div>
      </Sheet>
    </>
  );

  // ── 1) 미리보기 ─────────────────────────────────────────
  if (s.begun === false) {
    const minutes = Math.round(s.exercises.reduce((a, e) => a + estimateSeconds(e.plan), 0) / 60);
    const muscles = [...new Set(s.exercises.flatMap((e) => EXERCISE_BY_ID.get(e.exerciseId)?.primary ?? []))] as Muscle[];
    const lastFinished = Math.max(0, ...done.map((session) => session.endedAt ?? 0));
    const recoveryConcern = needsRecovery(s);
    const adjusted = adjustSession(s.exercises.map((e) => e.plan), {
      minutes: s.availableMinutes, tired: recoveryConcern && !recoveryApplied,
      painfulJoints: s.readiness === 'uncomfortable' ? s.readinessJoints : [],
      returnAfterBreak: !recoveryApplied && lastFinished > 0 && Date.now() - lastFinished > 28 * 864e5,
    });

    return (
      <div className="screen no-tab workout-preview">
        <div className="row between">
          <button className="icon-btn" aria-label="닫기" onClick={cancel}>✕</button>
          <span className="tag accent">미리보기</span>
        </div>
        <div className="preview-intro"><div className="preview-heading"><span>나를 위한 오늘의 루틴</span><div className="title">{s.dayName}</div></div><OwunMascot size={76} mood="plan" /></div>
        {s.locationName && <div className="small muted">📍 {s.locationName}</div>}
        {s.variant && <p className="small muted">이번 구성 · {s.variant}안</p>}
        {s.warmup && <div className="card small"><b>준비운동</b><p>가벼운 걷기 등으로 몸을 데우고 첫 동작은 가벼운 무게로 연습하세요.</p></div>}
        <div className="small muted num">약 {minutes}분 · {s.exercises.length}종목 · {totalWork}세트</div>
        <div className="row wrap" style={{ gap: 6, marginTop: 8 }}>
          {muscles.map((m) => <span key={m} className="tag">{MUSCLE_KO[m]}</span>)}
        </div>
        <section className="preview-readiness" aria-label="오늘의 컨디션">
          <div className="preview-readiness-content"><div className="readiness-heading"><div><b>오늘 몸 상태는 어떤가요?</b><p className="small muted">선택 사항이에요. 필요한 만큼 조정할 수 있어요.</p></div><OwunMascot size={44} mood={recoveryConcern ? 'rest' : 'plan'} /></div>
          <div className="row wrap" style={{ marginTop: 8 }}>{([['good', '괜찮아요'], ['tired', '피곤해요'], ['uncomfortable', '불편한 곳이 있어요']] as const).map(([value, label]) => <button key={value} className={`chip ${s.readiness === value ? 'on' : ''}`} aria-pressed={s.readiness === value} onClick={() => patch((x) => ({ ...x, readiness: value }))}>{label}</button>)}</div>
          {s.readiness === 'uncomfortable' && <div style={{ marginTop: 10 }}><div className="small bold">불편한 곳을 선택해 주세요</div><div className="row wrap" style={{ marginTop: 6 }}>{(Object.keys(JOINT_KO) as Joint[]).map((joint) => <button key={joint} className={`chip ${(s.readinessJoints ?? []).includes(joint) ? 'on' : ''}`} aria-pressed={(s.readinessJoints ?? []).includes(joint)} onClick={() => patch((x) => ({ ...x, readinessJoints: (x.readinessJoints ?? []).includes(joint) ? (x.readinessJoints ?? []).filter((j) => j !== joint) : [...(x.readinessJoints ?? []), joint] }))}>{JOINT_KO[joint]}</button>)}</div></div>}
          <details className="readiness-more"><summary>수면·근육통·가능 시간 입력 (선택)</summary>
          <label className="small" style={{ display: 'block', marginTop: 10 }}>최근 수면 시간 (시간, 선택)<input type="number" min="0" max="24" step="0.5" inputMode="decimal" value={s.preSleepHours ?? ''} onChange={(ev) => { const raw=ev.target.value; const value=Number(raw); patch((x) => ({ ...x, preSleepHours: raw !== '' && value >= 0 && value <= 24 ? value : undefined })); }} /></label>
          <div className="small bold" style={{ marginTop: 10 }}>근육통 (선택)</div><div className="row wrap" style={{ marginTop: 6 }}>{([['none','없어요'],['mild','가벼워요'],['high','심해요']] as const).map(([value,label]) => <button key={value} className={`chip ${s.soreness === value ? 'on' : ''}`} aria-pressed={s.soreness === value} onClick={() => patch(x => ({ ...x, soreness: x.soreness === value ? undefined : value }))}>{label}</button>)}</div>
          <label className="coach-save-choice"><input type="checkbox" checked={!!s.menstrualDiscomfort} onChange={ev => patch(x => ({ ...x, menstrualDiscomfort: ev.target.checked || undefined }))} />생리 관련 불편감이 있어요 (선택)</label>
          {recoveryConcern && s.readiness !== 'tired' && <p className="small muted">입력한 수면·근육통·불편감을 바탕으로 가벼운 조정안을 제안해요. 수면 5시간 미만은 앱의 보수적인 참고 기준이며, 생리 여부만으로 운동을 제한하지 않아요.</p>}
          <label className="small" style={{ display: 'block', marginTop: 10 }}>오늘 가능한 시간 (분, 선택)<input type="number" min="1" max="180" inputMode="numeric" value={s.availableMinutes ?? ''} onChange={(ev) => { const value = Number(ev.target.value); patch((x) => ({ ...x, availableMinutes: value >= 1 && value <= 180 ? value : undefined })); }} /></label>
          </details>
          {(s.soreness === 'high' || s.readiness === 'uncomfortable') && <p className="small">불편이 심하면 운동을 쉬어도 좋아요. 통증이 지속되거나 심해지면 전문가와 상담하세요.</p>}
          {(s.readiness === 'tired' || s.readiness === 'uncomfortable') && <p className="small" style={{ marginTop: 8 }}>무리하지 말고 아래에서 종목을 교체하거나 빼세요. 통증이 있으면 해당 동작을 멈추세요.</p>}
          {s.availableMinutes !== undefined && s.availableMinutes < minutes && <p className="small" style={{ marginTop: 8 }}>예상 시간보다 짧아요. 아래에서 종목을 선택해 빼거나 계획을 바꿀 수 있어요.</p>}
          {adjusted.reasons.length > 0 && <div className="small" style={{ marginTop: 8 }}>
            {adjusted.reasons.map((reason) => <p key={reason}>{reason}</p>)}
            {adjusted.plans.length === 0 && <p>조건에 맞는 운동이 없어요. 휴식을 고려하거나 시간·불편 부위를 확인해 주세요.</p>}
            {adjustedOnce && <p>추가 조정은 현재 구성에 적용해요. 제외한 운동은 자동으로 복원되지 않으니 필요하면 직접 추가해 주세요.</p>}
            <button className="btn sm" disabled={adjusted.plans.length === 0} onClick={() => { setAdjustedOnce(true); if (recoveryConcern || (lastFinished > 0 && Date.now() - lastFinished > 28 * 864e5)) setRecoveryApplied(true); patch((x) => ({ ...x, exercises: adjusted.plans.map((plan) => {
              const original = x.exercises.find((e) => e.exerciseId === plan.exerciseId)!;
              return { ...original, plan, sets: [...original.sets.filter((set) => set.isWarmup), ...original.sets.filter((set) => !set.isWarmup).slice(0, plan.sets)], reason: adjusted.reasons.join(' ') };
            }) })); }}>{adjustedOnce ? '추가 조정 적용' : '조정안 적용'} ({adjusted.plans.length}종목)</button>
          </div>}

          </div>
        </section>
        <div className="preview-list-heading"><div><b>오늘의 추천 운동</b><span>{s.exercises.length}개 · 약 {minutes}분</span></div><span>순서 변경 · 교체 가능</span></div>
        <div className="preview-list">
          {s.exercises.map((e, ei) => {
            const ex = EXERCISE_BY_ID.get(e.exerciseId)!;
            const work = e.sets.filter((x) => !x.isWarmup);
            const w = work[0]?.weightKg ?? 0;
            return (
              <article key={`${e.exerciseId}-${ei}`} className="preview-exercise">
                <div className="preview-exercise-top">
                  <button className="preview-media-button" aria-label={`${ex.nameKo} 운동 안내`} onClick={() => setInfoFor({ ei, id: ex.id })}><ExerciseThumbnail id={ex.id} /></button>
                  <button className="preview-exercise-name" onClick={() => setInfoFor({ ei, id: ex.id })}>
                    <b>{ex.nameKo}</b><span>{NON_REP_EXERCISES.has(ex.id) ? '시간·거리 기록 준비 중 · 운동을 빼거나 교체해 주세요' : `${work.length}세트 · ${e.plan.repMin}–${e.plan.repMax}회 · ${isBodyweightExercise(ex) ? '맨몸' : w > 0 ? `${fmtKg(w)}${weightUnitLabel(ex)}` : '무게 직접 선택'}`}</span>
                  </button>
                  <details className="preview-exercise-menu">
                    <summary aria-label={`${ex.nameKo} 편집과 기록`}>···</summary>
                    <div className="preview-exercise-details">
                      <p>{ex.primary.map((m) => MUSCLE_KO[m]).join(' · ')} · 휴식 {Math.round(e.plan.restSec / 60 * 10) / 10}분 · 목표 RPE {e.plan.targetRpe}</p>
                      <p>{prevByEx.get(e.exerciseId)?.length ? `지난 운동: ${prevByEx.get(e.exerciseId)!.map((set) => `${fmtKg(set.weightKg)}kg × ${set.reps}회`).join(' · ')}` : '기록 없음 · 가벼운 무게로 자세부터 확인해요'}</p>
                      {e.reason && <p>{e.reason}</p>}
                      <div className="preview-edit-actions">
                        <button aria-label={`${ex.nameKo} 위로 이동`} disabled={ei === 0} onClick={() => patch((x) => { const exercises = [...x.exercises]; [exercises[ei - 1], exercises[ei]] = [exercises[ei]!, exercises[ei - 1]!]; return { ...x, exercises }; })}>↑ 위로</button>
                        <button aria-label={`${ex.nameKo} 아래로 이동`} disabled={ei === s.exercises.length - 1} onClick={() => patch((x) => { const exercises = [...x.exercises]; [exercises[ei], exercises[ei + 1]] = [exercises[ei + 1]!, exercises[ei]!]; return { ...x, exercises }; })}>↓ 아래로</button>
                        <button onClick={() => setInfoFor({ ei, id: ex.id })}>운동 교체</button>
                        <button className="preview-remove" onClick={() => patch((x) => ({ ...x, exercises: x.exercises.filter((_, i) => i !== ei) }))}>빼기</button>
                      </div>
                    </div>
                  </details>
                </div>
                <div className="preview-rationale small"><b>중량 안내</b> · {prevByEx.get(e.exerciseId)?.length ? `지난 운동 ${prevByEx.get(e.exerciseId)!.map((set) => `${fmtKg(set.weightKg)}kg × ${set.reps}회`).join(' · ')}` : '이전 기록 없음'}<br />{e.reason ?? '운동 설정과 이용 가능한 기구를 고려했어요.'}</div>
                {safetyProfile && !isAvailable(ex, safetyProfile) && <div className="preview-exercise-warning">
                  <b>이 장소에서 이용하기 어려운 운동이에요.</b>
                  {alternativesFor(ex.id, safetyProfile).filter((alt) => !alt.catalogOnly && !alt.stressedJoints.some((joint) => safetyProfile.injuries.includes(joint))).slice(0, 3).map((alt) => <button key={alt.id} onClick={() => swapExercise(ei, alt.id)}>{alt.nameKo}로 교체{!sameMovementPattern(ex.id, alt.id) && ' · 동작 유사성 확인 필요'}</button>)}
                  {!alternativesFor(ex.id, safetyProfile).some((alt) => !alt.catalogOnly && !alt.stressedJoints.some((joint) => safetyProfile.injuries.includes(joint))) && <p>적절한 대체 운동을 찾지 못했어요. 종목을 빼거나 기구 설정을 확인해 주세요.</p>}
                </div>}
                {data.profile && ex.stressedJoints.some((j) => data.profile!.injuries.includes(j)) && <p className="preview-exercise-warning">저장된 불편 부위와 겹칠 수 있어요. 운동을 빼거나 교체하고, 통증이 지속되면 전문가와 상담해 주세요.</p>}
                {s.readiness === 'uncomfortable' && ex.stressedJoints.some((j) => (s.readinessJoints ?? []).includes(j)) && <p className="preview-exercise-warning">선택한 부위에 부담이 갈 수 있어요. 종목을 바꾸거나 빼는 것을 고려하세요.</p>}
                {e.suggestion && (safetyProfile && !ex.stressedJoints.some(j => safetyProfile.injuries.includes(j)) ? <ProgressionCheck key={`${e.exerciseId}-${ei}`} onApply={(increment) => applySuggestion(ei, increment)} /> : <p className="small">불편 부위와 겹쳐 증량을 제안하지 않아요. 통증이 있으면 멈추세요.</p>)}
              </article>
            );
          })}
          <button className="btn block" onClick={() => setPicker(true)}>＋ 종목 추가</button>
        </div>
        <p className="preview-source">시범 이미지: <a href="https://oss.exercisedb.dev/" target="_blank" rel="noopener noreferrer">ExerciseDB / AscendAPI</a></p>
        <div className="bottom-cta">
          {s.exercises.some((item) => NON_REP_EXERCISES.has(item.exerciseId)) && <p role="alert">기존 플랜에 시간·거리 운동이 있어요. 잘못된 횟수 안내를 막기 위해 해당 운동을 빼거나 교체한 뒤 시작해 주세요. 이전 기록은 유지됩니다.</p>}
          {sessionHasJointConflict(s, safetyProfile) && <p role="alert">불편 부위와 겹칠 수 있는 운동이 있어요. 해당 운동을 빼거나 교체한 뒤 시작해 주세요.</p>}
          <button className="btn primary block" disabled={s.exercises.length === 0 || s.exercises.some((item) => NON_REP_EXERCISES.has(item.exerciseId)) || sessionHasJointConflict(s, safetyProfile)}
            onClick={() => { unlockAudio(); patch((x) => ({ ...x, begun: true, startedAt: Date.now(), focusIndex: 0 })); }}>
            🔥 운동 시작
          </button>
        </div>
        {sheets}
      </div>
    );
  }

  const top = (
    <div className="player-top">
      {s.exercises.some((item) => NON_REP_EXERCISES.has(item.exerciseId) && item.sets.some((set) => !set.done)) && <div role="alert"><p>기존 세션에 시간·거리 운동이 있어 횟수로 완료할 수 없어요. 해당 운동을 건너뛰거나 교체해 주세요. 과거 기록은 유지됩니다.</p><button className="btn sm" onClick={() => { const index = s.exercises.findIndex((item) => NON_REP_EXERCISES.has(item.exerciseId) && item.sets.some((set) => !set.done)); if (index >= 0) skipExercise(index); }}>시간·거리 운동 건너뛰기</button></div>}
      <div className="row between">
        <button className="icon-btn" aria-label="최소화" onClick={onMinimize}>⌄</button>
        <div style={{ textAlign: 'center' }}>
          <div className="bold">{s.dayName}</div>
          <div className="small muted num">{mmss(elapsed)} · {doneWork}/{totalWork}세트 <span className="tiny">· +{xpNow} XP</span></div>
        </div>
        <button className="btn sm primary" onClick={() => setConfirmEnd(true)}>완료</button>
      </div>
      <div className="bar" style={{ marginTop: 10, height: 4 }}><div style={{ width: `${totalWork ? (doneWork / totalWork) * 100 : 0}%` }} /></div>
      <div className="seg" style={{ marginTop: 10 }}>
        <button className={view === 'focus' ? 'on' : ''} onClick={() => update((d) => ({ ...d, settings: { ...d.settings, workoutView: 'focus' } }))}>한 종목씩</button>
        <button className={view === 'list' ? 'on' : ''} onClick={() => update((d) => ({ ...d, settings: { ...d.settings, workoutView: 'list' } }))}>전체 목록</button>
      </div>
    </div>
  );

  const coach = done.length === 0 && !data.settings.coachSeen && (
    <details className="workout-onboarding small">
      <summary>운동 사용법 보기</summary>
      {view === 'focus' ? (
        <ol>
          <li>무게·횟수를 확인하고 <b>＋ −</b>로 맞추세요</li>
          <li>한 세트를 끝내면 <b>✓ 세트 완료</b> → 휴식 타이머가 시작돼요</li>
          <li>쉬는 동안 <b>방금 세트가 어땠는지</b> 눌러 주세요. 다음 무게에 반영돼요</li>
          <li>동작을 모르면 <b>❓ 어떻게 해요?</b>, 그림·영상은 <b>🧍 자세히</b></li>
        </ol>
      ) : (
        <ol>
          <li><b>무게·횟수</b>를 확인하고 숫자를 눌러 바꾸세요</li>
          <li>한 세트를 끝내면 오른쪽 <b>✓</b> → 휴식 타이머 시작</li>
          <li>✓를 <b>길게</b> 누르면 쉬웠는지·힘들었는지 기록돼요</li>
        </ol>
      )}
      <button className="btn sm" style={{ marginTop: 10 }} onClick={() => update((d) => ({ ...d, settings: { ...d.settings, coachSeen: true } }))}>알겠어요</button>
    </details>
  );

  const exTitle = (e: SessionExercise, ei: number, ex: Exercise) => (
    <div className="ex-head">
      <div className="row" style={{ alignItems: 'flex-start', gap: 10 }}>
        <button onClick={() => setInfoFor({ ei, id: ex.id })} aria-label={`${ex.nameKo} 자세히`}>
          <span className="exercise-symbol" aria-hidden="true">●</span>
        </button>
        <div className="grow">
          <div className="row between" style={{ alignItems: 'flex-start' }}>
            <button className="h2" style={{ textAlign: 'left' }} onClick={() => setInfoFor({ ei, id: ex.id })}>{ex.nameKo}</button>
            <span className="tag num" style={{ flexShrink: 0 }}>{e.plan.repMin}-{e.plan.repMax}회</span>
          </div>
          <div className="small" style={{ marginTop: 2 }}>
            🎯 <b>{ex.primary.map((m) => MUSCLE_KO[m]).join('·')}</b>
            {ex.secondary.length > 0 && <span className="muted"> · 보조 {ex.secondary.map((m) => MUSCLE_KO[m]).join('·')}</span>}
          </div>
          <div className="small muted">💪 {effortText(e.plan.targetRpe)}</div>
        </div>
      </div>
      {view === 'list' && <ExerciseDbInline id={ex.id} name={ex.nameKo} />}
      {e.plan.caution && <div style={{ marginTop: 6 }}><span className="tag warn">{e.plan.caution.map((j) => JOINT_KO[j]).join('·')} 주의 · 통증 없는 범위로</span></div>}
      {e.reason && <div className="small" style={{ marginTop: 6, color: 'var(--accent)', fontWeight: 700 }}>{e.reason}</div>}
    </div>
  );

  const exHelp = (ei: number, ex: Exercise) => (
    <div className="ex-help">
      <div className="row" style={{ gap: 6 }}>
        <button className="btn sm grow" aria-expanded={howOpen.has(ei)} onClick={() => toggleHow(ei)}>{howOpen.has(ei) ? '▲ 접기' : '❓ 어떻게 해요?'}</button>
        <button className="btn sm grow" onClick={() => setInfoFor({ ei, id: ex.id })}>🧍 자세히 · 대체 운동</button>
      </div>
      {howOpen.has(ei) && view === 'list' && <ExerciseCoach key={ex.id} id={ex.id} />}
      {howOpen.has(ei) && (
        <Suspense fallback={<div className="small muted" style={{ marginTop: 8 }}>불러오는 중…</div>}>
          <InlineGuide id={ex.id} />
        </Suspense>
      )}
      {data.notes[ex.id] && <div className="note" style={{ margin: '8px 0 0' }}>📝 {data.notes[ex.id]}</div>}
    </div>
  );

  // ── 2) 한 종목씩 보기 ────────────────────────────────────
  if (view === 'focus') {
    const firstOpen = s.exercises.findIndex((e) => e.sets.some((x) => !x.done));
    const fi = Math.min(Math.max(0, s.focusIndex ?? (firstOpen < 0 ? 0 : firstOpen)), Math.max(0, s.exercises.length - 1));
    const e = s.exercises[fi];
    const ex = e ? EXERCISE_BY_ID.get(e.exerciseId) : undefined;
    const ci = e ? e.sets.findIndex((x) => !x.done) : -1;
    const cur = e && ci >= 0 ? e.sets[ci] : undefined;
    const prev = e ? prevByEx.get(e.exerciseId) ?? [] : [];
    const workIndex = (si: number) => e!.sets.slice(0, si + 1).filter((x) => !x.isWarmup).length;
    const workCount = e ? e.sets.filter((x) => !x.isWarmup).length : 0;
    const prevSame = cur && !cur.isWarmup ? prev[workIndex(ci) - 1] : undefined;
    const last = s.lastDone ? s.exercises[s.lastDone.ei]?.sets[s.lastDone.si] : undefined;
    // 휴식 뒤에 할 것: 지금 보고 있는 종목의 다음 세트
    const nextInfo = cur && ex
      ? `${ex.nameKo} · ${cur.isWarmup ? '워밍업' : `${workIndex(ci)}세트`} · ${isBodyweightExercise(ex) && !cur.weightKg ? '맨몸 · ' : cur.weightKg ? `${fmtKg(cur.weightKg)}${weightUnitLabel(ex)} × ` : '무게 미입력 · '}${cur.reps}회`
      : null;
    const go = (i: number) => patch((x) => ({ ...x, focusIndex: Math.max(0, Math.min(x.exercises.length - 1, i)) }));

    const openInfo = () => { window.dispatchEvent(new Event('owun:pause-pace')); if (ex) setInfoFor({ ei: fi, id: ex.id }); };
    const weightText = cur && ex ? (isBodyweightExercise(ex) && !cur.weightKg ? '맨몸' : cur.weightKg > 0 ? `${fmtKg(cur.weightKg)}${weightUnitLabel(ex)}` : '가벼운 무게부터') : '—';
    const primaryAction = () => {
      if (resting) patch((x) => ({ ...x, restEndsAt: undefined }));
      else if (e?.discomfort) markDiscomfort(fi);
      else if (cur) complete(fi, ci);
      else if (fi < s.exercises.length - 1) go(fi + 1);
      else setConfirmEnd(true);
    };
    const primaryLabel = resting ? '휴식 건너뛰기' : e?.discomfort ? '상태 확인' : cur ? `${cur.isWarmup ? '워밍업' : `${workIndex(ci)}세트`} 완료` : fi < s.exercises.length - 1 ? '다음 종목' : '운동 마치기';

    return (
      <div className="screen no-tab workout-focus workout-light">
        <header className="workout-header">
          <button className="workout-header-icon" aria-label="운동 최소화" onClick={onMinimize}>‹</button>
          <div className="workout-header-center"><strong>{s.exercises.length ? fi + 1 : 0} / {s.exercises.length}</strong><span>오늘의 운동</span></div>
          <span className="workout-elapsed num">{mmss(elapsed)}</span>
          <button className="workout-header-icon" aria-label="운동 옵션" onClick={() => { window.dispatchEvent(new Event('owun:pause-pace')); setFocusPanel('menu'); }}>⋯</button>
        </header>
        {e && ex ? <>
          <div className="workout-heading"><div><span>오늘의 운동 · {fi + 1} / {s.exercises.length}</span><h1>{ex.nameKo}</h1><p>{ex.primary.map((m) => MUSCLE_KO[m]).join(' · ')}</p></div><button className="workout-edit" disabled={!cur} onClick={() => { window.dispatchEvent(new Event('owun:pause-pace')); setFocusPanel('adjust'); }}>무게 조정</button></div>
          <div className="workout-current-summary" role="group" aria-label="현재 세트와 목표"><span>{resting ? '휴식 중' : cur ? (cur.isWarmup ? '워밍업' : `${workIndex(ci)} / ${workCount}세트`) : '이 종목 완료'}</span><b>{resting ? mmss(restLeft) : cur ? `${weightText} · 목표 ${cur.reps}회` : '다음 동작을 확인해요'}</b></div>
          <button className="workout-pain workout-pain-early" onClick={() => markDiscomfort(fi)}>불편하거나 아파요</button>
          <div className="workout-stage">
            <ExerciseCoach key={ex.id} id={ex.id} stage />
            {cur && !resting && !e.discomfort && <PaceCoach key={`${fi}-${ci}-${ex.id}`} exerciseId={ex.id} target={cur.reps} voiceEnabled={data.settings.voice} coachingCue={localCoach.cue} recentRpe={recentRpe} />}
          </div>
          {GUIDES[ex.id] && <section className="workout-form-guide" aria-label="자세 핵심 안내">
            <div className="row between"><div className="owun-form-title"><OwunMascot size={42} mood="plan" /><b>오운의 자세 핵심</b></div><button onClick={openInfo}>자세히 보기 ›</button></div>
            <p><span>준비</span>{GUIDES[ex.id]!.setup[0]}</p>
            <p><span>동작</span>{GUIDES[ex.id]!.steps[0]}</p>
            {GUIDES[ex.id]!.breath && <p><span>호흡</span>{GUIDES[ex.id]!.breath}</p>}
            {GUIDES[ex.id]!.mistakes[0] && <p><span>주의</span>{GUIDES[ex.id]!.mistakes[0]} · 통증이 생기면 멈추세요.</p>}
          </section>}
          <div className="workout-quick-actions" aria-label="운동 바로가기">
            <button onClick={openInfo}>운동 안내</button>
            <button disabled={!e.sets.some((set) => !set.done && !set.isWarmup)} onClick={() => { window.dispatchEvent(new Event('owun:pause-pace')); setSwapFor({ ei: fi, id: ex.id }); }}>운동 대체</button>
            <button onClick={() => { window.dispatchEvent(new Event('owun:pause-pace')); openNote(ex.id); }}>기록 · 메모</button>
          </div>
          <main className="workout-main">
            <div className="local-coach-status" role="status">{localCoach.status === 'loading' ? <>로컬 AI 준비 중 · 첫 사용 시 약 750MiB 다운로드 (Hugging Face) <button onClick={() => { localModelSession.cancelLoad(); update((d) => ({ ...d, settings: { ...d.settings, localWorkoutCoachDisabled: true } })); }}>코칭 끄기</button></> : localCoach.status === 'ready' ? <>로컬 AI 코칭 준비됨 · 운동 기록은 기기에서 처리 <button onClick={() => update((d) => ({ ...d, settings: { ...d.settings, localWorkoutCoachDisabled: true } }))}>코칭 끄기</button></> : localCoach.status === 'error' ? <>기본 코칭 사용 중 <button onClick={localCoach.retry}>AI 다시 시도</button></> : <>기본 코칭 사용 중 · 로컬 AI는 처음 사용 시 약 750MiB를 다운로드해요. <button onClick={() => update((d) => ({ ...d, settings: { ...d.settings, localWorkoutCoachDisabled: false } }))}>로컬 AI 켜기</button></>}</div>
            <p className="workout-weight">{cur && !isBodyweightExercise(ex) && cur.weightKg > 0 ? '현재 중량' : '현재 목표'} <strong>{weightText}</strong>{cur && !isBodyweightExercise(ex) && !cur.weightKg && <span> · 무게 미입력</span>}</p>
            <div className="workout-rings" aria-label="현재 세트 목표">
              <div className="workout-ring-item"><div className="workout-ring"><strong>{cur?.reps ?? '—'}</strong></div><span>목표 횟수</span></div>
              <div className="workout-ring-item"><div className={`workout-ring ${resting ? 'active' : ''}`} role={resting ? 'timer' : undefined}><strong>{mmss(resting ? restLeft : cur?.isWarmup ? 60 : e.plan.restSec)}</strong></div><span>{resting ? '남은 휴식' : '세트 후 휴식'}</span></div>
              <div className="workout-ring-item"><div className="workout-ring"><strong>{cur ? (cur.isWarmup ? 'W' : workIndex(ci)) : workCount}<small> / {workCount}</small></strong></div><span>현재 세트</span></div>
            </div>
            <div className="workout-set-progress" aria-label="세트 진행 상황">{e.sets.map((set, si) => <span key={si} className={set.done ? 'done' : si === ci ? 'current' : ''}>{set.isWarmup ? '준비' : `${workIndex(si)}세트`} {set.done ? '✓' : si === ci ? '진행' : '예정'}</span>)}</div>
            {e.plan.caution && <p className="workout-caution">{e.plan.caution.map((j) => JOINT_KO[j]).join('·')} 주의 · 통증이 생기면 멈추세요.</p>}
            {e.reason && !resting && <p className="workout-reason">{e.reason}</p>}
            {resting && <div className="workout-rest-controls">
              <div className="owun-rest"><OwunMascot size={64} mood="rest" /><div><b>잠깐 쉬어가요</b><p>호흡을 고르고 편하게 쉬어요.</p></div></div>
              <div className="workout-rest-buttons"><button onClick={() => patch((x) => ({ ...x, restEndsAt: (x.restEndsAt ?? Date.now()) - 15000 }))}>−15초</button><button onClick={() => patch((x) => ({ ...x, restEndsAt: (x.restEndsAt ?? Date.now()) + 15000, restTotal: (x.restTotal ?? 0) + 15 }))}>+15초</button><button onClick={() => patch((x) => ({ ...x, restEndsAt: undefined }))}>바로 시작</button></div>
              {nextInfo && <p>다음 · {nextInfo}</p>}
              {last && s.lastDone && !last.isWarmup && <div><p className="small">방금 세트 난이도 (선택)</p><div className="workout-rpe">{RPE_OPTIONS.map((o) => <button key={o.rpe} aria-pressed={last.rpe === o.rpe} onClick={() => patchSet(s.lastDone!.ei, s.lastDone!.si, { rpe: o.rpe })}>{o.label}</button>)}</div></div>}
            </div>}
            {e.discomfort && <p className="workout-caution" role="status">불편함을 기록했어요. 동작을 멈추고 상태를 확인하세요.</p>}
          </main>
        </> : <div className="empty">운동 옵션에서 종목을 추가하세요.</div>}
        <nav className="workout-bottom" aria-label="운동 진행">
          <button className="workout-nav" disabled={fi === 0 || !s.exercises.length} aria-label="이전 종목" onClick={() => go(fi - 1)}><span aria-hidden="true">‹</span><small>이전</small></button>
          <button className="workout-primary" disabled={!e} onClick={primaryAction}>{primaryLabel}</button>
          <button className="workout-nav" disabled={fi >= s.exercises.length - 1 || !s.exercises.length} aria-label="다음 종목" onClick={() => go(fi + 1)}><span aria-hidden="true">›</span><small>다음</small></button>
        </nav>
        <Sheet open={focusPanel !== null} onClose={() => setFocusPanel(null)} title={focusPanel === 'adjust' ? '무게·횟수 조정' : focusPanel === 'sets' ? '세트 목록' : '운동 옵션'}>
          <div className="workout-menu stack">
            {focusPanel === 'menu' && <>
              <button className="workout-menu-row" disabled={!cur || !ex} onClick={() => setFocusPanel('adjust')}>무게·횟수 조정 <span>›</span></button>
              <button className="workout-menu-row" disabled={!e} onClick={() => setFocusPanel('sets')}>세트 목록 <span>›</span></button>
              <button className="workout-menu-row" disabled={!e} onClick={() => { if (e) addSet(fi); setFocusPanel(null); }}>세트 추가 <span>＋</span></button>
              <button className="workout-menu-row" onClick={() => { setFocusPanel(null); setPicker(true); }}>운동 추가 <span>＋</span></button>
              <button className="workout-menu-row" onClick={() => { setFocusPanel(null); update((d) => ({ ...d, settings: { ...d.settings, workoutView: 'list' } })); }}>전체 목록 보기 <span>›</span></button>
              <button className="workout-menu-row danger" disabled={!e} onClick={() => { setFocusPanel(null); markDiscomfort(fi); }}>불편하거나 아파요 <span>›</span></button>
              <button className="workout-menu-row" onClick={() => { setFocusPanel(null); setConfirmEnd(true); }}>운동 마치기 <span>›</span></button>
            </>}
            {focusPanel === 'adjust' && cur && ex && <><p className="small muted">{e?.reason ?? '오늘의 무게와 횟수를 조정할 수 있어요.'}</p>{prevSame && <p className="small muted">지난번 {fmtKg(prevSame.weightKg)}kg × {prevSame.reps}회</p>}
              <Stepper label="무게" unit={weightUnitLabel(ex)} decimal step={isBodyweightExercise(ex) ? 2.5 : incrementFor(ex)} value={cur.weightKg} placeholder={isBodyweightExercise(ex) ? '맨몸' : '0'} onChange={(n) => editValue(fi, ci, 'weightKg', n)} />
              <Stepper label="횟수" unit="회" step={1} min={1} value={cur.reps} onChange={(n) => editValue(fi, ci, 'reps', Math.round(n))} />
              <button className="btn primary block" onClick={() => setFocusPanel(null)}>완료</button></>}
            {focusPanel === 'sets' && e && ex && <><p className="small muted">완료한 세트를 누르면 완료를 취소할 수 있어요.</p>{e.sets.map((set, si) => <button key={si} className="workout-menu-row" onClick={() => { if (set.done) complete(fi, si); }}><span>{set.isWarmup ? '워밍업' : `${workIndex(si)}세트`} · {isBodyweightExercise(ex) && !set.weightKg ? '맨몸' : set.weightKg ? `${fmtKg(set.weightKg)}${weightUnitLabel(ex)}` : '무게 미입력'} × {set.reps}회</span><span>{set.done ? '완료 ✓' : '예정'}</span></button>)}</>}
            {focusPanel !== 'menu' && <button className="btn block" onClick={() => setFocusPanel('menu')}>옵션으로 돌아가기</button>}
          </div>
        </Sheet>
        {sheets}
      </div>
    );
  }

  // ── 3) 전체 목록 보기 ────────────────────────────────────
  return (
    <div className="screen no-tab">
      {top}
      <div className="stack">
        {coach}
        {s.exercises.length === 0 && <div className="empty">아래 버튼으로 종목을 추가하세요</div>}
        {s.exercises.map((e, ei) => {
          const ex = EXERCISE_BY_ID.get(e.exerciseId)!;
          const prev = prevByEx.get(e.exerciseId) ?? [];
          let workNo = 0;
          return (
            <div key={`${e.exerciseId}-${ei}`} className="ex-card">
              {exTitle(e, ei, ex)}
              <button className="btn sm" onClick={() => markDiscomfort(ei)}>불편하거나 아파요</button>
              {exHelp(ei, ex)}
              <div className="set-grid head"><span>세트</span><span>지난번</span><span style={{ textAlign: 'center' }}>{weightUnitLabel(ex)}</span><span style={{ textAlign: 'center' }}>회</span><span /></div>
              {e.sets.map((st, si) => {
                const no = st.isWarmup ? 'W' : String(++workNo);
                const p = st.isWarmup ? undefined : prev[workNo - 1];
                return (
                  <div key={si} className={`set-grid ${st.done ? 'done' : ''} ${st.isWarmup ? 'warm' : ''}`}>
                    <span className="set-no">{no}</span>
                    <span className="prev">{p ? `${fmtKg(p.weightKg)}×${p.reps}` : st.isWarmup ? '웜업' : '-'}</span>
                    <NumInput decimal label={`${no}세트 무게`} value={st.weightKg} placeholder={isBodyweightExercise(ex) ? '맨몸' : '0'} onChange={(n) => editValue(ei, si, 'weightKg', n)} />
                    <NumInput label={`${no}세트 횟수`} value={st.reps} onChange={(n) => editValue(ei, si, 'reps', Math.round(n))} />
                    <button className={`check ${st.done ? 'on' : ''}`} aria-label={`${no}세트 완료`} aria-pressed={st.done} disabled={!!e.discomfort && !st.done}
                      onPointerDown={() => onDown(ei, si)} onPointerUp={onCancel} onPointerLeave={onCancel} onPointerCancel={onCancel}
                      onClick={() => onClick(ei, si)}
                      onContextMenu={(ev) => ev.preventDefault()}>
                      ✓{st.done && st.rpe && !st.isWarmup && <span className="rpe-badge">{RPE_OPTIONS.find((o) => o.rpe === st.rpe)?.label}</span>}
                    </button>
                  </div>
                );
              })}
              <div className="ex-foot">
                <button className="btn sm grow" onClick={() => addSet(ei)}>＋ 세트</button>
                <button className="btn sm grow" onClick={() => setInfoFor({ ei, id: e.exerciseId })}>교체</button>
                <button className="btn sm grow" onClick={() => { openNote(e.exerciseId); }}>메모</button>
              </div>
            </div>
          );
        })}
        <button className="btn block" onClick={() => setPicker(true)}>＋ 종목 추가</button>
        <p className="tiny muted" style={{ textAlign: 'center' }}>✓를 길게 누르면 난이도(쉬움·적당·힘듦·실패)를 고를 수 있어요</p>
      </div>

      {resting && (
        <div className="rest" role="timer" aria-live="off">
          <div className="row between">
            <div>
              <div className="tiny muted">휴식</div>
              <div className="rest-time">{mmss(restLeft)}</div>
            </div>
            <div className="row">
              <button className="btn sm" onClick={() => patch((x) => ({ ...x, restEndsAt: (x.restEndsAt ?? Date.now()) - 15000 }))}>−15</button>
              <button className="btn sm" onClick={() => patch((x) => ({ ...x, restEndsAt: (x.restEndsAt ?? Date.now()) + 15000, restTotal: (x.restTotal ?? 0) + 15 }))}>+15</button>
              <button className="btn sm primary" onClick={() => patch((x) => ({ ...x, restEndsAt: undefined }))}>건너뛰기</button>
            </div>
          </div>
          <div className="rest-bar"><div style={{ width: `${Math.max(0, Math.min(100, (restLeft / (s.restTotal || 1)) * 100))}%` }} /></div>
        </div>
      )}
      {sheets}
    </div>
  );
}

function mmss(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/** RPE를 쉬운 말로 */
function effortText(rpe: number): string {
  if (rpe >= 9) return '1회 정도 더 할 수 있을 만큼 힘들게';
  if (rpe >= 8) return '2회 정도 더 할 수 있을 만큼 (마지막 2회가 힘들게)';
  return '3회 이상 여유 있게, 자세에 집중';
}
