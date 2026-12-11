import { useEffect, useRef, useState } from 'react';
import { EXERCISES, type Exercise } from '@core';
import { useStore } from '../store.tsx';
import { getMedia, mediaIdFor, searchMedia, MediaError, type MediaItem, type MediaSearchItem } from '../media/exerciseDb.ts';
import { matchEvidence } from '../media/matchEvidence.ts';
import { reviewStatus, REVIEW_LABELS } from '../media/reviewStatus.ts';
import { reviewFinding } from '../media/reviewFindings.ts';
import { MOTIONS } from '../data/motion.ts';
import { DEMOS } from '../data/demos.ts';

export function MediaMappings({ onBack }: { onBack: () => void }) {
  const { data, update } = useStore();
  const [selected, setSelected] = useState<Exercise>();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'missing'>('missing');
  const [results, setResults] = useState<MediaSearchItem[]>([]);
  const [candidate, setCandidate] = useState<MediaItem>();
  const [state, setState] = useState<'idle' | 'busy' | 'error'>('idle');
  const [notice, setNotice] = useState('');
  const [broken, setBroken] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const generation = useRef(0);
  useEffect(() => { setResults([]); setCandidate(undefined); setNotice(''); setState('idle'); setBroken(false); setImageLoaded(false); }, [selected?.id]);
  const mapped = EXERCISES.filter((e) => mediaIdFor(e.id, data.mediaMappings)).length;
  const fallback = EXERCISES.filter((e) => !mediaIdFor(e.id, data.mediaMappings) && (MOTIONS[e.id] || DEMOS[e.id])).length;
  const open = (ex: Exercise) => { generation.current++; setSelected(ex); setQuery(ex.nameEn); };
  const search = async () => {
    setState('busy'); setResults([]); setCandidate(undefined); setImageLoaded(false); setNotice('');
    const token = generation.current;
    try { const found = await searchMedia(query); if (token !== generation.current) return; setResults(found); setState('idle'); if (!found.length) setNotice('검색 결과가 없습니다. 다른 영문 동의어로 검색해 주세요.'); }
    catch (error) { if (token !== generation.current) return; setState('error'); setNotice(errorText(error)); }
  };
  const errorText = (error: unknown) => error instanceof MediaError && error.kind === 'service' ? 'ExerciseDB 서비스가 일시적으로 응답하지 않습니다. 잠시 후 다시 시도하세요.' : error instanceof MediaError && error.kind === 'rate' ? 'ExerciseDB 호출 제한에 도달했습니다. 잠시 후 다시 시도하세요.' : '인터넷 연결이나 시범 자료를 확인하고 다시 시도하세요.';
  const pick = async (id: string) => {
    setState('busy'); setCandidate(undefined); setImageLoaded(false); setNotice(''); setBroken(false);
    const token = generation.current;
    try { const item = await getMedia(id); if (token !== generation.current) return; setCandidate(item); setState('idle'); }
    catch (error) { if (token !== generation.current) return; setState('error'); setNotice(errorText(error)); }
  };
  return <div className="screen"><div className="stack">
    <div className="row"><button className="icon-btn" aria-label="뒤로" onClick={() => { generation.current++; selected ? setSelected(undefined) : onBack(); }}>‹</button><div className="title">운동 시범 연결</div></div>
    <p className="small muted">운동 ID 또는 입력한 검색어가 ExerciseDB에 전달됩니다. 프로필과 운동 기록은 전송하지 않습니다. 출처: <a href="https://oss.exercisedb.dev/" target="_blank" rel="noopener noreferrer">ExerciseDB / AscendAPI</a></p>
    {!selected ? <><div className="card"><b>ExerciseDB GIF 연결 {mapped} / {EXERCISES.length}</b><p className="small muted">GIF가 없는 운동 중 {fallback}종은 별도의 3D 또는 영상 시범이 있어요. 자동 연결은 확인된 운동만 제공합니다. 이름이 비슷해도 기구·자세·주동근을 확인해 주세요.</p><div className="row" style={{ marginTop: 10 }}><button className={`chip ${filter === 'missing' ? 'on' : ''}`} onClick={() => setFilter('missing')}>GIF 미연결</button><button className={`chip ${filter === 'all' ? 'on' : ''}`} onClick={() => setFilter('all')}>전체</button></div></div>
      <div className="stack">{EXERCISES.filter((e) => filter === 'all' || !mediaIdFor(e.id, data.mediaMappings)).map((e) => <button className="option" key={e.id} onClick={() => open(e)}><span className="grow"><b>{e.nameKo}</b><span className="small muted"> · {e.nameEn}</span></span><span className="tiny">{mediaIdFor(e.id, data.mediaMappings) ? 'GIF 연결됨' : MOTIONS[e.id] ? '3D 참고 시범' : DEMOS[e.id] ? '실사 영상 시범' : data.mediaMappings && Object.hasOwn(data.mediaMappings, e.id) ? '사용자 연결 해제' : REVIEW_LABELS[reviewStatus(e.id)]} ›</span></button>)}</div></> : <>
      <div className="card stack"><div><b>{selected.nameKo}</b>{!mediaIdFor(selected.id, data.mediaMappings) && <p className="small muted">검토 상태: {REVIEW_LABELS[reviewStatus(selected.id)]}</p>}<p className="small muted">{selected.nameEn} · {selected.equipment.join(', ')} · {selected.primary.join(', ')}</p></div>
      {(() => { const finding = reviewFinding(selected.id, mediaIdFor(selected.id, data.mediaMappings)); return finding ? <div className="small"><b>시범 검토 기록</b><p>{finding.observation}</p><p className="muted">{finding.guideSource ? <>공식 자료 일부 대조: <a href={finding.guideSource.url} target="_blank" rel="noopener noreferrer">{finding.guideSource.name}</a> · {finding.guideSource.scope}</> : '운동 설명의 공식 자료 대조: 확인 대기'} · <a href={`https://oss.exercisedb.dev/api/v1/exercises/${finding.candidateId}`} target="_blank" rel="noopener noreferrer">ExerciseDB 원본 정보</a></p></div> : null; })()}
      <label>영문 운동명 또는 동의어<input value={query} maxLength={100} onChange={(e) => setQuery(e.target.value)} /></label><button className="btn primary block" disabled={state === 'busy' || query.trim().length < 2} onClick={search}>ExerciseDB 검색</button>
      <button className="btn sm" onClick={() => { update((d) => ({ ...d, mediaMappings: { ...d.mediaMappings, [selected.id]: null } })); setNotice('연결을 해제했습니다. 기존 시범을 사용합니다.'); }}>이 운동 연결 해제</button>
      <button className="btn sm ghost" onClick={() => { update((d) => { const map = { ...d.mediaMappings }; delete map[selected.id]; return { ...d, mediaMappings: map }; }); setNotice('기본 연결로 되돌렸습니다.'); }}>기본 연결로 되돌리기</button>
      {notice && <p className="small" role="status">{notice}</p>}</div>
      {results.map((r) => <button key={r.id} className="option" disabled={state === 'busy'} onClick={() => pick(r.id)}><span className="grow">{r.name}</span><span className="small muted">검토 ›</span></button>)}
      {candidate && <div className="card stack"><b>{candidate.name}</b><img key={candidate.id} className="exercise-demo" src={candidate.gifUrl} alt={`${candidate.name} 시범`} loading="lazy" referrerPolicy="no-referrer" onLoad={() => setImageLoaded(true)} onError={() => { setImageLoaded(false); setBroken(true); }} />{broken ? <p className="small">이미지를 불러오지 못했습니다. 확인 후 다시 시도하세요.</p> : !imageLoaded && <p className="small muted" role="status">시범을 불러오는 중이에요.</p>}
        <p className="small">기구: {candidate.equipment.join(', ') || '정보 없음'}<br />주동근: {candidate.muscles.join(', ') || '정보 없음'}<br />보조근: {candidate.secondary.join(', ') || '정보 없음'}</p>
        <details className="small"><summary>원본 동작 설명 (영문)</summary>{candidate.instructions.map((step, i) => <p key={i}>{step}</p>)}</details>
        <p className="small">비교 참고: 이름 {matchEvidence(selected, candidate).name ? '유사' : '차이 있음'} · 기구 {({ match: '일치', different: '차이 있음', unknown: '확인 필요' })[matchEvidence(selected, candidate).equipment]} · 주동근 {({ match: '일치', different: '차이 있음', unknown: '확인 필요' })[matchEvidence(selected, candidate).muscles]}</p>
        <p className="small muted">그림, 기구, 움직임과 자극 부위를 직접 비교한 뒤 연결해 주세요. AI가 일치 여부를 보장하지 않습니다.</p>
        <button className="btn primary block" disabled={state === 'busy' || broken || !imageLoaded} onClick={() => { update((d) => ({ ...d, mediaMappings: { ...d.mediaMappings, [selected.id]: candidate.id } })); setCandidate(undefined); setNotice('확인한 시범을 연결했어요.'); }}>확인 후 연결</button>
      </div>}
    </>}
  </div></div>;
}
