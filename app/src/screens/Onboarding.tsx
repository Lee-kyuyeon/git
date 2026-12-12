import { useMemo, useState } from 'react';
import {
  ALL_MUSCLES, PAIN_DISCLAIMER, PROVIDED_GYM, applyProvidedGym, setGymEquipmentStatus, generateProgram, weeklyQuests,
  type EquipmentStatus, type Experience, type Goal, type Joint, type Muscle, type Profile, type WorkActivity,
} from '@core';
import { setSelectedProgram, saveLocation, useStore } from '../store.tsx';
import { Chips } from '../components/ui.tsx';
import { EQUIPMENT_INFO, EXPERIENCE_KO, GOAL_KO, JOINT_KO, MUSCLE_KO, WORK_KO } from '../labels.ts';
import { EquipmentPicker } from '../components/EquipmentPicker.tsx';
import { CLASS_INFO } from '../game.ts';
import { underCovered } from '../logic.ts';

const DEFAULT: Profile = {
  goal: 'hypertrophy', experience: 'beginner', daysPerWeek: 3, minutesPerSession: 60,
  equipment: [], injuries: [], workActivity: 'sedentary', shiftWork: false, focusMuscles: [],
};

const ZERO = Object.fromEntries(ALL_MUSCLES.map((m) => [m, 0])) as Record<Muscle, number>;

