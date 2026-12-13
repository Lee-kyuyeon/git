import { useMemo, useState } from 'react';
import {
  ALL_MUSCLES, PAIN_DISCLAIMER, generateProgram, weeklyQuests,
  type Experience, type Goal, type Joint, type Muscle, type Profile, type WorkActivity,
} from '@core';
import { setSelectedProgram, saveLocation, useStore } from '../store.tsx';
import { Chips } from '../components/ui.tsx';
import { EXPERIENCE_KO, GOAL_KO, JOINT_KO, MUSCLE_KO, WORK_KO } from '../labels.ts';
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
              <button key={e} className={p.experience === e ? 'on' : ''} aria-pressed={p.experience === e} onClick={() => set('experience', e)}>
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
            <p className="small muted">선택된 횟수와 시간은 시작을 위한 설정이에요. 내 일정에 맞게 확인하고 바꿔 주세요.</p>
            <div style={{ marginTop: 8 }}><Chips value={p.daysPerWeek} onChange={(v) => set('daysPerWeek', v)} options={[2, 3, 4, 5, 6].map((n) => ({ value: n, label: `${n}회` }))} /></div>
            <div className="section-label">한 번에</div>
            <div style={{ marginTop: 8 }}><Chips value={p.minutesPerSession} onChange={(v) => set('minutesPerSession', v)} options={[20, 30, 45, 60, 75, 90].map((n) => ({ value: n, label: `${n}분` }))} /></div>
          </div>
          <p className="small muted">사용 가능한 기구만 선택해 주세요. 선택하지 않은 기구는 추천에 사용하지 않아요. 아무것도 선택하지 않으면 맨몸 운동부터 시작해요.</p>
          <EquipmentPicker value={p.equipment} onChange={(equipment) => setP((current) => {
            if (!current.equipmentStatus) return { ...current, equipment };
            const equipmentStatus = { ...current.equipmentStatus };
            for (const id of current.equipment) if (!equipment.includes(id)) equipmentStatus[id] = 'unknown';
            for (const id of equipment) equipmentStatus[id] = 'confirmed';
            return { ...current, equipment, equipmentStatus };
          })} profile={{ ...p, equipmentStatus: undefined }} />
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
            <p className="tiny muted" style={{ marginTop: 8 }}>등록한 부위에 부담을 줄 수 있는 운동은 자동 추천에서 제외해요. 분류가 모든 위험을 찾지는 못해요. {PAIN_DISCLAIMER}</p>
          </div>
          <details className="card"><summary className="bold">생활 방식과 추가 정보 (선택)</summary>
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
              <span className="small muted">kg · 운동 소모량 추정 등에 사용해요</span>
            </div>
            <div className="section-label">성별 (선택)</div>
            <div style={{ marginTop: 8 }}>
              <Chips value={p.sex ?? 'unspecified'} onChange={(v) => set('sex', v)}
                options={[{ value: 'female', label: '여성' }, { value: 'male', label: '남성' }, { value: 'unspecified', label: '밝히지 않음' }]} />
            </div>
            <p className="tiny muted" style={{ marginTop: 6 }}>운동 루틴이나 첫 무게를 성별로 결정하지 않아요. 근육 그림 표시에 사용할 수 있어요.</p>
          </div>
          </details>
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
            <p className="small">시작 전 확인: {EXPERIENCE_KO[p.experience].label} · {p.equipment.length ? `선택한 기구 ${p.equipment.length}개` : '맨몸 운동'} · {p.injuries.length ? `불편 부위 ${p.injuries.map((j) => JOINT_KO[j]).join(' · ')}` : '불편 부위 미선택'}. 이전 단계에서 바꿀 수 있어요.</p>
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
