import { useEffect, useRef, useState } from 'react';
import { validateCoachChange } from '@core';
import { analyzeComposition, type BodyComposition } from '../composition.ts';
import { owunFeedback } from '../owunFeedback.ts';
import { parseCompositionText, validDate } from '../compositionOcr.ts';
import { uid, useStore, setSelectedProgram, type AppData } from '../store.tsx';
import { OwunMascot } from './OwunMascot.tsx';

type Fields = { date: string; weightKg: string; muscleKg: string; fatKg: string; fatPercent: string; waterL: string; note: string };
const empty: Fields = { date: '', weightKg: '', muscleKg: '', fatKg: '', fatPercent: '', waterL: '', note: '' };
const specs = [ ['weightKg','체중 (kg)',20,300], ['muscleKg','골격근량 (kg)',1,100], ['fatKg','체지방량 (kg)',0.1,200], ['fatPercent','체지방률 (%)',1,75], ['waterL','체수분 (L)',5,100] ] as const;
const snapshot = (d: AppData) => JSON.stringify({ profile: d.profile, program: d.program, selectedPlanId: d.selectedPlanId, active: d.active, sessions: d.sessions, compositionRecords: d.compositionRecords });

export function Composition() {
  const { data, update } = useStore();
  const [fields, setFields] = useState<Fields>(empty);
  const [editing, setEditing] = useState<string>();
  const [file, setFile] = useState<File>();
  const [preview, setPreview] = useState('');
  const [state, setState] = useState<'idle'|'loading'|'done'|'error'>('idle');
  const [progress, setProgress] = useState('');
  const [notice, setNotice] = useState('');
  const [pending, setPending] = useState<{ signature: string; index: number; exerciseId: string; sets: number; description: string; reason: string }>();
  const formRef = useRef<HTMLDetailsElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const runId = useRef(0);
  const worker = useRef<{ terminate: () => Promise<unknown> }>();
  useEffect(() => () => { runId.current++; void worker.current?.terminate(); }, []);
  useEffect(() => { if (!file) { setPreview(''); return; } const url = URL.createObjectURL(file); setPreview(url); return () => URL.revokeObjectURL(url); }, [file]);
  const records = [...(data.compositionRecords ?? [])].sort((a,b) => b.date.localeCompare(a.date));
  const analysis = analyzeComposition(data);
  const feedback = owunFeedback(data.compositionRecords ?? [], analysis.trend.status, new Date(), analysis.recentWorkouts, analysis.tiredWorkouts);
  const set = (key: keyof Fields, value: string) => setFields(previous => ({ ...previous, [key]: value }));
  const populated = specs.some(([key]) => fields[key].trim() !== '');
  const numericValid = specs.every(([key,,min,max]) => !fields[key].trim() || (Number.isFinite(Number(fields[key])) && Number(fields[key]) >= min && Number(fields[key]) <= max));
  const canSave = validDate(fields.date) && populated && numericValid;
  const read = async () => {
    if (!file || state === 'loading') return;
    const id = ++runId.current; setState('loading'); setProgress('문자 인식 구성 요소를 준비하고 있어요.');
    try {
      const { createWorker } = await import('tesseract.js');
      const w = await createWorker('kor+eng', 1, { logger: info => { if (runId.current === id) setProgress(`${info.status} ${Math.round((info.progress ?? 0) * 100)}%`); } });
      if (runId.current !== id) { await w.terminate(); return; }
      worker.current = w;
      const result = await w.recognize(file);
      if (runId.current !== id) return;
      const extracted = parseCompositionText(result.data.text);
      setFields(previous => ({ ...previous, ...Object.fromEntries(Object.entries(extracted).map(([key, value]) => [key, String(value)])) }));
      setState('done'); setNotice('읽은 값이 정확한지 사진과 비교해 확인해 주세요. 비어 있는 항목은 직접 입력할 수 있어요.');
    } catch { if (runId.current === id) { setState('error'); setNotice('사진을 읽지 못했어요. 직접 입력하거나 더 선명한 사진을 선택해 주세요.'); } }
    finally { if (runId.current === id) { await worker.current?.terminate(); worker.current = undefined; } }
  };
  const chooseFile = (f?: File) => {
    runId.current++; void worker.current?.terminate(); worker.current = undefined; setState('idle'); setNotice('');
    if (f && (!f.type.startsWith('image/') || f.size > 12 * 1024 * 1024)) { setFile(undefined); setNotice('12MB 이하 이미지 파일을 선택해 주세요.'); return; }
    if (!f && fileInput.current) fileInput.current.value = '';
    setFile(f);
  };
  const save = () => {
    if (!canSave) return;
    const record: BodyComposition = { id: editing ?? uid(), date: fields.date };
    for (const [key] of specs) if (fields[key].trim()) record[key] = Number(fields[key]);
    if (fields.note.trim()) record.note = fields.note.trim().slice(0, 200);
    update(d => ({ ...d, compositionRecords: [...(d.compositionRecords ?? []).filter(r => r.id !== record.id), record] }));
    setFields(empty); setEditing(undefined); chooseFile(); setPending(undefined); setNotice('확인한 체성분 기록을 저장했어요.');
  };
  const edit = (record: BodyComposition) => {
    if (formRef.current) { formRef.current.open = true; formRef.current.scrollIntoView({ behavior: 'smooth' }); }
    setEditing(record.id); setFields({ date: record.date, weightKg: record.weightKg?.toString() ?? '', muscleKg: record.muscleKg?.toString() ?? '', fatKg: record.fatKg?.toString() ?? '', fatPercent: record.fatPercent?.toString() ?? '', waterL: record.waterL?.toString() ?? '', note: record.note ?? '' });
  };
  const apply = () => {
    if (!pending || data.active || !data.profile || !data.program || snapshot(data) !== pending.signature) { setPending(undefined); setNotice('기록 또는 루틴이 바뀌어 제안이 만료됐어요. 다시 확인해 주세요.'); return; }
    const day = data.program.days[pending.index]; if (!day) return;
    const change = { action: 'reduce', exerciseId: pending.exerciseId, sets: pending.sets };
    const checked = validateCoachChange(change, day, data.profile);
    if (!checked.ok) { setPending(undefined); setNotice(checked.reason); return; }
    const signature = pending.signature;
    update(d => {
      if (snapshot(d) !== signature || d.active || !d.profile || !d.program) return d;
      const currentDay = d.program.days[pending.index]; if (!currentDay) return d;
      const result = validateCoachChange(change, currentDay, d.profile); if (!result.ok) return d;
      return setSelectedProgram(d, { ...d.program, days: d.program.days.map((item, i) => i === pending.index ? result.day : item) });
    });
    setPending(undefined); setNotice('선택한 운동 계획에 변경안을 적용했어요.');
  };
  return <div className="composition stack">
    <div className="composition-hero"><div><span className="home-section-kicker">BODY COMPOSITION</span><h2>체성분과 오운 코칭</h2><p>숫자 하나보다 나의 변화와 회복을 함께 살펴봐요.</p></div><OwunMascot size={88} mood="plan" /></div>
    <div className="owun-feedback" aria-label="오운의 체성분 코칭"><div className="owun-feedback-heading"><OwunMascot size={58} mood="plan" /><div><span>오운 코치가 전해요</span><b>{feedback.greeting}</b></div></div><div className="owun-feedback-bubble"><p><strong>잘하고 있어!</strong> {feedback.praise}</p><p><strong>함께 확인하자</strong> {feedback.review}</p><p><strong>다음에는</strong> {feedback.next}</p></div><p className="tiny muted">저장한 기록을 바탕으로 만든 안내예요. 인바디는 추정치이며 의료 진단이 아닙니다.</p></div>
    <details ref={formRef} className="card composition-form"><summary><b>{editing ? '체성분 기록 수정' : '인바디 사진 또는 직접 입력'}</b></summary><div className="stack">
      <p className="small muted">사진은 기기에서만 읽고 저장하지 않아요. 처음 실행할 때 문자 인식 파일 약 10MB 이상을 jsDelivr와 Project Naptha에서 다운로드하며 네트워크 정보가 전달될 수 있어요. 아이폰 지원과 속도는 기기에 따라 달라요.</p>
      <label>인바디 사진 선택 <input ref={fileInput} type="file" accept="image/*" onChange={e => chooseFile(e.target.files?.[0])} /></label>
      {preview && <img className="composition-preview" src={preview} alt="확인할 인바디 결과지" />}
      {file && <button className="btn" disabled={state === 'loading'} onClick={read}>{state === 'loading' ? '기기에서 읽는 중…' : '사진에서 수치 읽기'}</button>}
      {state === 'loading' && <p role="status" className="small">{progress}</p>}
      <p className="small muted">인식은 틀릴 수 있어요. 사진과 모든 값을 비교한 후 저장해 주세요. 빈 항목은 저장하지 않아요.</p>
      <label>측정일 <input type="date" value={fields.date} onChange={e => set('date', e.target.value)} /></label>
      <div className="composition-grid">{specs.map(([key,label,min,max]) => <label key={key}>{label}<input type="number" inputMode="decimal" min={min} max={max} step="0.1" value={fields[key]} onChange={e => set(key,e.target.value)} /></label>)}</div>
      <label>측정 조건 메모 (선택)<input maxLength={200} value={fields.note} onChange={e => set('note',e.target.value)} placeholder="측정 시간이나 컨디션" /></label>
      {!numericValid && <p role="alert">측정 단위와 입력값을 확인해 주세요.</p>}
      <button className="btn primary block" disabled={!canSave} onClick={save}>값을 확인하고 저장</button>{editing && <button className="btn block" onClick={() => { setEditing(undefined); setFields(empty); }}>수정 취소</button>}
    </div></details>
    {notice && <p className="journey-success" role="status">{notice}</p>}
    {records.length > 0 && <><div className="card composition-analysis stack"><b>오운의 변화 살펴보기</b><p>{analysis.trend.message}</p><p className="small muted">{analysis.signals.join(' · ')}</p><p className="small muted">최근 4~8주와 반복 측정을 보수적으로 비교해요. 이 안내는 고정 규칙을 사용하며 측정 시간·수분·생리 등 조건과 개인차에 따라 달라질 수 있어요. 진단이 아닙니다.</p>{analysis.trend.status === 'review' && <p className="small">회복·영양·측정 조건과 운동 수행 기록을 먼저 검토하세요. 지방 감소만을 이유로 운동량을 늘리지 않아요.</p>}{analysis.pain && <p className="small">통증이 있는 동작은 중단하고 지속되거나 심해지면 전문가와 상담하세요.</p>}{analysis.proposal && !pending && <button className="btn" onClick={() => setPending({ ...analysis.proposal!, signature: snapshot(data) })}>회복을 위한 루틴 조정안 보기</button>}{pending && <div className="composition-proposal"><b>다음 운동 변경안</b><p>{pending.description}</p><p className="small muted">{pending.reason} 한 운동의 세트만 줄이는 제안이에요. 선택한 계획에만 적용됩니다.</p><button className="btn primary" onClick={apply}>이 변경 적용</button> <button className="btn" onClick={() => setPending(undefined)}>유지하기</button></div>}</div>
    <div className="card stack"><b>체성분 기록</b>{records.map(r => <div className="composition-record" key={r.id}><div><b>{r.date}</b><p className="small muted">{[r.weightKg != null && `체중 ${r.weightKg}kg`, r.muscleKg != null && `골격근 ${r.muscleKg}kg`, r.fatKg != null && `체지방 ${r.fatKg}kg`, r.fatPercent != null && `체지방률 ${r.fatPercent}%`].filter(Boolean).join(' · ')}</p>{r.note && <p className="small muted">{r.note}</p>}</div><div className="row"><button className="btn sm" onClick={() => edit(r)}>수정</button><button className="btn sm" onClick={() => { if (confirm('이 체성분 기록을 삭제할까요?')) { update(d => ({ ...d, compositionRecords: (d.compositionRecords ?? []).filter(x => x.id !== r.id) })); setPending(undefined); } }}>삭제</button></div></div>)}</div></>}
  </div>;
}
