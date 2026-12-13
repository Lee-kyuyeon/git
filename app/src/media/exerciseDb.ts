/** ExerciseDB V1: only exercise ids and user-entered search terms are sent. */
export interface MediaItem { id: string; name: string; gifUrl: string; equipment: string[]; muscles: string[]; secondary: string[]; instructions: string[] }
export interface MediaSearchItem { id: string; name: string }
const BASE = 'https://oss.exercisedb.dev/api/v1';
const TTL = 5 * 60_000;
const cache = new Map<string, { until: number; value: unknown }>();
const pending = new Map<string, Promise<unknown>>();
let retryAfter = 0;
const serviceRetryAfter: Record<'search' | 'detail' | 'list', number> = { search: 0, detail: 0, list: 0 };
type Envelope = { data: unknown; meta?: unknown };
function retryTime(response: Response): number {
  const value = response.headers.get('Retry-After');
  if (!value) return Date.now() + 60_000;
  const seconds = Number(value);
  if (Number.isFinite(seconds) && seconds >= 0) return Date.now() + Math.max(1000, seconds * 1000);
  const date = Date.parse(value);
  return Number.isFinite(date) ? Math.max(Date.now() + 1000, date) : Date.now() + 60_000;
}
export const DEFAULT_MEDIA_MAP: Readonly<Record<string, string>> = {
  pec_deck: 'v3xmPAR',
  parallel_dip: 'X6C6i5Y',
  assisted_pull_up: 'kiJ4Z2K',
  bb_bench_press: 'EIeI8Vf',
  db_bench_press: 'SpYC0Kp',
  machine_chest_press: 'DOoWcnA',
  push_up: 'I4hDWkc',
  db_fly: 'yz9nUhF',
  pull_up: 'lBDjFxJ',
  inverted_row: 'bZGHsAZ',
  db_shrug: 'NJzBsGJ',
  leg_press: '10Z2DXU',
  machine_high_row: 'nZZZy9m',
  bb_curl: '25GPyDY',
  upright_row: 'UDlhcO8',
  preacher_curl: 'qOgPVf6',
  hammer_curl: '2NpxjC1',
  cable_adduction: 'hBGWILP',
  hip_abduction: 'CHpahtl',
  seated_calf_raise: 'bOOdeyc',
  db_overhead_ext: 'JhYSVwT',
  db_lateral_raise: 'DsgkuIt',
  db_lunge: 'RRWFUcw',
  reverse_curl: 'xNrS20v',
  bb_squat: 'qXTaZnJ',
  goblet_squat: 'yn8yg1r',
  leg_extension: 'my33uHU',
  leg_curl: '17lJ1kr',
  machine_shoulder_press: 'vqsbmL0',
  rdl: 'wQ2c4XD',
  db_rdl: 'rR0LJzx',
  bench_dip: 'RrLske5',
  hip_adduction: 'oHsrypV',
  bb_shrug: 'dG7tG5y',
  seated_cable_row: 'SJqRxOt',
  glute_bridge: 'u0cNiij',
  bb_row: 'eZyBC3j',
  db_curl: 'NbVPDMW',
  db_bent_row: 'BJ0Hz5L',
  ab_rollout: '7M66AVi',
  arnold_press: 'Xy4jlWA',
  db_calf_raise: 'dPmaUaU',
  reverse_crunch: 'nCU1Ekp',
  deadlift: 'ila4NZS',
  decline_push_up: 'i5cEhka',
  sumo_deadlift: 'KgI0tqW',
  lying_leg_raise: 'WhuFnR7',
  russian_twist: 'XVDdcoj',
  reverse_lunge: 'SSsBDwB',
  kb_swing: 'UHJlbu3',
  step_up: 'aXtJhlg',
  cable_pull_through: 'OM46QHm',
  db_shoulder_press: 'znQUdHY',
  cable_fly: 'xLYSdtg',
  rear_delt_fly: 'EAs3xL9',
  reverse_pec_deck: 'myfUsKf',
  chest_supported_row: '7vG5o25',
  front_raise: 'SxHteRW',
  db_split_squat: 'qx4fgX7',
  calf_raise: '6HmFgmx',
  machine_calf_raise: 'ykUOVze',
  close_grip_bench: 'J6Dx1Mu',
  skull_crusher: 'h8LFzo9',
  hack_squat: 'Qa55kX1',
  bb_good_morning: 'XlZ4lAC',
  incline_push_up: 'B1EVP9F',
  incline_bb_press: '3TZduzM',
  overhead_cable_ext: '2IxROQ1',
  close_grip_push_up: 'x6KpKpq',
  triceps_pushdown: '3ZflifB',
  straight_arm_pulldown: 'x69MAlq',
  incline_db_curl: 'ae9UoXQ',
  concentration_curl: 'gvsWLQw',
  band_lat_pulldown: '4LoWllp',
  db_pullover: '9XjtHvS',
  db_row: 'C0MA9bC',
  wrist_curl: 'D1xYJAU',
  rope_pushdown: 'dU605di',
  wood_chop: 'fhZQPlV',
  low_cable_fly: 'FVmZVhk',
  rope_hammer_curl: 'HPlPoQA',
  cable_kickback: 'Kpajagk',
  cable_rear_delt_fly: 'P5p0j8B',
  farmer_carry: 'qPEzJjA',
  db_kickback: 'UmpPAAe',
  cable_lateral_raise: 'wEulIzp',
  cable_crunch: 'WW95auq',
  lat_pulldown: 'RVwzP10',
  incline_db_press: 'ns0SIbU',
  seated_leg_curl: 'Zg3XY7P',
  band_curl: '3omWx6P',
  smith_squat: 'jFtipLl',
  smith_bench_press: 'trqKQv2',
  machine_seated_row: '7I6LNUG',
  machine_lateral_raise: 'dRTfGZT',
  machine_preacher_curl: 'b6hQYMb',
  machine_crunch: 'Wgaz7pm',
  assisted_dip: 'J60bN17',
  reverse_wrist_curl: '3tAXPQ6',
  cable_curl: 'G08RZcQ',
};
export function isMediaId(id: string): boolean { return /^[a-zA-Z0-9]{1,32}$/.test(id); }
function validGif(url: unknown): url is string {
  if (typeof url !== 'string') return false;
  try { const u = new URL(url); return u.protocol === 'https:' && u.hostname === 'static.exercisedb.dev' && u.port === '' && !u.username && !u.password && /^\/media\/[a-zA-Z0-9]+\.gif$/.test(u.pathname) && !u.search && !u.hash; } catch { return false; }
}
export class MediaError extends Error {
  readonly kind: 'rate' | 'service' | 'network' | 'invalid';
  readonly retryAt?: number;
  readonly status?: number;
  readonly blocked: boolean;
  constructor(kind: 'rate' | 'service' | 'network' | 'invalid', retryAt?: number, status?: number, blocked = false) {
    super(kind);
    this.kind = kind;
    this.retryAt = retryAt;
    this.status = status;
    this.blocked = blocked;
  }
}
async function request(path: string): Promise<Envelope> {
  const cached = cache.get(path);
  if (cached && cached.until > Date.now()) return cached.value as Envelope;
  if (cached) cache.delete(path);
  if (pending.has(path)) return pending.get(path)! as Promise<Envelope>;
  const scope = path.startsWith('/exercises/search') ? 'search' : path.startsWith('/exercises?') ? 'list' : 'detail';
  if (Date.now() < retryAfter) throw new MediaError('rate', Math.max(retryAfter, serviceRetryAfter[scope]), 429, true);
  if (Date.now() < serviceRetryAfter[scope]) throw new MediaError('service', serviceRetryAfter[scope], 503, true);
  const task = (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      let response: Response;
      try {
        response = await fetch(`${BASE}${path}`, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: controller.signal });
      } catch { throw new MediaError('network'); }
      if (response.status === 429) {
        retryAfter = Math.max(retryAfter, retryTime(response));
        throw new MediaError('rate', retryAfter, 429);
      }
      if (response.status === 503) {
        serviceRetryAfter[scope] = Math.max(serviceRetryAfter[scope], retryTime(response));
        throw new MediaError('service', serviceRetryAfter[scope], 503);
      }
      if (!response.ok) {
        const permanent = response.status >= 400 && response.status < 500 && response.status !== 408;
        throw new MediaError(permanent ? 'invalid' : 'network', undefined, response.status);
      }
      let json: unknown;
      try { json = await response.json(); }
      catch (error) {
        throw new MediaError(controller.signal.aborted || error instanceof TypeError ? 'network' : 'invalid');
      }
      if (!json || typeof json !== 'object' || (json as { success?: unknown }).success !== true) throw new MediaError('invalid');
      const value = json as Envelope;
      if (value.data == null) throw new MediaError('invalid');
      // Validate detail responses before caching them, including the requested ID.
      if (scope === 'detail') {
        const raw = value.data;
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new MediaError('invalid');
        const data = raw as Record<string, unknown>;
        if (data.exerciseId !== decodeURIComponent(path.slice('/exercises/'.length)) || typeof data.name !== 'string' || !validGif(data.gifUrl)) throw new MediaError('invalid');
      }
      const now = Date.now();
      for (const [key, entry] of cache) if (entry.until <= now) cache.delete(key);
      if (cache.size >= 50) cache.delete(cache.keys().next().value!);
      cache.set(path, { value, until: now + TTL });
      return value;
    } finally { clearTimeout(timer); }
  })();
  pending.set(path, task);
  try { return await task; } finally { pending.delete(path); }
}
function strings(x: unknown): string[] { return Array.isArray(x) ? x.filter((v): v is string => typeof v === 'string').slice(0, 20) : []; }
export async function getMedia(id: string): Promise<MediaItem> {
  if (!isMediaId(id)) throw new MediaError('invalid');
  const { data: raw } = await request(`/exercises/${encodeURIComponent(id)}`);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new MediaError('invalid');
  const data = raw as Record<string, unknown>;
  if (data.exerciseId !== id || typeof data.name !== 'string' || !validGif(data.gifUrl)) throw new MediaError('invalid');
  return { id, name: data.name, gifUrl: data.gifUrl, equipment: strings(data.equipments), muscles: strings(data.targetMuscles), secondary: strings(data.secondaryMuscles), instructions: strings(data.instructions) };
}
export async function searchMedia(query: string): Promise<MediaSearchItem[]> {
  const q = query.trim().slice(0, 100);
  if (q.length < 2) return [];
  const { data } = await request(`/exercises/search?search=${encodeURIComponent(q)}`);
  if (!Array.isArray(data)) throw new MediaError('invalid');
  return data.filter((x): x is { exerciseId: string; name: string } => !!x && typeof x.name === 'string' && typeof x.exerciseId === 'string' && isMediaId(x.exerciseId)).slice(0, 20).map((x) => ({ id: x.exerciseId, name: x.name }));
}
export function mediaIdFor(localId: string, overrides?: Record<string, string | null>): string | undefined {
  if (overrides && Object.hasOwn(overrides, localId)) return overrides[localId] ?? undefined;
  return DEFAULT_MEDIA_MAP[localId];
}

