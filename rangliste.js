// Bestenlisten: Einträge auf dem Gerät und, wenn SERVER gesetzt ist, weltweit (server/worker.js)
const SERVER='https://schluchtflug-bestenliste.ligachef.workers.dev'; // Adresse des Servers ohne / am Ende. Leer = nur auf diesem Gerät
export const ONLINE=!!SERVER&&!window.claude; // in der Claude-Vorschau sind fremde Adressen gesperrt
const lies=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},schreib=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const CODES='AD AE AF AG AI AL AM AO AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GT GU GW GY HK HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW'.split(' ');
const namen=(()=>{try{return new Intl.DisplayNames(['de'],{type:'region'})}catch(e){return{of:c=>c}}})();
export const landName=c=>{try{return namen.of(c)||c}catch(e){return c}};
export const LAENDER=CODES.map(c=>[c,landName(c)]).sort((a,b)=>a[1].localeCompare(b[1],'de'));
export const flagge=c=>/^[A-Z]{2}$/.test(c)?String.fromCodePoint(...[...c].map(x=>127397+x.charCodeAt(0))):'';
// Zuletzt benutzter Name und Land, sonst das Land aus der Spracheinstellung
export const ich=()=>lies('wing.ich',null)||{name:'',land:(navigator.languages||[navigator.language||'']).map(l=>/-([A-Z]{2})\b/.exec(l)?.[1]).find(c=>CODES.includes(c))||'DE'};
export const sauber=n=>n.normalize('NFC').replace(/\s+/g,' ').trim(),erlaubt=n=>[...n].length>=2&&[...n].length<=16&&/^[\p{L}\p{M}\p{N} ._'-]+$/u.test(n)&&/[\p{L}\p{N}]/u.test(n);
// Zufällige Kennung dieses Geräts: nur damit lassen sich eigene Einträge verbessern oder löschen
const geraet=()=>{let g=lies('wing.geraet','');if(!/^[0-9a-f]{32}$/.test(g)){g=[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join('');schreib('wing.geraet',g)}return g};
const ruf=async(p,b)=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),9000);try{const r=await fetch(SERVER+p,{signal:c.signal,...(b?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)}:{headers:{'x-geraet':geraet()}})}),j=await r.json();if(!r.ok&&!j.fehler)throw new Error(r.status);return j}finally{clearTimeout(t)}};
export const startmarke=m=>ONLINE?ruf('/start',{m}).then(r=>r.marke||null,()=>null):null;
const mehr=m=>m==='schlucht',vor=m=>(a,b)=>mehr(m)?b.wert-a.wert:a.wert-b.wert;
// Je Name und Mission zählt der beste Wert
function aufGeraet(e){const L=lies('wing.liste',[]),alt=L.find(z=>z.m===e.m&&z.name.toLowerCase()===e.name.toLowerCase()),neu={m:e.m,name:e.name,land:e.land,wert:e.wert,tag:heute()};
  if(!alt)L.push(neu);else if(vor(e.m)(neu,alt)<0)Object.assign(alt,neu);else Object.assign(alt,{name:e.name,land:e.land});schreib('wing.liste',L)}
const heute=()=>{const d=new Date();return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
export async function eintragen(e){schreib('wing.ich',{name:e.name,land:e.land});if(!ONLINE){aufGeraet(e);return{}}
  let r={};const marke=await e.marke;if(marke)try{r=await ruf('/zeit',{marke,m:e.m,name:e.name,land:e.land,wert:e.wert,sek:e.sek,geraet:geraet()})}catch(x){}
  if(r.fehler==='name')return r;aufGeraet(e);return r.platz?r:{warum:marke?'Der Eintrag kam nicht beim Server an, er steht nur auf diesem Gerät.':'Beim Start gab es keine Verbindung, deshalb steht der Flug nur auf diesem Gerät.'}}
export async function holen(b,m){
  if(b==='geraet'){const L=lies('wing.liste',[]).filter(z=>z.m===m).sort(vor(m)).slice(0,100).map((z,i)=>({...z,p:i+1}));return{liste:L,von:L.length}}
  const r=await ruf(b==='laender'?'/laender':`/liste?m=${encodeURIComponent(m)}${b==='land'?'&land='+ich().land:b==='woche'?'&seit=woche':''}`);if(!r.liste)throw new Error(r.fehler);return r}
export function loeschen(){try{for(const k of['wing.liste','wing.ich'])localStorage.removeItem(k)}catch(e){}if(ONLINE)ruf('/weg',{geraet:geraet()}).catch(()=>{})}
