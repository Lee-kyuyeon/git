import { useEffect, useMemo, useState } from 'react';
import {
  ALL_MUSCLES, EXERCISES, EXERCISE_BY_ID, GUIDES, MUSCLE_INFO, alternativesFor, isAvailable,
  type Muscle, type Profile,
} from '@core';
import { Chips, LineChart, Sheet } from './ui.tsx';
import { Anatomy3D } from './Anatomy3D.tsx';
import { ExerciseCoach } from './ExerciseCoach.tsx';
import { BodyMap } from './BodyMap.tsx';
import { EQUIPMENT_KO, JOINT_KO, MUSCLE_KO } from '../labels.ts';
import { MOTIONS } from '../data/motion.ts';
import { DEMOS } from '../data/demos.ts';
import { GUIDE_SOURCES } from '../data/guideSources.ts';
import { useStore } from '../store.tsx';
import { completedSessions, e1rmHistory, fmtDate, fmtKg, lastTwo } from '../logic.ts';

export function ExercisePicker({ open, onClose, onPick, profile }: {
  open: boolean; onClose: () => void; onPick: (id: string) => void; profile?: Profile;
}) {
  return (
    <Sheet open={open} onClose={onClose} title="종목 추가">
      <ExerciseList profile={profile} onPick={onPick} />
    </Sheet>
  );
}

