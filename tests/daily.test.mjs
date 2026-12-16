import assert from 'node:assert/strict';
import test from 'node:test';
import { appointmentDefault, futureStart, amsterdamNow } from '../lib/daily.ts';
import { dueReminders, validPushEndpoint } from '../lib/reminders.ts';
import { workspace, emptyWorkspace, mergeWorkspace } from '../lib/workspace.ts';

test('new appointments start in the future, including the end of the day and year',()=>{
  assert.deepEqual(appointmentDefault('2026-12-16',new Date(2026,11,16,16,32)),{day:'2026-12-16',start:'16:45',end:'17:45'});
  assert.deepEqual(appointmentDefault('2026-12-31',new Date(2026,11,31,23,55)),{day:'2027-01-01',start:'09:00',end:'10:00'});
  assert.equal(appointmentDefault('2026-12-01',new Date(2026,11,16,10)).day,'2026-12-16');
  assert.equal(appointmentDefault('2027-01-02',new Date(2026,11,16,10)).start,'09:00');
});
test('free times exclude the past and round up without creating impossible midnight slots',()=>{
  const now=new Date(2026,11,16,22,10);
  assert.equal(futureStart('2026-12-15','15:00',now),null);
  assert.equal(futureStart('2026-12-16','15:00',now),'22:15');
  assert.equal(futureStart('2026-12-16','15:00',new Date(2026,11,16,23,58)),null);
});
test('reminders use Amsterdam winter/summer time and a bounded retry window',()=>{
  const event={id:'a',title:'Private',calendar:'school',day:'2026-12-17',start:'08:00',end:'09:00'};
  assert.equal(dueReminders([event],10,new Date('2026-12-17T06:50:00Z')).length,1);
  assert.equal(dueReminders([event],10,new Date('2026-12-17T06:49:00Z')).length,0);
  assert.equal(dueReminders([event],10,new Date('2026-12-17T06:53:00Z')).length,0);
  assert.equal(dueReminders([{...event,day:'2026-07-17'}],10,new Date('2026-07-17T05:50:00Z')).length,1);
  assert.equal(dueReminders([{...event,day:'2026-12-18',start:'00:05'}],10,new Date('2026-12-17T22:55:00Z')).length,1);
  assert.deepEqual(amsterdamNow(new Date('2026-12-16T23:01:00Z')),{day:'2026-12-17',time:'00:01'});
});
test('push endpoints cannot point at arbitrary hosts or local services',()=>{
  assert.equal(validPushEndpoint('https://web.push.apple.com/token'),true);
  assert.equal(validPushEndpoint('https://fcm.googleapis.com/fcm/send/token'),true);
  for(const endpoint of ['http://fcm.googleapis.com/a','https://127.0.0.1/a','https://fcm.googleapis.com.evil.test/a','https://web.push.apple.com:444/a','https://user@web.push.apple.com/a']) assert.equal(validPushEndpoint(endpoint),false);
});
test('task deadlines survive backup and independent device edits',()=>{
  const base={...emptyWorkspace(),tasks:[{id:'a',title:'Boek',done:false}]};
  const local=workspace({...base,tasks:[{...base.tasks[0],due:'2026-12-17'}]});
  const remote={...base,tasks:[{...base.tasks[0],title:'Boek meenemen'}]};
  const merged=mergeWorkspace(base,local,remote);
  assert.deepEqual(merged.conflicts,[]);assert.equal(merged.data.tasks[0].due,'2026-12-17');assert.equal(merged.data.tasks[0].title,'Boek meenemen');
});
