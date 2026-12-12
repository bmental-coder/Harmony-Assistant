'use strict';
// Run with node routing.test.js. Simulated ports, controls and synth.
const assert=require('node:assert/strict');
const Routing=require('./routing');
const controls={};
global.Option=class{constructor(name,value){this.textContent=name;this.value=String(value)}};
global.document={getElementById(id){
  return controls[id]??={
    options:[],value:({level:'80',monitor:'off',velocity:'dynamic'})[id]||'',
    add(o){if(!this.options.length)this.value=o.value;this.options.push(o)},
    get selectedIndex(){return this.options.findIndex(o=>o.value===this.value)},
    set selectedIndex(i){this.value=this.options[i].value},
    get selectedOptions(){return [this.options[this.selectedIndex]||{}]}
  };
}};
const stored={};
global.localStorage={getItem:k=>stored[k],setItem:(k,v)=>stored[k]=v};
const sent=[],heard=[],played=[];
const input={name:'Keyboard',id:'A'},output={name:'Piano',id:'B',send:b=>sent.push(b)};
const access={inputs:new Map([['A',input]]),outputs:new Map([['B',output]])};
Object.defineProperty(global,'navigator',{value:{requestMIDIAccess:async()=>access},configurable:true});
const change=(id,v)=>{controls[id].value=v;controls[id].onchange()};
async function run(){
  const audio=Routing({tone:n=>heard.push(n),silence(){}},(n,on)=>played.push([n,on]),()=>audio.silence());
  await audio.connect();
  const hit=(v)=>input.onmidimessage({data:[144,60,v]});
  hit(100);hit(0);
  assert.deepEqual(played,[[60,true],[60,false]]);
  assert.deepEqual(heard,[]);assert.deepEqual(sent,[]);
  change('outputPort','B');change('playback','external');change('channel','2');
  audio.play([60,64],2);audio.click(88);audio.silence();
  assert.deepEqual(heard,[[88]]);
  assert.deepEqual(sent.splice(0),[[145,60,69],[145,64,69],[129,60,0],[129,64,0]]);
  change('monitor','external');hit(100);hit(0);
  assert.deepEqual(sent.splice(0),[[145,60,80],[129,60,0]]);
  change('monitor','browser');hit(70);hit(0);
  assert.deepEqual(heard.at(-1),[60]);
  change('program','4');audio.play([61],1);
  access.outputs.clear();access.onstatechange();
  assert.deepEqual(sent,[[193,4],[145,61,69],[129,61,0]]);
  audio.play([60],1);assert.equal(heard.length,2);
  console.log('MIDI routing, silent monitoring, velocity, channel and disconnect tests passed');
}
run().catch(e=>{console.error(e);process.exitCode=1});