/** 운동 도감 목록: 검색 + 부위 필터 */
export function ExerciseList({ profile, onPick, action = '＋' }: { profile?: Profile; onPick: (id: string) => void; action?: string }) {
  const [q, setQ] = useState('');
  const [m, setM] = useState<Muscle | 'all'>('all');
  const list = useMemo(() => EXERCISES
    .filter((e) => (m === 'all' || e.primary.includes(m)) && (q === '' || e.nameKo.includes(q) || e.nameEn.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => Number(profile ? isAvailable(b, profile) : 1) - Number(profile ? isAvailable(a, profile) : 1)),
  [q, m, profile]);
  return (
    <div className="stack">
      <input placeholder="종목 검색 (예: 스쿼트, row)" value={q} onChange={(e) => setQ(e.target.value)} />
      <Chips value={m} onChange={setM}
        options={[{ value: 'all' as const, label: '전체' }, ...ALL_MUSCLES.map((x) => ({ value: x, label: MUSCLE_KO[x] }))]} />
      <div className="card" style={{ padding: '4px 14px' }}>
        {list.map((e) => {
          const ok = profile ? isAvailable(e, profile) : true;
          return (
            <button key={e.id} className="list-row" onClick={() => onPick(e.id)} style={{ opacity: ok ? 1 : 0.5 }}>
              <span className="grow">
                <b>{e.nameKo}</b>
                <div className="small muted">{e.primary.map((x) => MUSCLE_KO[x]).join(', ')}{ok ? '' : ' · 기구 없음'}</div>
              </span>
              {e.lengthBias === 'lengthened' && <span className="tag">늘어난 위치</span>}
              <span className="muted bold">{action}</span>
            </button>
          );
        })}
        {list.length === 0 && <div className="empty">찾는 종목이 없어요</div>}
      </div>
    </div>
  );
}

/** Exercise details keep the demonstration, technique, and personal history separate. */
export function ExerciseDetail({ id, onClose, onSwap, onOpenMuscle }: {
  id: string | null; onClose: () => void; onSwap?: (newId: string) => void; onOpenMuscle?: (m: Muscle) => void;
}) {
  const { data } = useStore();
  const [tab, setTab] = useState<'guide' | 'history' | 'stats'>('guide');
  const [section, setSection] = useState<'tip' | 'how' | 'caution' | 'muscle'>('tip');
  useEffect(() => { setTab('guide'); setSection('tip'); }, [id]);
  const ex = id ? EXERCISE_BY_ID.get(id) : undefined;
  const g = id ? GUIDES[id] : undefined;
  const profile = data.profile;
  const sessions = completedSessions(data);
  const matching = id ? [...sessions].reverse().filter((s) => s.exercises.some((e) => e.exerciseId === id && e.sets.some((set) => set.done && !set.isWarmup))) : [];
  const alts = id && profile ? alternativesFor(id, profile).slice(0, 6) : [];
  const hist = id ? e1rmHistory(sessions, id) : [];
  const last = id ? lastTwo(sessions, id)[0] : [];
  const conflicts = ex?.stressedJoints.filter((j) => profile?.injuries.includes(j)) ?? [];
  const motion = id ? MOTIONS[id] : undefined;
  const demo = id ? DEMOS[id] : undefined;
  const guideSource = id ? GUIDE_SOURCES[id] : undefined;
  return (
    <Sheet open={!!ex} onClose={onClose} variant="exercise">
      {ex && g && <div className="exercise-detail">
        <header className="exercise-detail-header"><button className="exercise-detail-close" onClick={onClose} aria-label="운동 상세 닫기">✕</button></header>
        <ExerciseCoach key={ex.id} id={ex.id} hero />
        <div className="exercise-detail-body">
          <h2 className="exercise-detail-title">{ex.nameKo}</h2>
          <p className="exercise-detail-subtitle">{ex.nameEn}</p>
          <p className="exercise-detail-subtitle">주동근 · {ex.primary.map((m) => MUSCLE_KO[m]).join(' · ')}{ex.secondary.length ? ` / 보조 · ${ex.secondary.map((m) => MUSCLE_KO[m]).join(' · ')}` : ''}</p>
          {conflicts.length > 0 && <p className="detail-warning" role="status">⚠️ {conflicts.map((j) => JOINT_KO[j]).join('·')}에 부담이 갈 수 있어요. 통증 없는 범위에서 가볍게 진행하세요.</p>}
          <div className="exercise-detail-tabs" role="tablist" aria-label="운동 상세 메뉴">
            {([['guide', '설명'], ['history', '나의 기록'], ['stats', '통계']] as const).map(([value, label]) => <button key={value} role="tab" aria-selected={tab === value} className={tab === value ? 'on' : ''} onClick={() => setTab(value)}>{label}</button>)}
          </div>
          <div role="tabpanel">
            {tab === 'guide' && <>
              <div className="exercise-detail-chips" aria-label="설명 항목">
                {([['tip', '팁'], ['how', '설명'], ['caution', '주의사항'], ['muscle', '사용 근육']] as const).map(([value, label]) => <button key={value} className={section === value ? 'on' : ''} aria-pressed={section === value} onClick={() => setSection(value)}>{label}</button>)}
              </div>
              {section === 'tip' && <section className="detail-section"><h3>팁</h3><p>{g.feel}</p>{ex.cues.length > 0 && <ul>{ex.cues.map((cue) => <li key={cue}>{cue}</li>)}</ul>}</section>}
              {section === 'how' && <section className="detail-section"><h3>준비 자세</h3><ul>{g.setup.map((step) => <li key={step}>{step}</li>)}</ul><h3>수행 방법</h3><ol>{g.steps.map((step) => <li key={step}>{step}</li>)}</ol><h3>호흡</h3><p>{g.breath ?? '이 종목의 호흡 방법은 검증 대기 중이에요.'}</p><h3>사용 기구</h3><p>{ex.equipment.filter((q) => q !== 'bodyweight').map((q) => EQUIPMENT_KO[q as Exclude<typeof q, 'bodyweight'>]).join(' · ') || '맨몸'}</p></section>}
              {section === 'caution' && <section className="detail-section"><h3>주의사항</h3>{conflicts.length > 0 && <p>{conflicts.map((j) => JOINT_KO[j]).join('·')}에 부담이 갈 수 있어요.</p>}<ul>{g.mistakes.map((mistake) => <li key={mistake}>{mistake}</li>)}</ul><p>통증이 생기면 동작을 멈추세요.</p></section>}
              {section === 'muscle' && <section className="detail-section"><h3>사용 근육</h3><BodyMap primary={ex.primary} secondary={ex.secondary} size={180} onTap={onOpenMuscle} /><p className="tiny muted">일반적인 위치를 나타낸 지도예요. 모형에 근육 활성도를 표시한 것은 아닙니다.</p><p><b>주동근</b> · {ex.primary.map((m) => MUSCLE_KO[m]).join(' · ')}</p>{ex.secondary.length > 0 && <p><b>보조근</b> · {ex.secondary.map((m) => MUSCLE_KO[m]).join(' · ')}</p>}</section>}
              <div className="detail-source">{guideSource ? <>{guideSource.scope}는 <a href={guideSource.url} target="_blank" rel="noopener noreferrer">{guideSource.name ?? 'ACE'} 자료</a>와 대조했습니다.</> : '운동 설명의 공식 자료 교차 검증은 진행 중입니다.'} {['machine_chest_press', 'machine_shoulder_press', 'lat_pulldown', 'triceps_pushdown'].includes(ex.id) && '기구의 조절 방법은 실제 모델 지침을 확인하세요.'} {motion && <>3D 시범: {motion.source === 'kimorel' ? <a href="https://github.com/alcazardaas/kimorel" target="_blank" rel="noopener noreferrer">Kimorel · CC0 · 검토 전 미리보기</a> : <a href="https://github.com/shlomorsh/desk-break" target="_blank" rel="noopener noreferrer">Desk Break · MIT</a>}</>} {demo && <>영상: Goulart / <a href={`https://wger.de/en/exercise/${demo}/view/`} target="_blank" rel="noopener noreferrer">wger 원본</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a> · 크기 조정 및 무음</>}</div>
              {alts.length > 0 && onSwap && <details className="detail-alternatives"><summary>대체 운동 보기</summary>{alts.map((a) => <div key={a.id} className="list-row"><span className="grow small">{a.nameKo}</span><button className="btn sm" onClick={() => onSwap(a.id)}>바꾸기</button></div>)}</details>}
            </>}
            {tab === 'history' && <section className="detail-section"><h3>나의 기록</h3>{matching.length ? matching.map((session) => <div key={session.id} className="detail-history"><b>{fmtDate(session.startedAt)}</b>{session.exercises.filter((e) => e.exerciseId === id).map((e, i) => <p key={i}>{e.sets.filter((set) => set.done && !set.isWarmup).map((set) => `${fmtKg(set.weightKg)}kg × ${set.reps}회`).join(' · ')}</p>)}</div>) : <p>아직 이 운동을 기록하지 않았어요.</p>}</section>}
            {tab === 'stats' && <section className="detail-section"><h3>운동 통계</h3><p>운동 기록 <b>{matching.length}회</b></p>{last.length > 0 && <p>최근 기록 · {last.map((set) => `${fmtKg(set.weightKg)}kg × ${set.reps}회`).join(' · ')}</p>}<h3>추정 1RM 변화</h3><LineChart points={hist} height={160} /><p className="tiny muted">입력한 무게와 반복 횟수를 기반으로 추정한 값이에요.</p></section>}
          </div>
        </div>
      </div>}
    </Sheet>
  );
}

/** 근육 도감: 해부학 정보, 내 레벨, 이 근육을 쓰는 종목 */
export function MuscleDetail({ muscle, onClose, onOpenExercise, level }: {
  muscle: Muscle | null; onClose: () => void; onOpenExercise: (id: string) => void;
  level?: { level: number; into: number; need: number };
}) {
  const info = muscle ? MUSCLE_INFO[muscle] : undefined;
  const exercises = muscle ? EXERCISES.filter((e) => e.primary.includes(muscle))
    .sort((a, b) => Number(b.lengthBias === 'lengthened') - Number(a.lengthBias === 'lengthened')) : [];
  return (
    <Sheet open={!!muscle} onClose={onClose}>
      {muscle && info && (
        <div className="stack">
          <div className="row between">
            <div>
              <div className="title" style={{ fontSize: 24 }}>{MUSCLE_KO[muscle]}</div>
              <div className="small muted">{info.anatomy}</div>
            </div>
            {level && <span className="lv">Lv.{level.level}</span>}
          </div>
          {level && <div className="xp-bar"><div style={{ width: `${(level.into / level.need) * 100}%` }} /></div>}
          <div className="card">
            <Anatomy3D src={`muscles3d/${muscle}.webp`} alt={`${MUSCLE_KO[muscle]} 3D`} fallback={<BodyMap primary={[muscle]} size={150} />} />
            <p className="tiny muted" style={{ textAlign: 'center' }}>3D 모델: BodyParts3D © DBCLS (CC BY-SA 2.1 JP)</p>
          </div>
          <div className="card">
            <b>구성</b>
            <ul className="bullet small" style={{ marginTop: 6 }}>{info.parts.map((p) => <li key={p}>{p}</li>)}</ul>
            <div className="section-label" style={{ marginTop: 12 }}>하는 일</div>
            <ul className="bullet small" style={{ marginTop: 6 }}>{info.actions.map((p) => <li key={p}>{p}</li>)}</ul>
            <div className="section-label" style={{ marginTop: 12 }}>자극 키우는 요령</div>
            <ul className="bullet small" style={{ marginTop: 6 }}>{info.tips.map((p) => <li key={p}>{p}</li>)}</ul>
            {info.lengthNote && <p className="small" style={{ marginTop: 10 }}>🔬 {info.lengthNote}</p>}
          </div>
          <div className="card" style={{ padding: '12px 14px' }}>
            <b>이 근육을 키우는 종목</b>
            {exercises.map((e) => (
              <button key={e.id} className="list-row" onClick={() => onOpenExercise(e.id)}>
                <span className="grow small"><b>{e.nameKo}</b></span>
                {e.lengthBias === 'lengthened' && <span className="tag">늘어난 위치</span>}
                <span className="muted">›</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </Sheet>
  );
}

/** 운동 화면 안에서 바로 보는 짧은 가이드: 준비 → 동작 → 자극 위치 */
export function InlineGuide({ id }: { id: string }) {
  const g = GUIDES[id];
  if (!g) return null;
  return (
    <div className="inline-guide">
      <div className="tiny bold muted">준비</div>
      <p className="small">{g.setup.join(' · ')}</p>
      <div className="tiny bold muted" style={{ marginTop: 8 }}>동작</div>
      <ol className="steps-list small" style={{ marginTop: 4 }}>{g.steps.map((x) => <li key={x}>{x}</li>)}</ol>
      <div className="small" style={{ marginTop: 8 }}>🎯 <b>{g.feel}</b></div>
      {g.mistakes[0] && <div className="small muted" style={{ marginTop: 4 }}>❌ 피하기: {g.mistakes.join(', ')}</div>}
    </div>
  );
}
