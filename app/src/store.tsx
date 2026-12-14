import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { delMany, get, keys, set, update as updateKey } from 'idb-keyval';
import { mergeChanges, SaveConflict } from './data/mergeChanges.ts';
import type { FoodReference } from './food.ts';
import type { BodyComposition } from './composition.ts';
import { MACHINES, type Equipment, type Goal, type Joint, type PlannedExercise, type Profile, type Program } from '@core';

export interface LoggedSet {
  weightKg: number;
  reps: number;
  rpe?: number;
  isWarmup?: boolean;
  done: boolean;
}

export interface SessionExercise {
  exerciseId: string;
  plan: PlannedExercise;
  sets: LoggedSet[];
  /** 추천 사유 (예: "모든 세트 10회 달성, +2.5kg") */
  reason?: string;
  suggestion?: { weightKg: number; targetReps: number; reason: string };
  discomfort?: boolean;
  skipped?: boolean;
}

export interface Session {
  id: string;
  startedAt: number;
  endedAt?: number;
  /** 프로그램의 몇 번째 날인지. 자유 운동이면 null */
  dayIndex: number | null;
  dayName: string;
  planId?: string;
  variant?: 'A' | 'B';
  warmup?: boolean;
  cooldown?: boolean;
  locationId?: string;
  locationName?: string;
  exercises: SessionExercise[];
  feeling?: 'easy' | 'ok' | 'hard';
  readiness?: 'good' | 'tired' | 'uncomfortable';
  preSleepHours?: number;
  soreness?: 'none' | 'mild' | 'high';
  menstrualDiscomfort?: boolean;
  availableMinutes?: number;
  readinessJoints?: Joint[];
  discomfortEvents?: Array<{ exerciseId: string; at: number; joints?: Joint[] }>;
  /** 휴식 타이머 종료 시각 (ms). 경과 시간을 누적하지 않고 종료 시각으로 계산해야 백그라운드에서도 정확 */
  restEndsAt?: number;
  restTotal?: number;
  /** false면 시작 전 미리보기 (종목 바꾸기·빼기). 없으면 시작된 운동 */
  begun?: boolean;
  /** 한 종목씩 보기에서 지금 보고 있는 종목 */
  focusIndex?: number;
  /** 방금 끝낸 세트 (휴식 중 난이도 기록용) */
  lastDone?: { ei: number; si: number };
}

export interface Settings {
  sound: boolean;
  voice: boolean;
  lastBackupAt?: number;
  /** 첫 운동 사용법 안내를 닫았는지 */
  coachSeen?: boolean;
  /** AI 대화 저장은 사용자가 선택한 경우에만 */
  saveCoachChat?: boolean;
  /** 운동 화면 보기 방식: 한 종목씩(기본) / 전체 목록 */
  workoutView?: 'focus' | 'list';
  /** 사용자가 종목별로 선택한 1회당 초. */
  pacePreferences?: Record<string, number>;
  localWorkoutCoachDisabled?: boolean;
}

export interface AppData {
  version: 1;
  profile?: Profile;
  program?: Program;
  plans?: SavedPlan[];
  selectedPlanId?: string;
  locations?: WorkoutLocation[];
  activeLocationId?: string;
  sessions: Session[];
  favoriteFoods?: FoodReference[];
  /** 날짜별로 사용자가 식사 기록을 완료했다고 확인한 상태 */
  mealDaysComplete?: Record<string, boolean>;
  compositionRecords?: BodyComposition[];
  cardioSessions?: CardioSession[];
  meals?: Array<{ id: string; at: number; name: string; grams: number; kcal: number; protein: number; carbs: number; fat: number; source: string }>;
  diary?: Array<{ date: string; mood?: string; sleepHours?: number; tags: string[]; note: string }>;
  fasting?: { startedAt?: number; schedule?: Partial<Record<number, number>>; history: Array<{ startedAt: number; endedAt: number }> };
  mediaMappings?: Record<string, string | null>;
  coachMessages?: Array<{ role: 'user' | 'assistant'; text: string }>;
  active?: Session;
  /** 종목별 메모 (다음 운동 때 그대로 보임) */
  notes: Record<string, string>;
  settings: Settings;
}

