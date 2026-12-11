// Harmony Assistant – Music Theory Tool
const ORDER=["C","G","D","A","E","B","F#","Db","Ab","Eb","Bb","F"];
const SPELL={C:["C","D","E","F","G","A","B"],G:["G","A","B","C","D","E","F#"],D:["D","E","F#","G","A","B","C#"],
A:["A","B","C#","D","E","F#","G#"],E:["E","F#","G#","A","B","C#","D#"],B:["B","C#","D#","E","F#","G#","A#"],
"F#":["F#","G#","A#","B","C#","D#","E#"],Db:["Db","Eb","F","Gb","Ab","Bb","C"],Ab:["Ab","Bb","C","Db","Eb","F","G"],
Eb:["Eb","F","G","Ab","Bb","C","D"],Bb:["Bb","C","D","Eb","F","G","A"],F:["F","G","A","Bb","C","D","E"],
Am:["A","B","C","D","E","F","G"],Em:["E","F#","G","A","B","C","D"],Bm:["B","C#","D","E","F#","G","A"],
"F#m":["F#","G#","A","B","C#","D","E"],"C#m":["C#","D#","E","F#","G#","A","B"],"G#m":["G#","A#","B","C#","D#","E","F#"],
Ebm:["Eb","F","Gb","Ab","Bb","Cb","Db"],Bbm:["Bb","C","Db","Eb","F","Gb","Ab"],Fm:["F","G","Ab","Bb","C","Db","Eb"],
Cm:["C","D","Eb","F","G","Ab","Bb"],Gm:["G","A","Bb","C","D","Eb","F"],Dm:["D","E","F","G","A","Bb","C"]};
const MAJOR_R=["I","ii","iii","IV","V","vi","vii°"];
const MINOR_R=["i","ii°","III","iv","v","VI","VII"];

let currentKey="C", use7=false, progression=[];
let activeDeg = null;
let prevAnchor = null;
let animFrame = null;

// Helper: get relative minor of a major key
function relMinor(M){const s=SPELL[M]; return s ? s[5]+"m" : "Am";}

// Get quality (major/minor) of a key name
function qualityOf(k){return k.endsWith("m")?"minor":"major";}

// Get the scale notes for a given key
function scaleOf(k){return SPELL[k]||[];}

// Color class for UI elements based on degree
function degreeColorClass(deg){
  if (deg===5) return "deg-yellow";
  if (deg===1 || deg===3) return "deg-green";
  return "deg-blue";
}

// Quality label text (maj, min, dim, etc.)
function qualityLabel(deg, isMajor, with7){
  if (isMajor) {
    if (with7) return ["maj7","min7","min7","maj7","7","min7","ø7"][deg-1];
    return ["maj","min","min","maj","maj","min","dim"][deg-1];
  } else {
    if (with7) return ["min7","ø7","Maj7","min7","min7","Maj7","7"][deg-1];
    return ["min","dim","Maj","min","min","Maj","Maj"][deg-1];
  }
}

// Roman numeral for a degree (I, ii, III, etc.)
function roman(deg, isMajor, with7){
  const base = (isMajor?MAJOR_R:MINOR_R)[deg-1];
  return base + (with7?"7":"");
}

// Full chord name (C, Em7, F#dim, etc.)
function chordName(deg, scale, isMajor, with7){
  const note = scale[(deg-1)%7];
  const q = qualityLabel(deg, isMajor, with7);
  const triSuffix = (!with7 ? (q==="maj"||q==="Maj"?"":(q.startsWith("min")?"m":(q==="dim"?"°":""))) : "");
  const sevSuffix = (with7 ? (q==="7"?"7": (q.endsWith("7")?"":"7")) : "");
  return note + triSuffix + sevSuffix;
}

// Calculate anchor angle for current key on the circle
function keyAnchorAngle(){
  let idx = ORDER.indexOf(currentKey);
  if (idx !== -1) { // major key position
    return idx/ORDER.length*Math.PI*2 - Math.PI/2;
  }
  // minor key -> align with its relative major slot
  for (let i=0;i<ORDER.length;i++){ 
    if (relMinor(ORDER[i]) === currentKey) { 
      return i/ORDER.length*Math.PI*2 - Math.PI/2;
    } 
  }
  return -Math.PI/2; // fallback
}

// Easing function for smooth animation
function easeInOutCubic(t){ return t<0.5 ? 4*t*t*t : 1 - Math.pow(-2*t+2,3)/2; }

