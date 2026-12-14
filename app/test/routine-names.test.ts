import test from 'node:test';
import assert from 'node:assert/strict';
import { displayRoutineName } from '../src/routineNames.ts';

test('이전 자동 루틴은 읽기 쉬운 이름으로 표시하고 사용자 지정 이름은 보존한다', () => {
  assert.equal(displayRoutineName('전신 A'), '전신 근력 1');
  assert.equal(displayRoutineName('상체 B'), '상체 근력 2');
  assert.equal(displayRoutineName('전신 A', true), '전신 A');
  assert.equal(displayRoutineName('나만의 운동'), '나만의 운동');
});