export interface CardioSession {
  id: string; at: number; activity: 'walk' | 'run' | 'bike' | 'elliptical' | 'swim';
  minutes: number; rpe?: number; talk?: 'easy' | 'limited' | 'difficult'; pain?: boolean; tired?: boolean;
}

export interface SavedPlan {
  id: string;
  name: string;
  kind: 'recommended' | 'custom' | 'legacy';
  goal: Goal;
  daysPerWeek: number;
  minutesPerSession: number;
  program: Program;
  warmup: boolean;
  cooldown: boolean;
  rotate: boolean;
}
export function selectPlan(d: AppData, id: string): AppData {
  const plan = d.plans?.find((item) => item.id === id);
  return d.active || !plan ? d : { ...d, selectedPlanId: id, program: plan.program };
}
export function setSelectedProgram(d: AppData, program: Program): AppData {
  if (!d.plans?.length || !d.selectedPlanId) return migrate({ ...d, program });
  return { ...d, program, plans: d.plans.map((plan) => plan.id === d.selectedPlanId ? { ...plan, program } : plan) };
}

export interface WorkoutLocation {
  id: string;
  name: string;
  equipment: Equipment[];
  equipmentStatus?: Profile['equipmentStatus'];
}

/** 장소가 기구 정보의 기준이며 프로필 기구 필드는 기존 엔진을 위한 투영이다. */
export function selectLocation(d: AppData, id: string): AppData {
  const location = d.locations?.find((item) => item.id === id);
  if (!location || !d.profile || d.active) return d;
  return { ...d, activeLocationId: id, profile: { ...d.profile, equipment: [...location.equipment], equipmentStatus: location.equipmentStatus ? { ...location.equipmentStatus } : undefined } };
}

export function saveLocation(d: AppData, location: WorkoutLocation): AppData {
  const locations = (d.locations ?? []).some((item) => item.id === location.id)
    ? d.locations!.map((item) => item.id === location.id ? location : item)
    : [...(d.locations ?? []), location];
  const next = { ...d, locations };
  return !d.active && (!d.activeLocationId || d.activeLocationId === location.id) ? selectLocation(next, location.id) : next;
}

export const EMPTY: AppData = { version: 1, sessions: [], notes: {}, settings: { sound: true, voice: true } };

const KEY = 'liftlog-data';
const JOURNAL_KEY = 'liftlog-pending-write';
const JOURNAL_PREFIX = 'liftlog-op:';
const SIGNAL_KEY = 'liftlog-sync-signal';
const TAB_KEY = 'liftlog-tab-id';
type SaveOp = { key: string; sequence: number; base: AppData; next: AppData };

