'use strict';
function Routing(sound,onNote,halt){
  const el=id=>document.getElementById(id);
  const setting=id=>el(id).value;
  const notify=text=>el('audioStatus').textContent=text;
  const ids=['inputPort','outputPort','monitor','playback','clickRoute','channel','program','velocity','level'];
  const savedKey='harmony.audio.2.2';
  let prefs={},access,input,output,lastProgram;
  const active=new Map(),held=new Set();
  try{prefs=JSON.parse(localStorage.getItem(savedKey))||{}}catch{}
  for(const id of ['playback','clickRoute']){
    for(const [name,value] of [['Computer synth','browser'],['MIDI output','external'],['Off','off']])
      el(id).add(new Option(name,value));
  }
  for(let i=1;i<=16;i++)el('channel').add(new Option(i,i));
  for(const id of ids.slice(2)){
    const control=el(id);
    if(id==='level'||Array.from(control.options).some(o=>o.value===prefs[id]))
      control.value=prefs[id]??control.value;
  }
  function summary(){
    const describe=id=>el(id).selectedOptions[0].textContent;
    el('routeSummary').textContent='Monitor: '+describe('monitor')+' · Chords: '+describe('playback');
    el('levelText').textContent=setting('level')+'%';
  }
  function send(port,bytes){
    try{port.send(bytes);return true}
    catch{notify('MIDI output failed. Check the device and reconnect.');return false}
  }
  function release(n){
    const event=active.get(n);
    if(!event)return;
    clearTimeout(event.timer);
    active.delete(n);
    send(event.port,[128+event.channel,n,0]);
  }
  function silence(){
    sound.silence();
    for(const n of active.keys())release(n);
  }
  function route(id,notes,duration,velocity=86){
    const target=setting(id),level=Number(setting('level'))/100;
    if(!level||target==='off')return;
    if(target==='browser'){
      sound.tone(notes,duration||1.2,level*velocity/86);return;
    }
    if(!output){notify('Select a MIDI output or switch the route to Computer synth.');return}
    const channel=Number(setting('channel'))-1,program=setting('program');
    if(program!==''&&program!==lastProgram){
      if(!send(output,[192+channel,Number(program)]))return;
      lastProgram=program;
    }
    for(const n of notes){
      release(n);
      if(!send(output,[144+channel,n,Math.max(1,Math.round(velocity*level))]))continue;
      const event={channel,port:output,thru:id==="monitor"};
      active.set(n,event);
      if(duration)event.timer=setTimeout(()=>{if(active.get(n)===event)release(n)},duration*1000);
    }
  }
  function incoming({data,timeStamp}){
    const [status,n,v]=data,type=status&240;
    if(type!==144&&type!==128)return;
    const down=type===144&&v>0;
    onNote(n,down,timeStamp||performance.now());
    if(down){
      held.add(n);
      route('monitor',[n],0,setting('velocity')==='dynamic'?v:86);
    }else{
      held.delete(n);
      if(active.get(n)?.thru)release(n);
    }
  }
  function refresh(){
    function ports(id,collection){
      const select=el(id);
      select.options.length=0;
      select.add(new Option(id==='inputPort'?'No input':'No output',''));
      for(const port of collection?.values()||[]){
        if(port.state!=='disconnected')select.add(new Option(port.name||port.id,port.id));
      }
      const preferred=prefs[id]??(id==='inputPort'?select.options[1]?.value:'');
      select.value=preferred||'';
      if(select.selectedIndex<0)select.selectedIndex=0;
      return collection?.get(select.value);
    }
    const nextIn=ports('inputPort',access?.inputs),nextOut=ports('outputPort',access?.outputs);
    if(nextIn!==input||nextOut!==output){
      halt();
      if(input)input.onmidimessage=null;
      for(const n of held)onNote(n,false);
      held.clear();
      input=nextIn;output=nextOut;lastProgram=undefined;
      if(input)input.onmidimessage=incoming;
    }
    summary();
    if(access)notify((input?'Receiving '+input.name:'No MIDI input selected')+' · '+(output?'Output: '+output.name:'No external output selected'));
  }
  async function connect(){
    el('audio').open=true;
    try{
      access=access||await navigator.requestMIDIAccess();
      access.onstatechange=refresh;refresh();
    }catch{notify('MIDI unavailable. Allow MIDI access in Chrome or Edge on localhost or HTTPS.')}
  }
  for(const id of ids)el(id).onchange=()=>{
    prefs[id]=setting(id);
    if(id==='channel'||id==='program')lastProgram=undefined;
    if(id!=='level'||!Number(setting(id)))silence();
    refresh();
    try{localStorage.setItem(savedKey,JSON.stringify(prefs))}catch{notify('Settings apply for this session only.')}
  };
  el('level').oninput=summary;
  refresh();
  return {connect,connected:()=>!!input,silence,play:(notes,seconds)=>route('playback',notes,seconds),click:n=>route('clickRoute',[n],.08)};
}
if(typeof module!=='undefined')module.exports=Routing;