// Draw the entire wheel SVG with a specific anchor angle (for animation)
function drawRingWithAnchor(anchor){
  const svg=document.getElementById("ring");
  if (!svg) return;
  
  // Clear and rebuild SVG
  svg.innerHTML="";
  const C=160, R1=128, R2=92, Rdeg=66;
  const majors=ORDER.slice();
  const minors=majors.map(relMinor);
  
  // Build HTML string for all elements
  let html = `<circle cx='${C}' cy='${C}' r='36' fill='#eef2f7' stroke='#cbd5e1'/>` +
             `<text x='${C}' y='${C+4}' text-anchor='middle' dominant-baseline='central' font-weight='600' fill='#334155'>${currentKey}</text>`;
  
  // Major keys (outer ring - circles)
  majors.forEach((k,i)=>{
    const a=i/majors.length*Math.PI*2-Math.PI/2;
    const x=C+R1*Math.cos(a), y=C+R1*Math.sin(a);
    const on = currentKey===k;
    html += `<g data-k='${k}'><circle cx='${x}' cy='${y}' r='19' fill='${on?"#10b981":"#fff"}' stroke='#cbd5e1'/>`+
            `<text x='${x}' y='${y-4}' text-anchor='middle' dominant-baseline='central' fill='${on?"#fff":"#111"}' font-weight='${on?"700":"500"}'>${k}</text></g>`;
  });
  
  // Minor keys (inner ring - rectangles)
  minors.forEach((k,i)=>{
    const a=i/minors.length*Math.PI*2-Math.PI/2;
    const x=C+R2*Math.cos(a), y=C+R2*Math.sin(a);
    const on = currentKey===k;
    html += `<g data-k='${k}'><rect x='${x-17}' y='${y-10}' width='34' height='20' rx='5' fill='${on?"#10b981":"#fff"}' stroke='#cbd5e1'/>`+
            `<text x='${x}' y='${y+2}' text-anchor='middle' dominant-baseline='central' fill='${on?"#fff":"#111"}' font-weight='${on?"700":"500"}'>${k}</text></g>`;
  });
  
  // Roman numeral ring (center - the rotating part)
  const isMajor = qualityOf(currentKey)==="major";
  const STEP = Math.PI*2/7;
  for (let i=1;i<=7;i++){ 
    const a = anchor + (i-1)*STEP;
    const x=C+Rdeg*Math.cos(a), y=C+Rdeg*Math.sin(a);
    const rn = roman(i, isMajor, use7);
    const cls = degreeColorClass(i);
    const active = (activeDeg===i);
    const rx = rn.length>3 ? 18 : 14;
    const ry = 10;
    // Fixed color values - no typos!
    const fill = cls==="deg-green"?"#d1fae5":(cls==="deg-yellow"?"#fef9c3":"#dbeafe");
    
    html += `<g data-deg='${i}' class='roman-node'>`+
            `<ellipse cx='${x}' cy='${y}' rx='${rx}' ry='${ry}' fill='${fill}' stroke='${active?"#111":"#cbd5e1"}' stroke-width='${active?2:1}'/>`+
            `<text x='${x}' y='${y+0.5}' text-anchor='middle' dominant-baseline='central' class='mono' font-weight='700' fill='#111'>${rn}</text>`+
            `</g>`;
  }
  
  // Inject into SVG
  svg.innerHTML=html;
  
  // Attach click handlers to major/minor keys
  svg.querySelectorAll("g[data-k]").forEach(g=>{
    g.onclick = ()=>{ setKey(g.getAttribute("data-k")); }; 
  });
  
  // Attach click handler to Roman numerals (select degree)
  svg.querySelectorAll("g.roman-node").forEach(g=>{
    g.onclick = ()=>{
      const d = parseInt(g.getAttribute("data-deg")); 
      activeDeg=d; 
      progression.push(d); 
      renderProg(); 
      renderPalette(); 
      drawRing(); // re-draw at final anchor (no animation on add)
    }; 
  });
}

// Animate from prevAnchor to nextAnchor using shortest path
function animateToAnchor(nextAnchor){
  const svg=document.getElementById("ring");
  if (!svg) return;
  
  const start = performance.now();
  const duration = 320; // ms
  
  // Initialize prevAnchor on first run
  if (prevAnchor===null) prevAnchor = nextAnchor;
  
  // Calculate shortest angular delta in circular space
  let delta = nextAnchor - prevAnchor;
  delta = (delta + Math.PI) % (Math.PI*2) - Math.PI; // wrap to [-pi, pi]
  
  function frame(now){
    const t = Math.min(1, (now - start)/duration);
    const eased = easeInOutCubic(t);
    const a = prevAnchor + delta*eased;
    drawRingWithAnchor(a);
    
    if (t < 1) {
      animFrame = requestAnimationFrame(frame);
    } else {
      prevAnchor = nextAnchor; // snap to end
      animFrame = null;
    }
  }
  
  if (animFrame) cancelAnimationFrame(animFrame);
  animFrame = requestAnimationFrame(frame);
}