interface Store {
  data: AppData;
  loaded: boolean;
  update: (fn: (d: AppData) => AppData) => void;
  replaceAll: (d: AppData) => void;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [legacyConflict, setLegacyConflict] = useState(false);
  const state = useRef<AppData>(EMPTY);
  const pending = useRef<SaveOp[]>([]);
  const running = useRef(false);
  const version = useRef(0);
  const channel = useRef<BroadcastChannel>();
  const owner = useRef<string>('');
  const sequence = useRef(0);
  if (!owner.current) { try { owner.current = sessionStorage.getItem(TAB_KEY) || uid(); sessionStorage.setItem(TAB_KEY, owner.current); } catch { owner.current = uid(); } }
  const shown = (next: AppData) => { state.current = next; setData(next); };
  const normalize = (value?: AppData) => migrate({ ...EMPTY, ...value, settings: { ...EMPTY.settings, ...value?.settings } });
  const sync = useCallback(async () => {
    const at = version.current;
    try { const saved = await get<AppData>(KEY); if (!pending.current.length && version.current === at) { if (saved) shown(normalize(saved)); setSaveError(''); } }
    catch { setSaveError('저장된 기록을 읽지 못했어요. 아래에서 다시 시도해 주세요.'); }
  }, []);
  const notify = () => {
    try { channel.current?.postMessage('changed'); } catch {}
    try { localStorage.setItem(SIGNAL_KEY, `${Date.now()}:${Math.random()}`); } catch {}
  };
  const process = useCallback(async () => {
    if (running.current || !pending.current.length) return;
    running.current = true;
    while (pending.current.length) {
      const op = pending.current[0]!;
      try {
        await updateKey(KEY, (stored: AppData | undefined) => mergeChanges(op.base, op.next, normalize(stored)) as AppData);
        pending.current.shift();
        try { localStorage.removeItem(op.key); } catch {}
        setSaveError('');
        notify();
      } catch (error) {
        setSaveError(error instanceof SaveConflict ? '다른 화면에서도 같은 기록을 수정했어요. 변경사항을 복사한 뒤 저장된 기록을 다시 불러오거나 저장을 다시 시도해 주세요.' : '기록을 저장하지 못했어요. 저장 공간을 확인하고 다시 시도해 주세요.');
        break;
      }
    }
    running.current = false;
    if (!pending.current.length) await sync();
  }, [sync]);
  useEffect(() => {
    let alive = true;
    const receive = () => { void sync(); };
    try { channel.current = new BroadcastChannel('owun-data'); channel.current.onmessage = receive; } catch {}
    const storage = (event: StorageEvent) => { if (event.key === SIGNAL_KEY) receive(); };
    window.addEventListener('storage', storage);
    (async () => {
      try {
        let saved = await get<AppData>(KEY);
        // Restore the journal from versions before atomic operation records were introduced.
        try { const legacy = localStorage.getItem(JOURNAL_KEY); if (legacy) { const oldPending = JSON.parse(legacy) as AppData; if (saved && JSON.stringify(saved) !== JSON.stringify(oldPending)) setLegacyConflict(true); else { saved = oldPending; await set(KEY, saved); localStorage.removeItem(JOURNAL_KEY); } } } catch { setSaveError('이전 저장 대기 기록을 복구하지 못했어요.'); }
        if (!alive) return;
        const base = normalize(saved);
        shown(base);
        try {
          for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (!key?.startsWith(`${JOURNAL_PREFIX}${owner.current}:`)) continue;
            const raw = localStorage.getItem(key);
            if (raw) { const op = JSON.parse(raw) as SaveOp; if (op.key === key && op.base && op.next) pending.current.push(op); }
          }
          // Replaying operations in their original order preserves same-tab edits.
          pending.current.sort((a, b) => a.sequence - b.sequence);
          sequence.current = Math.max(sequence.current, ...pending.current.map((op) => op.sequence));
          for (const op of pending.current) shown(mergeChanges(op.base, op.next, state.current) as AppData);
        } catch { if (pending.current.length) shown(pending.current[pending.current.length - 1]!.next); setSaveError('저장 대기 기록이 다른 화면의 변경과 충돌해요. 내용을 복사한 뒤 저장된 기록을 확인해 주세요.'); }
        setLoaded(true);
        void process();
      } catch { if (alive) setSaveError('기록을 읽지 못했어요. 저장 공간을 확인하고 다시 시도해 주세요.'); }
    })();
    keys().then((ks) => delMany(ks.filter((k) => typeof k === 'string' && k.startsWith('videos:')))).catch(() => {});
    navigator.storage?.persist?.().catch(() => {});
    return () => { alive = false; window.removeEventListener('storage', storage); channel.current?.close(); channel.current = undefined; };
  }, [process, sync]);
  const update = useCallback((fn: (d: AppData) => AppData) => {
    const base = state.current;
    const next = fn(base);
    if (next === base) return;
    const op: SaveOp = { key: `${JOURNAL_PREFIX}${owner.current}:${Date.now().toString(36)}:${uid()}`, sequence: ++sequence.current, base, next };
    try { localStorage.setItem(op.key, JSON.stringify(op)); } catch { setSaveError('임시 복구 기록을 만들지 못했어요. 저장이 끝날 때까지 화면을 닫지 마세요.'); }
    pending.current.push(op); version.current++;
    shown(next);
    void process();
  }, [process]);
  const replaceAll = useCallback((d: AppData) => update(() => migrate(d)), [update]);
  const discard = async () => {
    if (!confirm('저장되지 않은 이 화면의 변경사항을 버리고 저장된 기록을 불러올까요?')) return;
    for (const op of pending.current) { try { localStorage.removeItem(op.key); } catch {} }
    pending.current = []; version.current++; setSaveError(''); await sync();
  };
  return <Ctx.Provider value={{ data, loaded, update, replaceAll }}>
    {children}
    {legacyConflict && !saveError && <div className="storage-error" role="alert"><p>이전 버전의 저장 대기 기록이 현재 기록과 달라 자동으로 덮어쓰지 않았어요. 대기 기록을 복사해 보관할 수 있어요.</p><div><button onClick={() => { const old = localStorage.getItem(JOURNAL_KEY); if (!old || !navigator.clipboard) { setSaveError('이전 기록을 복사할 수 없어요.'); return; } void navigator.clipboard.writeText(old).catch(() => setSaveError('이전 기록을 복사할 수 없어요.')); }}>이전 기록 복사</button><button onClick={() => setLegacyConflict(false)}>닫기</button></div></div>}
    {saveError && <div className="storage-error" role="alert"><p>{saveError}</p><div><button onClick={() => { if (!loaded) window.location.reload(); else if (pending.current.length) void process(); else void sync(); }}>다시 시도</button>{pending.current.length > 0 && <><button onClick={() => { if (!navigator.clipboard) { setSaveError('복사 기능을 사용할 수 없어요. 이 화면을 닫지 말고 저장을 다시 시도해 주세요.'); return; } void navigator.clipboard.writeText(JSON.stringify(state.current, null, 2)).catch(() => setSaveError('복사하지 못했어요. 이 화면을 닫지 말고 다시 시도해 주세요.')); }}>변경사항 복사</button><button onClick={() => void discard()}>저장된 기록 불러오기</button></>}</div></div>}
  </Ctx.Provider>;
}

