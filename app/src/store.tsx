import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { delMany, get, keys, set } from 'idb-keyval';
import { MACHINES, type Equipment, type Joint, type PlannedExercise, type Profile, type Program } from '@core';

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
  locationId?: string;
  locationName?: string;
  exercises: SessionExercise[];
  feeling?: 'easy' | 'ok' | 'hard';
  readiness?: 'good' | 'tired' | 'uncomfortable';
  availableMinutes?: number;
  readinessJoints?: Joint[];
  discomfortEvents?: Array<{ exerciseId: string; at: number }>;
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
  locations?: WorkoutLocation[];
  activeLocationId?: string;
  sessions: Session[];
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
  const writeQueue = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    get<AppData>(KEY)
      .catch(() => undefined)
      .then((d) => {
        // A synchronous journal survives a reload while the asynchronous IndexedDB write is pending.
        let journal: AppData | undefined;
        try { const raw = localStorage.getItem(JOURNAL_KEY); if (raw) journal = JSON.parse(raw) as AppData; } catch { /* IndexedDB remains available */ }
        const restored = journal ?? d;
        if (restored) {
          setData(migrate({ ...EMPTY, ...restored, settings: { ...EMPTY.settings, ...restored.settings } }));
          if (journal) { const raw = JSON.stringify(journal); const recovery = journal; writeQueue.current = writeQueue.current.catch(() => {}).then(() => set(KEY, recovery)).then(() => { try { if (localStorage.getItem(JOURNAL_KEY) === raw) localStorage.removeItem(JOURNAL_KEY); } catch {} }).catch(() => {}); }
        }
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
    // 없앤 '내 자세 영상' 기능이 남긴 영상 정리 (videos:<종목> 키)
    keys().then((ks) => delMany(ks.filter((k) => typeof k === 'string' && k.startsWith('videos:')))).catch(() => {});
    // 저장 공간 자동 삭제 방지 요청 (지원 브라우저만)
    navigator.storage?.persist?.().catch(() => {});
  }, []);

  const persist = useCallback((d: AppData) => {
    let raw: string | undefined;
    try { raw = JSON.stringify(d); localStorage.setItem(JOURNAL_KEY, raw); } catch { /* IndexedDB remains the primary store */ }
    const snapshot = raw;
    writeQueue.current = writeQueue.current.catch(() => {}).then(() => set(KEY, d)).then(() => {
      try { if (snapshot && localStorage.getItem(JOURNAL_KEY) === snapshot) localStorage.removeItem(JOURNAL_KEY); } catch {}
    }).catch(() => {});
  }, []);

  const update = useCallback((fn: (d: AppData) => AppData) => {
    setData((prev) => {
      const next = fn(prev);
      persist(next);
      return next;
    });
  }, [persist]);

  const replaceAll = useCallback((d: AppData) => {
    const normalized = migrate(d);
    setData(normalized);
    persist(normalized);
  }, [persist]);

  return <Ctx.Provider value={{ data, loaded, update, replaceAll }}>{children}</Ctx.Provider>;
}

/** 예전 기구 체계('machine' 하나)로 저장된 설정을 개별 기구로 변환 */
export function migrate(input: AppData): AppData {
  let d = input;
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
