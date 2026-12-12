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
const storage='harmony.v2';
const step=d=>({d,seven:false,beats:4,inv:-1});
let song={version:2,key:'C',mode:'Major',tempo:96,rows:[0,4,5,3].map(step)};
let draft=step(0),index=-1,timer=null,playing=-1;
const past=[],future=[];
function parseSong(data){
  const s=JSON.parse(data);
  if(!s||s.version!==2||!roots.includes(s.key)||!Object.keys(Theory.modes).includes(s.mode)||
    !Number.isInteger(s.tempo)||s.tempo<30||s.tempo>260||!Array.isArray(s.rows)||s.rows.length>512||
    !s.rows.every(r=>r&&Number.isInteger(r.d)&&r.d>=0&&r.d<=(s.mode==='Major'?9:6)&&
      typeof r.seven==='boolean'&&durations.includes(r.beats)&&Number.isInteger(r.inv)&&
      r.inv>=-1&&r.inv<(r.d===7?3:r.d>7||r.seven?4:3))) throw Error('Invalid song');
  return s;
}
try{
  const saved=localStorage.getItem(storage);
  if(saved)song=parseSong(saved);
}catch{say('Autosave unavailable. Use Save song to keep your work.')}
function chord(r){return Theory.chord(song.key,song.mode,r.d,r.seven)}
function arrange(){
  let prev;
  return song.rows.map(r=>{
    const c=chord(r);
    prev=Theory.voice(c,r.inv,prev);
    return {...r,...c,v:prev};
  });
}
function stop(){
  clearTimeout(timer);timer=null;playing=-1;Sound.silence();
  $('play').textContent='▶ Play';
}
function persist(){
  try{localStorage.setItem(storage,JSON.stringify(song))}
  catch{say('Autosave unavailable. Use Save song to keep your work.')}
  render();
}
function edit(fn){
  stop();past.push(JSON.stringify(song));if(past.length>100)past.shift();
  future.length=0;fn();persist();
}
function historyMove(from,to){
  if(!from.length)return;
  stop();to.push(JSON.stringify(song));song=parseSong(from.pop());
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
  if(mode!=='Major'&&song.rows.some(r=>r.d>=7)){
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
    b.innerHTML='<small>'+item.rn+'</small>'+item.name;
    b.title=item.notes.join(' · ');b.classList.toggle('selected',draft.d===d);
    b.onclick=()=>{stop();draft.d=d;draft.inv=-1;render();Sound.tone(preview(),1.3)};
    $(d<7?'palette':'colors').appendChild(b);
  }
  $('hint').textContent=c.hint||('Scale · '+Theory.scale(song.key,song.mode).join('  ')+'   /   Select a chord to hear it, then add or replace.');
  const seq=$('sequence');
  seq.textContent=song.rows.length?'':'Choose a chord above to start writing.';
  arrange().forEach((r,i)=>{
    const b=document.createElement('button');
    b.innerHTML='<small>'+r.rn+' · '+r.beats+'b</small>'+r.name;
    b.classList.toggle('selected',index===i);
    b.onclick=()=>{stop();index=i;draft={...song.rows[i]};render();Sound.tone(r.v,1.3)};
    seq.appendChild(b);
  });
  for(const id of ['remove','replace','left','right'])$(id).disabled=index<0;
  $('left').disabled=index<=0;$('right').disabled=index<0||index===song.rows.length-1;
  for(const id of ['play','export','clear'])$(id).disabled=!song.rows.length;
  $('undo').disabled=!past.length;$('redo').disabled=!future.length;
  $('add').disabled=song.rows.length>=512;
}
$('key').onchange=e=>changeKey(e.target.value,song.mode);
$('mode').onchange=e=>changeKey(song.key,e.target.value);
$('tempo').onchange=e=>edit(()=>song.tempo=Math.min(260,Math.max(30,Math.round(+e.target.value)||96)));
$('inv').onchange=e=>{stop();draft.inv=e.target.selectedIndex-1;render();Sound.tone(preview(),1.3)};
$('beats').onchange=e=>draft.beats=+e.target.value;
click('seven',()=>{stop();draft.seven=!draft.seven;draft.inv=-1;if(draft.d>=7)draft.d=0;render()});
click('hear',()=>Sound.tone(preview(),1.6));
click('add',()=>edit(()=>{song.rows.push({...draft});index=-1}));
click('replace',()=>edit(()=>song.rows[index]={...draft}));
click('remove',()=>edit(()=>{song.rows.splice(index,1);index=-1}));
click('clear',()=>edit(()=>{song.rows=[];index=-1}));
for(const [id,delta] of [['left',-1],['right',1]]) click(id,()=>edit(()=>{
  const row=song.rows.splice(index,1)[0];index+=delta;song.rows.splice(index,0,row);
}));
click('undo',()=>historyMove(past,future));click('redo',()=>historyMove(future,past));
click('play',()=>{
  if(timer!==null){stop();render();return}
  const rows=arrange();
  $('play').textContent='■ Stop';
  function next(){
    if(++playing===rows.length){
      if(!$('loop').checked){stop();render();return}
      playing=0;
    }
    const r=rows[playing],seconds=r.beats*60/song.tempo;
    display(r,r.v);Sound.tone(r.v,seconds);
    Array.from($('sequence').children).forEach((b,i)=>b.classList.toggle('playing',i===playing));
    timer=setTimeout(next,seconds*1000);
  }
  next();
});
function download(data,ext,type){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([data],{type}));a.download='Harmony-'+song.key+'.'+ext;
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
click('save',()=>download(JSON.stringify(song,null,2),'json','application/json'));
click('export',()=>download(Sound.midi(arrange(),song.tempo),'mid','audio/midi'));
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
    const access=await navigator.requestMIDIAccess();
    function connect(){
      for(const input of access.inputs.values())input.onmidimessage=({data})=>{
        const [status,n,v]=data,type=status&240;
        if(type!==144&&type!==128)return;
        const down=type===144&&v>0;
        $('n'+n)?.classList.toggle('held',down);
        if(down)Sound.tone([n],1.2);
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
