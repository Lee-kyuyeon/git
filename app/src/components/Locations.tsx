import { useState } from 'react';
import { EquipmentPicker } from './EquipmentPicker.tsx';
import { saveLocation, selectLocation, uid, useStore, type WorkoutLocation } from '../store.tsx';

/** 장소별 기구만 저장하고 공통 루틴은 변경하지 않는다. */
export function Locations() {
  const { data, update } = useStore();
  const [editing, setEditing] = useState<WorkoutLocation | null>(null);
  const locations = data.locations ?? [];
  const current = locations.find((l) => l.id === data.activeLocationId);
  const locked = !!data.active;
  const commit = () => {
    if (!editing || !editing.name.trim()) return;
    update((d) => {
      if (d.active) return d;
      const next = saveLocation(d, { ...editing, name: editing.name.trim() });
      return selectLocation(next, editing.id);
    });
    setEditing(null);
  };
  return <div className="card stack" style={{ gap: 10 }}>
    <div className="row between"><b>📍 운동 장소</b><button className="btn sm" disabled={locked} onClick={() => setEditing({ id: uid(), name: '', equipment: [] })}>＋ 장소 추가</button></div>
    <label className="small">오늘 운동할 장소
      <select aria-label="운동 장소 선택" disabled={locked} value={current?.id ?? ''} onChange={(e) => update((d) => selectLocation(d, e.target.value))}>
        {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
      </select>
    </label>
    <p className="tiny muted">{locked ? '진행 중인 운동을 마친 뒤 장소를 바꿀 수 있어요.' : '공통 루틴은 유지하고 장소의 기구에 맞는 대체 운동을 제안해요.'}</p>
    {current && <div className="row"><span className="small grow">선택한 기구 {current.equipment.length}개 · 맨몸 운동 포함</span><button className="btn sm" disabled={locked} onClick={() => setEditing({ ...current, equipment: [...current.equipment] })}>장소·기구 수정</button></div>}
    {editing && data.profile && <div className="stack">
      <label className="small">장소 이름<input aria-label="장소 이름" maxLength={40} value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} placeholder="예: 집, 동네 헬스장" /></label>
      <EquipmentPicker value={editing.equipment} profile={{ ...data.profile, equipment: editing.equipment, equipmentStatus: undefined }} onChange={(equipment) => setEditing({ ...editing, equipment, equipmentStatus: undefined })} />
      <div className="row"><button className="btn primary grow" disabled={locked || !editing.name.trim()} onClick={commit}>저장하고 선택</button><button className="btn" onClick={() => setEditing(null)}>취소</button></div>
      {locations.length > 1 && locations.some((l) => l.id === editing.id) && <button className="btn ghost" disabled={locked} onClick={() => {
        if (!confirm(`'${editing.name}' 장소를 삭제할까요? 기존 운동 기록은 유지돼요.`)) return;
        update((d) => {
          if (d.active) return d;
          const remaining = (d.locations ?? []).filter((l) => l.id !== editing.id);
          if (!remaining.length) return d;
          const next = { ...d, locations: remaining };
          return d.activeLocationId === editing.id ? selectLocation(next, remaining[0]!.id) : next;
        });
        setEditing(null);
      }}>이 장소 삭제</button>}
    </div>}
  </div>;
}
