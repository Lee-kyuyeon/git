import { OwunMascot } from '../components/OwunMascot.tsx';
import { useEffect, useRef, useState } from 'react';
import { FOOD_REFERENCES, nutritionFor, type FoodReference } from '../food.ts';
import { uid, useStore } from '../store.tsx';
type Prediction = { label: string; score: number };
export function Food({ onBack }: { onBack: () => void }) {
  const { data, update } = useStore();
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'running' | 'error'>('idle');
  const [progress, setProgress] = useState('');
  const [image, setImage] = useState<File>();
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [reference, setReference] = useState<FoodReference>();
  const [grams, setGrams] = useState('');
  const [error, setError] = useState('');
  const [manual, setManual] = useState(false);
  const [manualName, setManualName] = useState('');
  const [manualKcal, setManualKcal] = useState('');
  const [manualProtein, setManualProtein] = useState('');
  const [manualCarbs, setManualCarbs] = useState('');
  const [manualFat, setManualFat] = useState('');
  const [preview, setPreview] = useState('');
  const [notice, setNotice] = useState('');
  const photoSection = useRef<HTMLDivElement>(null);
  const foodSection = useRef<HTMLDivElement>(null);
  const logSection = useRef<HTMLDivElement>(null);
  const jumpTo = (section: 'photo' | 'manual' | 'log') => {
    if (section === 'manual') setManual(true);
    requestAnimationFrame(() => (section === 'photo' ? photoSection : section === 'manual' ? foodSection : logSection).current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };
  useEffect(() => { if (!image) { setPreview(''); return; } const url = URL.createObjectURL(image); setPreview(url); return () => URL.revokeObjectURL(url); }, [image]);
  const manualValues = [manualKcal, manualProtein, manualCarbs, manualFat];
  const manualValid = !!manualName.trim() && Number.isFinite(Number(grams)) && Number(grams) > 0 && Number(grams) <= 5000 && manualValues.every((v) => v.trim() !== '' && Number.isFinite(Number(v)) && Number(v) >= 0 && Number(v) <= 10000);
  const worker = useRef<Worker>();
  useEffect(() => () => worker.current?.terminate(), []);
  const load = () => {
    worker.current?.terminate();
    const w = new Worker(new URL('../food.worker.ts', import.meta.url), { type: 'module' }); worker.current = w; setStatus('loading');
    w.onerror = () => { setStatus('error'); w.terminate(); };
    w.onmessage = (event: MessageEvent<{ type: string; value?: number; values?: Prediction[] }>) => {
      if (event.data.type === 'progress') setProgress(`모델 파일 ${Math.round(event.data.value ?? 0)}%`);
      if (event.data.type === 'ready') setStatus('ready');
      if (event.data.type === 'result') { const values = event.data.values ?? []; setPredictions(values); setReference(FOOD_REFERENCES.find((item) => item.label === values[0]?.label)); setStatus('ready'); }
      if (event.data.type === 'error') { setStatus('error'); w.terminate(); }
    };
    w.postMessage({ type: 'load' });
  };
  const amount = Number(grams);
  const nutrition = reference && nutritionFor(reference, amount);
  const today = new Date().toDateString();
  const meals = (data.meals ?? []).filter((m) => new Date(m.at).toDateString() === today);
  return <div className="screen"><div className="stack">
    <div className="row"><button className="icon-btn" aria-label="뒤로" onClick={onBack}>‹</button><div className="title">식단 기록</div></div>
    <div className="food-intro"><OwunMascot size={88} /><span>FOOD DIARY</span><h1>오늘은 무엇을 먹었나요?</h1><p>사진을 더하고 음식과 양을 확인해 기록해요.</p></div>
    <nav className="journey-shortcuts" aria-label="식단 기록 방법"><button onClick={() => jumpTo('photo')}>사진으로 찾기 <span>›</span></button><button onClick={() => jumpTo('manual')}>직접 입력 <span>›</span></button><button onClick={() => jumpTo('log')}>오늘 기록 <span>{meals.length}개</span></button></nav>
    <div ref={photoSection} className="card food-photo-card journey-section"><div className="food-card-heading"><span className="quick-icon peach" aria-hidden="true">▣</span><div><b>사진으로 음식 찾기</b><p className="small muted">음식 후보를 확인하고 직접 수정할 수 있어요</p></div><span className="tag">실험 기능</span></div>
      <p className="small muted">사진은 기기에서 처리해요. 여러 음식이나 한식은 잘못 인식할 수 있어요.</p>
      <details className="food-note small"><summary>사진 인식과 모델 다운로드 안내</summary><p>사진은 저장하거나 업로드하지 않습니다. 모델은 101종 중 한 음식을 추정합니다.</p><p>처음에는 약 89MiB의 모델을 Hugging Face에서 내려받습니다. 제공처에 다운로드 요청과 네트워크 정보가 전달될 수 있습니다. 아이폰 동작과 속도는 아직 검증되지 않았습니다.</p></details>
      {(status === 'idle' || status === 'error') && <button className="btn" onClick={load}>{status === 'error' ? '모델 다시 시도' : '사진 인식 모델 다운로드'}</button>}
      {status === 'loading' && <p aria-live="polite">모델 다운로드 중 {progress}</p>}
      {status === 'error' && <p role="alert">모델을 실행하지 못했습니다. 아래에서 음식을 직접 선택할 수 있습니다.</p>}
      <label className="food-file-label">음식 사진 <input type="file" disabled={status === 'running'} accept="image/*" capture="environment" onChange={(e) => { const f = e.target.files?.[0]; setPredictions([]); setReference(undefined); if (f && f.size <= 12 * 1024 * 1024) { setImage(f); setError(''); } else { setImage(undefined); setError('12MB 이하의 사진을 선택해 주세요.'); } }} /></label>
      {error && <p role="alert">{error}</p>}
      {preview && <img className="food-preview" src={preview} alt="선택한 식사 사진" />}
      <button className="btn sm" disabled={!image || status !== 'ready'} onClick={() => { setStatus('running'); worker.current?.postMessage({ type: 'classify', image }); }}>사진에서 음식 후보 찾기</button>
      {status === 'running' && <p aria-live="polite">사진을 분석하고 있습니다…</p>}
      {predictions.length > 0 && <div><p>인식 후보: {predictions.map((p) => p.label.replaceAll('_', ' ')).join(' · ')}</p><p>첫 후보가 등록된 음식과 일치하면 아래에 선택됩니다. 실제 음식과 조리법을 확인하고 필요한 경우 바꿔 주세요.</p></div>}
    </div>
    <div ref={foodSection} className="card food-confirm journey-section"><b>음식과 먹은 양 확인</b><p className="small muted">현재 선택 가능한 음식은 3종이에요. 다른 음식과 여러 반찬은 자동 계산할 수 없으며 조리법에 따라 수치가 달라질 수 있어요.</p>
      {!manual && FOOD_REFERENCES.map((item) => <button key={item.label} aria-pressed={reference?.label === item.label} className={`option ${reference?.label === item.label ? 'on' : ''}`} onClick={() => { setReference(item); setManual(false); setNotice(''); }}><span>{item.name}{predictions.some((p) => p.label === item.label) ? ' · 사진 후보' : ''}</span></button>)}
      <button className="btn sm" onClick={() => setManual(!manual)}>{manual ? '등록된 음식으로 돌아가기' : '다른 음식 직접 입력'}</button>
      {manual && <div className="food-manual stack"><p className="small muted">포장지나 신뢰할 수 있는 자료에 적힌 먹은 양의 영양값을 입력하세요.</p><label>음식 이름 <input maxLength={80} value={manualName} onChange={(e) => setManualName(e.target.value)} /></label><div className="food-nutrient-grid">{([['열량 (kcal)',manualKcal,setManualKcal], ['단백질 (g)',manualProtein,setManualProtein], ['탄수화물 (g)',manualCarbs,setManualCarbs], ['지방 (g)',manualFat,setManualFat]] as const).map(([label,value,setter]) => <label key={label}>{label}<input type="number" min="0" max="10000" value={value} onChange={(e) => setter(e.target.value)} /></label>)}</div></div>}
      <label>실제 먹은 양 (g) <input type="number" min="1" max="5000" value={grams} onChange={(e) => setGrams(e.target.value)} /></label>
      {!manual && reference && <p className="small">출처: <a href={`https://fdc.nal.usda.gov/food-details/${reference.fdcId}/nutrients`} target="_blank" rel="noreferrer">USDA FoodData Central #{reference.fdcId}</a> · 100g 기준 {reference.kcal}kcal</p>}
      {!manual && nutrition && <p>추정 {nutrition.kcal}kcal · 단백질 {nutrition.protein}g · 탄수화물 {nutrition.carbs}g · 지방 {nutrition.fat}g</p>}
      {manual ? <button className="btn primary block" disabled={!manualValid} onClick={() => { if (!manualValid) return; update((d) => ({ ...d, meals: [...(d.meals ?? []), { id: uid(), at: Date.now(), name: manualName.trim(), grams: Number(grams), kcal: Number(manualKcal), protein: Number(manualProtein), carbs: Number(manualCarbs), fat: Number(manualFat), source: '사용자 직접 입력' }] })); setManualName(''); setManualKcal(''); setManualProtein(''); setManualCarbs(''); setManualFat(''); setGrams(''); setNotice('오늘 식단에 추가했어요.'); }}>확인 후 기록</button> : <button className="btn primary block" disabled={!reference || !nutrition} onClick={() => { if (!reference || !nutrition) return; update((d) => ({ ...d, meals: [...(d.meals ?? []), { id: uid(), at: Date.now(), name: reference.name, grams: amount, ...nutrition, source: `USDA FDC ${reference.fdcId}` }] })); setGrams(''); setNotice('오늘 식단에 추가했어요.'); }}>확인 후 기록</button>}
      {notice && <p className="journey-success" role="status">✓ {notice}</p>}
    </div>
    <div ref={logSection} className="card journey-section food-log"><b>오늘 기록 · {meals.length ? `${Math.round(meals.reduce((n, m) => n + m.kcal, 0))}kcal` : '아직 없어요'}</b><p className="tiny muted">기록된 음식의 추정 합계입니다. 기록하지 않은 음식은 포함되지 않습니다.</p>{meals.map((m) => <div className="row between small food-log-row" key={m.id}><span>{m.name} {m.grams}g · {m.kcal}kcal</span><button className="btn sm" aria-label={`${m.name} 기록 삭제`} onClick={() => update((d) => ({ ...d, meals: (d.meals ?? []).filter((x) => x.id !== m.id) }))}>삭제</button></div>)}</div>
  </div></div>;
}
