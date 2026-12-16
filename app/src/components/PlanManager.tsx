import { lazy, Suspense, useState } from 'react';
import { ALL_MUSCLES, CURATIONS, EXERCISE_BY_ID, NON_REP_EXERCISES, parseCustomPlanImport, curatedProgram, estimateSeconds, isAvailable, rotatedDay, weeklyTargets, type CurationKind, type Muscle, type Profile, type Program, type ProgramDay, type SplitPreference } from '@core';
import { selectPlan, uid, useStore, type SavedPlan } from '../store.tsx';
import { displayRoutineName, freePlan, underCovered } from '../logic.ts';
import { MUSCLE_KO } from '../labels.ts';
import { planContext } from '../planContext.ts';

const Picker = lazy(() => import('./ExerciseSheets.tsx').then((m) => ({ default: m.ExercisePicker })));
type Draft = SavedPlan & { template?: CurationKind; splitChoice?: SplitPreference; recoveryChoice?: boolean };
function blankDay(index: number): ProgramDay { return { name: `Day ${index + 1}`, focus: [], exercises: [] }; }
function blankProgram(profile: Profile): Program { return { split: 'fullBody', days: [blankDay(0)], weeklyTargets: weeklyTargets(profile) }; }
export function PlanManager() {
  const { data, update } = useStore();
  const profile = data.profile!;
  const [tab, setTab] = useState<'recommended' | 'saved'>((data.plans?.length ?? 0) > 1 ? 'saved' : 'recommended');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [pickerDay, setPickerDay] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [settingsDirty, setSettingsDirty] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importText, setImportText] = useState('');
  const active = !!data.active;
  const place = data.locations?.find((location) => location.id === data.activeLocationId);
  const plans = data.plans ?? [];
  const chosen = plans.find((plan) => plan.id === data.selectedPlanId);
  const context = planContext(data);
  const openRecommended = (kind: CurationKind) => {
    const item = CURATIONS.find((entry) => entry.id === kind)!;
    const recovery = context.suggestRecovery;
    setSettingsDirty(false); setError(''); setDraft({ id: uid(), name: item.name, kind: 'recommended', goal: item.goal, daysPerWeek: profile.daysPerWeek, minutesPerSession: profile.minutesPerSession, program: curatedProgram(profile, kind, { recovery }), warmup: true, cooldown: true, rotate: true, template: kind, splitChoice: 'auto', recoveryChoice: recovery });
  };
  const openCustom = () => { setError(''); setDraft({ id: uid(), name: '나의 플랜', kind: 'custom', goal: profile.goal, daysPerWeek: 1, minutesPerSession: profile.minutesPerSession, program: blankProgram(profile), warmup: true, cooldown: true, rotate: false }); };
  const edit = (plan: SavedPlan, copy = false) => { setError(''); setDraft({ ...plan, id: copy ? uid() : plan.id, name: copy ? `${plan.name} 사본` : plan.name, program: structuredClone(plan.program), kind: copy ? 'custom' : plan.kind }); };
  const patchDay = (i: number, fn: (day: ProgramDay) => ProgramDay) => setDraft((d) => d && ({ ...d, program: { ...d.program, days: d.program.days.map((day, index) => index === i ? fn(day) : day) } }));
  const save = () => {
    if (!draft || active) return;
    if (draft.template && settingsDirty) { setError('바뀐 주간 횟수와 시간을 적용하려면 다시 구성을 눌러 주세요.'); return; }
    const bad = draft.program.days.some((day) => !day.exercises.length || day.exercises.some((p) => !EXERCISE_BY_ID.has(p.exerciseId) || !Number.isInteger(p.sets) || p.sets < 1 || p.sets > 10 || !Number.isInteger(p.repMin) || !Number.isInteger(p.repMax) || p.repMin < 1 || p.repMax < p.repMin || p.repMax > 100 || !Number.isFinite(p.restSec) || p.restSec < 0 || p.restSec > 600));
    if (draft.program.days.some((day) => day.exercises.some((p) => NON_REP_EXERCISES.has(p.exerciseId)))) { setError('시간이나 거리로 기록하는 운동은 지원을 준비 중이에요. 해당 운동을 제외해 주세요.'); return; }
    if (!draft.name.trim() || bad) { setError('플랜 이름과 모든 날짜의 운동을 확인해 주세요. 세트는 1~10, 반복은 1~100, 휴식은 0~600초로 입력해요.'); return; }
    const { template: _template, splitChoice: _splitChoice, recoveryChoice: _recoveryChoice, ...rest } = draft;
    const saved: SavedPlan = { ...rest, name: draft.name.trim(), daysPerWeek: draft.program.days.length };
    update((d) => { if (d.active) return d; const list = d.plans ?? []; const next = { ...d, plans: list.some((p) => p.id === saved.id) ? list.map((p) => p.id === saved.id ? saved : p) : [...list, saved] }; return selectPlan(next, saved.id); });
    setDraft(null); setTab('saved');
  };
  if (importing) return <section className="plan-editor card stack" aria-label="루틴 가져오기">
    <div className="row between"><h2>루틴 가져오기</h2><button className="btn sm" onClick={() => { setImporting(false); setImportText(''); setError(''); }}>닫기</button></div>
    <p className="small muted">루틴 JSON을 붙여넣고 미리보기에서 운동을 확인하세요. 기존 플랜과 운동 기록은 유지되고, 저장을 누를 때만 새 플랜이 추가됩니다.</p>
    <label>루틴 JSON <textarea value={importText} onChange={(event) => { setImportText(event.target.value); setError(''); }} rows={8} maxLength={32000} style={{ width: '100%', fontSize: 16, boxSizing: 'border-box' }} spellCheck={false} /></label>
    {error && <p className="plan-error" role="alert">{error}</p>}
    <button className="btn primary block" disabled={active || !importText.trim()} onClick={() => {
      try {
        const imported = parseCustomPlanImport(importText, profile);
        setDraft({ id: uid(), kind: 'custom', ...imported, daysPerWeek: imported.program.days.length, warmup: true, cooldown: true, rotate: false });
        setSettingsDirty(false); setImportText(''); setError(''); setImporting(false);
      } catch (err) { setError(err instanceof Error ? err.message : '가져오기 형식을 확인해 주세요.'); }
    }}>플랜 미리보기</button>
  </section>;
  if (draft) return <section className="plan-editor card stack" aria-label="플랜 설정">
    <div className="row between"><h2>플랜 설정</h2><button className="btn sm" onClick={() => setDraft(null)}>닫기</button></div>
    <label>플랜 이름 <input value={draft.name} maxLength={40} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></label>
    <p className="small muted">운동 장소 · {place?.name ?? '현재 선택 장소'} · 보유 기구와 불편 부위를 확인해 주세요. 추천은 진단이나 개인별 안전성 보장이 아니에요. 통증이 생기면 멈추세요.</p>
    <p className="small muted">이 플랜은 근력 운동 중심이에요. 유산소는 ‘나의 하루 → 유산소’에서 별도로 계획·기록할 수 있어요. 예상 시간은 실제 수행 속도와 준비에 따라 달라집니다.</p>
    {draft.template && <details><summary>플랜과 함께 살펴볼 기록</summary><p className="small muted">선택한 목적과 집중 부위, 운동 경험, 시간, 장소의 기구와 등록한 불편 부위를 구성에 반영합니다. 최근 피로와 공백은 가벼운 시작안 제안에 사용하며, 아래 수행 기록은 참고용이에요.</p>{context.signals.map((signal) => <p className="tiny muted" key={signal}>{signal}</p>)}<p className="tiny muted">기록이 없으면 해당 정보는 판단에 사용하지 않아요. 운동 중 상태는 운동 미리보기에서 다시 조절할 수 있어요.</p></details>}
    {draft.template && <div className="plan-settings"><label>주간 운동 횟수 <select value={draft.daysPerWeek} onChange={(event) => { setSettingsDirty(true); setDraft({ ...draft, daysPerWeek: Number(event.target.value), splitChoice: 'auto' }); }}>{[2,3,4,5,6].map((n) => <option key={n} value={n}>{n}회</option>)}</select></label><label>운동 시간 <select value={draft.minutesPerSession} onChange={(event) => { setSettingsDirty(true); setDraft({ ...draft, minutesPerSession: Number(event.target.value) }); }}>{[20,30,45,60,75,90].map((n) => <option key={n} value={n}>{n}분</option>)}</select></label><label>운동 분할 <select value={draft.splitChoice ?? 'auto'} onChange={(event) => { setSettingsDirty(true); setDraft({ ...draft, splitChoice: event.target.value as SplitPreference }); }}><option value="auto">자동 구성 · 주 2~3회 전신, 주 4회 상·하체</option><option value="fullBody">전신</option>{draft.daysPerWeek === 3 && <><option value="upperFirst">상체 · 하체 · 상체</option><option value="lowerFirst">하체 · 상체 · 하체</option></>}</select></label><p className="tiny muted">전신과 분할 중 하나가 항상 더 효과적인 것은 아니에요. 운동 빈도와 시간, 회복, 선호도에 맞춰 선택하세요.</p>{draft.daysPerWeek === 3 && <p className="tiny muted">3일 분할은 한 주에 한쪽을 더 자주 운동해요. 다음 플랜에서는 순서를 바꿔 균형을 맞출 수 있어요.</p>}<label className="coach-save-choice"><input type="checkbox" checked={!!draft.recoveryChoice} onChange={(event) => { setSettingsDirty(true); setDraft({ ...draft, recoveryChoice: event.target.checked }); }} /> 회복을 고려한 가벼운 시작안</label><p className="tiny muted">{context.repeatedFatigue ? '최근 2주에 피로 또는 힘듦 기록이 2회 이상 있어 가벼운 시작안을 제안해요. ' : ''}{context.returning ? '마지막 운동 후 4주 이상 지나 가벼운 복귀를 제안해요. ' : ''}{context.trend.message} 체성분 수치만으로 운동량을 자동 변경하지 않아요.</p>{context.pain && <p className="small" role="status">최근 운동 중 불편 기록이 있어요. 해당 동작을 멈추고 불편 부위를 확인하세요. 지속되거나 심해지면 전문가와 상담하세요.</p>}<button className="btn sm" onClick={() => { const nextProfile = { ...profile, daysPerWeek: draft.daysPerWeek, minutesPerSession: draft.minutesPerSession }; setDraft({ ...draft, program: curatedProgram(nextProfile, draft.template!, { split: draft.splitChoice, recovery: draft.recoveryChoice }) }); setSettingsDirty(false); setError(''); }}>설정으로 다시 구성</button><p className="tiny muted">가벼운 시작안은 세트 수와 목표 강도를 보수적으로 낮추는 앱의 경험적 규칙이에요. 다시 구성하면 이 화면에서 수정한 종목이 바뀝니다.</p></div>}
    {!draft.template && <label>목표 운동 시간 <select value={draft.minutesPerSession} onChange={(event) => setDraft({ ...draft, minutesPerSession: Number(event.target.value) })}>{[20,30,45,60,75,90].map((n) => <option key={n} value={n}>{n}분</option>)}</select></label>}
    <p className="tiny muted">예상 시간은 본운동 기준이며 준비·마무리 시간은 포함하지 않아요.</p>
    {underCovered(draft.program).length > 0 && <p className="small" role="status">현재 시간·기구·불편 부위 조건에서 {underCovered(draft.program).map((muscle) => MUSCLE_KO[muscle]).join(' · ')} 운동량이 목표보다 적어요. 가능한 기구와 운동 시간을 확인해 주세요.</p>}
    <h3>운동 부위와 종목</h3>
    {draft.program.days.map((day, i) => <div className="plan-day" key={i}>
      <div className="row between"><strong>Day {i + 1} · {displayRoutineName(day.name, draft.kind === 'custom')}</strong><span className="small muted">약 {Math.round(day.exercises.reduce((sum, plan) => sum + estimateSeconds(plan), 0) / 60)}분</span></div>
      <details><summary>운동 부위 표시 · {day.focus.map((m) => MUSCLE_KO[m]).join(' · ') || '미선택'}</summary><p className="tiny muted">부위를 선택한 후 종목 추천을 적용하거나 아래에서 직접 수정하세요.</p><div className="plan-muscles">{ALL_MUSCLES.map((m) => <button key={m} className={`chip ${day.focus.includes(m) ? 'on' : ''}`} aria-pressed={day.focus.includes(m)} onClick={() => patchDay(i, (old) => ({ ...old, focus: old.focus.includes(m) ? old.focus.filter((item) => item !== m) : [...old.focus, m] }))}>{MUSCLE_KO[m]}</button>)}</div><button className="btn sm" disabled={!day.focus.length} onClick={() => {
        if (day.exercises.length && !confirm('선택한 부위에 맞춰 이 날짜의 종목을 다시 추천할까요? 현재 날짜의 수정 내용이 바뀝니다.')) return;
        const kind: CurationKind = draft.goal;
        const generated = curatedProgram({ ...profile, goal: draft.goal, daysPerWeek: 2, minutesPerSession: draft.minutesPerSession, focusMuscles: day.focus }, kind).days[0]!;
        const missing = day.focus.filter((muscle) => !generated.exercises.some((item) => EXERCISE_BY_ID.get(item.exerciseId)?.primary.includes(muscle)));
        if (missing.length) { setError(`${missing.map((muscle) => MUSCLE_KO[muscle]).join(' · ')}에 맞는 운동을 현재 기구와 조건으로 충분히 찾지 못했어요. 기구나 선택 부위를 확인해 주세요.`); return; }
        patchDay(i, (old) => ({ ...old, exercises: generated.exercises })); setError('');
      }}>선택 부위로 종목 추천</button></details>
      {day.exercises.map((plan, index) => { const ex = EXERCISE_BY_ID.get(plan.exerciseId); return <div className="plan-exercise" key={`${plan.exerciseId}-${index}`}><div className="row between"><b>{ex?.nameKo ?? plan.exerciseId}</b><div className="row"><button disabled={index === 0} aria-label={`${ex?.nameKo} 위로`} onClick={() => patchDay(i, (old) => { const items = [...old.exercises]; [items[index - 1], items[index]] = [items[index]!, items[index - 1]!]; return { ...old, exercises: items }; })}>↑</button><button aria-label={`${ex?.nameKo} 삭제`} onClick={() => patchDay(i, (old) => ({ ...old, exercises: old.exercises.filter((_, n) => n !== index) }))}>✕</button></div></div>
        {ex && (!isAvailable(ex, profile) || ex.stressedJoints.some((j) => profile.injuries.includes(j))) && <p className="small" role="status">현재 장소의 기구 또는 불편 부위를 확인해 주세요.</p>}
        <div className="plan-values">{([['세트','sets'],['최소 횟수','repMin'],['최대 횟수','repMax'],['휴식 초','restSec']] as const).map(([label, key]) => <label key={key}>{label}<input aria-label={`Day ${i + 1} ${ex?.nameKo} ${label}`} type="number" min={key === 'restSec' ? 0 : 1} value={plan[key]} onChange={(event) => patchDay(i, (old) => ({ ...old, exercises: old.exercises.map((p, n) => n === index ? { ...p, [key]: Number(event.target.value) } : p) }))} /></label>)}</div>
      </div>; })}
      {!day.exercises.length && <p className="small muted">운동을 추가해 주세요.</p>}
      <div className="row"><button className="btn sm" onClick={() => setPickerDay(i)}>＋ 운동 추가</button>{draft.program.days.length > 1 && <button className="btn sm" onClick={() => setDraft({ ...draft, program: { ...draft.program, days: draft.program.days.filter((_, n) => n !== i) } })}>이 날짜 삭제</button>}</div>
      {draft.rotate && (rotatedDay(day, profile).changed ? <details><summary>다음 순환 B안 보기</summary><p className="tiny muted">핵심 운동은 유지하고 보조 운동을 바꿉니다.</p>{rotatedDay(day, profile).day.exercises.map((item, n) => <p className="small" key={`${item.exerciseId}-${n}`}>{EXERCISE_BY_ID.get(item.exerciseId)?.nameKo ?? item.exerciseId}{item.exerciseId !== day.exercises[n]?.exerciseId ? ' · 변경' : ''}</p>)}</details> : <p className="tiny muted">적절한 대체 보조 운동이 없어 이 구성을 유지해요.</p>)}
    </div>)}
    {draft.program.days.length < 6 && <button className="btn" onClick={() => setDraft({ ...draft, program: { ...draft.program, days: [...draft.program.days, blankDay(draft.program.days.length)] } })}>＋ 운동일 추가</button>}
    <div className="plan-checks"><label><input type="checkbox" checked={draft.warmup} onChange={(e) => setDraft({ ...draft, warmup: e.target.checked })} /> 준비운동 안내</label><label><input type="checkbox" checked={draft.cooldown} onChange={(e) => setDraft({ ...draft, cooldown: e.target.checked })} /> 마무리운동 안내</label><label><input type="checkbox" checked={draft.rotate} onChange={(e) => setDraft({ ...draft, rotate: e.target.checked })} /> 보조 운동 A/B 순환</label></div>
    {error && <p className="plan-error" role="alert">{error}</p>}
    <button className="btn primary block" disabled={active} onClick={save}>저장하고 선택</button>
    <Suspense fallback={null}><Picker open={pickerDay !== null} profile={profile} onClose={() => setPickerDay(null)} onPick={(id) => { if (pickerDay !== null) { const day = draft.program.days[pickerDay]!; if (day.exercises.some((p) => p.exerciseId === id)) { setError('같은 날에는 같은 운동을 한 번만 추가할 수 있어요.'); setPickerDay(null); return; } patchDay(pickerDay, (old) => ({ ...old, exercises: [...old.exercises, freePlan(id, profile)] })); } setPickerDay(null); }} /></Suspense>
  </section>;
  return <section className="plan-manager stack" aria-label="운동 플랜">
    <div className="row between"><div><span className="plan-kicker">MY TRAINING PLANS</span><h2>나에게 맞는 플랜</h2></div><button className="btn sm" disabled={active} onClick={openCustom}>＋ 직접 만들기</button></div>
    <p className="small muted">{active ? '진행 중인 운동을 마친 뒤 플랜을 변경할 수 있어요.' : '플랜을 여러 개 저장하고 하나를 선택해 운동해요.'}</p>
    <button className="btn block" disabled={active} onClick={() => { setError(''); setImporting(true); }}>루틴 가져오기</button>
    <div className="plan-tabs" role="tablist"><button role="tab" aria-selected={tab === 'recommended'} onClick={() => setTab('recommended')}>맞춤 추천</button><button role="tab" aria-selected={tab === 'saved'} onClick={() => setTab('saved')}>내 플랜 {plans.length}</button></div>
    {tab === 'recommended' ? <div className="plan-list">{CURATIONS.map((item) => <button key={item.id} className="plan-card" disabled={active} onClick={() => openRecommended(item.id)}><span className="plan-badge">맞춤 추천</span><strong>{item.name}</strong><span>{item.description}</span><small>{place?.name ?? '현재 장소'} · 주 {profile.daysPerWeek}회 · {profile.minutesPerSession}분</small><em>자세히 보기 ›</em></button>)}</div> : <div className="plan-list">{plans.map((plan) => <div className="plan-card" key={plan.id}><span className="plan-badge">{plan.id === chosen?.id ? '✓ 선택된 플랜' : plan.kind === 'custom' ? '커스텀' : '저장된 플랜'}</span><strong>{plan.name}</strong><small>{plan.kind === 'custom' ? `${plan.program.days.length}개 순환 운동일` : `주 ${plan.program.days.length}회`} · 약 {plan.minutesPerSession}분</small><div className="row wrap"><button className="btn sm" disabled={active || plan.id === chosen?.id} onClick={() => update((d) => selectPlan(d, plan.id))}>선택</button><button className="btn sm" disabled={active} onClick={() => edit(plan)}>상세 · 수정</button><button className="btn sm" disabled={active} onClick={() => edit(plan, true)}>복사</button>{plans.length > 1 && plan.id !== chosen?.id && <button className="btn sm" disabled={active} onClick={() => { if (confirm(`‘${plan.name}’ 플랜을 삭제할까요? 운동 기록은 유지됩니다.`)) update((d) => d.active || d.selectedPlanId === plan.id ? d : { ...d, plans: d.plans?.filter((p) => p.id !== plan.id) }); }}>삭제</button>}</div></div>)}</div>}
  </section>;
}
