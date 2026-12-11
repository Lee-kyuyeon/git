import { EXERCISES, isAvailable, type Equipment, type Profile } from '@core';
import { useState } from 'react';
import { EquipmentIcon } from './EquipmentIcon.tsx';
import { EQUIPMENT_GROUPS, EQUIPMENT_INFO, PRESETS } from '../labels.ts';

/** 기구 고르기: 프리셋 + 분류별 그림 카드. 고를 때마다 할 수 있는 종목 수를 바로 보여줌 */
export function EquipmentPicker({ value, onChange, profile }: {
  value: Equipment[]; onChange: (v: Equipment[]) => void; profile: Profile;
}) {
  const [query, setQuery] = useState('');
  const sameSet = (a: Equipment[], b: Equipment[]) => a.length === b.length && a.every((x) => b.includes(x));
  const preset = PRESETS.find((x) => sameSet(x.equipment, value))?.id;
  const count = EXERCISES.filter((e) => isAvailable(e, { ...profile, equipment: value })).length;
  const locked = (q: Equipment) => !!profile.equipmentStatus?.[q] && profile.equipmentStatus[q] !== 'confirmed';
  const toggle = (q: Equipment) => { if (!locked(q)) onChange(value.includes(q) ? value.filter((x) => x !== q) : [...value, q]); };

  return (
    <div className="stack">
      <div className="presets">
        {PRESETS.map((x) => (
          <button key={x.id} className={`chip ${preset === x.id ? 'on' : ''}`} aria-pressed={preset === x.id} onClick={() => onChange([...x.equipment])}>
            {x.emoji} {x.name}
          </button>
        ))}
      </div>
      <div className="card flat row between" style={{ padding: '10px 14px' }}>
        <span className="small">고른 기구 <b className="num">{value.length}</b>개</span>
        <span className="small">할 수 있는 운동 <b className="num" style={{ color: 'var(--accent)' }}>{count}</b>개</span>
      </div>
      <p className="tiny muted">세부 기구는 직접 선택해 주세요. 추정·확인 필요 기구는 위의 보유 상태에서 확정한 후 선택할 수 있어요. 자료 검증이 끝나지 않은 기구는 자동 루틴에 반영되지 않아요.</p>
      <p className="tiny muted">기구 이미지는 이해를 돕는 생성 이미지예요. 실제 기구의 모양과 조절 방식은 다를 수 있어요.</p>
      <input aria-label="기구 검색" placeholder="기구 이름 검색" value={query} onChange={(e) => setQuery(e.target.value)} />
      {EQUIPMENT_GROUPS.filter((g) => g.items.some((q) => EQUIPMENT_INFO[q].name.toLowerCase().includes(query.trim().toLowerCase()))).map((g, index) => (
        <details key={g.name} open={query ? true : index < 5 ? true : undefined}>
          <summary className="bold">{g.name} · {g.items.filter((q) => value.includes(q)).length}/{g.items.length}</summary>
          <div className="row between" style={{ margin: '4px 2px 8px' }}>
            <span className="section-label" style={{ margin: 0 }}>{g.name}</span>
            <button className="tiny muted bold" disabled={!g.items.some((q) => !locked(q))} onClick={() => {
              const eligible = g.items.filter((q) => !locked(q));
              const all = eligible.every((q) => value.includes(q));
              onChange(all ? value.filter((q) => !eligible.includes(q as never)) : [...new Set([...value, ...eligible])]);
            }}>{g.items.filter((q) => !locked(q)).every((q) => value.includes(q)) ? '모두 해제' : '모두 선택'}</button>
          </div>
          <div className="equip-grid">
            {g.items.filter((q) => EQUIPMENT_INFO[q].name.toLowerCase().includes(query.trim().toLowerCase())).map((q) => {
              const on = value.includes(q);
              return (
                <button key={q} className={`equip-card ${on ? 'on' : ''}`} aria-pressed={on} disabled={locked(q)} onClick={() => toggle(q)}>
                  {on && <span className="equip-check">✓</span>}
                  <EquipmentIcon id={q} size={96} />
                  <b className="small">{EQUIPMENT_INFO[q].name}</b>
                  <span className="tiny muted">{EQUIPMENT_INFO[q].desc}</span>
                </button>
              );
            })}
          </div>
        </details>
      ))}
      <p className="tiny muted">맨몸 운동은 항상 포함돼요. 나중에 '나' 탭에서 바꿀 수 있어요.</p>
    </div>
  );
}