/** 예전 기구 체계('machine' 하나)로 저장된 설정을 개별 기구로 변환 */
export function migrate(input: AppData): AppData {
  let d = input;
  if (d.program && !d.plans?.length) {
    const legacy: SavedPlan = { id: 'legacy-plan', name: '기존 플랜', kind: 'legacy', goal: d.profile?.goal ?? 'health', daysPerWeek: d.program.days.length, minutesPerSession: d.profile?.minutesPerSession ?? 45, program: d.program, warmup: true, cooldown: true, rotate: false };
    d = { ...d, plans: [legacy], selectedPlanId: legacy.id, sessions: d.sessions.map((session) => typeof session.dayIndex === 'number' && !session.planId ? { ...session, planId: legacy.id } : session), active: d.active && typeof d.active.dayIndex === 'number' && !d.active.planId ? { ...d.active, planId: legacy.id } : d.active };
  }
  const selected = d.plans?.find((plan) => plan.id === d.selectedPlanId) ?? d.plans?.[0];
  if (selected) d = { ...d, selectedPlanId: selected.id, program: selected.program };
  const eq = d.profile?.equipment as string[] | undefined;
  if (d.profile && eq?.includes('machine')) {
    const next = new Set<string>(eq.filter((q) => q !== 'machine'));
    MACHINES.forEach((m) => next.add(m));
    if (eq.includes('barbell')) next.add('squatRack');
    if (eq.includes('cable')) next.add('latPulldown');
    if (eq.includes('pullupBar')) next.add('dipStation');
    d = { ...d, profile: { ...d.profile, equipment: [...next] as Equipment[] } };
  }
  if (!d.profile) return d;
  if (!d.locations?.length) {
    const location: WorkoutLocation = { id: 'legacy', name: '기존 장소', equipment: [...d.profile.equipment], equipmentStatus: d.profile.equipmentStatus };
    d = { ...d, locations: [location], activeLocationId: location.id };
  }
  const location = d.locations!.find((item) => item.id === d.activeLocationId) ?? d.locations![0]!;
  return { ...d, activeLocationId: location.id, profile: { ...d.profile!, equipment: [...location.equipment], equipmentStatus: location.equipmentStatus } };
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('StoreProvider missing');
  return s;
}

export function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}
