'use strict';
reader=(()=>{
  option('drillKey',Theory.keys);option('exercise',Drills.types);
  const val=id=>$(id).value;
  const running=()=>document.body.classList.contains('reading');
  const live=new Set(),held=new Set(),virtual=new Set(),hits=[],keys=[];
  const pitch=n=>'C C# D D# E F F# G G# A A# B'.split(' ')[n%12]+(Math.floor(n/12)-1);
  const pane=$('notationView');
  let events=[],at=0,page=-1,mode='',timer,start,beat,errors=0,completed=0,pass=1,grades;
  const message=m=>$('feedback').textContent=m;
  const timed=()=>$('method').selectedIndex===1;
  function cancel(){
    clearTimeout(timer);mode='';held.clear();virtual.clear();
    if(!running())return;
    $('begin').disabled=false;$('end').disabled=true;
    $('settings').querySelectorAll('select,input').forEach(e=>e.disabled=false);
    $('advance').disabled=false;
    message('Free Play · Play your MIDI keyboard or press Start for the exercise.');paint();
  }
  function setup(){
    at=0;page=-1;pass=1;errors=0;hits.length=0;grades=null;
    events=Drills.generate(val('drillKey'),$('exercise').selectedIndex,val('hands'));
    cancel();
    $('speed').disabled=!timed();
  }
  function showLive(){
    const notes=Array.from(live).sort((a,b)=>a-b);
    const matches=Theory.identify(notes,val('drillKey'));
    $('liveChord').textContent=matches[0]||'';
    $('liveChord').title=matches.length>1?'Also fits '+matches.slice(1).join(', '):'';
    $('played').textContent=notes.length?notes.map(pitch).join(' · '):'';
    for(const b of keys){
      b.className=(b.dark?'dark ':'')+(live.has(b.n)?'live':'');
    }
  }
  function paint(){
    if(!events.length)return;
    const type=$('exercise').selectedIndex;
    const pageSize=type===0||type===7?15:8;
    const first=Math.floor(at/pageSize)*pageSize,end=Math.min(first+pageSize,events.length);
    if(page!==first){
      pane.classList.toggle('scalePage',pageSize===15);
      pane.innerHTML=staff(events,val('drillKey'),first,end);page=first;
    }
    const e=events[at],expected=e.pitches.map(p=>p.n);
    $('target').textContent=e.pitches.map(p=>p.name+p.octave).join(' · ');
    $('progress').textContent=val('drillKey')+' major  ·  '+(at+1)+' / '+events.length+' · Pass '+pass;
    if(mode)$('liveChord').textContent='';
    $('played').textContent='Played: '+Array.from(held,pitch).join(' ');
    for(let i=first;i<end;i++){
      const cue=$('cue'+i);
      cue.setAttribute('fill',i===at?'#b7dbff':'transparent');
      for(const p of events[i].pitches){
        let color=i<at?'#008459':i===at?'#1266bc':'#000';
        if(i===at&&held.has(p.n))color='#008459';
        if(grades&&i<=at){
          const delta=grades.results[i].get(p.n);
          if(delta!==undefined)color=Math.abs(delta)<=Math.min(100,beat*.2)?'#008459':'#b36000';
          else if(i<at||!mode)color='#bc2d42';
        }
        $('head'+i+'_'+p.n).setAttribute('fill',color);
      }
    }
    const x=204+(at-first)*86;
    if(pageSize===8&&(x>pane.scrollLeft+pane.clientWidth-55||x<pane.scrollLeft+40))pane.scrollLeft=Math.max(0,x-pane.clientWidth/2);
    if(!mode){showLive();return}
    for(const b of keys){
      const wanted=expected.includes(b.n),down=held.has(b.n);
      b.className=(b.dark?'dark ':'')+(down?(wanted?'good':'bad'):wanted?'wanted':'');
    }
    const kb=$('practiceKeys');
    if(kb.clientWidth<kb.scrollWidth)kb.scrollLeft=keys[expected[0]-21].offsetLeft-kb.clientWidth/2;
  }
  function next(){
    const i=$('drillKey').selectedIndex;
    $('drillKey').selectedIndex=(i+[1,1,11,7,5][$('order').selectedIndex])%12;
    setup();
  }
  function finish(){
    // Notes just ahead of the next downbeat belong to the next pass.
    const repeat=$('order').selectedIndex===0;
    if(mode==='timed'){
      const cutoff=start+(events.length-.46)*beat;
      const split=repeat?hits.findIndex(hit=>hit.time>=cutoff):-1;
      const carry=split<0?[]:hits.splice(split);
      grades=Drills.grade(events,hits,start,beat);
      hits.length=0;
      hits.push(...carry);
    }
    const score=mode==='timed'?grades.score:errors?0:100;
    const report=mode==='timed'?score+'% pitch accuracy · '+grades.onTime+'/'+grades.total+' on time · '+grades.missed+' missed · '+grades.extra+' extra':
      'Complete · '+errors+' extra or incorrect attacks';
    if(repeat){
      at=0;pass++;errors=0;grades=null;
      for(const k of virtual)held.delete(k);
      virtual.clear();
      if(mode==='timed')start+=events.length*beat;
      else paint();
      message(report+' · Back to measure 1');
      return true;
    }
    cancel();audio.silence();
    if($('order').selectedIndex&&score===100&&++completed<12){
      next();message(report+' · Next key in 2 seconds');timer=setTimeout(begin,2000);
    }else message(report);
  }
  function note(n,down,time,fromScreen=false){
    if(!fromScreen){
      if(down)live.add(n);else live.delete(n);
    }
    if(!running())return;
    if(!mode){showLive();return}
    if(down)held.add(n);else held.delete(n);
    if(mode==='timed'){
      if(down&&time>=start-beat*.46){
        hits.push({n,time});grades=Drills.grade(events,hits,start,beat);
        const i=Math.round((time-start)/beat),delta=Math.round(time-start-i*beat);
        message(grades.results[i]?.has(n)?pitch(n)+' · '+(delta>0?'+'+delta:delta)+' ms':'Extra attack · '+pitch(n));
      }
    }else{
      if(down&&!events[at].pitches.some(p=>p.n===n)){errors++;message('Release '+pitch(n)+' and try the blue notes.')}
      if(Drills.match(events[at],held)){
        if(at===events.length-1){finish();return}
        at++;message('Correct · play the next target');
        for(const k of virtual)held.delete(k);
        virtual.clear();
      }
    }
    paint();
  }
  function begin(){
    clearTimeout(timer);
    if(timed()&&!audio.connected()){message('Connect a MIDI input for timed practice.');return}
    setup();mode=timed()?'timed':'follow';paint();
    $('begin').disabled=true;$('end').disabled=false;$('advance').disabled=true;
    $('settings').querySelectorAll('select,input').forEach(e=>e.disabled=true);
    if(!timed()){message('Play the blue notes together.');return}
    beat=60000/Math.max(30,Math.min(180,+val('speed')||72));
    start=performance.now()+4*beat;
    let i=-4;
    function tick(){
      if(i===events.length){
        if(!finish())return;
        i=0;
      }
      if(i<0)message('Count in · '+(-i));
      else {at=i;grades=Drills.grade(events,hits,start,beat);paint();if(!i&&pass===1)message('Play on each click');}
      audio.click(i%4?80:88);i++;
      timer=setTimeout(tick,Math.max(0,start+i*beat-performance.now()));
    }
    tick();
  }
  const board=document.createElement('div');
  $('practiceKeys').appendChild(board);
  let whites=0;
  for(let n=21;n<=108;n++){
    const b=document.createElement('button');b.n=n;b.dark=pitch(n).includes('#');
    b.title=pitch(n);b.setAttribute('aria-label',b.title);
    b.style.left=(whites-(b.dark?0.32:0))*100/52+'%';
    b.style.width=(b.dark?0.64:1)*100/52+'%';
    if(n===21||n%12===0)b.textContent=b.title;
    b.onclick=()=>{
      if(mode==='timed')return;
      audio.play([n],.6);
      if(mode!=='follow')return;
      const down=!virtual.has(n);
      if(down)virtual.add(n);else virtual.delete(n);
      note(n,down,performance.now(),true);
    };
    if(!b.dark)whites++;
    keys.push(b);board.appendChild(b);
  }
  click('openReader',()=>{
    stop();document.body.classList.add('reading');
    $('drillKey').value=Theory.keys.includes(song.key)?song.key:'C';
    setup();
  });
  click('closeReader',()=>{stop();document.body.classList.remove('reading');render()});
  click('begin',()=>{completed=0;begin()});
  click('end',()=>{cancel();audio.silence()});
  click('advance',next);
  click('listen',()=>audio.play(events[at].pitches.map(p=>p.n),1.2));
  $('settings').onchange=setup;
  return {cancel,note};
})();
