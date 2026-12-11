import { useState } from 'react';
import type { Equipment } from '@core';
import { EquipmentPicker } from './EquipmentPicker.tsx';
import { Sheet } from './ui.tsx';
import { EQUIPMENT_INFO } from '../labels.ts';
import { saveLocation, selectLocation, uid, useStore, type WorkoutLocation } from '../store.tsx';

const equipmentName = (item: Equipment) => item === 'bodyweight' ? '맨몸' : EQUIPMENT_INFO[item]?.name ?? item;
const visibleEquipment = (items: Equipment[]) => items.filter((item) => item !== 'bodyweight');

/** 장소별 기구만 저장하고 공통 루틴은 변경하지 않는다. */
export function Locations() {
  const { data, update } = useStore();
  const [editing, setEditing] = useState<WorkoutLocation | null>(null);
  const [original, setOriginal] = useState('');
  const [wasExisting, setWasExisting] = useState(false);
  const [draftConflict, setDraftConflict] = useState(false);
  const locations = data.locations ?? [];
  const current = locations.find((l) => l.id === data.activeLocationId);
  const locked = !!data.active;
  const startEdit = (location: WorkoutLocation) => {
    const draft = { ...location, equipment: [...location.equipment], equipmentStatus: location.equipmentStatus ? { ...location.equipmentStatus } : undefined };
    setDraftConflict(false);
    setWasExisting(locations.some((item) => item.id === location.id));
    setEditing(draft);
    setOriginal(JSON.stringify(draft));
  };
  const close = () => {
    if (editing && JSON.stringify(editing) !== original && !confirm('저장하지 않은 변경사항을 버릴까요?')) return;
    setEditing(null);
  };
  const setEquipment = (equipment: Equipment[]) => setEditing((draft) => {
    if (!draft) return draft;
    const equipmentStatus = draft.equipmentStatus ? { ...draft.equipmentStatus } : undefined;
    if (equipmentStatus) {
      // 기구를 직접 고른 경우에만 그 기구의 보유 상태를 변경한다.
      for (const id of new Set([...draft.equipment, ...equipment])) {
        if (draft.equipment.includes(id) === equipment.includes(id)) continue;
        if (equipmentStatus[id]) equipmentStatus[id] = equipment.includes(id) ? 'confirmed' : 'unknown';
      }
    }
    return { ...draft, equipment, equipmentStatus };
  });
  const commit = () => {
    if (!editing || !editing.name.trim()) return;
    if (wasExisting && JSON.stringify(locations.find((location) => location.id === editing.id)) !== original) { setDraftConflict(true); return; }
    update((d) => {
      if (d.active) return d;
      const next = saveLocation(d, { ...editing, name: editing.name.trim() });
      return selectLocation(next, editing.id);
    });
    setEditing(null);
  };
  return <section className="card location-card" aria-label="운동 장소">
    <div className="row between"><div><span className="location-kicker">MY PLACES</span><h2 className="location-title">운동 장소</h2></div><button className="location-add" disabled={locked} onClick={() => startEdit({ id: uid(), name: '', equipment: [] })}>＋ 장소 추가</button></div>
    <p className="location-help">{locked ? '진행 중인 운동을 마친 뒤 장소를 바꿀 수 있어요.' : '오늘 운동할 장소를 선택해 주세요.'}</p>
    <div className="location-options" role="group" aria-label="오늘 운동할 장소">
      {locations.map((location) => <button key={location.id} className={`location-option ${location.id === current?.id ? 'selected' : ''}`} aria-pressed={location.id === current?.id} disabled={locked} onClick={() => update((d) => selectLocation(d, location.id))}>
        <span className="location-option-name">{location.name}</span><span className="location-option-check">{location.id === current?.id ? '✓ 선택됨' : '선택'}</span>
      </button>)}
    </div>
    {current && <div className="location-inventory">
      <div className="row between"><div><span className="location-inventory-label">{current.name}에서 사용할 기구</span><div className="location-inventory-count">기구 {visibleEquipment(current.equipment).length}개 <span>· 맨몸 운동 포함</span></div></div><button className="location-edit" disabled={locked} onClick={() => startEdit(current)}>기구 수정</button></div>
      <div className="location-equipment-list" aria-label="저장된 기구 목록">{visibleEquipment(current.equipment).length ? visibleEquipment(current.equipment).map((item) => <span key={item}>{equipmentName(item)}</span>) : <span>맨몸 운동만</span>}</div>
    </div>}
    <p className="location-footnote">공통 루틴은 유지하고, 이 장소에 맞는 대체 운동을 제안해요.</p>
    <Sheet open={!!editing} onClose={close} title={locations.some((l) => l.id === editing?.id) ? '장소와 기구 수정' : '운동 장소 추가'}>
      {editing && data.profile && <div className="location-editor stack">
        <p className="small muted">아래 기구는 저장 전 선택이에요. 저장하면 이 장소에만 적용돼요.</p>{draftConflict && <p role="alert">다른 화면에서 이 장소를 수정했어요. 선택 내용을 확인한 뒤 창을 닫고 다시 열어 주세요.</p>}
        <label className="location-name-label">장소 이름<input aria-label="장소 이름" maxLength={40} value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} placeholder="예: 집, 동네 헬스장" /></label>
        <EquipmentPicker value={editing.equipment} profile={{ ...data.profile, equipment: editing.equipment, equipmentStatus: undefined }} onChange={setEquipment} locationDraft />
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
        <div className="location-editor-actions"><button className="btn" onClick={close}>취소</button><button className="btn primary grow" disabled={locked || !editing.name.trim()} onClick={commit}>기구 {visibleEquipment(editing.equipment).length}개 저장하고 선택</button></div>
      </div>}
    </Sheet>
  </section>;
}
