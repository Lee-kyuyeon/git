import { OwunMascot } from '../components/OwunMascot.tsx';
import { useEffect, useRef, useState } from 'react';
import { FOOD_REFERENCES, nutritionFor, searchOnlineFoods, type FoodReference } from '../food.ts';
import { uid, useStore } from '../store.tsx';
import { todayWorkoutCalories } from '../nutrition.ts';
import { localDay } from '../nutritionAdvice.ts';
import { parseQuickMeal, type MealCandidate } from '../quickMeal.ts';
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
  const [auditDay, setAuditDay] = useState(() => localDay(new Date()));
  const [query, setQuery] = useState('');
  const [showAllFoods, setShowAllFoods] = useState(false);
  const [foodMode, setFoodMode] = useState<'quick' | 'search' | 'photo' | 'manual'>('quick');
  const [quickText, setQuickText] = useState('');
  const [quickItems, setQuickItems] = useState<MealCandidate[]>([]);
  const [online, setOnline] = useState<FoodReference[]>([]);
  const [searchState, setSearchState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [portion, setPortion] = useState('g');
  const [quantity, setQuantity] = useState('1');
  const abortSearch = useRef<AbortController>();
  useEffect(() => () => abortSearch.current?.abort(), []);
  const searchOnline = async () => {
    if (!query.trim()) return;
    abortSearch.current?.abort(); const controller = new AbortController(); abortSearch.current = controller;
    setSearchState('loading'); setOnline([]);
    try { const results = await searchOnlineFoods(query, controller.signal); if (!controller.signal.aborted) { setOnline(results); setSearchState('done'); } }
    catch { if (!controller.signal.aborted) setSearchState('error'); }
  };
  const photoSection = useRef<HTMLDivElement>(null);
  const foodSection = useRef<HTMLDivElement>(null);
  const searchSection = useRef<HTMLDivElement>(null);
  const logSection = useRef<HTMLDivElement>(null);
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
      if (event.data.type === 'result') { const values = event.data.values ?? []; setPredictions(values); setStatus('ready'); }
      if (event.data.type === 'error') { setStatus('error'); w.terminate(); }
    };
    w.postMessage({ type: 'load' });
  };
  const amount = Number(grams);
  const nutrition = reference && nutritionFor(reference, amount);
  const today = new Date().toDateString();
  const todayKey = localDay(new Date());
  const auditMeals = (data.meals ?? []).filter(m => localDay(new Date(m.at)) === auditDay);
  const recent = [...(data.meals ?? [])].reverse().filter((m, i, all) => m.grams > 0 && all.findIndex(x => x.name === m.name) === i).slice(0, 12).map(m => ({ label: `recent:${m.id}`, name: m.name, kcal: m.kcal * 100 / m.grams, protein: m.protein * 100 / m.grams, carbs: m.carbs * 100 / m.grams, fat: m.fat * 100 / m.grams, fdcId: 0, source: m.source }));
  const localResults = [...(data.favoriteFoods ?? []), ...recent, ...FOOD_REFERENCES].filter((f, i, all) => all.findIndex(x => x.label === f.label) === i).filter(f => !query.trim() || f.name.toLowerCase().includes(query.trim().toLowerCase()));
  const visibleFoods = query.trim() || showAllFoods ? localResults : localResults.slice(0, 6);
  const workout = todayWorkoutCalories(data.sessions, data.profile?.bodyWeightKg);
  const selectFood = (item: FoodReference) => { setReference(item); setManual(false); setNotice(''); setPortion('g'); setQuantity('1'); setGrams(''); requestAnimationFrame(() => foodSection.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })); };
  const meals = (data.meals ?? []).filter((m) => new Date(m.at).toDateString() === today);
  return <div className="screen"><div className="stack">
    <div className="row"><button className="icon-btn" aria-label="뒤로" onClick={onBack}>‹</button><div className="title">식단 기록</div></div>
    <div className="food-intro"><OwunMascot size={88} /><span>FOOD DIARY</span><h1>오늘은 무엇을 먹었나요?</h1><p>음식 이름을 찾고 먹은 양만 골라 기록해요.</p></div>
    <div className="food-steps" aria-label="식사 기록 순서"><span>1 입력 방법 선택</span><span>2 음식과 양 확인</span><span>3 저장</span></div>
    <nav className="food-methods" aria-label="식단 입력 방법">{([['quick','간편 입력'],['search','음식 검색'],['photo','사진'],['manual','직접 입력']] as const).map(([mode,label]) => <button key={mode} type="button" className={foodMode === mode ? 'on' : ''} aria-pressed={foodMode === mode} onClick={() => { setFoodMode(mode); if (mode === 'manual') setManual(true); }}>{foodMode === mode ? '✓ ' : ''}{label}</button>)}</nav>
    <div className="card stack quick-meal food-method-panel" hidden={foodMode !== 'quick'}><b>간편하게 식사 기록하기</b><p className="small muted">예: 밥 반 공기, 삶은 달걀 두 개 · 음식과 양을 하나씩 확인한 뒤 기록해요.</p><label>먹은 음식 <textarea rows={2} maxLength={500} value={quickText} onChange={e=>{ setQuickText(e.target.value); setQuickItems([]); }} placeholder="먹은 음식을 쉼표로 나눠 적어주세요" /></label><button className="btn" disabled={!quickText.trim()} onClick={()=>setQuickItems(parseQuickMeal(quickText,FOOD_REFERENCES))}>음식 후보 찾기</button>{quickItems.map((item,i)=><div className="quick-meal-item" key={`${item.input}-${i}`}><div><b>{item.input}</b><p className="small muted">{item.reference ? `후보: ${item.name}${item.grams ? ` · 약 ${item.grams}g` : ' · 양을 직접 골라주세요'}` : '일치하는 후보가 없어요. 음식 이름으로 검색해 주세요.'}</p></div><button className="btn sm" onClick={()=>{ if(item.reference){ selectFood(item.reference); setGrams(item.grams === undefined ? '' : String(item.grams)); } else { setFoodMode('search'); setQuery(item.input); setOnline([]); setSearchState('idle'); requestAnimationFrame(() => searchSection.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })); } }}>{item.reference ? '후보 확인' : '검색하기'}</button></div>)}<p className="tiny muted">후보는 조리법과 실제 양이 다를 수 있어요. 추정이 어려우면 직접 선택해 주세요.</p></div>
    <div className="card nutrition-summary"><b>오늘의 섭취와 운동</b><div className="nutrition-cards"><div><span>섭취 열량</span><strong>{meals.length ? Math.round(meals.reduce((n,m) => n + m.kcal, 0)).toLocaleString() : '—'} <small>kcal</small></strong></div><div><span>운동 소모 · 추정</span><strong>{workout.kcal ?? '—'} <small>kcal</small></strong></div></div><div className="macro-row" aria-label="오늘 섭취한 영양소">{(['carbs','protein','fat'] as const).map((key, i) => <span key={key}>{['탄수화물','단백질','지방'][i]} <b>{meals.length ? `${Math.round(meals.reduce((n,m) => n + m[key], 0))}g` : '—'}</b></span>)}</div><p className="tiny muted">{workout.incomplete ? '일부 운동은 체중 또는 유효한 운동 시간이 없어 계산하지 못했어요. ' : ''}영양과 운동 소모량은 추정치예요. 운동은 현재 저장된 체중과 운동 시간으로 계산하며 휴식 시간이 포함될 수 있어요. 운동 소모는 식사량에서 빼지 않아요. <a href="https://pacompendium.com/conditioning-exercise/" target="_blank" rel="noreferrer">운동 강도 기준 보기</a></p></div>
    <div ref={searchSection} className="card food-search stack food-method-panel" hidden={foodMode !== 'search'}><b>음식 이름으로 찾기</b><label>음식 검색 <input type="search" value={query} maxLength={80} placeholder="예: 김치, 닭가슴살" onChange={e => { setQuery(e.target.value); setOnline([]); setSearchState('idle'); abortSearch.current?.abort(); }} /></label><p className="tiny muted">최근 기록과 앱에 저장된 음식을 먼저 보여드려요. 여러 음식은 쉼표로 나누어 입력한 뒤 각각 확인해 주세요.</p>{query.includes(',') && <div className="row wrap">{query.split(',').map(term => term.trim()).filter(Boolean).map((term, i) => <button key={`${term}-${i}`} className="btn sm" onClick={() => { setQuery(term); setOnline([]); setSearchState('idle'); abortSearch.current?.abort(); }}>{term} 찾기</button>)}</div>}{visibleFoods.map(item => <button key={item.label} className={`option ${reference?.label === item.label ? 'on' : ''}`} aria-pressed={reference?.label === item.label} onClick={() => { selectFood(item); }}>{item.name}{(data.favoriteFoods ?? []).some(f => f.label === item.label) ? ' · 즐겨찾기' : item.label.startsWith('recent:') ? ' · 최근 기록' : ''}</button>)}{!query.trim() && localResults.length > 6 && <button className="food-show-more" aria-expanded={showAllFoods} onClick={() => setShowAllFoods(!showAllFoods)}>{showAllFoods ? '목록 접기' : `앱에 저장된 음식 더 보기 (${localResults.length}개)`}</button>}<button className="btn" disabled={!query.trim() || searchState === 'loading'} onClick={searchOnline}>무료 온라인 식품 검색</button><p className="tiny muted">검색어가 Open Food Facts에 전송돼요. 제품 정보는 사용자 기여 자료여서 확인이 필요해요. <a href="https://world.openfoodfacts.org/data" target="_blank" rel="noreferrer">Open Food Facts · ODbL 출처 및 이용 조건</a></p>{searchState === 'loading' && <p role="status">검색하고 있어요…</p>}{searchState === 'error' && <p role="alert">검색하지 못했어요. 연결을 확인하거나 직접 입력해 주세요.</p>}{searchState === 'done' && !online.length && <p>영양 정보가 충분한 결과가 없어요. 다른 이름이나 직접 입력을 이용해 주세요.</p>}{online.map(item => <button key={item.label} className={`option ${reference?.label === item.label ? 'on' : ''}`} aria-pressed={reference?.label === item.label} onClick={() => { selectFood(item); }}>{item.name}</button>)}</div>
    <div ref={photoSection} className="card food-photo-card journey-section food-method-panel" hidden={foodMode !== 'photo'}><div className="food-card-heading"><span className="quick-icon peach" aria-hidden="true">▣</span><div><b>사진으로 음식 찾기</b><p className="small muted">음식 후보를 확인하고 직접 수정할 수 있어요</p></div><span className="tag">실험 기능</span></div>
      <p className="small muted">사진은 기기에서 처리해요. 여러 음식이나 한식은 잘못 인식할 수 있어요.</p>
      <details className="food-note small"><summary>사진 인식과 모델 다운로드 안내</summary><p>사진은 저장하거나 업로드하지 않습니다. 모델은 101종 중 한 음식을 추정합니다.</p><p>처음에는 약 89MiB의 모델을 Hugging Face에서 내려받습니다. 제공처에 다운로드 요청과 네트워크 정보가 전달될 수 있습니다. 아이폰 동작과 속도는 아직 검증되지 않았습니다.</p></details>
      {(status === 'idle' || status === 'error') && <button className="btn" onClick={load}>{status === 'error' ? '모델 다시 시도' : '사진 인식 모델 다운로드'}</button>}
      {status === 'loading' && <p aria-live="polite">모델 다운로드 중 {progress}</p>}
      {status === 'error' && <p role="alert">모델을 실행하지 못했습니다. 아래에서 음식을 직접 선택할 수 있습니다.</p>}
      <label className="food-file-label">음식 사진 <input type="file" disabled={status === 'running'} accept="image/*" capture="environment" onChange={(e) => { const f = e.target.files?.[0]; setPredictions([]); if (f && f.size <= 12 * 1024 * 1024) { setImage(f); setError(''); } else { setImage(undefined); setError('12MB 이하의 사진을 선택해 주세요.'); } }} /></label>
      {error && <p role="alert">{error}</p>}
      {preview && <img className="food-preview" src={preview} alt="선택한 식사 사진" />}
      <button className="btn sm" disabled={!image || status !== 'ready'} onClick={() => { setStatus('running'); worker.current?.postMessage({ type: 'classify', image }); }}>사진에서 음식 후보 찾기</button>
      {status === 'running' && <p aria-live="polite">사진을 분석하고 있습니다…</p>}
      {predictions.length > 0 && <div><p>사진에서 찾은 후보 · 실제 음식인지 확인해 주세요</p><div className="row wrap">{predictions.map(p => <button key={p.label} className="btn sm" onClick={() => { const ref=FOOD_REFERENCES.find(f=>f.label===p.label); if(ref){selectFood(ref);} else {setFoodMode('search');setQuery(p.label.replaceAll('_',' '));setOnline([]);setSearchState('idle');searchSection.current?.scrollIntoView({behavior:'smooth'});} }}>{p.label.replaceAll('_',' ')}</button>)}</div><p className="tiny muted">목록에 없는 후보는 음식 검색으로 이동해요. 양과 조리법을 확인한 뒤 기록해 주세요.</p></div>}
    </div>
    <div ref={foodSection} className="card food-confirm journey-section" hidden={foodMode === 'manual' ? !manual : (manual || !reference)} ><b>음식과 먹은 양 확인</b><p className="small muted">음식을 선택하고 실제 먹은 양을 확인해 주세요. 조리법과 양에 따라 수치가 달라져요.</p>
      {!manual && reference && <div className="row between"><p><b>선택한 음식: {reference.name}</b></p><button className="btn sm" aria-pressed={(data.favoriteFoods ?? []).some(f => f.label === reference.label)} onClick={() => update(d => ({ ...d, favoriteFoods: (d.favoriteFoods ?? []).some(f => f.label === reference.label) ? (d.favoriteFoods ?? []).filter(f => f.label !== reference.label) : [...(d.favoriteFoods ?? []), reference] }))}>{(data.favoriteFoods ?? []).some(f => f.label === reference.label) ? '★ 즐겨찾기 해제' : '☆ 즐겨찾기'}</button></div>}
      <button className="btn sm" onClick={() => { if (manual) { setManual(false); setFoodMode('search'); } else { setManual(true); setFoodMode('manual'); } }}>{manual ? '등록된 음식으로 돌아가기' : '다른 음식 직접 입력'}</button>
      {manual && <div className="food-manual stack"><p className="small muted">포장지나 신뢰할 수 있는 자료에 적힌 먹은 양의 영양값을 입력하세요.</p><label>음식 이름 <input maxLength={80} value={manualName} onChange={(e) => setManualName(e.target.value)} /></label><div className="food-nutrient-grid">{([['열량 (kcal)',manualKcal,setManualKcal], ['단백질 (g)',manualProtein,setManualProtein], ['탄수화물 (g)',manualCarbs,setManualCarbs], ['지방 (g)',manualFat,setManualFat]] as const).map(([label,value,setter]) => <label key={label}>{label}<input type="number" min="0" max="10000" value={value} onChange={(e) => setter(e.target.value)} /></label>)}</div></div>}
      {!manual && reference && <div className="portion-picks"><span className="small muted">간편한 양 선택 · 실제 양에 맞춰 수정하세요</span><div className="row wrap">{[['g','직접 입력'], ...(reference.servingGrams ? [[String(reference.servingGrams), `약 한 ${reference.servingLabel} (${reference.servingGrams}g)`]] : []), ['100','약 100g'],['150','약 150g'],['200','약 200g']].map(([value,label]) => <button className={`btn sm ${portion === value ? 'primary' : ''}`} key={value} aria-pressed={portion === value} onClick={() => { setPortion(value); if (value !== 'g') setGrams(String(Number(value) * Number(quantity || 1))); }}>{label}</button>)}</div>{portion !== 'g' && <label>몇 배 먹었나요? <input type="number" min="0.1" max="20" step="0.5" value={quantity} onChange={e => { setQuantity(e.target.value); setGrams(String(Number(portion) * Number(e.target.value))); }} /></label>}</div>}
      <label>실제 먹은 양 (g) <input type="number" min="1" max="5000" value={grams} onChange={(e) => { setGrams(e.target.value); setPortion('g'); }} /></label>
      {!manual && reference && <p className="small">출처: {reference.sourceUrl || reference.fdcId ? <a href={reference.sourceUrl || `https://fdc.nal.usda.gov/food-details/${reference.fdcId}/nutrients`} target="_blank" rel="noreferrer">{reference.source || `USDA FoodData Central #${reference.fdcId}`}</a> : <span>{reference.source || '이전 기록'}</span>} · 100g 기준 {reference.kcal}kcal</p>}
      {!manual && nutrition && <p>추정 {nutrition.kcal}kcal · 단백질 {nutrition.protein}g · 탄수화물 {nutrition.carbs}g · 지방 {nutrition.fat}g</p>}
      {manual ? <button className="btn primary block" disabled={!manualValid} onClick={() => { if (!manualValid) return; update((d) => ({ ...d, mealDaysComplete: { ...d.mealDaysComplete, [todayKey]: false }, meals: [...(d.meals ?? []), { id: uid(), at: Date.now(), name: manualName.trim(), grams: Number(grams), kcal: Number(manualKcal), protein: Number(manualProtein), carbs: Number(manualCarbs), fat: Number(manualFat), source: '사용자 직접 입력' }] })); setManualName(''); setManualKcal(''); setManualProtein(''); setManualCarbs(''); setManualFat(''); setGrams(''); setNotice('오늘 식단에 추가했어요.'); }}>확인 후 기록</button> : <button className="btn primary block" disabled={!reference || !nutrition} onClick={() => { if (!reference || !nutrition) return; update((d) => ({ ...d, mealDaysComplete: { ...d.mealDaysComplete, [todayKey]: false }, meals: [...(d.meals ?? []), { id: uid(), at: Date.now(), name: reference.name, grams: amount, ...nutrition, source: reference.source || `USDA FDC ${reference.fdcId}` }] })); setGrams(''); setNotice('오늘 식단에 추가했어요.'); }}>확인 후 기록</button>}
      {notice && <p className="journey-success" role="status">✓ {notice}</p>}
    </div>
    <div className="card stack"><b>식단 기록 확인</b><p className="small muted">하루에 먹은 것을 모두 적었다면 표시해 주세요. 빠진 식사가 있으면 코치가 섭취 부족으로 판단하지 않아요.</p><label>확인할 날짜 <input type="date" max={todayKey} value={auditDay} onChange={e => setAuditDay(e.target.value)} /></label><p className="small muted">선택한 날짜에 {auditMeals.length}개 음식이 기록되어 있어요.</p><label className="coach-save-choice"><input type="checkbox" checked={!!data.mealDaysComplete?.[auditDay] && auditMeals.length > 0} disabled={!auditDay || auditDay > todayKey || !auditMeals.length} onChange={e => { const checked = e.target.checked; update(d => ({ ...d, mealDaysComplete: { ...d.mealDaysComplete, [auditDay]: checked } })); }} />이 날짜에 먹은 식사를 모두 기록했어요</label><p className="tiny muted">음식을 추가하거나 삭제하면 해당 날짜 확인은 해제됩니다.</p></div>
    <div ref={logSection} className="card journey-section food-log"><b>오늘 기록 · {meals.length ? `${Math.round(meals.reduce((n, m) => n + m.kcal, 0))}kcal` : '아직 없어요'}</b><p className="tiny muted">기록된 음식의 추정 합계입니다. 기록하지 않은 음식은 포함되지 않습니다.</p>{meals.map((m) => <div className="row between small food-log-row" key={m.id}><span>{m.name} {m.grams}g · {m.kcal}kcal</span><button className="btn sm" aria-label={`${m.name} 기록 삭제`} onClick={() => update((d) => ({ ...d, mealDaysComplete: { ...d.mealDaysComplete, [localDay(new Date(m.at))]: false }, meals: (d.meals ?? []).filter((x) => x.id !== m.id) }))}>삭제</button></div>)}</div>
  </div></div>;
}
