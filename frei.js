// Freier Flug über München und die Alpen: Orte aus orte.js nach und nach entdecken, ohne Uhr, Ringe und Absturz. Merkt sich auf diesem Gerät, wo man schon war
import {ORTE} from './orte.js';
import {ground} from './alpen.js';
const NAH=65,NAH_ALP=400,HOCH=900; // so nah (Meter, von oben gesehen) muss man an einem Ort vorbei. In den Alpen zählen Orte im Tal nur, wenn man höchstens so hoch darüber ist, sonst sieht man sie nicht
let war={};try{war=JSON.parse(localStorage.getItem('wing.frei')||'{}')||{}}catch(e){}
const save=()=>{try{localStorage.setItem('wing.frei',JSON.stringify(war))}catch(e){}};
export const orte=r=>ORTE[r].map(([name,x,z,rang])=>({name,x,z,rang})),besucht=r=>new Set((war[r]||[]).filter(n=>ORTE[r].some(o=>o[0]===n)));
export const stand=r=>[besucht(r).size,ORTE[r].length];
export function vergiss(r){if(r)delete war[r];else war={};save()}
// Ein Flug: ziel = Vorschlag für den Pfeil (der nächste noch offene Ort), da = schon besuchte Namen
export function fluege(r){const L=orte(r),A=r==='alpen-frei',N=A?NAH_ALP:NAH,F={r,L,da:besucht(r),ziel:null,wahl:false};
  const zuHoch=(st,o)=>A&&!ORTE[r].find(q=>q[0]===o.name)[6]&&st.y-ground(o.x,o.z)>HOCH;
  const weg=(st,o)=>Math.hypot(o.x-st.x,o.z-st.z),wert=(st,o)=>weg(st,o)*(1.35-.35*Math.cos(Math.atan2(o.x-st.x,st.z-o.z)-st.dir)); // was vorne liegt, zuerst
  F.waehle=name=>{const o=L.find(o=>o.name===name);if(!o||F.da.has(name))return false;F.ziel=o;F.wahl=true;return true};
  // Neu entdeckter Ort oder null, dazu der Ort, über dem man gerade ist
  F.schritt=st=>{let neu=null,hier=null,hoch=null,b=N;for(const o of L){const d=weg(st,o);if(d<N*2.5&&!F.da.has(o.name)&&zuHoch(st,o))hoch=o;else if(d<b){b=d;hier=o}}
    for(const o of L)if(!F.da.has(o.name)&&weg(st,o)<N&&!zuHoch(st,o)&&(!neu||weg(st,o)<weg(st,neu)))neu=o;
    if(neu){F.da.add(neu.name);war[r]=[...F.da];save();if(F.ziel===neu){F.ziel=null;F.wahl=false}}
    if(!F.ziel||!F.wahl){let z=null;for(const o of L)if(!F.da.has(o.name)&&(!z||wert(st,o)<wert(st,z)))z=o;if(!F.ziel||z&&wert(st,z)<wert(st,F.ziel)*.6)F.ziel=z}
    return{neu,hier,hoch}};
  return F}
