import { OwunMascot } from '../components/OwunMascot.tsx';
import { useRef, useState } from 'react';
import { useStore } from '../store.tsx';
import { useNow } from '../hooks.ts';
import { healthInsights } from '../healthInsights.ts';
import { Cardio } from '../components/Cardio.tsx';
type Page = 'diary' | 'report' | 'fast' | 'cardio';
const moods = ['😊', '🙂', '😐', '😣', '😴'];
const tags = ['운동', '수면 부족', '피로', '근육통', '생리', '배변', '기타'];
const weekdays = ['일', '월', '화', '수', '목', '금', '토'];
function localDate(d: Date) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function duration(start: number, end: number) { const minutes = Math.floor(Math.max(0, end - start) / 60000); return `${Math.floor(minutes / 60)}시간 ${minutes % 60}분`; }
export function Wellness({ onBack, initialPage = 'diary' }: { onBack: () => void; initialPage?: 'diary' | 'cardio' }) {
  const { data, update } = useStore();
  const now = useNow(1000);
  const [page, setPage] = useState<Page>(initialPage);
  const [reportDays, setReportDays] = useState<7 | 28>(7);
  const [date, setDate] = useState(localDate(new Date()));
  const [editing, setEditing] = useState(false);
  const [mood, setMood] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [sleep, setSleep] = useState('');
  const [note, setNote] = useState('');
  const originalEntry = useRef('');
  const [draftConflict, setDraftConflict] = useState(false);
  const [day, setDay] = useState(new Date().getDay());
  const [hours, setHours] = useState(() => data.fasting?.schedule?.[new Date().getDay()]?.toString() ?? '');
  const entry = (data.diary ?? []).find((e) => e.date === date);
  const fasting = data.fasting ?? { history: [] };
  const health = healthInsights(data, new Date(now), reportDays);
  const weeklyGoal = data.plans?.find(plan => plan.id === data.selectedPlanId)?.daysPerWeek ?? data.profile?.daysPerWeek;
  const cardioInPeriod = (data.cardioSessions ?? []).filter(c => c.at <= now && c.at >= now - reportDays * 86400000);
  const startEdit = () => { originalEntry.current = JSON.stringify(entry ?? null); setDraftConflict(false); setMood(entry?.mood ?? ''); setSelected(entry?.tags ?? []); setSleep(entry?.sleepHours?.toString() ?? ''); setNote(entry?.note ?? ''); setEditing(true); };
  const saveEntry = () => {
    if (JSON.stringify(entry ?? null) !== originalEntry.current) { setDraftConflict(true); return; }
    const sleepHours = sleep.trim() ? Number(sleep) : undefined;
    if (sleepHours !== undefined && (!Number.isFinite(sleepHours) || sleepHours < 0 || sleepHours > 24)) return;
    update((d) => ({ ...d, diary: [...(d.diary ?? []).filter((e) => e.date !== date), { date, mood: mood || undefined, sleepHours, tags: selected, note: note.trim().slice(0, 1000) }] })); setEditing(false);
  };
  return <div className="screen"><div className="stack">
    <div className="row"><button className="icon-btn" aria-label="뒤로" onClick={onBack}>‹</button><div className="title">나의 하루</div></div>
    <div className="wellness-greeting"><div><b>차곡차곡, 나의 하루</b><p>오늘의 기분부터 운동까지 함께 기록해요.</p></div><OwunMascot size={88} mood="rest" /></div>
    <div className="wellness-tabs">{([['diary','스티커 일기'], ['report','주간 리포트'], ['cardio','유산소'], ['fast','단식 기록']] as const).map(([id,label]) => <button className={`chip ${page === id ? 'on' : ''}`} key={id} aria-pressed={page === id} onClick={() => setPage(id)}>{label}</button>)}</div>
    {page === 'cardio' && <Cardio />}
    {page === 'diary' && <div className="card stack">
      <div><b>오늘은 어떤 하루였나요?</b><p className="small muted">기분과 컨디션을 선택해 기록해요. 입력은 모두 선택 사항입니다.</p></div>
      <label>날짜 <input type="date" value={date} onChange={(e) => { setDate(e.target.value); setEditing(false); }} /></label>
      {!editing ? <>{entry ? <div className="wellness-stat"><div className="h2">{entry.mood || '📝'} {entry.tags.join(' · ') || '하루 기록'}</div>{entry.sleepHours !== undefined && <p>수면 {entry.sleepHours}시간</p>}<p style={{ whiteSpace: 'pre-wrap' }}>{entry.note}</p></div> : <p className="small muted">이 날짜에 작성한 일기가 없어요.</p>}<button className="btn primary block" onClick={startEdit}>{entry ? '일기 수정' : '일기 쓰기'}</button>{entry && <button className="btn ghost" onClick={() => { if (confirm('이 날짜의 일기를 삭제할까요?')) update((d) => ({ ...d, diary: (d.diary ?? []).filter((x) => x.date !== date) })); }}>일기 삭제</button>}</> : <>
        <div><b className="small">기분</b><div className="row wrap" style={{ marginTop: 6 }}>{moods.map((m) => <button aria-label={`기분 ${m}`} aria-pressed={mood === m} key={m} className={`chip ${mood === m ? 'on' : ''}`} onClick={() => setMood(mood === m ? '' : m)}>{m}</button>)}</div></div>
        <div><b className="small">스티커</b><div className="row wrap" style={{ marginTop: 6 }}>{tags.map((tag) => <button key={tag} className={`chip ${selected.includes(tag) ? 'on' : ''}`} aria-pressed={selected.includes(tag)} onClick={() => setSelected(selected.includes(tag) ? selected.filter((t) => t !== tag) : [...selected, tag])}>{tag}</button>)}</div></div>
        <label>수면 시간 (선택) <input type="number" min="0" max="24" step="0.5" value={sleep} onChange={(e) => setSleep(e.target.value)} /></label>
        {draftConflict && <p role="alert">다른 화면에서 이 날짜의 일기를 수정했어요. 작성한 내용을 보관한 뒤 취소하고 다시 확인해 주세요.</p>}
        <label>메모 (선택) <textarea maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} /></label>
        <div className="row"><button className="btn primary grow" disabled={!date || (sleep !== '' && (!Number.isFinite(Number(sleep)) || Number(sleep) < 0 || Number(sleep) > 24))} onClick={saveEntry}>저장</button><button className="btn" onClick={() => setEditing(false)}>취소</button></div>
      </>}
    </div>}
    {page === 'report' && <div className="card stack"><div><b>나의 변화 살펴보기</b><p className="small muted">{health.startKey} ~ {health.endKey} · 저장된 기록 기준</p></div>
      <div className="row wrap" aria-label="분석 기간">{([7,28] as const).map(n => <button key={n} className={`chip ${reportDays === n ? 'on' : ''}`} aria-pressed={reportDays === n} onClick={() => setReportDays(n)}>{n === 7 ? '최근 7일' : '최근 28일'}</button>)}</div>
      <div className="overview-grid"><div className="wellness-stat"><span className="tiny">운동 완료</span><div className="h2">{health.sessions}회</div></div><div className="wellness-stat"><span className="tiny">완료 본세트</span><div className="h2">{health.sets}세트</div></div><div className="wellness-stat"><span className="tiny">식단 기록</span><div className="h2">{health.foodDays}일</div></div></div>
      <p className="small">유산소 기록 {cardioInPeriod.length}회 · {cardioInPeriod.reduce((sum, c) => sum + c.minutes, 0)}분 <span className="tiny muted">(직접 기록 기준)</span></p>
      {reportDays === 7 && weeklyGoal !== undefined && <p className="small">최근 7일 완료 {health.sessions}회 · 선택한 계획의 주간 목표 {weeklyGoal}회. 놓친 운동은 무리해서 몰아 하지 않아도 돼요.</p>}
      <p className="small">식단 전체를 기록했다고 확인한 날 {health.completeDays}일{health.proteinAverage !== null ? ` · 확인한 날 평균 단백질 약 ${health.proteinAverage}g` : ' · 3일 이상 확인하면 단백질 평균을 볼 수 있어요.'}</p>
      <p className="small">{health.sleepAverage !== null ? `기록한 ${health.sleepDays}일의 평균 수면 ${health.sleepAverage}시간` : '수면 기록이 없어 평균을 계산하지 않았어요.'}</p>
      <div className="health-composition"><b>체성분 측정값</b>{([['체지방량', health.changes.fat, 'kg'], ['골격근량', health.changes.muscle, 'kg'], ['체지방률', health.changes.fatPercent, '%p']] as const).map(([label, change, unit]) => <p className="small" key={label}>{label}: {change ? `${change.from.value} → ${change.to.value} (${change.delta > 0 ? '+' : ''}${change.delta}${unit}) · ${change.from.date} ~ ${change.to.date}` : '기간 내 비교할 측정값이 부족해요'}</p>)}</div>
      <p className="tiny muted">체성분 차이는 선택한 기간의 측정값 비교이며, 수분과 측정 조건에 따라 변할 수 있어요. 수치만으로 건강이나 운동 효과를 단정하지 않아요. 추정 근력 그래프는 기록 탭에서 볼 수 있어요.</p>
    </div>}
    {page === 'fast' && <div className="card stack"><div><b>선택형 단식 기록</b><p className="small muted">단식을 권장하거나 자동으로 시작하지 않습니다. 어지러움, 지속적인 피로, 운동 능력 저하 또는 생리 변화가 있으면 중단하고 회복과 전문가 상담을 고려하세요. 임신·수유, 섭식 문제나 질환이 있다면 전문가에게 확인하세요.</p></div>
      {fasting.startedAt ? <><div className="wellness-stat"><div className="small">경과 시간</div><div className="title num">{duration(fasting.startedAt, now)}</div><div className="tiny muted">시작 {new Date(fasting.startedAt).toLocaleString('ko-KR')}</div></div><button className="btn primary block" onClick={() => update((d) => { const f = d.fasting; if (!f?.startedAt) return d; return { ...d, fasting: { ...f, startedAt: undefined, history: [...f.history, { startedAt: f.startedAt, endedAt: Date.now() }] } }; })}>단식 종료</button></> : <button className="btn block" onClick={() => update((d) => ({ ...d, fasting: { history: d.fasting?.history ?? [], schedule: d.fasting?.schedule, startedAt: Date.now() } }))}>단식 기록 시작</button>}
      <details><summary className="bold">요일별 개인 계획 (선택)</summary><p className="tiny muted">시간을 저장하는 개인 메모입니다. 타이머가 자동 시작되거나 알림이 발송되지는 않습니다.</p><div className="row wrap" style={{ marginTop: 8 }}>{weekdays.map((w, i) => <button key={w} className={`chip ${day === i ? 'on' : ''}`} onClick={() => { setDay(i); setHours(fasting.schedule?.[i]?.toString() ?? ''); }}>{w}</button>)}</div><label>계획 시간 (시간) <input type="number" min="1" max="24" step="0.5" value={hours} onChange={(e) => setHours(e.target.value)} /></label><button className="btn sm" disabled={!hours || !Number.isFinite(Number(hours)) || Number(hours) <= 0 || Number(hours) > 24} onClick={() => update((d) => ({ ...d, fasting: { ...(d.fasting ?? { history: [] }), schedule: { ...d.fasting?.schedule, [day]: Number(hours) } } }))}>계획 저장</button><button className="btn sm ghost" onClick={() => { update((d) => { const schedule = { ...d.fasting?.schedule }; delete schedule[day]; return { ...d, fasting: { ...(d.fasting ?? { history: [] }), schedule } }; }); setHours(''); }}>계획 삭제</button></details>
      <div><b className="small">최근 기록</b>{fasting.history.length === 0 ? <p className="small muted">아직 기록이 없어요.</p> : fasting.history.slice(-5).reverse().map((f) => <p key={`${f.startedAt}-${f.endedAt}`} className="small">{new Date(f.startedAt).toLocaleDateString('ko-KR')} · {duration(f.startedAt, f.endedAt)}</p>)}</div>
    </div>}
  </div></div>;
}
