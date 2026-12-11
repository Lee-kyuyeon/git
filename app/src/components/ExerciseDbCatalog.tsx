import { useEffect, useRef, useState } from 'react';
import { getMedia, listMedia, searchMedia, MediaError, type MediaItem, type MediaPage, type MediaSearchItem } from '../media/exerciseDb.ts';

/** The external catalogue is explored on demand and does not change local routines. */
export function ExerciseDbCatalog() {
  const [cursor, setCursor] = useState<string | undefined>();
  const [previous, setPrevious] = useState<Array<string | undefined>>([]);
  const [page, setPage] = useState<MediaPage>();
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<MediaSearchItem[] | null>(null);
  const [item, setItem] = useState<MediaItem>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [imageFailed, setImageFailed] = useState(false);
  const [reload, setReload] = useState(0);
  const token = useRef(0);
  const visibleItems = searchResults ?? page?.items ?? [];
  const selectedIndex = item ? visibleItems.findIndex((entry) => entry.id === item.id) : -1;
  const message = (e: unknown) => e instanceof MediaError && e.kind === 'service' ? 'ExerciseDB 서비스가 일시적으로 응답하지 않습니다. 잠시 후 다시 시도해 주세요.' : e instanceof MediaError && e.kind === 'rate' ? '호출 제한에 도달했습니다. 잠시 후 다시 시도해 주세요.' : '자료를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.';
  useEffect(() => {
    const current = ++token.current; setBusy(true); setError(''); setPage(undefined);
    listMedia(cursor).then((result) => { if (current === token.current) { setPage(result); setBusy(false); } }).catch((e) => { if (current === token.current) { setError(message(e)); setBusy(false); } });
    return () => { token.current++; };
  }, [cursor, reload]);
  const pick = async (id: string) => {
    const current = ++token.current; setBusy(true); setError(''); setImageFailed(false);
    try { const result = await getMedia(id); if (token.current === current) setItem(result); } catch (e) { if (token.current === current) setError(message(e)); } finally { if (token.current === current) setBusy(false); }
  };
  const search = async () => {
    const current = ++token.current; setBusy(true); setError('');
    try { const results = await searchMedia(query); if (token.current === current) setSearchResults(results); } catch (e) { if (token.current === current) setError(message(e)); } finally { if (token.current === current) setBusy(false); }
  };
  const changePage = (next?: string, back = false) => {
    setItem(undefined); setSearchResults(null);
    if (back) { setCursor(previous[previous.length - 1]); setPrevious(previous.slice(0, -1)); }
    else { setPrevious([...previous, cursor]); setCursor(next); }
  };
  return <div className="stack">
    <div className="card"><b>ExerciseDB 시범 도감</b><p className="small muted">전체 목록을 한 페이지씩 둘러볼 수 있어요. 영상은 선택한 운동만 불러오며, 운동 프로그램이나 기록은 전송하지 않습니다. 제공자에게 접속 정보와 요청한 운동 ID가 전달될 수 있어요.</p><p className="tiny muted">원본 설명은 영어이며 정확성을 별도로 검증하지 않았어요. 제공처에 없는 영상은 재생되지 않을 수 있습니다. 운동 중 통증이 있으면 멈추세요.</p><p className="tiny">Exercise data &amp; animations provided by <a href="https://oss.exercisedb.dev/" target="_blank" rel="noopener noreferrer">ExerciseDB / AscendAPI</a></p></div>
    {item ? <div className="card stack"><div className="row between"><b>{item.name}</b><button className="btn sm" onClick={() => { token.current++; setBusy(false); setError(''); setItem(undefined); }}>목록</button></div>
      {!imageFailed ? <img className="exercise-demo" src={item.gifUrl} alt={`${item.name} 운동 시범 GIF`} loading="lazy" referrerPolicy="no-referrer" onError={() => setImageFailed(true)} /> : <p className="small">시범을 불러오지 못했습니다. 나중에 다시 확인해 주세요.</p>}
      <p className="small">기구: {item.equipment.join(', ') || '정보 없음'}<br />주동근: {item.muscles.join(', ') || '정보 없음'}<br />보조근: {item.secondary.join(', ') || '정보 없음'}</p>
      <details className="small"><summary>원본 동작 설명 (영문)</summary>{item.instructions.map((step, i) => <p key={i}>{step}</p>)}</details>
      <p className="tiny muted">기존 루틴과 연결하려면 ‘나 → 운동 시범 연결’에서 기구와 동작을 확인해 주세요.</p>
      {busy && <p className="small muted" role="status">다른 시범을 불러오는 중…</p>}
      {error && <p className="small" role="alert">{error}</p>}
      {selectedIndex >= 0 && <div className="row"><button className="btn sm grow" disabled={busy || selectedIndex === 0} onClick={() => pick(visibleItems[selectedIndex - 1]!.id)}>이전 시범</button><span className="tiny muted num">{selectedIndex + 1} / {visibleItems.length}</span><button className="btn sm grow" disabled={busy || selectedIndex === visibleItems.length - 1} onClick={() => pick(visibleItems[selectedIndex + 1]!.id)}>다음 시범</button></div>}
      {selectedIndex === visibleItems.length - 1 && page?.nextCursor && !searchResults && <p className="tiny muted">다음 페이지는 목록으로 돌아가 이동할 수 있어요.</p>}
    </div> : <>
      <div className="row"><input aria-label="영문 운동명 검색" value={query} maxLength={100} placeholder="영문 운동명 검색" onChange={(e) => setQuery(e.target.value)} /><button className="btn sm" disabled={busy || query.trim().length < 2} onClick={search}>검색</button></div>
      {searchResults && <><p className="tiny muted">제공처의 유사 검색 결과로, 입력한 운동과 다른 항목이 포함되거나 일부 결과가 빠질 수 있어요. 시범과 기구를 직접 확인해 주세요.</p><button className="btn sm" onClick={() => { token.current++; setBusy(false); setSearchResults(null); setError(''); }}>전체 목록으로</button></>}
      {busy && <p className="small muted" role="status">불러오는 중…</p>}
      {error && <div className="card small" role="alert">{error}<button className="btn sm" onClick={() => { setSearchResults(null); setReload((x) => x + 1); }}>목록 다시 시도</button></div>}
      {!busy && !error && <div className="card" style={{ padding: '4px 14px' }}><div className="small muted" style={{ padding: '8px 0' }}>{searchResults ? `검색 결과 ${searchResults.length}개 (최대 20개)` : `${page?.total ?? '—'}개 운동 · ${previous.length + 1}페이지`}</div>{visibleItems.map((x) => <button className="list-row" key={x.id} onClick={() => pick(x.id)}><span className="grow">{x.name}</span><span className="small muted">시범 보기 ›</span></button>)}{searchResults?.length === 0 && <p className="small muted">검색 결과가 없어요.</p>}</div>}
      {!searchResults && !busy && page && <div className="row"><button className="btn grow" disabled={!previous.length} onClick={() => changePage(undefined,true)}>이전</button><button className="btn grow" disabled={!page.nextCursor} onClick={() => changePage(page.nextCursor)}>다음</button></div>}
    </>}
  </div>;
}