// Public draw function: decides whether to animate or jump
function drawRing(){
  const next = keyAnchorAngle();
  if (prevAnchor===null) {
    prevAnchor = next;
    drawRingWithAnchor(next); // no animation on first load
  } else {
    animateToAnchor(next); // smooth transition
  }
}

// Render the scale chips at the top of the card
function renderScale(){
  const row=document.getElementById("scaleRow");
  if (!row) return;
  row.innerHTML="";
  
  const sc=scaleOf(currentKey);
  sc.forEach((note,i)=>{
    const deg=i+1;
    const chip=document.createElement("span");
    chip.className="tag "+degreeColorClass(deg) + (activeDeg===deg ? " active-outline":"" );
    chip.textContent=`${deg}:${note}`;
    chip.onclick=()=>{ activeDeg=deg; refresh(); }; 
    row.appendChild(chip);
  });
}

// Render the Roman numeral reference table
function renderRomanReference(){
  const tbody = document.querySelector("#romanTable tbody");
  if (!tbody) return;
  
  tbody.innerHTML = "";
  const isMajor = qualityOf(currentKey)==="major";
  const sc = scaleOf(currentKey);
  
  for (let deg=1; deg<=7; deg++){ 
    const rn = roman(deg, isMajor, use7);
    const ql = qualityLabel(deg, isMajor, use7);
    const nm = chordName(deg, sc, isMajor, use7);
    
    const tr = document.createElement("tr");
    tr.innerHTML = `<td>${deg}</td><td class="mono">${rn}</td><td class="mono">${ql}</td><td class="mono">${nm}</td>`+
                   `<td class="right"><button class="pill" data-add="${deg}" title="Add ${rn}">➕</button></td>`;
    tbody.appendChild(tr);
  }
  
  // Attach add buttons to table
  tbody.querySelectorAll("button[data-add]").forEach(b=>{
    b.onclick = ()=>{ 
      const d=parseInt(b.getAttribute("data-add")); 
      progression.push(d); activeDeg=d; 
      renderProg(); renderPalette(); drawRing(); 
    }; 
  });
}

// Render the chord palette buttons
function renderPalette(){
  const row=document.getElementById("palette");
  if (!row) return;
  
  row.innerHTML="";
  const isMajor = qualityOf(currentKey)==="major";
  const sc = scaleOf(currentKey);
  
  for(let deg=1; deg<=7; deg++){ 
    const rn = roman(deg, isMajor, use7);
    const nm = chordName(deg, sc, isMajor, use7);
    
    const btn = document.createElement("button");
    btn.className="btn "+degreeColorClass(deg) + (activeDeg===deg ? " active-outline" : "");
    btn.innerHTML = `<div><b class="mono" style="font-size:15px">${rn}</b> &nbsp; <span class="small mono">${nm}</span></div>`;
    
    btn.onclick = ()=>{ 
      progression.push(deg); activeDeg=deg; 
      renderProg(); renderPalette(); drawRing(); 
    }; 
    
    row.appendChild(btn);
  }
}

// Render the progression chips at the bottom
function renderProg(){
  const r=document.getElementById("progRow");
  if (!r) return;
  
  r.innerHTML="";
  const isMajor = qualityOf(currentKey)==="major";
  
  progression.forEach((deg, idx)=>{
    const chip = document.createElement("span");
    chip.className = "tag "+degreeColorClass(deg) + (activeDeg===deg ? " active-outline" : "");
    
    // Create removable chip with X button
    chip.innerHTML = `<span class="mono">${roman(deg, isMajor, use7)}</span> <button class="chip-x" title="Remove">×</button>`;
    
    chip.onclick = (e)=>{
      if (e.target.tagName === "BUTTON") { // remove mode
        progression.splice(idx,1);
        if (activeDeg===deg) activeDeg=null;
        renderProg(); renderPalette(); drawRing();
      } else { // select mode
        activeDeg = deg; 
        renderProg(); renderPalette(); drawRing(); 
      }
    }; 
    
    r.appendChild(chip);
  });
}

// Change the current key (major/minor)
function setKey(k){
  if (currentKey === k) return;
  currentKey = k;
  activeDeg = null; // clear selection when changing keys
  refresh();
}

// Main refresh function - updates everything
function refresh(){
  document.getElementById("selKey").textContent=currentKey;
  document.getElementById("selQual").textContent=qualityOf(currentKey);
  
  drawRing();            // animate to new anchor
  renderScale();         // update scale chips
  renderRomanReference(); // update reference table
  renderPalette();       // update chord palette
  renderProg();          // update progression display
}

// Event listeners for UI controls
document.getElementById("toggle7").onclick = ()=>{ 
  use7=!use7; 
  document.getElementById("toggle7").textContent = use7 ? "Sevenths" : "Triads"; 
  refresh(); 
};

document.getElementById("btnClearSel").onclick = ()=>{ 
  activeDeg=null; 
  refresh(); 
};

// Initialize the app
refresh();