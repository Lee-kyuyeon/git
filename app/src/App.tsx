import { lazy, Suspense, useEffect, useState } from 'react';
import { useStore } from './store.tsx';
const Onboarding = lazy(() => import('./screens/Onboarding.tsx').then((m) => ({ default: m.Onboarding })));
import { Home } from './screens/Home.tsx';
import { Workout } from './screens/Workout.tsx';
const Summary = lazy(() => import('./screens/Summary.tsx').then((m) => ({ default: m.Summary })));
const Routine = lazy(() => import('./screens/Routine.tsx').then((m) => ({ default: m.Routine })));
const Muscles = lazy(() => import('./screens/Muscles.tsx').then((m) => ({ default: m.Muscles })));
const History = lazy(() => import('./screens/History.tsx').then((m) => ({ default: m.History })));
const MediaMappings = lazy(() => import('./screens/MediaMappings.tsx').then((m) => ({ default: m.MediaMappings })));
const Wellness = lazy(() => import('./screens/Wellness.tsx').then((m) => ({ default: m.Wellness })));
const Food = lazy(() => import('./screens/Food.tsx').then((m) => ({ default: m.Food })));
const Coach = lazy(() => import('./screens/Coach.tsx').then((m) => ({ default: m.Coach })));
const Me = lazy(() => import('./screens/Me.tsx').then((m) => ({ default: m.Me })));
import { useNow } from './hooks.ts';

type Tab = 'home' | 'food' | 'muscles' | 'history' | 'me';

const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'home', label: '오늘' },
  { id: 'food', label: '식단' },
  { id: 'muscles', label: '운동 도감' },
  { id: 'history', label: '기록' },
  { id: 'me', label: '마이' },
];

function TabIcon({ id }: { id: Tab }) {
  const paths: Record<Tab, string> = {
    home: 'M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z',
    food: 'M5 3v6m3-6v6M5 6h3M6.5 9v12M16 3c-2 0-3 2-3 5s1 4 3 4v9M16 3v9',
    muscles: 'M3 9v6m3-8v10m12-10v10m3-8v6M6 12h12',
    history: 'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16M8 14h2m4 0h2m-8 4h2',
    me: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM5 21a7 7 0 0 1 14 0',
  };
  return <svg className="tab-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d={paths[id]} /></svg>;
}

export function App() {
  const { data, loaded } = useStore();
  const [tab, setTab] = useState<Tab>('home');
  const [historyFocus, setHistoryFocus] = useState(false);
  const [workoutOpen, setWorkoutOpen] = useState(false);
  const [summaryId, setSummaryId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [routineOpen, setRoutineOpen] = useState(false);
  const [coachOpen, setCoachOpen] = useState(false);
  const [foodOpen, setFoodOpen] = useState(false);
  const [mediaOpen, setMediaOpen] = useState(false);
  const [wellnessOpen, setWellnessOpen] = useState(false);
  const [wellnessStart, setWellnessStart] = useState<'diary' | 'cardio'>('diary');

  // 진행 중 운동이 있으면 앱을 다시 열었을 때 바로 이어서
  useEffect(() => { if (loaded && data.active) setWorkoutOpen(true); }, [loaded]);
  useEffect(() => { window.scrollTo(0, 0); }, [tab, workoutOpen, summaryId, editing, routineOpen, coachOpen, foodOpen, wellnessOpen, mediaOpen]);

  if (!loaded) return null;
  return <Suspense fallback={<div className="screen" aria-busy="true" />}>{render()}</Suspense>;

  function render() {
  if (!data.profile || !data.program || editing) {
    return <Onboarding editing={editing} onDone={() => { setEditing(false); setTab('home'); }} />;
  }
  if (summaryId) return <Summary id={summaryId} onClose={() => { setSummaryId(null); setTab('home'); }} />;
  if (workoutOpen && data.active) {
    return <Workout onMinimize={() => setWorkoutOpen(false)} onFinished={(id) => { setWorkoutOpen(false); setSummaryId(id); }} />;
  }

  return (
    <>
      {mediaOpen ? <MediaMappings onBack={() => setMediaOpen(false)} /> : wellnessOpen ? <Wellness initialPage={wellnessStart} onBack={() => setWellnessOpen(false)} /> : foodOpen ? <Food onBack={() => setFoodOpen(false)} /> : coachOpen ? <Coach onBack={() => setCoachOpen(false)} /> : routineOpen ? (
        <Routine onBack={() => setRoutineOpen(false)} openWorkout={() => { setRoutineOpen(false); setWorkoutOpen(true); }} editProfile={() => { setRoutineOpen(false); setEditing(true); }} />
      ) : (
        <>
          {tab === 'home' && <Home openWorkout={() => setWorkoutOpen(true)} openRoutine={() => setRoutineOpen(true)} openHistory={() => { setHistoryFocus(true); setTab('history'); }} openCoach={() => setCoachOpen(true)} openFood={() => setFoodOpen(true)} openWellness={() => { setWellnessStart('diary'); setWellnessOpen(true); }} openCardio={() => { setWellnessStart('cardio'); setWellnessOpen(true); }} />}
          {tab === 'food' && <Food onBack={() => setTab('home')} />}
          {tab === 'muscles' && <Muscles />}
          {tab === 'history' && <History focusWorkouts={historyFocus} />}
          {tab === 'me' && <Me editProfile={() => setEditing(true)} openRoutine={() => setRoutineOpen(true)} openMedia={() => setMediaOpen(true)} />}
        </>
      )}
      {data.active && <MiniBar startedAt={data.active.startedAt} name={data.active.dayName} onOpen={() => setWorkoutOpen(true)} />}
      <nav className="tabbar" aria-label="주요 메뉴">
        {TABS.map((t) => (
          <button key={t.id} className={(foodOpen ? t.id === 'food' : !routineOpen && !coachOpen && !wellnessOpen && !mediaOpen && tab === t.id) ? 'on' : ''} aria-current={(foodOpen ? t.id === 'food' : !routineOpen && !coachOpen && !wellnessOpen && !mediaOpen && tab === t.id) ? 'page' : undefined} onClick={() => { setRoutineOpen(false); setCoachOpen(false); setFoodOpen(false); setWellnessOpen(false); setMediaOpen(false); setHistoryFocus(false); setTab(t.id); }}>
            <TabIcon id={t.id} />{t.label}
          </button>
        ))}
      </nav>
    </>
  );
  }
}

function MiniBar({ startedAt, name, onOpen }: { startedAt: number; name: string; onOpen: () => void }) {
  const now = useNow(1000);
  const sec = Math.max(0, Math.floor((now - startedAt) / 1000));
  return (
    <button className="mini-bar" onClick={onOpen}>
      <span>🏋️</span>
      <span className="grow" style={{ textAlign: 'left' }}>{name} 진행 중</span>
      <span className="num">{Math.floor(sec / 60)}:{String(sec % 60).padStart(2, '0')}</span>
    </button>
  );
}
