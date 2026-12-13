import { useState } from 'react';
import { cardioAdvice, CARDIO_LABELS } from '../cardio.ts';
import { uid, useStore, type CardioSession } from '../store.tsx';

export function Cardio() {
  const { data, update } = useStore();
  const [activity, setActivity] = useState<CardioSession['activity']>('walk');
  const [minutes, setMinutes] = useState('');
  const [tired, setTired] = useState(false);
  const [pain, setPain] = useState(false);
  const [strengthToday, setStrengthToday] = useState(() => data.sessions.some(s => s.endedAt && new Date(s.endedAt).toDateString() === new Date().toDateString()));
  const [rpe, setRpe] = useState('');
  const [talk, setTalk] = useState<'' | NonNullable<CardioSession['talk']>>('');
  const [editing, setEditing] = useState<string>();
  const n = Number(minutes);
  const valid = minutes !== '' && Number.isFinite(n) && n > 0 && n <= 300 && (rpe === '' || (Number.isInteger(Number(rpe)) && Number(rpe) >= 1 && Number(rpe) <= 10));
  return <div className="card stack cardio-card"><div><b>유산소 계획과 기록</b><p className="small muted">이용 가능한 활동을 직접 선택해요. 계획은 참고용이며 놓친 운동은 몰아서 하지 않아도 돼요.</p></div>
    <label>활동 <select value={activity} onChange={e => setActivity(e.target.value as CardioSession['activity'])}>{Object.entries(CARDIO_LABELS).map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select></label>
    <p className="tiny muted">사이클·일립티컬·수영은 실제 이용 가능 여부를 직접 확인해 주세요.</p>
    <label>운동 시간 (분) <input type="number" min="1" max="300" inputMode="numeric" value={minutes} onChange={e => setMinutes(e.target.value)} /></label>
    <label><input type="checkbox" checked={tired} onChange={e => setTired(e.target.checked)} /> 하체가 피곤해요</label>
    <label><input type="checkbox" checked={pain} onChange={e => setPain(e.target.checked)} /> 활동 중 통증이 있어요</label>
    <label><input type="checkbox" checked={strengthToday} onChange={e => setStrengthToday(e.target.checked)} /> 같은 날 근력 운동도 해요</label>
    {valid && <p className="small" role="status">{cardioAdvice({ activity, minutes:n, tired, pain, strengthToday })}</p>}
    <label>운동 강도 RPE 1~10 (선택) <input type="number" min="1" max="10" value={rpe} onChange={e => setRpe(e.target.value)} /></label>
    <label>대화 가능 정도 (선택) <select value={talk} onChange={e => setTalk(e.target.value as typeof talk)}><option value="">선택 안 함</option><option value="easy">편하게 대화 가능</option><option value="limited">짧게 말할 수 있음</option><option value="difficult">말하기 어려움</option></select></label>
    <p className="tiny muted">운동을 마친 뒤 실제 수행 시간과 강도를 기록해 주세요. 통증 중 운동을 권하지 않아요.</p>
    <button className="btn primary block" disabled={!valid} onClick={() => { if (!valid) return; const record: CardioSession = { id: editing ?? uid(), at: editing ? (data.cardioSessions ?? []).find(x => x.id === editing)?.at ?? Date.now() : Date.now(), activity, minutes:n, ...(rpe ? { rpe: Number(rpe) } : {}), ...(talk ? { talk } : {}), ...(pain ? { pain: true } : {}), ...(tired ? { tired: true } : {}) }; update(d => ({ ...d, cardioSessions: [...(d.cardioSessions ?? []).filter(x => x.id !== record.id), record] })); setEditing(undefined); setMinutes(''); setRpe(''); setTalk(''); setPain(false); setTired(false); }}>{editing ? '기록 수정' : '운동 완료 기록'}</button>
    <div><b className="small">최근 유산소 기록</b>{(data.cardioSessions ?? []).length ? [...(data.cardioSessions ?? [])].sort((a,b) => b.at-a.at).slice(0,5).map(c => <div key={c.id} className="row between small"><span>{new Date(c.at).toLocaleDateString('ko-KR')} · {CARDIO_LABELS[c.activity]} {c.minutes}분{c.rpe ? ` · RPE ${c.rpe}` : ''}{c.pain ? ' · 통증 기록' : ''}</span><button className="btn sm" onClick={() => { setEditing(c.id); setActivity(c.activity); setMinutes(String(c.minutes)); setRpe(c.rpe?.toString() ?? ''); setTalk(c.talk ?? ''); setPain(!!c.pain); setTired(!!c.tired); }}>수정</button></div>) : <p className="small muted">아직 기록이 없어요.</p>}</div>
  </div>;
}
