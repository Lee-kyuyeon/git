import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ALL_EQUIPMENT } from '../../core/src/types.ts';
import { EQUIPMENT_ILLUSTRATIONS } from '../src/data/equipmentIllustrations.ts';

test('equipment illustrations refer to available local sprite cells', () => {
  for (const [id, [sheet, cell]] of Object.entries(EQUIPMENT_ILLUSTRATIONS)) {
    assert.ok(ALL_EQUIPMENT.includes(id as (typeof ALL_EQUIPMENT)[number]), `unknown equipment ${id}`);
    const cellCount = sheet === 11 ? 4 : sheet === 10 ? 8 : 12;
    assert.ok(Number.isInteger(cell) && cell >= 0 && cell < cellCount, `invalid cell for ${id}`);
    const file = readFileSync(new URL(`../public/equipment-illustrations/sheet-${sheet}.webp`, import.meta.url));
    assert.equal(file.toString('ascii', 0, 4), 'RIFF');
    assert.equal(file.toString('ascii', 8, 12), 'WEBP');
  }
  // No verified illustration exists for either of these equipment categories.
  assert.deepEqual(ALL_EQUIPMENT.filter((id) => !EQUIPMENT_ILLUSTRATIONS[id as keyof typeof EQUIPMENT_ILLUSTRATIONS]), ['twistMachine', 'totalHipMachine']);
});
