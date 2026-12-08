import { useState } from 'react';
import { EXERCISES, EXTRA_EQUIPMENT, type Equipment } from '@core';
import { EQUIPMENT_GROUPS, EQUIPMENT_INFO } from '../labels.ts';
import { Sheet } from './ui.tsx';

type Item = Exclude<Equipment, 'bodyweight'>;

/** Separate equipment directory: catalog relationships do not change training eligibility. */
export function EquipmentCatalog({ onExercise }: { onExercise: (id: string) => void }) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Item | null>(null);
  const extra = selected ? EXTRA_EQUIPMENT.find((item) => item.id === selected) : undefined;
  const ids: readonly string[] = extra ? extra.exerciseIds : EXERCISES.filter((e) => selected && e.equipment.includes(selected)).map((e) => e.id);
  const matches = ids.flatMap((id) => { const e = EXERCISES.find((x) => x.id === id); return e ? [e] : []; });
  const channel = extra?.group === '플레이트 로드 머신'
    ? { name: 'Precor Discovery 플레이트 로드 영상 모음', href: 'https://fast.wistia.com/embed/channel/5zh9mmna5r' }
    : extra?.group === '케이블·특수기구' && (selected === 'crossoverCable' || selected === 'lowCable')
      ? { name: 'Precor 케이블 스테이션 영상 모음', href: 'https://www.precor.com/en-US/movements/strength/cable-stations' }
      : { name: 'Precor 공식 근력기구 영상 모음', href: 'https://www.precor.com/en-US/movements/strength' };
  return <div className="stack">
    <p className="small muted">운동 기구별로 자료를 찾아보세요. 표시된 관련 운동의 기구와 시범은 사용 중인 모델과 다를 수 있어요.</p>
    <input aria-label="기구 도감 검색" placeholder="기구 이름 검색" value={query} onChange={(e) => setQuery(e.target.value)} />
    {EQUIPMENT_GROUPS.map((group) => ({ ...group, items: group.items.filter((id) => EQUIPMENT_INFO[id].name.toLowerCase().includes(query.trim().toLowerCase())) })).filter((g) => g.items.length > 0).map((g) => <div key={g.name} className="card" style={{ padding: '8px 14px' }}>
      <b className="small">{g.name}</b>
      {g.items.map((id) => <button key={id} className="list-row" onClick={() => setSelected(id)}><span className="grow" style={{ textAlign: 'left' }}>{EQUIPMENT_INFO[id].name}</span><span aria-hidden="true">›</span></button>)}
    </div>)}
    <Sheet open={selected !== null} onClose={() => setSelected(null)} title={selected ? EQUIPMENT_INFO[selected].name : undefined}>
      <div className="stack">
        <div><b>관련 운동</b>{matches.length ? <>{matches.map((e) => <button className="list-row" key={e.id} onClick={() => { setSelected(null); onExercise(e.id); }}><span className="grow" style={{ textAlign: 'left' }}>{e.nameKo}<span className="tiny muted" style={{ display: 'block' }}>{e.nameEn}</span></span><span>›</span></button>)}<p className="tiny muted">관련 동작 안내입니다. 해당 기구의 모델별 시범을 확인한 것은 아닙니다.</p></> : <p className="small muted">이 기구에 정확히 맞는 운동은 검증 대기 중이에요.</p>}</div>
        <div><b>기구 조절</b><p className="small muted">기구별 조절 방법은 검증 대기 중이에요. 기구에 적힌 모델명과 제조사의 사용 지침을 확인하세요.</p></div>
        <div><b>시범 영상</b><p className="small muted">이 기구에 정확히 맞고 재배포 권한이 확인된 영상은 아직 연결되지 않았어요.</p>
          {extra?.group !== '유산소' && <a href={channel.href} target="_blank" rel="noopener noreferrer">{channel.name} ↗</a>}
          {extra?.group !== '유산소' && <p className="tiny muted">공식 자료실로 이동합니다. 모델별 영상 연결이나 재배포 허가를 뜻하지 않아요.</p>}
        </div>
        <button className="btn block" onClick={() => setSelected(null)}>닫기</button>
      </div>
    </Sheet>
  </div>;
}
