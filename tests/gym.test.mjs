import test from 'node:test';
import assert from 'node:assert/strict';
import { isGymBlock, freeBlocks } from '../lib/calendar.ts';
import { workspace, emptyWorkspace, mergeWorkspace } from '../lib/workspace.ts';

test('managed sport block is private, blocks availability and merges with concurrent edits', () => {
  const block = { id: 'mg-auto-' + crypto.randomUUID(), title: 'Gym', day: '2027-01-04', start: '16:00', end: '17:20', calendar: 'sport' };
  const manual = { ...block, id: crypto.randomUUID(), calendar: 'personal', start: '08:00', end: '09:00' };
  assert.ok(isGymBlock(block));
  assert.ok(isGymBlock({ ...block, title:'Benen & biceps' }));
  assert.ok(isGymBlock({ ...block, calendar:'morwin-gym' }));
  assert.equal(isGymBlock({ ...block, calendar:'personal' }), false);
  assert.equal(isGymBlock(manual), false);
  assert.equal(isGymBlock({ ...block, id: manual.id }), false);
  assert.deepEqual(freeBlocks([block], block.day, '16:00', '18:00', 10, 0), ['17:20 – 18:00']);
  const base = emptyWorkspace();
  const remote = workspace({ ...base, events: [block], calendars: base.calendars.map(c=>c.id==='sport'?{...c,color:'#112233',icon:'heart'}:c) });
  const result = mergeWorkspace(base, { ...base, events: [manual] }, remote);
  assert.deepEqual(result.conflicts, []);
  assert.equal(result.data.calendars.find(c=>c.id===block.calendar).color, '#112233');
  assert.deepEqual(result.data.events, [block, manual]);
});