/** 캐릭터 생성: 클래스 → 훈련 일정 → 몸 상태 → 첫 퀘스트 (4화면) */
export function Onboarding({ onDone, editing }: { onDone: () => void; editing?: boolean }) {
  const { data, update } = useStore();
  const [p, setP] = useState<Profile>(data.profile ?? DEFAULT);
  const [step, setStep] = useState(0);
  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setP((x) => ({ ...x, [k]: v }));
  const program = useMemo(() => (step === 3 ? generateProgram(p) : null), [step, p]);

  const screens = [
    {
      kicker: 'STEP 1 · 운동 목표',
      title: '어떤 목표로 운동할까요?',
      body: (
        <div className="stack">
          <div className="class-grid">
            {(Object.keys(CLASS_INFO) as Goal[]).map((g) => (
              <button key={g} className={`class-card ${p.goal === g ? 'on' : ''}`} aria-pressed={p.goal === g} onClick={() => set('goal', g)}>
                <span className="emoji">{CLASS_INFO[g].emoji}</span>
                <b>{GOAL_KO[g].label}</b>
                <div className="tiny" style={{ opacity: .8 }}>{GOAL_KO[g].desc}</div>
              </button>
            ))}
          </div>
          <div className="section-label">운동 경력</div>
          <div className="seg">
            {(Object.keys(EXPERIENCE_KO) as Experience[]).map((e) => (
              <button key={e} className={p.experience === e ? 'on' : ''} onClick={() => set('experience', e)}>
                {EXPERIENCE_KO[e].label}<div className="tiny" style={{ opacity: .75 }}>{EXPERIENCE_KO[e].desc}</div>
              </button>
            ))}
          </div>
        </div>
      ),
    },
    {
      kicker: 'STEP 2 · 훈련 일정',
      title: '언제, 어디서 훈련하나요?',
      body: (
        <div className="stack">
          <div className="card">
            <div className="section-label" style={{ marginTop: 0 }}>일주일에</div>
            <div style={{ marginTop: 8 }}><Chips value={p.daysPerWeek} onChange={(v) => set('daysPerWeek', v)} options={[2, 3, 4, 5, 6].map((n) => ({ value: n, label: `${n}회` }))} /></div>
            <div className="section-label">한 번에</div>
            <div style={{ marginTop: 8 }}><Chips value={p.minutesPerSession} onChange={(v) => set('minutesPerSession', v)} options={[30, 45, 60, 75, 90].map((n) => ({ value: n, label: `${n}분` }))} /></div>
          </div>
          <div className="card flat">
            <b>제공한 헬스장 기구 목록</b>
            <p className="small muted" style={{ margin: '6px 0 10px' }}>확정 기구만 루틴에 반영합니다. 사진상 추정과 추가 확인 항목은 직접 확인한 뒤 바꿀 수 있어요.</p>
            <button className="btn block" onClick={() => setP((current) => applyProvidedGym(current))}>이 헬스장 목록 적용</button>
            {p.equipmentStatus && <details style={{ marginTop: 12 }}>
              <summary className="small bold">기구 보유 상태 확인·수정</summary>
              {PROVIDED_GYM.map((item) => <label key={item.id} className="gym-inventory-row">
                <span className="grow small"><b>{EQUIPMENT_INFO[item.id as Exclude<typeof item.id, 'bodyweight'>]?.name ?? item.id}</b>
                  {(item.maker || item.note) && <span className="tiny muted" style={{ display: 'block' }}>{[item.maker, item.note].filter(Boolean).join(' · ')}</span>}
                </span>
                <select aria-label={`${EQUIPMENT_INFO[item.id as Exclude<typeof item.id, 'bodyweight'>]?.name ?? item.id} 보유 상태`} value={p.equipmentStatus?.[item.id] ?? 'unknown'} onChange={(ev) => setP((current) => setGymEquipmentStatus(current, item.id, ev.target.value as EquipmentStatus))}>
                  <option value="confirmed">보유 확정</option><option value="estimated">사진상 추정</option><option value="unknown">확인 필요</option>
                </select>
              </label>)}
              <p className="tiny muted">제조사 표기는 제공받은 정보입니다. 정확한 모델명과 사용법은 별도로 확인해야 합니다.</p>
            </details>}
          </div>
          <EquipmentPicker value={p.equipment} onChange={(v) => setP((current) => {
            const equipmentStatus = { ...current.equipmentStatus };
            const equipment = v.filter((id) => !equipmentStatus[id] || equipmentStatus[id] === 'confirmed');
            for (const item of PROVIDED_GYM) if (equipmentStatus[item.id] === 'confirmed' && !equipment.includes(item.id)) equipmentStatus[item.id] = 'unknown';
            return { ...current, equipment, equipmentStatus: current.equipmentStatus ? equipmentStatus : undefined };
          })} profile={p} />
        </div>
      ),
    },
    {
      kicker: 'STEP 3 · 몸 상태',
      title: '지금 몸 상태를 알려주세요',
      body: (
        <div className="stack">
          <div className="card">
            <div className="section-label" style={{ marginTop: 0 }}>불편한 곳</div>
            <div style={{ marginTop: 8 }}>
              <Chips multi value={p.injuries} onChange={(v: Joint[]) => set('injuries', v)}
                options={(Object.keys(JOINT_KO) as Joint[]).map((j) => ({ value: j, label: JOINT_KO[j] }))} />
            </div>
            <p className="tiny muted" style={{ marginTop: 8 }}>운동을 빼지 않고, 부담이 적은 종목을 먼저 고르고 가볍게 시작하게 해요. {PAIN_DISCLAIMER}</p>
          </div>
          <div className="card">
            <div className="section-label" style={{ marginTop: 0 }}>평소 일하는 방식</div>
            <div style={{ marginTop: 8 }}>
              <Chips value={p.workActivity ?? 'standing'} onChange={(v: WorkActivity) => set('workActivity', v)}
                options={(Object.keys(WORK_KO) as WorkActivity[]).map((w) => ({ value: w, label: WORK_KO[w].label }))} />
            </div>
            <div className="row between" style={{ marginTop: 10 }}>
              <span className="small">교대·야간 근무</span>
              <button className={`toggle ${p.shiftWork ? 'on' : ''}`} role="switch" aria-checked={!!p.shiftWork} aria-label="교대 근무" onClick={() => set('shiftWork', !p.shiftWork)} />
            </div>
          </div>
          <div className="card">
            <div className="section-label" style={{ marginTop: 0 }}>집중하고 싶은 부위 (선택)</div>
            <div style={{ marginTop: 8 }}>
              <Chips multi value={p.focusMuscles ?? []} onChange={(v: Muscle[]) => set('focusMuscles', v)}
                options={ALL_MUSCLES.filter((m) => m !== 'forearms').map((m) => ({ value: m, label: MUSCLE_KO[m] }))} />
            </div>
            <div className="section-label">체중 (선택)</div>
            <div className="row" style={{ marginTop: 8 }}>
              <input inputMode="decimal" placeholder="예: 70" style={{ maxWidth: 120 }} value={p.bodyWeightKg ?? ''}
                onChange={(e) => { const n = Number(e.target.value.replace(',', '.')); set('bodyWeightKg', n > 20 && n < 300 ? n : undefined); }} />
              <span className="small muted">kg · 처음 추천 무게 계산에만 써요</span>
            </div>
            <div className="section-label">성별 (선택)</div>
            <div style={{ marginTop: 8 }}>
              <Chips value={p.sex ?? 'unspecified'} onChange={(v) => set('sex', v)}
                options={[{ value: 'female', label: '여성' }, { value: 'male', label: '남성' }, { value: 'unspecified', label: '밝히지 않음' }]} />
            </div>
            <p className="tiny muted" style={{ marginTop: 6 }}>루틴은 성별과 관계없이 똑같이 짜요. 처음 추천 무게와 근육 그림 체형에만 반영돼요.</p>
          </div>
        </div>
      ),
    },
    {
      kicker: 'STEP 4 · 첫 퀘스트',
      title: '이번 주 퀘스트가 생성됐어요',
      body: program && (
        <div className="stack">
          <div className="card hero">
            <div className="row between">
              <span style={{ fontSize: 36 }}>{CLASS_INFO[p.goal].emoji}</span>
              <span className="tag gold">Lv.1</span>
            </div>
            <div className="h2" style={{ marginTop: 6 }}>{GOAL_KO[p.goal].label} · 주 {p.daysPerWeek}회 {p.minutesPerSession}분</div>
            <div className="small muted">{program.days.map((d) => d.name).join(' → ')}</div>
          </div>
          <div className="card">
            {weeklyQuests(program, p.daysPerWeek, { volume: ZERO, sessions: 0, prs: 0 }).map((q) => (
              <div key={q.id} className="quest">
                <span className="box" />
                <span className="grow small bold">{q.title}</span>
                <span className="tag gold">+{q.xp}XP</span>
              </div>
            ))}
          </div>
          {underCovered(program).length > 0 && (
            <div className="card flat small">선택한 기구와 불편 부위를 고려하면 {underCovered(program).map((m) => MUSCLE_KO[m]).join(', ')} 운동량이 목표보다 적어요. 운동 조건을 확인하고 통증이 지속되면 전문가와 상담해 주세요.</div>
          )}
          <p className="tiny muted">목표 세트 수는 일반적인 출발점이며 개인의 안전이나 효과를 보장하지 않아요.</p>
        </div>
      ),
    },
  ];

  const last = step === screens.length - 1;
  const finish = () => {
    update((d) => {
      const updated = setSelectedProgram({ ...d, profile: p }, generateProgram(p));
      const next = { ...updated, plans: updated.plans?.map((plan) => plan.id === updated.selectedPlanId ? { ...plan, goal: p.goal, daysPerWeek: p.daysPerWeek, minutesPerSession: p.minutesPerSession } : plan) };
      const location = next.locations!.find((item) => item.id === next.activeLocationId)!;
      return saveLocation(next, { ...location, equipment: [...p.equipment], equipmentStatus: p.equipmentStatus });
    });
    onDone();
  };
  const s = screens[step]!;

  return (
    <div className="screen no-tab">
      <div className="stack">
        <div className="row">
          {(step > 0 || editing) && (
            <button className="icon-btn" aria-label="뒤로" onClick={() => (step > 0 ? setStep(step - 1) : onDone())}>‹</button>
          )}
          <div className="steps grow">{screens.map((_, i) => <div key={i} className={i <= step ? 'on' : ''} />)}</div>
        </div>
        <div>
          <div className="section-label" style={{ margin: 0, color: 'var(--accent)' }}>{s.kicker}</div>
          <div className="title" style={{ marginTop: 4 }}>{s.title}</div>
        </div>
        {s.body}
      </div>
      <div className="bottom-cta">
        <button className="btn primary block" onClick={() => (last ? finish() : setStep(step + 1))}>
          {last ? (editing ? '이 설정으로 다시 시작' : '운동 시작하기') : '다음'}
        </button>
      </div>
    </div>
  );
}
