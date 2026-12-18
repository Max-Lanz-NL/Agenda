import test from 'node:test';
import assert from 'node:assert/strict';
import {schoolStatus} from '../lib/school-status.ts';

test('school status during lessons, break, before and after the school day',()=>{
  const day='2027-01-05';
  const one={calendar:'school',day,start:'08:30',end:'09:20',title:'1 Engels'};
  const two={...one,title:'2 Economie',start:'10:00',end:'10:50'};
  const events=[two,one,{...one,calendar:'sport',title:'Gym',start:'11:00',end:'12:00'}];
  const at=time=>schoolStatus(events,day,new Date(day+'T'+time));
  assert.equal(at('08:00').item,one);
  assert.equal(at('08:30').label,'Nu');
  assert.equal(at('08:45').next,two);
  assert.equal(at('09:20').label,'Volgende les');
  assert.equal(at('09:20').item,two);
  assert.equal(at('10:50').label,'Klaar voor vandaag');
  assert.equal(at('11:12').item,undefined);
  assert.equal(schoolStatus(events,day,new Date('2027-01-06T08:45')).label,'Schooldag afgelopen');
  assert.equal(schoolStatus(events,day,new Date('2027-01-04T08:45')).item,one);
});
