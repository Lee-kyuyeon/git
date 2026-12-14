import { useEffect, useMemo, useState } from 'react';
import {
  ALL_MUSCLES, EXERCISES, EXERCISE_BY_ID, GUIDES, MUSCLE_INFO, NON_REP_EXERCISES, alternativesFor, isAvailable, isBodyweightExercise, sameMovementPattern,
  type Muscle, type Profile,
} from '@core';
import { Chips, LineChart, Sheet } from './ui.tsx';
import { Anatomy3D } from './Anatomy3D.tsx';
import { ExerciseCoach } from './ExerciseCoach.tsx';
import { BodyMap } from './BodyMap.tsx';
import { EQUIPMENT_KO, JOINT_KO, MUSCLE_KO } from '../labels.ts';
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
          const conflict = profile ? e.stressedJoints.some((joint) => profile.injuries.includes(joint)) : false;
          return (
            <button key={e.id} className="list-row" disabled={action === '＋' && (NON_REP_EXERCISES.has(e.id) || conflict)} onClick={() => onPick(e.id)} style={{ opacity: ok ? 1 : 0.5 }}>
              <span className="grow">
                <b>{e.nameKo}</b>
                <div className="small muted">{e.primary.map((x) => MUSCLE_KO[x]).join(', ')}{ok ? '' : ' · 기구 또는 난이도 확인'}{action === '＋' && NON_REP_EXERCISES.has(e.id) ? ' · 시간·거리 기록 준비 중' : ''}{action === '＋' && conflict ? ' · 불편 부위 확인 필요' : ''}</div>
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
export function ExerciseDetail({ id, onClose, onSwap, onOpenMuscle, safetyProfile }: {
  id: string | null; onClose: () => void; onSwap?: (newId: string) => void; onOpenMuscle?: (m: Muscle) => void; safetyProfile?: Profile;
}) {
  const { data } = useStore();
  const [tab, setTab] = useState<'info' | 'muscle' | 'history' | 'stats'>('info');
  useEffect(() => { setTab('info'); }, [id]);
  const ex = id ? EXERCISE_BY_ID.get(id) : undefined;
  const g = id ? GUIDES[id] : undefined;
  const profile = safetyProfile ?? data.profile;
  const sessions = completedSessions(data);
  const matching = id ? [...sessions].reverse().filter((s) => s.exercises.some((e) => e.exerciseId === id && e.sets.some((set) => set.done && !set.isWarmup))) : [];
  const alts = id && profile ? alternativesFor(id, profile).filter((e) => !e.catalogOnly && !e.stressedJoints.some((j) => profile.injuries.includes(j))).slice(0, 6) : [];
  const hist = id ? e1rmHistory(sessions, id) : [];
  const last = id ? lastTwo(sessions, id)[0] : [];
  const conflicts = ex?.stressedJoints.filter((j) => profile?.injuries.includes(j)) ?? [];
  const guideSource = id ? GUIDE_SOURCES[id] : undefined;
  return <Sheet open={!!ex} onClose={onClose} variant="exercise">
    {ex && g && <div className="exercise-detail light-detail">
      <header className="detail-light-header"><button onClick={onClose} aria-label="운동 상세 닫기">‹</button><strong>운동 안내</strong><span /></header>
      <div className="detail-light-tabs" role="tablist" aria-label="운동 상세 메뉴">
        {([['info', '정보'], ['muscle', '근육'], ['history', '기록'], ['stats', '운동 성과']] as const).map(([value, label]) => <button key={value} role="tab" aria-selected={tab === value} className={tab === value ? 'on' : ''} onClick={() => setTab(value)}>{label}</button>)}
      </div>
      {tab === 'info' && <ExerciseCoach key={ex.id} id={ex.id} hero />}
      <div className="detail-light-body" role="tabpanel">
        <h2>{ex.nameKo}</h2><p className="detail-light-subtitle">{ex.nameEn}</p>
        {conflicts.length > 0 && <p className="detail-light-warning" role="status">{conflicts.map((j) => JOINT_KO[j]).join('·')}에 부담이 갈 수 있어요. 통증이 생기면 멈추세요.</p>}
        {tab === 'info' && <>
          <section className="detail-light-section"><h3>준비 자세</h3><p className="detail-light-subtitle">기구 · {ex.equipment.filter((q) => q !== 'bodyweight').map((q) => EQUIPMENT_KO[q as Exclude<typeof q, 'bodyweight'>]).join(' · ') || '맨몸'}</p><ol className="detail-numbered">{g.setup.map((step, i) => <li key={`${i}-${step}`}><span>{i + 1}</span><p>{step}</p></li>)}</ol><p className="detail-light-subtitle">모델별 조절 방법은 실제 기구의 사용 지침을 확인하세요.</p></section>
          <section className="detail-light-section"><h3>운동 방법</h3><ol className="detail-numbered">{g.steps.map((step, i) => <li key={`${i}-${step}`}><span>{i + 1}</span><p>{step}</p></li>)}</ol></section>
          <section className="detail-light-section"><h3>힘주는 부위와 호흡</h3><p>{g.feel}</p><p>{g.breath ?? '이 종목의 호흡 방법은 검증 대기 중이에요.'}</p></section>
          <section className="detail-light-section"><h3>주의사항</h3><ul>{g.mistakes.map((mistake) => <li key={mistake}>{mistake}</li>)}</ul><p>통증이 생기면 동작을 멈추세요.</p></section>
          <p className="detail-light-source">{guideSource ? <>기존 부분 대조 기록: <a href={guideSource.url} target="_blank" rel="noopener noreferrer">{guideSource.name ?? 'ACE'} 자료</a>의 {guideSource.scope}. 개인별 안전성과 전체 설명을 검증한 것은 아닙니다.</> : '운동 설명의 공식 자료 교차 검증은 진행 중입니다.'}</p>
          {alts.length > 0 && onSwap && <details className="detail-alternatives"><summary>대체 운동 보기</summary><p className="tiny muted">비슷한 근육을 쓰는 후보예요. 동작과 기구의 차이를 확인하고 통증이 있으면 멈추세요.</p>{alts.map((a) => <div key={a.id} className="list-row"><span className="grow small">{a.nameKo}{id && !sameMovementPattern(id, a.id) && ' · 동작 유사성 확인 필요'}</span><button className="btn sm" onClick={() => onSwap(a.id)}>바꾸기</button></div>)}</details>}
        </>}
        {tab === 'muscle' && <section className="detail-light-section"><h3>사용 근육</h3><BodyMap primary={ex.primary} secondary={ex.secondary} size={180} onTap={onOpenMuscle} /><p className="detail-light-subtitle">일반적인 위치를 나타낸 지도예요. 실제 근육 활성도를 측정한 결과는 아닙니다.</p><p><b>주동근</b> · {ex.primary.map((m) => MUSCLE_KO[m]).join(' · ')}</p>{ex.secondary.length > 0 && <p><b>보조근</b> · {ex.secondary.map((m) => MUSCLE_KO[m]).join(' · ')}</p>}</section>}
        {tab === 'history' && <section className="detail-light-section"><h3>나의 기록</h3>{matching.length ? matching.map((session) => <div key={session.id} className="detail-history"><b>{fmtDate(session.startedAt)}</b>{session.exercises.filter((e) => e.exerciseId === id).map((e, i) => <p key={i}>{e.sets.filter((set) => set.done && !set.isWarmup).map((set) => `${set.weightKg ? `${fmtKg(set.weightKg)}kg` : isBodyweightExercise(ex) ? '맨몸' : '무게 미입력'} × ${set.reps}회`).join(' · ')}</p>)}</div>) : <p>아직 이 운동을 기록하지 않았어요.</p>}</section>}
        {tab === 'stats' && <section className="detail-light-section"><h3>운동 성과</h3><p>운동 기록 <b>{matching.length}회</b></p>{last.length > 0 && <p>최근 기록 · {last.map((set) => `${fmtKg(set.weightKg)}kg × ${set.reps}회`).join(' · ')}</p>}<h3>추정 1RM 변화</h3><LineChart points={hist} height={160} /><p className="detail-light-subtitle">입력한 무게와 반복 횟수를 기반으로 추정한 값이에요.</p></section>}
      </div>
    </div>}
  </Sheet>;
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
