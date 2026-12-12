'use strict';
const assert=require('node:assert/strict'),d=require('./drills'),t=require('./theory');
let count=0;
for(const k of t.keys)for(const hand of ['R','L','Both'])for(let i=0;i<8;i++){
  const events=d.generate(k,i,hand);
  assert.equal(events.length,[8,8,8,24,56,8,8,64][i]);
  for(const e of events){
    assert(d.match(e,new Set(e.pitches.map(p=>p.n))));
    for(const p of e.pitches){
      assert(Number.isInteger(p.line)&&p.n>=24&&p.n<=107);
      assert.equal(t.pc(p.name),p.n%12);
      count++;
    }
  }
}
const block=d.generate('C',1,'R');
assert.deepEqual(block.map(e=>e.label),['C','Dm','Em','F','G','Am','B°','C']);
assert(!d.match(block[0],new Set([48,64,67])));
assert(!d.match(block[0],new Set([60,64,67,70])));
assert.equal(d.generate('C',7,'R')[13].pitches[0].name,'Bb');
const result=d.grade(block,[{n:60,time:982},{n:64,time:1020},{n:67,time:1160},{n:48,time:1000}],1000,500);
assert.equal(result.onTime,2);assert.equal(result.extra,1);assert.equal(result.missed,21);
console.log(count,'pitches checked across 288 drills. Exact matching and timing passed.');
