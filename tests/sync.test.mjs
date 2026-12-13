import assert from 'node:assert/strict';
import test from 'node:test';
import { chooseWorkspace, syncFingerprint } from '../lib/sync-state.ts';
import { isWorkspace } from '../lib/workspace.ts';

test('pending offline edits survive reopening when remote is unchanged', () => {
  assert.deepEqual(chooseWorkspace({ value: 'local', baseline: 'base', pending: true }, 'base', 'empty'), { value: 'local', conflict: false });
});
test('concurrent remote changes are reported without discarding local edits', () => {
  assert.deepEqual(chooseWorkspace({ value: 'local', baseline: 'base', pending: true }, 'remote', 'empty'), { value: 'local', conflict: true });
});
test('clean cache follows remote edits and first login keeps local fallback', () => {
  assert.deepEqual(chooseWorkspace({ value: 'old', baseline: 'old', pending: false }, 'new', 'empty'), { value: 'new', conflict: false });
  assert.deepEqual(chooseWorkspace(null, null, 'empty'), { value: 'empty', conflict: false });
});
test('malformed imported backup is rejected', () => {
  assert.equal(isWorkspace({ events: [{}], tasks: [], calendars: [], preferences: {} }), false);
});

test('database JSON key order does not cause writes or conflicts', () => {
  const local = { events: [], preferences: { dark: false, group: true } };
  const remote = { preferences: { group: true, dark: false }, events: [] };
  assert.equal(syncFingerprint(local), syncFingerprint(remote));
  assert.equal(chooseWorkspace({ value: local, baseline: local, pending: true }, remote, local).conflict, false);
});
