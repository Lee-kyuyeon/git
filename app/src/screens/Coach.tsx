import { OwunMascot } from '../components/OwunMascot.tsx';
import { useEffect, useRef, useState } from 'react';
import { EXERCISE_BY_ID, validateCoachChange, type ProgramDay, type CoachChange } from '@core';
import { setSelectedProgram, useStore } from '../store.tsx';
import { coachContext, daySummary, parseCoachOutput } from '../coach.ts';
import { personalCoachReport, personalCoachSnapshot } from '../personalCoach.ts';
import { completedSessions, nextDayIndex } from '../logic.ts';
import { localModelSession } from '../data/localModelSession.ts';
import { requestModelPersistence } from '../data/modelAssets.ts';

type Message = { role: 'user' | 'assistant'; text: string };
type Pending = { day: ProgramDay; description: string; snapshot: string; index: number; change: unknown };

export function Coach({ onBack }: { onBack: () => void }) {
  const { data, update } = useStore();
  const [messages, setMessages] = useState<Message[]>(() => data.settings.saveCoachChat ? (data.coachMessages ?? []) : []);
  const [input, setInput] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'thinking' | 'error'>(() => localModelSession.getSnapshot().status);
  const [progress, setProgress] = useState(() => localModelSession.getSnapshot().progress);
  const [modelStorage, setModelStorage] = useState(() => localModelSession.getSnapshot().storage);
  const [modelError, setModelError] = useState(() => localModelSession.getSnapshot().reason);
  const [pending, setPending] = useState<Pending>();
  const [healthPending, setHealthPending] = useState<{ index: number; change: CoachChange; description: string; reason: string; snapshot: string }>();
  const dataRef = useRef(data); dataRef.current = data;
  const querySnapshot = useRef<{ index: number; snapshot: string }>();
  const saved = data.settings.saveCoachChat ?? false;
  const append = (message: Message) => {
    setMessages((previous) => {
      const next = [...previous, message].slice(-40);
      if (dataRef.current.settings.saveCoachChat) update((d) => ({ ...d, coachMessages: next }));
      return next;
    });
  };
  useEffect(() => { void localModelSession.refreshStorage(); return localModelSession.subscribe((snapshot, message) => {
    setProgress(snapshot.progress);
    setModelStorage(snapshot.storage);
    setModelError(snapshot.reason);
    if (snapshot.status !== 'ready') setStatus(snapshot.status);
    else if (!message || message.type === 'ready') setStatus('ready');
    if (!message) return;
    if (message.type === 'error' && message.phase === 'ask') { setStatus('ready'); append({ role: 'assistant', text: '응답을 생성하지 못했어요. 다시 시도해 주세요.' }); return; }
      if (message.type !== 'result') return;
      setStatus('ready');
      const answer = parseCoachOutput(message.text);
      const current = dataRef.current;
      const query = querySnapshot.current;
      if (!answer || !current.program || !current.profile || !query || JSON.stringify({ profile: current.profile, program: current.program, active: current.active }) !== query.snapshot) { append({ role: 'assistant', text: '응답을 확인할 수 없거나 데이터가 바뀌었습니다. 다시 질문해 주세요.' }); return; }
      const day = current.program.days[query.index]!;
      if (answer.intent === 'today') append({ role: 'assistant', text: daySummary(day) });
      else if (answer.intent === 'history') {
        const last = completedSessions(current).slice(-1)[0];
        append({ role: 'assistant', text: last ? `최근 완료 기록\n${last.exercises.map((e) => `${EXERCISE_BY_ID.get(e.exerciseId)?.nameKo ?? e.exerciseId}: ${e.sets.filter((x) => x.done && !x.isWarmup).map((x) => `${x.weightKg}kg × ${x.reps}회${x.rpe ? ` (RPE ${x.rpe})` : ''}`).join(', ') || '본세트 기록 없음'}`).join('\n')}` : '완료된 운동 기록이 없습니다.' });
      } else if (answer.intent === 'swap' || answer.intent === 'reduce' || answer.intent === 'remove') {
        if (current.active) { append({ role: 'assistant', text: '진행 중인 운동이 있어 루틴 변경을 제안하지 않습니다. 운동을 마친 뒤 다시 요청해 주세요.' }); return; }
        const result = validateCoachChange({ ...answer, action: answer.intent }, day, current.profile);
        if (!result.ok) append({ role: 'assistant', text: `변경안을 적용할 수 없습니다. ${result.reason} 운동 이름이나 원하는 변경을 구체적으로 알려 주세요.` });
        else { setPending({ ...result, snapshot: query.snapshot, index: query.index, change: { ...answer, action: answer.intent } }); append({ role: 'assistant', text: '확인할 수 있는 변경안을 준비했습니다. 아래에서 내용을 검토해 주세요.' }); }
      } else append({ role: 'assistant', text: '현재는 오늘의 루틴, 최근 운동 기록, 운동 교체·제외·세트 줄이기 요청을 지원합니다. 운동 이름과 함께 다시 말씀해 주세요.' });
  }); }, []);
  const load = () => { requestModelPersistence(); localModelSession.load(); };
  const send = () => {
    const text = input.trim().slice(0, 500);
    if (!text || status === 'loading' || status === 'thinking' || !data.profile || !data.program) return;
    setInput(''); setPending(undefined); setHealthPending(undefined); append({ role: 'user', text });
    if (/통증|아프|아파|저림|부상|어지|생리.*(이상|악화)/.test(text)) {
      append({ role: 'assistant', text: '통증이나 불편이 있는 동작은 중단하세요. 증상이 지속되거나 심하면 의료 전문가와 상담하세요. 이 코치는 진단하지 않습니다.' }); return;
    }
    if (/인바디|체성분|체지방|근육량|식단|영양|단백질|먹|음식|칼로리|다이어트|섭취|피곤|피로|회복|컨디션|루틴.*(조정|변경|추천|바꿔)|운동.*(조정|추천|계획|변경|바꿔)/.test(text)) {
      const report = personalCoachReport(data);
      append({ role: 'assistant', text: report.text });
      if (report.proposal) setHealthPending({ ...report.proposal, snapshot: personalCoachSnapshot(data) });
      return;
    }
    if (status !== 'ready') { append({ role: 'assistant', text: '인바디·식단 분석은 바로 이용할 수 있어요. 그 밖의 자유 대화는 아래 모델을 먼저 실행해 주세요.' }); return; }
    const index = nextDayIndex(data);
    querySnapshot.current = { index, snapshot: JSON.stringify({ profile: data.profile, program: data.program, active: data.active }) };
    const selectedPlan = data.plans?.find((plan) => plan.id === data.selectedPlanId);
    const coachProfile = selectedPlan ? { ...data.profile, goal: selectedPlan.goal, daysPerWeek: selectedPlan.program.days.length, minutesPerSession: selectedPlan.minutesPerSession } : data.profile;
    const context = coachContext(data.program.days[index]!, coachProfile, data.sessions);
    setStatus('thinking');
    if (!localModelSession.post({ type: 'ask', prompt: JSON.stringify({ context, question: text }) })) setStatus('error');
  };
  const apply = () => {
    if (!pending) return;
    const current = dataRef.current;
    if (!current.profile || !current.program || current.active || JSON.stringify({ profile: current.profile, program: current.program, active: current.active }) !== pending.snapshot) { setPending(undefined); append({ role: 'assistant', text: '루틴이나 프로필이 변경되어 제안이 만료됐습니다.' }); return; }
    const checked = validateCoachChange(pending.change, current.program.days[pending.index]!, current.profile);
    if (!checked.ok) { setPending(undefined); append({ role: 'assistant', text: checked.reason }); return; }
    update((d) => d.program ? setSelectedProgram(d, { ...d.program, days: d.program.days.map((day, i) => i === pending.index ? checked.day : day) }) : d);
    setPending(undefined); append({ role: 'assistant', text: '루틴 변경을 적용했습니다. 새 운동의 무게는 직접 확인해 주세요.' });
  };
  const applyHealth = () => {
    if (!healthPending) return;
    const current = dataRef.current;
    if (current.active || !current.profile || !current.program || personalCoachSnapshot(current) !== healthPending.snapshot) { setHealthPending(undefined); append({ role: 'assistant', text: '기록이나 루틴이 바뀌어 제안이 만료됐어요. 다시 분석해 주세요.' }); return; }
    const fresh = personalCoachReport(current).proposal;
    if (!fresh || fresh.index !== healthPending.index || JSON.stringify(fresh.change) !== JSON.stringify(healthPending.change)) { setHealthPending(undefined); append({ role: 'assistant', text: '현재 기록에 맞는 제안이 아니어서 적용하지 않았어요.' }); return; }
    const change = fresh.change;
    const checked = validateCoachChange(change, current.program.days[fresh.index]!, current.profile);
    if (!checked.ok) { setHealthPending(undefined); append({ role: 'assistant', text: checked.reason }); return; }
    const signature = healthPending.snapshot;
    update(d => {
      if (d.active || !d.profile || !d.program || personalCoachSnapshot(d) !== signature) return d;
      const day = d.program.days[fresh.index]; if (!day) return d;
      const result = validateCoachChange(change, day, d.profile); if (!result.ok) return d;
      return setSelectedProgram(d, { ...d.program, days: d.program.days.map((item, i) => i === fresh.index ? result.day : item) });
    });
    setHealthPending(undefined); append({ role: 'assistant', text: '확인한 변경안을 선택된 운동 계획에 적용했어요.' });
  };
  return <div className="screen"><div className="stack">
    <div className="row"><button className="icon-btn" aria-label="뒤로" onClick={onBack}>‹</button><div className="title">로컬 AI 코치</div></div>
    <div className="coach-greeting"><OwunMascot size={96} mood="plan" /><div><b>무엇을 도와드릴까요?</b><p>운동 기록을 함께 살펴봐요.</p></div></div>
    <div className="coach-prompts" aria-label="추천 질문">{['인바디와 식단 분석해줘', '루틴 조정 제안해줘', '오늘 운동 알려줘', '최근 운동 기록 보여줘'].map((question) => <button key={question} onClick={() => setInput(question)}>{question}</button>)}</div>
    <div className="coach-conversation" aria-live="polite">{messages.length === 0 && <p className="coach-empty">{status === 'ready' ? '궁금한 운동을 물어보세요.' : '인바디와 식단을 물어보세요. 다른 자유 대화는 모델을 실행한 뒤 이용할 수 있어요.'}</p>}{messages.map((m, i) => <div className={`coach-message ${m.role}`} key={i}><b>{m.role === 'user' ? '나' : '오운 코치'}</b><div>{m.text}</div></div>)}</div>
    {pending && <div className="card"><b>변경안 확인</b><p>{pending.description}</p><p className="small muted">기구와 근육군 조건을 검사했습니다. 목표·회복에 적합한지는 직접 확인하세요. 기존 프로그램의 다음 운동일이 변경됩니다.</p><button className="btn primary" onClick={apply}>이 변경 적용</button><button className="btn" onClick={() => setPending(undefined)}>취소</button></div>}
    {healthPending && <div className="card"><b>다음 운동 변경안</b><p>{healthPending.description}</p><p className="small muted">{healthPending.reason} 기록과 현재 계획을 다시 확인한 뒤 선택한 계획에만 적용합니다.</p><button className="btn primary" onClick={applyHealth}>이 변경 적용</button><button className="btn" onClick={() => setHealthPending(undefined)}>유지하기</button></div>}
    <div className="coach-composer">
    <label className="coach-input">코치에게 질문<textarea rows={2} value={input} maxLength={500} onChange={(e) => setInput(e.target.value)} placeholder="예: 인바디와 식단 분석해줘" /></label>
    <button className="btn primary block" disabled={status === 'loading' || status === 'thinking' || !input.trim()} onClick={send}>보내기</button>
    </div>
    {status === 'loading' && <p className="small muted" role="status">{progress}</p>}
    <details className="card small coach-settings"><summary><b>기기 내 코칭과 모델 설정</b></summary><p>인바디·식단 코칭은 저장된 기록을 기기에서 고정 규칙으로 분석하며 모델 다운로드 없이 이용할 수 있습니다. 다른 자유 대화는 로컬 모델을 사용합니다. 의료 진단은 제공하지 않습니다.</p>
      <p>최초 실행에는 약 750MiB 이상의 모델 다운로드와 여유 공간이 필요합니다. Hugging Face에 모델 파일 요청이 전달되며 네트워크 정보가 제공될 수 있습니다. 화면을 이동해도 준비가 계속됩니다. 이미 저장된 파일은 다시 사용하며, 기기의 저장 공간 관리로 파일이 삭제된 경우 다시 내려받을 수 있습니다. 아이폰 기종에 따라 느리거나 실행되지 않을 수 있습니다.</p>
      {modelStorage === 'available' && <p role="status">모델 파일이 이 기기에 저장되어 있어요. 실행할 때 메모리에 다시 불러옵니다.</p>}
      {modelStorage === 'unavailable' && <p role="status">기기 저장소를 확인할 수 없어요. 브라우저의 저장 공간 설정을 확인해 주세요.</p>}
      {(status === 'idle' || status === 'error') && <button className="btn primary" onClick={load}>{status === 'error' ? '다시 실행' : modelStorage === 'available' ? '저장된 모델 실행' : '모델 준비 및 실행'}</button>}

      {status === 'loading' && <p aria-live="polite">{progress}</p>}
      {status === 'error' && <p role="alert">{modelError === 'network' ? '연결 오류로 모델을 불러오지 못했어요. 네트워크를 확인해 주세요.' : modelError === 'storage' ? '모델 저장소에 접근하지 못했어요. 저장 공간과 브라우저 설정을 확인해 주세요.' : '모델 실행을 완료하지 못했어요. 기기의 사용 가능한 메모리와 저장 공간을 확인해 주세요.'} {modelStorage === 'available' ? '저장된 파일은 확인되어 재실행 시 사용할 수 있어요.' : '필요한 파일이 모두 저장되었는지는 확인되지 않았어요.'} 기존 운동 기능은 계속 이용할 수 있습니다.</p>}
      {(status === 'ready' || status === 'thinking') && <p>모델 준비됨 · {status === 'thinking' ? '생각 중…' : '기기 내 실행'}</p>}
      {(status === 'ready' || status === 'thinking') && modelStorage === 'missing' && <p role="status">모델은 지금 실행 중이지만 파일 저장이 완료되지 않았어요. 저장 공간을 확인해 주세요. 앱을 다시 열 때 파일을 다시 받을 수 있어요.</p>}
      <label className="coach-save-choice"><input type="checkbox" checked={saved} onChange={(e) => { const checked = e.target.checked; update((d) => ({ ...d, settings: { ...d.settings, saveCoachChat: checked }, coachMessages: checked ? messages : undefined })); }} /> 대화 기기에 저장 (백업에도 포함)</label>
      <button className="btn sm" onClick={() => { setMessages([]); setPending(undefined); setHealthPending(undefined); update((d) => ({ ...d, coachMessages: undefined })); }}>대화 지우기</button><p>단백질 참고: <a href="https://pubmed.ncbi.nlm.nih.gov/28642676/" target="_blank" rel="noreferrer">ISSN 운동과 단백질 가이드라인</a>. 음식 기록과 추세는 추정치입니다.</p>
    </details>
  </div></div>;
}