export interface MediaPage { items: MediaSearchItem[]; nextCursor?: string; total?: number }
/** On-demand cursor pagination; no complete dataset or GIF is stored. */
export async function listMedia(after?: string): Promise<MediaPage> {
  if (after && !isMediaId(after)) throw new MediaError('invalid');
  const { data, meta } = await request(`/exercises?limit=20${after ? `&after=${encodeURIComponent(after)}` : ''}`);
  if (!Array.isArray(data) || !meta || typeof meta !== 'object') throw new MediaError('invalid');
  const info = meta as Record<string, unknown>;
  if (typeof info.hasNextPage !== 'boolean') throw new MediaError('invalid');
  if (info.hasNextPage && (typeof info.nextCursor !== 'string' || !isMediaId(info.nextCursor) || info.nextCursor === after)) throw new MediaError('invalid');
  const items = data.filter((x): x is { exerciseId: string; name: string } => !!x && typeof x.name === 'string' && typeof x.exerciseId === 'string' && isMediaId(x.exerciseId)).map((x) => ({ id: x.exerciseId, name: x.name }));
  return { items, ...(info.hasNextPage ? { nextCursor: info.nextCursor as string } : {}), ...(typeof info.total === 'number' && Number.isFinite(info.total) ? { total: info.total } : {}) };
}
