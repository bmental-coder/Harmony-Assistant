'use strict';
const $=id=>document.getElementById(id);
const say=message=>$('status').textContent=message;
const click=(id,fn)=>$(id).onclick=fn;
const option=(id,items)=>$(id).innerHTML=items.map(x=>'<option>'+x+'</option>').join('');
const roots=[...new Set([...Theory.keys,...Theory.minors.map(k=>k.slice(0,-1)),'Gb','C#','Cb','D#','G#','A#'])];
const durations=[1,2,3,4,6,8];
option('key',roots);
option('mode',Object.keys(Theory.modes));
option('beats',durations);
const storage='harmony.v2.1';
option('repeats',[1,2,3,4,5,6,7,8]);
const active=()=>song.sections[song.current];
const label=c=>$('notation').selectedIndex?Studio.number(song.key,c):c.rn;
let midiAccess=null,session=null;

const step=d=>({d,seven:false,beats:4,inv:-1});
let song={version:3,current:0,sections:[{name:'Verse',repeat:1,rows:[0,4,5,3].map(step)}],key:'C',mode:'Major',tempo:96};
let draft=step(0),index=-1,timer=null,playing=-1;
const past=[],future=[];
function parseSong(data){
  const s=JSON.parse(data);
  if(s&&s.version===2){
    s.sections=[{name:'Verse',repeat:1,rows:s.rows}];delete s.rows;s.version=3;s.current=0;
  }
  if(!s||s.version!==3||!roots.includes(s.key)||!Object.keys(Theory.modes).includes(s.mode)||
    !Number.isInteger(s.tempo)||s.tempo<30||s.tempo>260||!Array.isArray(s.sections)||!s.sections.length||s.sections.length>32||
    !Number.isInteger(s.current)||!s.sections[s.current]||
    !s.sections.every(part=>part&&typeof part.name==='string'&&part.name.length<=32&&
      Number.isInteger(part.repeat)&&part.repeat>=1&&part.repeat<=8&&Array.isArray(part.rows)&&part.rows.length<=512&&
    part.rows.every(r=>r&&Number.isInteger(r.d)&&r.d>=0&&r.d<=(s.mode==='Major'?9:6)&&
      typeof r.seven==='boolean'&&durations.includes(r.beats)&&Number.isInteger(r.inv)&&
      r.inv>=-1&&r.inv<(r.d===7?3:r.d>7||r.seven?4:3)))) throw Error('Invalid song');
  return s;
}
try{
  const saved=localStorage.getItem(storage)||localStorage.getItem("harmony.v2");
  if(saved)song=parseSong(saved);
}catch{say('Autosave unavailable. Use Save song to keep your work.')}
function chord(r){return Theory.chord(song.key,song.mode,r.d,r.seven)}
function arrange(source=active().rows){
  let prev;
  return source.map(r=>{
    const c=chord(r);
    prev=Theory.voice(c,r.inv,prev);
    return {...r,...c,v:prev};
  });
}
function stop(){
  session=null;$('position').textContent='';$('practice').textContent='Practice MIDI';
  clearTimeout(timer);timer=null;playing=-1;Sound.silence();
  $('play').textContent='▶ Play';
}
function persist(){
  try{localStorage.setItem(storage,JSON.stringify(song))}
  catch{say('Autosave unavailable. Use Save song to keep your work.')}
  render();
}
function edit(fn){
  stop();$("report").textContent="";past.push(JSON.stringify(song));if(past.length>100)past.shift();
  future.length=0;fn();persist();
}
function historyMove(from,to){
  if(!from.length)return;
  stop();$("report").textContent="";to.push(JSON.stringify(song));song=parseSong(from.pop());
  index=-1;draft=step(0);persist();
}
function wheel(){
  $('wheel').innerHTML='<strong>'+song.key+(song.mode.endsWith('minor')?'m':'')+'</strong>';
  const names=Theory.modes[song.mode].map((_,d)=>chord(step(d)).name);
  [Theory.keys,Theory.minors].forEach((ring,j)=>ring.forEach((k,i)=>{
    const b=document.createElement('button'),a=i*Math.PI/6,r=j?29:43;
    const key=j?k.slice(0,-1):k,mode=j?'Natural minor':'Major';
    b.textContent=k;b.title=key+' '+mode;
    b.style.left=50+r*Math.sin(a)+'%';b.style.top=50-r*Math.cos(a)+'%';
    b.className=[j?'minor':'',names.includes(k)?'inScale':'',song.key===key&&song.mode===mode?'selected':''].join(' ');
    b.onclick=()=>changeKey(key,mode);$('wheel').appendChild(b);
  }));
}
function changeKey(key,mode){
  if(mode!=='Major'&&song.sections.some(s=>s.rows.some(r=>r.d>=7))){
    say('Remove the borrowed or secondary chords before leaving major.');render();return;
  }
  edit(()=>{song.key=key;song.mode=mode;if(mode!=='Major'&&draft.d>=7)draft=step(0)});
}
function piano(){
  let white=0;
  for(let n=48;n<=83;n++){
    const black=[1,3,6,8,10].includes(n%12);
    const b=document.createElement('button');
    b.id='n'+n;b.className=black?'black':'';
    b.style.left=(white-(black ? 0.32 : 0))*100/21+'%';
    b.style.width=(black ? 0.64 : 1)*100/21+'%';
    b.title='C C# D D# E F F# G G# A A# B'.split(' ')[n%12]+(Math.floor(n/12)-1);
    b.setAttribute('aria-label',b.title);
    if(n%12===0)b.textContent=b.title;
    if(!black)white++;
    b.onclick=()=>Sound.tone([n],1);
    $('piano').appendChild(b);
  }
}
function display(c,v){
  $('name').textContent=c.name;
  $('notes').textContent=v.map(n=>c.notes.find(note=>Theory.pc(note)===n%12)).join(' · ');
  for(let n=48;n<=83;n++)$('n'+n).classList.toggle('lit',v.includes(n));
}
function preview(){
  const c=chord(draft),rows=arrange();
  const previous=index<0?rows.length-1:index-1;
  return Theory.voice(c,draft.inv,rows[previous]?.v);
}
function render(){
  renderSections();
  $('key').value=song.key;$('mode').value=song.mode;$('tempo').value=song.tempo;
  $('title').textContent=song.key+' '+song.mode;
  $('seven').textContent=draft.seven?'Sevenths':'Triads';
  $('seven').setAttribute('aria-pressed',String(draft.seven));
  $('beats').value=draft.beats;
  const c=chord(draft);
  option('inv',['Auto','Root','1st','2nd','3rd'].slice(0,c.steps.length+1));
  $('inv').selectedIndex=draft.inv+1;
  wheel();display(c,preview());
  $('palette').innerHTML='';$('colors').innerHTML='';
  for(let d=0;d<(song.mode==='Major'?10:7);d++){
    const item=chord({...draft,d}),b=document.createElement('button');
    b.innerHTML='<small>'+label(item)+'</small>'+item.name;
    b.title=item.notes.join(' · ');b.classList.toggle('selected',draft.d===d);
    b.onclick=()=>{stop();draft.d=d;draft.inv=-1;render();Sound.tone(preview(),1.3)};
    $(d<7?'palette':'colors').appendChild(b);
  }
  $('hint').textContent=c.hint||('Scale · '+Theory.scale(song.key,song.mode).join('  ')+'   /   Select a chord to hear it, then add or replace.');
  const seq=$('sequence');
  seq.textContent=active().rows.length?'':'Choose a chord above to start writing.';
  arrange().forEach((r,i)=>{
    const b=document.createElement('button');
    b.innerHTML='<small>'+label(r)+' · '+r.beats+'b</small>'+r.name;
    b.classList.toggle('selected',index===i);
    b.onclick=()=>{stop();index=i;draft={...active().rows[i]};render();Sound.tone(r.v,1.3)};
    seq.appendChild(b);
  });
  for(const id of ['remove','replace','left','right'])$(id).disabled=index<0;
  $('left').disabled=index<=0;$('right').disabled=index<0||index===active().rows.length-1;
  $('clear').disabled=!active().rows.length;
  $('export').disabled=!song.sections.some(s=>s.rows.length);
  $('practice').disabled=$('play').disabled=$('scope').selectedIndex?!active().rows.length:$('export').disabled;
  suggestions();
  $('undo').disabled=!past.length;$('redo').disabled=!future.length;
  $('add').disabled=active().rows.length>=512;
  $('insertAfter').hidden=index<0;$('insertAfter').disabled=active().rows.length>=512;
}
$('key').onchange=e=>changeKey(e.target.value,song.mode);
$('mode').onchange=e=>changeKey(song.key,e.target.value);
$('tempo').onchange=e=>edit(()=>song.tempo=Math.min(260,Math.max(30,Math.round(+e.target.value)||96)));
$('inv').onchange=e=>{stop();draft.inv=e.target.selectedIndex-1;render();Sound.tone(preview(),1.3)};
$('beats').onchange=e=>draft.beats=+e.target.value;
click('seven',()=>{stop();draft.seven=!draft.seven;draft.inv=-1;if(draft.d>=7)draft.d=0;render()});
click('hear',()=>Sound.tone(preview(),1.6));
click('add',()=>edit(()=>{active().rows.push({...draft});index=-1}));
click('insertAfter',()=>edit(()=>active().rows.splice(++index,0,{...draft})));
click('replace',()=>edit(()=>active().rows[index]={...draft}));
click('remove',()=>edit(()=>{active().rows.splice(index,1);index=-1}));
click('clear',()=>edit(()=>{active().rows=[];index=-1}));
for(const [id,delta] of [['left',-1],['right',1]]) click(id,()=>edit(()=>{
  const row=active().rows.splice(index,1)[0];index+=delta;active().rows.splice(index,0,row);
}));
click('undo',()=>historyMove(past,future));click('redo',()=>historyMove(future,past));
function renderSections(){
  const list=$('sections');list.textContent='';
  song.sections.forEach((part,i)=>{
    const b=document.createElement('button');
    b.textContent=(i+1)+' · '+part.name+' ×'+part.repeat;
    b.classList.toggle('selected',i===song.current);
    b.onclick=()=>{stop();song.current=i;resetSelection();persist()};
    list.appendChild(b);
  });
  $('sectionName').value=active().name;$('repeats').value=active().repeat;
  $('newSection').disabled=$('copy').disabled=song.sections.length>=32;
  $('deleteSection').disabled=song.sections.length===1;
  $('earlier').disabled=!song.current;$('later').disabled=song.current===song.sections.length-1;
}
function resetSelection(){index=-1;draft=step(0)}
function insert(copy){
  edit(()=>{
    const part=copy?JSON.parse(JSON.stringify(active())):{name:'Section '+(song.sections.length+1),repeat:1,rows:[]};
    if(copy)part.name=part.name.slice(0,27)+' copy';
    song.sections.splice(++song.current,0,part);resetSelection();
  });
}
click('newSection',()=>insert(false));click('copy',()=>insert(true));
click('deleteSection',()=>edit(()=>{
  song.sections.splice(song.current,1);song.current=Math.max(0,song.current-1);resetSelection();
}));
for(const [id,delta] of [['earlier',-1],['later',1]])click(id,()=>edit(()=>{
  const part=song.sections.splice(song.current,1)[0];
  song.current+=delta;song.sections.splice(song.current,0,part);
}));
$('sectionName').onchange=e=>edit(()=>active().name=e.target.value.trim()||'Untitled');
$('repeats').onchange=e=>edit(()=>active().repeat=+e.target.value);
$('notation').onchange=$('scope').onchange=()=>{stop();render()};
function suggestions(){
  const rows=active().rows;
  const anchor=index<0?rows.length-1:index;
  const prev=anchor>=0?chord(rows[anchor]):null;
  $('after').textContent=prev?'Try after '+prev.name+' · click to audition':'Try an opening chord';
  const box=$('suggestions');box.textContent='';
  for(const {d,why} of Studio.suggest(song.key,song.mode,prev,draft.seven)){
    const c=chord({...draft,d}),b=document.createElement('button');
    b.innerHTML=label(c)+' · '+c.name+'<span>'+why+'</span>';
    b.onclick=()=>{
      stop();draft.d=d;draft.inv=-1;render();
      Sound.tone(Theory.voice(c,-1,arrange()[anchor]?.v),1.4);
    };
    box.appendChild(b);
  }
}
function results(run){
  const score=Studio.evaluate(run.rows,song.tempo,run.start,run.hits);
  const report=$('report');
  report.textContent='Chord accuracy '+score.score+'% · '+score.missedWindow+' attacks outside the timing window';
  score.details.forEach((f,i)=>{
    const r=run.rows[i],line=document.createElement('div');
    const wrong=f.wrong.map(n=>'C C# D D# E F F# G G# A A# B'.split(' ')[n]);
    const missing=r.notes.filter(note=>f.missing.includes(Theory.pc(note)));
    line.textContent=(i+1)+' · '+song.sections[r.section].name+' · '+r.name+' · '+
      (f.offset===null?'No correct attack':f.offset===0?'On time':Math.abs(f.offset)+' ms '+(f.offset<0?'early':'late'))+
      (missing.length?' · Missing '+missing.join(' '):'')+(wrong.length?' · Extra '+wrong.join(' '):'');
    report.appendChild(line);
  });
}
function transport(practice){
  if(timer!==null){stop();render();return}
  if(practice&&!midiAccess?.inputs.size){say('Connect a MIDI input first, then choose Practice MIDI.');return}
  const scoped=$('scope').selectedIndex===1;
  const source=scoped?Studio.expand([active()]).map(r=>({...r,section:song.current})):Studio.expand(song.sections);
  const rows=arrange(source),beat=60000/song.tempo;
  const run={rows,start:performance.now()+(practice?4*beat:0),hits:[]};
  let cursor=practice?-4:0,beatIndex=0;
  if(practice){session=run;$('report').textContent='';$('practice').textContent='Stop practice'}
  $('play').textContent='■ Stop';
  function tick(){
    if(cursor===rows.length){
      if(practice||!$('loop').checked){stop();render();if(practice)results(run);return}
      cursor=0;
    }
    if(cursor<0){
      $('position').textContent='Count in '+(-cursor)+' · Start on '+rows[0].name;
      Sound.tone([88],.09);cursor++;
    }else{
      const r=rows[cursor];
      if(beatIndex===0){
        display(r,r.v);
        if(!practice)Sound.tone(r.v,r.beats*beat/1000);
        Array.from($('sections').children).forEach((b,i)=>b.classList.toggle('playing',i===r.section));
        Array.from($('sequence').children).forEach((b,i)=>b.classList.toggle('playing',r.section===song.current&&i===r.i));
      }
      $('position').textContent=song.sections[r.section].name+' ×'+(r.pass+1)+' · '+r.name+' · Beat '+(beatIndex+1)+'/'+r.beats+
        (rows[cursor+1]?' → '+rows[cursor+1].name:'');
      if(practice)Sound.tone([beatIndex?80:88],.075);
      if(++beatIndex===r.beats){beatIndex=0;cursor++}
    }
    target+=beat;
    timer=setTimeout(tick,Math.max(0,target-performance.now()));
  }
  let target=performance.now();tick();
}
click('play',()=>transport(false));
click('practice',()=>transport(true));
function download(data,ext,type){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([data],{type}));a.download='Harmony-'+song.key+'.'+ext;
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
click('save',()=>download(JSON.stringify(song,null,2),'json','application/json'));
click('export',()=>download(Sound.midi(arrange(Studio.expand(song.sections)),song.tempo),'mid','audio/midi'));
click('load',()=>$('file').click());
$('file').onchange=async e=>{
  try{
    const f=e.target.files[0];if(!f)return;
    if(f.size>200000)throw Error();
    const s=parseSong(await f.text());
    edit(()=>{song=s;draft=step(0);index=-1});say('Song opened.');
  }catch{say('Could not open this file. Choose a Harmony v2 JSON song.')}
  finally{e.target.value=''}
};
click('midi',async()=>{
  try{
    const access=midiAccess=await navigator.requestMIDIAccess();
    function connect(){
      for(const input of access.inputs.values())input.onmidimessage=({data})=>{
        const [status,n,v]=data,type=status&240;
        if(type!==144&&type!==128)return;
        const down=type===144&&v>0;
        $('n'+n)?.classList.toggle('held',down);
        if(down){
          if(session)session.hits.push({n,time:performance.now()});
          Sound.tone([n],1.2);
        }
      };
      say(access.inputs.size+' MIDI inputs connected. Orange keys show incoming notes.');
    }
    access.onstatechange=connect;connect();
  }catch{say('MIDI unavailable. Try Chrome or Edge on localhost or HTTPS and allow MIDI access.')}
});
document.addEventListener('keydown',e=>{
  if(/INPUT|SELECT|BUTTON/.test(e.target.tagName)||e.altKey)return;
  if(e.code==='Space'){e.preventDefault();$('play').click()}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();$(e.shiftKey?'redo':'undo').click()}
});
piano();render();
