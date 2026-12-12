import { useMemo } from 'react';
import { ALL_MUSCLES, EXERCISE_BY_ID, isBodyweightExercise, levelFromXp, muscleXp, type Muscle } from '@core';
import { BodyMap } from '../components/BodyMap.tsx';
import { OwunMascot } from '../components/OwunMascot.tsx';
import { useStore, type Session } from '../store.tsx';
import { MUSCLE_KO } from '../labels.ts';
import { completedSessions, personalRecords, sessionStats } from '../logic.ts';
import { achievements, questsForWeek, sessionXp, sessionXpSets } from '../game.ts';

const FEELINGS: Array<{ v: NonNullable<Session['feeling']>; label: string; emoji: string }> = [
  { v: 'easy', label: '여유', emoji: '😌' },
  { v: 'ok', label: '딱 좋음', emoji: '🙂' },
  { v: 'hard', label: '힘듦', emoji: '🥵' },
];

export function Summary({ id, onClose }: { id: string; onClose: () => void }) {
  const { data, update } = useStore();
  // 훅은 조건부 return 위에 (이 세션을 뺀 데이터로 '완료 전' 퀘스트·업적 비교)
  const dataBefore = useMemo(() => ({ ...data, sessions: data.sessions.filter((x) => x.id !== id) }), [data, id]);
  const all = completedSessions(data);
  const idx = all.findIndex((s) => s.id === id);
  const s = all[idx];
  if (!s) return null;
  const before = all.slice(0, idx);
  const st = sessionStats(s);
  const prs = personalRecords(s, before);
  const gained = sessionXp(s);

  // 레벨업: 이 세션 전후 부위 레벨 비교
  const xpBefore = muscleXp(before.flatMap(sessionXpSets));
  const levelUps = ALL_MUSCLES
    .map((m) => ({ m, from: levelFromXp(xpBefore[m]).level, to: levelFromXp(xpBefore[m] + gained.byMuscle[m]).level }))
    .filter((x) => x.to > x.from);
  const topMuscles = (Object.entries(gained.byMuscle) as Array<[Muscle, number]>).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 6);

  // 이번 세션으로 새로 완료된 퀘스트·업적
  const qBefore = new Set(questsForWeek(dataBefore).filter((q) => q.done).map((q) => q.id));
  const newQuests = questsForWeek(data).filter((q) => q.done && !qBefore.has(q.id));
  const aBefore = new Set(achievements(dataBefore).filter((a) => a.unlocked).map((a) => a.id));
  const newBadges = achievements(data).filter((a) => a.unlocked && !aBefore.has(a.id));

  return (
    <div className="screen no-tab">
      <div className="stack">
        <div className="card hero" style={{ textAlign: 'center' }}>
          <OwunMascot size={108} mood="celebrate" />
          <div className="small bold">오늘도 함께해서 좋았어요!</div>
          <div className="section-label" style={{ margin: 0, color: 'inherit', opacity: .8 }}>운동 완료</div>
          <div className="title" style={{ marginTop: 4 }}>{s.dayName}</div>
          <div className="h2 num" style={{ marginTop: 8 }}>{st.minutes}분 · {st.sets}세트 · {st.reps}회</div>
          <div className="small num">총 운동량 {st.volume.toLocaleString()}kg · 본세트 기준</div>
          <div className="small muted">획득 +{gained.total} XP</div>
        </div>

        {s.cooldown && <div className="card small"><b>마무리운동</b><p>가볍게 걸으며 호흡을 편하게 가다듬고 무리 없는 범위로 천천히 움직여요.</p></div>}
        <div className="card">
          <b>오늘 한 운동</b>
          {s.exercises.map((exercise, index) => {
            const info = EXERCISE_BY_ID.get(exercise.exerciseId);
            return <div className="small" key={`${exercise.exerciseId}-${index}`} style={{ marginTop: 10 }}><b>{info?.nameKo ?? exercise.exerciseId}</b> · {exercise.sets.filter((set) => set.done && !set.isWarmup).length}세트<div className="tiny muted">{exercise.sets.filter((set) => set.done && !set.isWarmup).map((set) => `${set.weightKg ? `${set.weightKg}kg` : info && isBodyweightExercise(info) ? '맨몸' : '무게 미입력'} × ${set.reps}회${set.rpe ? ` · RPE ${set.rpe}` : ''}`).join(' / ')}</div></div>;
          })}
        </div>
        <div className="card"><b>오늘 사용한 근육</b><BodyMap primary={[...new Set(s.exercises.flatMap((e) => EXERCISE_BY_ID.get(e.exerciseId)?.primary ?? []))]} secondary={[...new Set(s.exercises.flatMap((e) => EXERCISE_BY_ID.get(e.exerciseId)?.secondary ?? []))]} size={220} /><p className="tiny muted">완료한 운동의 일반적인 주동근·보조근을 표시해요. 실제 자극을 측정한 결과는 아닙니다.</p></div>
        <details className="card"><summary className="bold">성장과 성취 보기 · +{gained.total} XP</summary><div className="stack" style={{ marginTop: 12 }}>
        {levelUps.length > 0 && (
          <div className="card gold">
            <b>🎉 레벨 업!</b>
            {levelUps.map((l) => (
              <div key={l.m} className="row between" style={{ marginTop: 6 }}>
                <span className="bold">{MUSCLE_KO[l.m]}</span>
                <span className="num bold">Lv.{l.from} → Lv.{l.to}</span>
              </div>
            ))}
          </div>
        )}

        <div className="card">
          <b>부위별 획득 XP</b>
          <div className="stack" style={{ gap: 8, marginTop: 10 }}>
            {topMuscles.map(([m, v]) => (
              <div key={m}>
                <div className="row between small"><span className="bold">{MUSCLE_KO[m]}</span><span className="num">+{v}</span></div>
                <div className="xp-bar" style={{ height: 8 }}><div style={{ width: `${Math.min(100, (v / topMuscles[0]![1]) * 100)}%` }} /></div>
              </div>
            ))}
          </div>
        </div>

        {(newQuests.length > 0 || prs.length > 0 || newBadges.length > 0) && (
          <div className="card">
            {newQuests.map((q) => <div key={q.id} className="row between small" style={{ padding: '4px 0' }}><span>📜 퀘스트 완료: <b>{q.title}</b></span><span className="tag gold">+{q.xp}</span></div>)}
            {prs.map((p) => <div key={p.exerciseId} className="row between small" style={{ padding: '4px 0' }}><span>🏆 개인 기록: <b>{EXERCISE_BY_ID.get(p.exerciseId)!.nameKo}</b></span><span className="num">{p.e1rm}kg</span></div>)}
            {newBadges.map((a) => <div key={a.id} className="small" style={{ padding: '4px 0' }}>{a.emoji} 업적 달성: <b>{a.name}</b> · {a.desc}</div>)}
          </div>
        )}

        </div></details>

        <div className="card">
          <b>오늘 강도는?</b>
          <div className="row" style={{ marginTop: 10 }}>
            {FEELINGS.map((f) => (
              <button key={f.v} className={`chip grow ${s.feeling === f.v ? 'on' : ''}`} style={{ textAlign: 'center' }}
                onClick={() => update((d) => ({ ...d, sessions: d.sessions.map((x) => (x.id === id ? { ...x, feeling: f.v } : x)) }))}>
                {f.emoji} {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="bottom-cta"><button className="btn primary block" onClick={onClose}>확인</button></div>
    </div>
  );
}
