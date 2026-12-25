// Ablauf des Spiels: Menü, Steuerung, Regeln, Medaillen, Anzeigen. Flug: flight.js, city.js, traum.js. Grafik: scene.js, stadt.js, traumbild.js. Klang: musik.js
import {createScene} from './scene.js';
import {LEN,FINISH,START,clamp,get,rimAt} from './world.js';
import {fresh,place,step,pilot,STARTS,NEAR} from './flight.js';
import * as muc from './city.js';
import * as traum from './traum.js';
import * as alpen from './alpen.js';
import {createAlpen,SIZE as ALPEN,SIZE_FREI} from './alpenbild.js';
import {zeichneKarte} from './alpenkarte.js';
import {zeichneStadt,ortBei} from './stadtkarte.js';
import * as frei from './frei.js';
import {infos} from './orteinfo.js';
import * as wissen from './wissen.js';
import * as rang from './rangliste.js';
import {createTraum,SIZE as TRAUM} from './traumbild.js';
import {createCity,SIZES} from './stadt.js';
import {createTon} from './musik.js';
const $=i=>document.getElementById(i),RAD=Math.PI/180,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));

/* ---------- Missionen ----------
   Nummern bleiben fest: 0 Schlucht, 1 Sternentor, 2 bis 6 München, 7 Flugschule, 8 und 9 Alpen, 10 Stadtentdecker in München, 11 und 12 Freiflug über München (ohne Wertung), 13 Freiflug über die Alpen. ORDER = Reihenfolge der Karten */
const SCHULE=7,ORDER=[7,0,8,9,13,11,12,10,2,3,4,5,6,1];
const SCHLUCHT={id:'schlucht',art:'punkte',gold:8000,silber:5000,bronze:2500,name:'Schlucht',text:'Flieg so nah am Fels, wie du dich traust. Je länger du dranbleibst, desto mehr zählt es. Durch die Felsbögen gibt es Extrapunkte.'};
const ALL=[null,traum.M,...muc.MISSIONS,null,...alpen.MISSIONEN,muc.ENTDECKER,...muc.FREI,alpen.FREI],mission=l=>ALL[l];
const berge=m=>!!(m?.tour||m?.alp),passt=m=>city&&(city.region===m.region||city.region==='alpen-frei'&&m.region==='alpen'); // die Daten für den Freiflug enthalten auch alles für die beiden anderen Alpen-Missionen
const title=l=>l===SCHULE?'Flugschule':(ALL[l]||SCHLUCHT).name;
const bild=l=>`karte-${['schlucht','traum',...muc.MISSIONS.map(m=>m.id),'schule','alpen','wissen','stadtwissen','frei-alt','frei-muc','frei-alp'][l]}.jpg`;
// Anzüge: Farbe (linear), Farbfeld im Menü, nötige Sterne
const ANZUEGE=[['Rot',null,'#d8321a',0],['Blau',[.02,.16,.62],'#2a6fe0',3],['Grün',[.03,.34,.10],'#2c9f52',8],['Violett',[.26,.05,.55],'#8a43d6',14],['Gold',[.80,.42,.04],'#f0b429',21],['Polarlicht',[.35,.5,.6],'conic-gradient(#ff7ac8,#ffd76a,#7af0b0,#6ab8ff,#c08aff,#ff7ac8)',30]];
const MAXST=39; // 1 Schlucht + 2 Alpen + 6 München + 4 Stufen, je 3 Sterne

/* ---------- Einstellungen und Spielstand ---------- */
const cfg={stufe:1,roll:28,pitch:20,invert:false,sound:true,musik:true,fine:true,finger:false,gipfel:true,strecke:true,fakten:true,orte:true,karte:true,schule:false,anzug:0};
let bests={},level=0,city=null,want=0;
let mis=null,G=muc; // gewählte Mission (null = Schlucht oder Flugschule) und ihre Regeln
try{Object.assign(cfg,JSON.parse(localStorage.getItem('wing.cfg')||'{}'));bests=JSON.parse(localStorage.getItem('wing.zeiten')||'{}');const o=+localStorage.getItem('wing.best');if(o&&!bests.schlucht)bests.schlucht=o}catch(e){}
const zeigen=()=>{alpen.ZEIGE.gipfel=cfg.gipfel;alpen.ZEIGE.strecke=cfg.strecke;muc.ZEIGE.orte=cfg.orte||!!mis?.frei};zeigen();
const save=()=>{zeigen();try{localStorage.setItem('wing.cfg',JSON.stringify(cfg));localStorage.setItem('wing.zeiten',JSON.stringify(bests))}catch(e){}};
const ton=createTon(cfg);
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t)%60).padStart(2,'0');
const fmt=n=>Math.floor(n).toString().replace(/\B(?=(\d{3})+$)/g,'.');
const wert=(art,v)=>art==='punkte'?fmt(v)+' Punkte':art==='abstand'?v.toFixed(1).replace('.',',')+' m':clock(v);
// Punktlandung zählt den Abstand, frühere Stände hatten dort eine Zeit gespeichert
const key=r=>r.art==='abstand'?r.id+'-m':r.id,besser=(r,a,b)=>r.art==='punkte'?a>b:a<b;
const sterne=(r,v)=>v===undefined?0:r.art==='punkte'?(v>=r.gold?3:v>=r.silber?2:v>=r.bronze?1:0):(v=r.art==='zeit'?Math.floor(v):Math.floor(v*10+.5)/10)<=r.gold?3:v<=r.silber?2:v<=r.bronze?1:0;
const regel=l=>ALL[l]?.up?{...traum.S,art:'zeit'}:ALL[l]||SCHLUCHT;
const stern=l=>l===SCHULE||ALL[l]?.frei?0:ALL[l]?.up?traum.STUFEN.reduce((a,s)=>a+sterne({...s,art:'zeit'},bests[s.id]),0):sterne(regel(l),bests[key(regel(l))]);
const summe=()=>ORDER.reduce((a,l)=>a+stern(l),0);
const svg=on=>`<svg class="${on?'on':''}" aria-hidden="true"><use href="#stern"/></svg>`,drei=n=>[0,1,2].map(i=>svg(i<n)).join('');
function eintragen(v){const r=regel(level),k=key(r),old=bests[k],vor=summe(),rec=old===undefined||besser(r,v,old);if(rec){bests[k]=v;save()}
  const neu=ANZUEGE.find(a=>a[3]>vor&&a[3]<=summe());return{r,old,rec,n:sterne(r,v),neu}}

/* ---------- Einstellungen ---------- */
let view=null;$('netz').hidden=!rang.ONLINE;
const SETS=[['roll','In die Kurve legen','Winkel für volle Schräglage',12,45,4],['pitch','Stürzen und Abfangen','Winkel für vollen Sturz',10,34,2]];
const WAHL=[['finger','Steuerung',()=>cfg.finger?'mit dem Finger':'durch Kippen'],['invert','Stürzen beim Kippen',()=>cfg.invert?'nach hinten':'nach vorne'],['musik','Musik',()=>cfg.musik?'an':'aus'],['sound','Wind und Klänge',()=>cfg.sound?'an':'aus'],['fine','Grafik',()=>cfg.fine?'hoch':'sparsam'],['orte','Namen von Gebäuden und Plätzen in München',()=>cfg.orte?'an':'aus'],['karte','Karte in München und in allen Freiflügen',()=>cfg.karte?'eingeblendet':'aus'],['gipfel','Gipfelnamen in den Alpen',()=>cfg.gipfel?'an':'aus'],['strecke','Strecke in den Alpen',()=>cfg.strecke?'eingeblendet':'aus'],['fakten','Fakten zur Umgebung',()=>cfg.fakten?'an':'aus']];
$('sets').innerHTML=SETS.map(([k,n,d])=>`<div class="set"><span>${n}<small>${d}</small></span><button id="${k}-m" aria-label="${n}: kleinerer Winkel">−</button><div class="num" id="${k}-v"></div><button id="${k}-p" aria-label="${n}: größerer Winkel">+</button></div>`).join('')
 +WAHL.map(([k,n])=>`<div class="set"><span>${n}</span><button class="wide" id="w-${k}"></button></div>`).join('')+'<div class="set"><span>Spielstand</span><button class="wide" id="weg">Löschen</button></div>';
const showSets=()=>{for(const [k] of SETS)$(k+'-v').textContent=cfg[k]+'°';for(const[k,,f]of WAHL)$('w-'+k).textContent=f();$('weg').textContent='Löschen'};
for(const [k,,,lo,hi,st] of SETS)for(const [s,d] of [['-m',-st],['-p',st]])$(k+s).onclick=()=>{cfg[k]=clamp(cfg[k]+d,lo,hi);showSets();save()};
for(const[k]of WAHL)$('w-'+k).onclick=()=>{cfg[k]=!cfg[k];if(k==='fine')view?.setHigh(cfg.fine);showSets();save();ton.knopf()};
$('weg').onclick=()=>{if($('weg').textContent==='Löschen'){$('weg').textContent='Wirklich alles löschen?';return}
  bests={};rang.loeschen();wissen.vergiss();frei.vergiss();if(F)F=frei.fluege(mis.region);Object.assign(cfg,{schule:false,anzug:0});try{localStorage.removeItem('wing.best');localStorage.removeItem('wing.muc')}catch(e){}save();anziehen();showSets();$('weg').textContent='Gelöscht';karten()};

/* ---------- Lagesensor ----------
   Aus den Winkeln wird die Richtung "oben" im Gerät berechnet. Das bleibt auch
   im Querformat stabil, wo beta und gamma allein springen würden. */
const tilt={raw:null,last:-1e9,hold:90,roll:0,pitch:0,zr:0,zp:0};
let listening=false,gotOri=false;
function feed(x,y,z){
  const now=performance.now(),r=tilt.raw;
  if(!r||now-tilt.last>500)tilt.raw=[x,y,z];
  else{const k=1-Math.exp(-(now-tilt.last)/45);r[0]+=(x-r[0])*k;r[1]+=(y-r[1])*k;r[2]+=(z-r[2])*k}
  tilt.last=now;
  const [dx,dy,dz]=tilt.raw,a=tilt.hold*RAD,c=Math.round(Math.cos(a)),s=Math.round(Math.sin(a));
  const sx=dx*c-dy*s,sy=dx*s+dy*c;
  tilt.roll=Math.asin(clamp(-sx,-1,1));      // rechts herum gedreht = positiv
  tilt.pitch=Math.atan2(dz,sy);              // Oberkante nach vorne gekippt = größer
}
function listen(){
  if(listening)return;listening=true;
  addEventListener('deviceorientation',e=>{if(e.beta===null||e.gamma===null)return;gotOri=true;
    const b=e.beta*RAD,g=e.gamma*RAD;feed(-Math.cos(b)*Math.sin(g),Math.sin(b),Math.cos(b)*Math.cos(g))});
  addEventListener('devicemotion',e=>{const a=e.accelerationIncludingGravity;if(gotOri||!a||a.x===null)return;
    const n=Math.hypot(a.x,a.y,a.z);if(n>1)feed(a.x/n,a.y/n,a.z/n)});
}
const alive=()=>performance.now()-tilt.last<1000;
function findHold(){ // welche lange Kante ist oben?
  const land=innerWidth>innerHeight,ang=screen.orientation?screen.orientation.angle:90;
  if(land&&ang%180===0){tilt.hold=ang;return}
  const dx=tilt.raw?tilt.raw[0]:0;
  if(Math.abs(dx)>.25)tilt.hold=dx>0?90:270;else if(land)tilt.hold=ang;
}
const setZero=()=>{tilt.zr=tilt.roll;tilt.zp=tilt.pitch};

/* ---------- Ersatzsteuerung: Finger, Maus, Tasten ---------- */
const keys={};let keyMode=false,grad=0,stick=null;
const kipp=()=>!keyMode&&!cfg.finger; // steuert gerade der Lagesensor?
addEventListener('keydown',e=>{if(e.target===$('e-name'))return;keys[e.key]=1;if(phase==='run'||phase==='count'){if(e.key.startsWith('Arrow'))e.preventDefault();if(e.key==='Escape'||e.key==='p')pause()}});
addEventListener('keyup',e=>{keys[e.key]=0});
// Bildschirmkoordinaten in Spielkoordinaten, auch wenn das Spiel selbst gedreht ist
const lokal=e=>grad===90?[e.clientY,innerWidth-e.clientX]:grad===-90?[innerHeight-e.clientY,e.clientX]:[e.clientX,e.clientY];
$('app').addEventListener('pointerdown',e=>{if(kipp()||stick||phase==='menu'||e.target.closest('button'))return;const[x,y]=lokal(e);stick={id:e.pointerId,x0:x,y0:y,x:0,y:0};$('stick').style.left=x+'px';$('stick').style.top=y+'px';$('stick').firstChild.style.transform='';$('stick').hidden=false});
addEventListener('pointermove',e=>{if(stick?.id!==e.pointerId)return;const[x,y]=lokal(e);let a=(x-stick.x0)/62,b=(y-stick.y0)/62;const l=Math.max(1,Math.hypot(a,b));stick.x=a/l;stick.y=b/l;$('stick').firstChild.style.transform=`translate(${stick.x*62}px,${stick.y*62}px)`});
const los=e=>{if(stick&&(!e||stick.id===e.pointerId)){stick=null;$('stick').hidden=true}};
addEventListener('pointerup',los);addEventListener('pointercancel',los);
const curve=v=>{v=clamp(v,-1,1);return Math.sign(v)*Math.pow(Math.abs(v),1.25)};
// Liefert Schräglage und Sturz, jeweils -1 bis 1
function controls(){
  if(!kipp()){const s=cfg.invert?-1:1;if(stick)return[curve(stick.x),curve(-stick.y)*s];
    return[(keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0),((keys.ArrowUp?1:0)-(keys.ArrowDown?1:0))*s]}
  if(!alive())return[0,0];
  return[curve(wrap(tilt.roll-tilt.zr)/RAD/cfg.roll),curve(wrap(tilt.pitch-tilt.zp)/RAD*(cfg.invert?-1:1)/cfg.pitch)];
}

/* ---------- Spielzustand ---------- */
let phase='menu',flug=0,letzte=null,marke=null,began=false,result=false,count=0,time=0,pts=0,mult=1,cool=0,falls=0,dead=0,over=0,flash=null,cp=0,auto={},inp=[0,0],zeroed=false,teil='';
const st=place(fresh(),START);
const say=(t,s,ms)=>{flash={t,s:s||'',end:performance.now()+(ms||1500)}};
const start=()=>{st.wind=0;if(mis)G.place(st);else if(level===SCHULE)place(st,START,0,rimAt(0,START)+120);else place(st,START)};
function reset(){start();flug=0;marke=null;time=pts=falls=dead=over=cp=0;mult=1;flash=null;auto={};result=false;lek=0;halt=0;gut=0;combo=0;faktenNeu();freiNeu();kartenBild=0;view?.snap()}
const beben=()=>{ton.aufprall();try{navigator.vibrate?.(120)}catch(e){}};
function fly(dt){
  if(level===SCHULE)return flySchule(dt);
  if(mis?.up)return flyTraum(dt);
  if(mis?.tour)return flyAlpen(dt);
  if(mis?.frei)return flyFrei(dt);
  if(mis)return flyMuc(dt);
  if(dead>0){dead=Math.max(0,dead-dt);if(dead<=0){const[s,h]=STARTS[cp];place(st,s,0,h);auto={};mult=1;view.snap();say('Weiter','',900)}return}
  step(st,inp[0],inp[1],dt,view.hits);time+=dt;
  while(cp<STARTS.length-1&&st.s>STARTS[cp+1][0])cp++;
  if(st.hit){
    if(st.chute>.5){finish();return}
    falls++;dead=1.5;mult=1;beben();
    say({rock:'Felskontakt',tree:'Baumkontakt',lost:'Zu weit draußen'}[st.hit],'Es geht am letzten Punkt weiter',1500);return}
  if(st.chute>0){over+=dt;if(over>5)finish();return}
  if(st.clear<NEAR){mult=Math.min(5,mult+dt*.45);cool=1.4;pts+=(NEAR-st.clear+2)*st.v*.045*Math.floor(mult)*dt}
  else{cool-=dt;if(cool<0)mult=1}
  pts+=st.v*dt*.1;
  if(st.arch){pts+=750;ton.tor(true);say('Durch den Bogen','+750 Punkte',1400)}
}
/* Flugschule: hoch über der Schlucht, ohne Absturz. Jede Übung gilt, wenn die Haltung kurz gehalten wird */
let lek=0,halt=0,gut=0;
const UEB=[{f:(a,b)=>a>.5,r:'rechts',s:'Du legst dich in die Rechtskurve'},{f:a=>a<-.5,r:'links',s:'Und jetzt zur anderen Seite'},{f:(a,b)=>b>.6,r:'vor',s:'Du stürzt und wirst schneller',t:.9},{f:(a,b)=>b<-.5,r:'zurück',s:'Du fängst ab, steigst und wirst langsamer',t:.9},{f:(a,b)=>Math.abs(a)>.4&&b>.35,r:'beides',s:'So tauchst du in die Kurve und sie wird enger',t:.8}];
const anweisung=r=>{const v=(r==='vor')!==cfg.invert; // nach vorne kippen oder nach oben ziehen?
  if(kipp())return{rechts:'Kipp das Handy nach rechts',links:'Kipp das Handy nach links',beides:`Kipp nach ${cfg.invert?'hinten':'vorne'} und zur Seite`}[r]||(v?'Kipp nach vorne':'Kipp nach hinten');
  if(keyMode)return{rechts:'Drück die Pfeiltaste rechts',links:'Drück die Pfeiltaste links',beides:`Drück ${cfg.invert?'runter':'hoch'} und seitlich zugleich`}[r]||(v?'Drück die Pfeiltaste hoch':'Drück die Pfeiltaste runter');
  return{rechts:'Zieh den Finger nach rechts',links:'Zieh den Finger nach links',beides:`Zieh schräg nach ${cfg.invert?'unten':'oben'}`}[r]||(v?'Zieh den Finger nach oben':'Zieh den Finger nach unten')};
function flySchule(dt){
  st.dir+=wrap(get('a',st.s)-clamp(st.lat/260,-.6,.6)-st.dir)*.3*dt;step(st,inp[0],inp[1],dt);st.hit=null;time+=dt;
  const lo=Math.max(rimAt(0,st.s),rimAt(1,st.s))+140;if(st.h<lo)st.y+=(lo-st.h)*1.5*dt;
  if(st.s>FINISH-350){place(st,START,0,rimAt(0,START)+140);view.snap()}
  if(gut>0){gut-=dt;if(gut<=0&&lek>=UEB.length)endSchule();return}
  const u=UEB[lek];halt=u.f(inp[0],inp[1])?halt+dt:Math.max(0,halt-dt);if(halt>(u.t||.6)){halt=0;gut=1.3;lek++;ton.tor(lek>=UEB.length,lek);try{navigator.vibrate?.(30)}catch(e){}}
}
function endSchule(){cfg.schule=true;save();result=true;pause();ton.jubel(3);ergebnis(-1,'Du kannst fliegen','Jetzt geht es in die Schlucht. Dort zählt jeder Meter nah am Fels.',null,'Ab in die Schlucht',()=>{waehle(0);go()},'Nochmal üben',go)}
// München: Auftrag gegen die Uhr
function flyMuc(dt){
  const E=mis.entdecken;if(E)fakten(dt);
  if(dead>0){dead=Math.max(0,dead-dt);if(E){time+=dt;if(dead<=0){muc.respawn(st);view.snap();say('Weiter','',700)}return}if(dead<=0){reset();phase='count';count=3;zeroed=true}return}
  const c=st.chute;muc.step(st,inp[0],inp[1],dt);time+=dt;
  if(st.note){const n=muc.target(st).name,all=st.stage>=muc.M.steps.length,to=all?'Jetzt landen: '+n:'Weiter: '+n;if(st.note==='miss'){time+=5;say('Ring verfehlt','5 Sekunden Strafe. '+to,1600)}else{ton.tor(all,Math.min(12,st.stage-1));if(!E||all)say(st.note==='ring'?'Durch den Ring':'Geschafft',to,1400)}}
  if(st.chute>0&&!c)say('Schirm offen','Seitlich drehen, nach hinten bremsen, nach vorne schneller sinken',3500);
  if(st.hit){dead=1.6;falls++;beben();say({haus:'Aufgeprallt',tree:'Baumkontakt',lost:'Zu weit weg'}[st.hit],E&&st.stage?'Weiter am letzten Ring':'Zurück zum Absprung',1600);return}
  if(st.done||time>=muc.M.limit)endMuc();
}
// Sternentor: Tore, Absturz kostet Zeit, weiter geht es am letzten Tor
let combo=0;
function flyTraum(dt){
  if(dead>0){dead=Math.max(0,dead-dt);time+=dt;if(dead<=0){traum.respawn(st);view.snap();say('Weiter','',700)}return}
  const c=st.chute;traum.step(st,inp[0],inp[1],dt);if(!st.chute)time+=dt;
  if(st.note==='ring'){combo++;ton.tor(st.chute>0,Math.min(12,combo-1))}else if(st.note==='miss'){combo=0;const m=traum.S.miss;time+=m;say('Tor verfehlt',m===1?'1 Sekunde Strafe':m+' Sekunden Strafe',1100)}
  if(st.chute>0&&!c)say('Sternentor erreicht','',2500);
  if(st.hit){dead=1.3;falls++;combo=0;beben();say({haus:'Aufgeprallt',lava:'In die Lava gestürzt',wasser:'Ins Wasser gestürzt',lost:'Vom Weg abgekommen'}[st.hit],traum.S.back?'Drei Tore zurück':'Weiter am letzten Tor',1300);return}
  if(st.done)endTraum();
}

// Alpen: Ringe bis Neuschwanstein, nach einem Absturz geht es am letzten Ring weiter
function flyAlpen(dt){
  fakten(dt);
  if(dead>0){dead=Math.max(0,dead-dt);time+=dt;if(dead<=0){alpen.respawn(st);view.snap();say('Weiter','',700)}return}
  const c=st.chute;alpen.step(st,inp[0],inp[1],dt);time+=dt;const all=st.stage>=alpen.GATES.length;
  if(st.note==='ring'){combo++;ton.tor(all,Math.min(12,combo-1));if(all)say('Letzter Ring','Jetzt landen: '+alpen.M.goal.name,1800)}
  else if(st.note==='miss'){combo=0;time+=3;say('Ring verfehlt','3 Sekunden Strafe',1100)}
  else if(st.note==='bridge'){time=Math.max(0,time-10);ton.jubel(1);say('Unter der Marienbrücke','10 Sekunden Bonus',1800)}
  if(st.ort)say(st.ort,{[mis.ruhig?'Pöllatschlucht':'Loisachtal']:'Der Föhn schiebt dich, nach hinten kippen steigt',Marienbrücke:'Wer unten durchfliegt, spart 10 Sekunden'}[st.ort]||'',2200);
  if(st.chute>0&&!c)say('Schirm offen','Seitlich drehen, nach hinten bremsen, nach vorne schneller sinken',3500);
  if(st.hit){dead=1.3;falls++;combo=0;beben();say({fels:'Aufgeprallt',tree:'Baumkontakt',wasser:'Ins Wasser gestürzt',lost:'Vom Weg abgekommen'}[st.hit],'Weiter am letzten Ring',1300);return}
  if(st.done){const d=Math.hypot(st.x-alpen.M.goal.x,st.z-alpen.M.goal.z);if(st.done==='daneben')time+=10;ende(time,`${st.hitN} von ${alpen.GATES.length} Ringen, ${stuerze()}, ${st.done==='ziel'?`gelandet ${Math.round(d)} m neben der Zielmitte`:'daneben gelandet (10 Sekunden Strafe)'}.`)}
}

/* Freier Flug über München oder die Alpen: Orte entdecken, solange man mag. Wer über einen Ort fliegt, erfährt etwas über ihn, auch beim zweiten Mal */
let F=null,wart=[],gezeigt={},kette=0,fertig=0,randT=0,hochT=0;
const gesehen=f=>(wissen.anzahl(f.id)||0);
function freiNeu(){F=mis?.frei?frei.fluege(mis.region):null;wart=[];gezeigt={};kette=fertig=randT=hochT=0;for(const Z of[muc.ZEIGE,alpen.ZEIGE]){Z.da=F?.da||null;Z.ziel=null}}
const zeigeOrt=o=>{const f=infos(o).sort((a,b)=>gesehen(a)-gesehen(b))[0];wart.push(f);if(wart.length>3)wart.shift();gezeigt[o]=time};
function flyFrei(dt){
  const r0=st.rand;G.step(st,inp[0],inp[1],dt);time+=dt;kette-=dt;const{neu,hier,hoch}=F.schritt(st);G.ZEIGE.ziel=F.ziel;
  if(hoch&&!neu&&time>hochT){hochT=time+12;say('',`${hoch.name} liegt tief unter dir. Flieg weiter hinunter, um den Ort zu entdecken`,2600)}
  if(neu){const n=F.da.size;combo=kette>0?combo+1:0;kette=6;ton.tor(n===F.L.length,Math.min(12,combo));try{navigator.vibrate?.(25)}catch(e){}zeigeOrt(neu.name);if(!cfg.fakten)say(neu.name,`${n} von ${F.L.length} Orten entdeckt`,1500);if(n===F.L.length)fertig=14}
  else if(hier&&!tafel&&!wart.length&&time-(gezeigt[hier.name]??-99)>45)zeigeOrt(hier.name);
  if(tafel&&(tafel.rest-=dt*(wart.length&&tafel.rest<4?3:1))<=-.4)tafel=null;
  if(!cfg.fakten){tafel=null;wart=[]}else if(!tafel&&wart.length){const f=wart.shift();tafel={f,rest:11};wissen.merke(f.id)}
  if(st.rand&&!r0&&time>randT){randT=time+20;say('',mis.alp?'Hier endet die Karte, es geht zurück zu den Bergen':'Hier endet die Karte, es geht zurück zur Stadt',2200)}
  if(fertig>0&&(fertig-=dt)<=0){result=true;pause();ton.jubel(3);ergebnis(-1,`Alle ${F.L.length} Orte entdeckt`,`Du kennst dich jetzt aus. Du kannst weiter ${mis.alp?'über die Berge':'über die Stadt'} fliegen oder alle Orte noch einmal neu entdecken.`,null,'Weiterfliegen',()=>{result=false;go()},'Neu entdecken',()=>{frei.vergiss(mis.region);go()})}
}

/* Fakten zur Umgebung: in beiden Alpen-Missionen und im Stadtentdecker, jeweils kurz vor dem passenden Ort. Abschaltbar */
const mitFakten=m=>!!(m?.tour||m?.entdecken||m?.frei);
let folge=[],tafel=null; // was in diesem Flug noch kommt [Stelle, Fakt], was gerade eingeblendet ist
function faktenNeu(){tafel=null;folge=mis?.entdecken?wissen.auswahl(mis.id).map(([,,f],i)=>[i,f]):mis?.tour?wissen.auswahl(mis.id).map(([x,z,f])=>{const W=alpen.W;let b=1e18,k=0;for(let i=0;i<W.n;i++){const d=(W.x[i]-x)**2+(W.z[i]-z)**2;if(d<b){b=d;k=i}}return[Math.max(500,k*alpen.DS-700),f]}).sort((a,b)=>a[0]-b[0]):[]}
function fakten(dt){if(tafel&&(tafel.rest-=dt)<=-3)tafel=null;if(!cfg.fakten||st.chute){tafel=null;return}
  const E=mis.entdecken,p=E?(time<2.5?-1:st.stage):st.s; // in München zählt der letzte Ring, in den Alpen die Strecke
  while(folge.length&&p>folge[0][0]+(E?1:2600))folge.shift(); // zu spät, der Ort ist vorbei
  if(!tafel&&folge.length&&p>=folge[0][0]){const f=folge.shift()[1];tafel={f,rest:11};wissen.merke(f.id)}}
function tafelZeigen(){const an=!!tafel&&tafel.rest>0&&!(dead>0)&&cfg.fakten;muc.ZEIGE.tafel=alpen.ZEIGE.tafel=an;$('fakt').hidden=!an;$('hud').classList.toggle('mitfakt',an);if(an&&$('fakt').dataset.k!==tafel.f.id){$('fakt').dataset.k=tafel.f.id;$('f-titel').textContent=F?`${tafel.f.ort}: ${tafel.f.titel}`:tafel.f.titel;$('f-text').textContent=tafel.f.kurz}}
const artikel=f=>{const a=elem('article'),q=elem('a','','Quelle: '+f.quelle);q.href=f.url;q.target='_blank';q.rel='noopener';a.append(elem('h3','',f.titel),elem('p','',f.kurz+' '+f.mehr),q);return a};
// Freier Flug: besuchte Orte mit allem Wissenswerten, die offenen nur mit Namen
function buchFrei(m){const B=$('buch'),da=frei.besucht(m.region),L=frei.orte(m.region),z=L.filter(o=>!da.has(o.name));$('buch-t').textContent=`${da.size} von ${L.length} Orten entdeckt`;B.replaceChildren();
  for(const o of L)if(da.has(o.name))B.append(elem('h2','',o.name),...infos(o.name).map(artikel));
  if(z.length)B.append(elem('h2','','Noch zu entdecken'),elem('p','offen',z.map(o=>o.name).join(', ')));
  if(da.size){const b=elem('button','','Alle Orte neu entdecken');b.onclick=()=>{if(b.dataset.ja){frei.vergiss(m.region);if(F&&mis===m)freiNeu();buchFrei(m)}else{b.dataset.ja=1;b.textContent='Wirklich von vorn beginnen?'}};B.append(b)}B.scrollTop=0}
function buch(){const B=$('buch'),m=mission(want);if(m?.frei)return buchFrei(m);$('buch-t').textContent='Fakten zur Umgebung';B.replaceChildren();const S=wissen.stationen(mission(want)?.id),A=wissen.alle(S);for(const[ort]of S){B.append(elem('h2','',ort));for(const f of A)if(f.ort===ort)B.append(artikel(f))}B.scrollTop=0}

/* ---------- Ergebnis ---------- */
const stuerze=()=>falls===0?'ohne Absturz':falls===1?'ein Absturz':falls+' Abstürze',MED=['','Bronze','Silber','Gold'];
// n = Sterne, -1 blendet sie aus. haupt und zwei = Knöpfe mit Beschriftung und Aktion
function ergebnis(n,kopf,text,neu,ha,hf,za,zf){
  $('gross').hidden=n<0;$('gross').innerHTML=drei(n);$('gross').setAttribute('aria-label',n>0?MED[n]:'Keine Medaille');$('head').textContent=kopf;$('how').textContent=text;
  $('neu').hidden=!neu;if(neu)$('neu').textContent='Neuer Anzug: '+neu[0];
  $('r-main').textContent=ha;$('r-main').onclick=hf;$('r-two').textContent=za;$('r-two').onclick=zf;$('r-share').hidden=n<1;$('r-ein').hidden=$('r-liste').hidden=true;show('result')}
function ende(v,text){const e=eintragen(v),r=e.r,nx=e.n<3?[r.bronze,r.silber,r.gold][e.n]:0,next=ORDER[(ORDER.indexOf(level)+1)%ORDER.length]===SCHULE?0:ORDER[ORDER.indexOf(level)+1];
  result=true;pause();ton.jubel(e.n);
  const name=mis?.up?`${mis.name} (${traum.S.name})`:title(level);teil=`${MED[e.n]} in Schluchtflug, ${name}: ${wert(r.art,v)}.`;
  const t=`${text} ${e.rec?(e.old===undefined?'':'Neuer Bestwert. '):`Bestwert: ${wert(r.art,e.old)}. `}${e.n<3?`${MED[e.n+1]} gibt es ${r.art==='punkte'?`ab ${fmt(nx)} Punkten`:'bis '+wert(r.art,nx)}.`:''}`;
  const kopf=e.n?`${MED[e.n]}: ${wert(r.art,v)}`:wert(r.art,v),weiter=['Nächste Mission',()=>waehle(next)],noch=['Nochmal fliegen',go];
  ergebnis(e.n,kopf,t,e.neu,...(e.n>1?[...weiter,...noch]:[...noch,...weiter]));
  letzte={m:r.id,wert:r.art==='punkte'?Math.floor(v):v,sek:flug,marke};$('r-ein').hidden=$('r-liste').hidden=false}
const finish=()=>ende(pts,`Flugzeit ${clock(time)}, ${stuerze()}.`);
const endTraum=()=>ende(time,`${st.hitN} von ${traum.GATES.length} Toren, ${stuerze()}.`);
function endMuc(){const d=Math.hypot(st.x-muc.M.goal.x,st.z-muc.M.goal.z);
  if(st.done==='ziel')return muc.M.art==='abstand'?ende(d,`Gelandet nach ${clock(time)} Minuten.`):ende(time,`Gelandet, ${Math.round(d)} m neben der Zielmitte${mis.entdecken?', '+stuerze():''}.`);
  if(mis.entdecken)return ende(time+10,`${stuerze()[0].toUpperCase()+stuerze().slice(1)}, daneben gelandet (10 Sekunden Strafe).`);
  result=true;pause();ergebnis(0,st.done?'Daneben gelandet':'Zeit abgelaufen',st.done?`Du warst ${Math.round(d)} m von der Zielmitte entfernt. Der Schirm öffnet sich, sobald du tief genug am Ziel bist.`:`Du hattest ${clock(muc.M.limit)} Minuten. Nach ${cfg.invert?'hinten':'vorne'} kippen macht schneller, die Aufwinde bringen die Höhe zurück.`,null,'Nochmal fliegen',go,'Andere Mission',()=>waehle(want))}
$('r-share').onclick=async()=>{const url=location.origin+location.pathname,text=teil+' Schaffst du das auch?';
  try{if(navigator.share){await navigator.share({title:'Schluchtflug',text,url});return}}catch(e){if(e.name==='AbortError')return}
  try{await navigator.clipboard.writeText(text+' '+url);$('r-share').textContent='Kopiert';setTimeout(()=>$('r-share').textContent='Teilen',1800)}catch(e){$('how').textContent=text+' '+url}};

/* ---------- Bestenlisten: eintragen und anschauen ---------- */
const LISTEN=ORDER.filter(l=>l!==SCHULE&&!ALL[l]?.frei).flatMap(l=>ALL[l]?.up?traum.STUFEN.map(s=>({id:s.id,art:'zeit',name:`${ALL[l].name}, ${s.name}`})):[ALL[l]||SCHLUCHT]);
const genau=(art,v)=>art==='zeit'?clock(v)+','+Math.floor(v*10+1e-6)%10:wert(art,v),elem=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};
let wahlM='schlucht',bereich=rang.ONLINE?'welt':'geraet',anfrage=0,neuPlatz=null;
$('e-land').append(...rang.LAENDER.map(([c,n])=>{const o=elem('option','',`${rang.flagge(c)} ${n}`);o.value=c;return o}));
$('l-mission').append(...LISTEN.map(r=>{const o=elem('option','',r.name);o.value=r.id;return o}));
$('b-liste').onclick=()=>{wahlM=regel(want).id;if(want===SCHULE||mission(want)?.frei)wahlM='schlucht';neuPlatz=null;hin('liste')()};
$('r-liste').onclick=()=>{wahlM=letzte.m;neuPlatz=null;hin('liste')()};
$('r-ein').onclick=()=>{const r=LISTEN.find(r=>r.id===letzte.m),i=rang.ich();$('e-was').textContent=`${r.name}: ${genau(r.art,letzte.wert)}`;$('e-name').value=i.name;$('e-land').value=i.land;$('e-text').textContent=rang.ONLINE?'Name, Land und Ergebnis sind für alle sichtbar. Nimm gern einen Spitznamen.':'Der Eintrag bleibt auf diesem Gerät.';$('e-ok').disabled=false;hin('eintrag')()};
$('eintrag').onsubmit=async ev=>{ev.preventDefault();const name=rang.sauber($('e-name').value),land=$('e-land').value,f=letzte;if(!rang.erlaubt(name)){$('e-text').textContent='Der Name braucht 2 bis 16 Zeichen, erlaubt sind Buchstaben, Ziffern, Punkt und Bindestrich.';return}
  $('e-name').blur();$('e-ok').disabled=true;$('e-text').textContent='Wird eingetragen';const e=await rang.eintragen({...f,name,land});$('e-ok').disabled=false;ton.knopf();
  if(e.fehler==='name'){$('e-text').textContent='Dieser Name geht leider nicht. Nimm bitte einen anderen.';return}
  $('r-ein').hidden=true;wahlM=f.m;bereich=e.platz?'welt':'geraet';neuPlatz=e;if($('menu').dataset.view==='eintrag'){back='result';show('liste')}};
$('l-mission').onchange=()=>{wahlM=$('l-mission').value;neuPlatz=null;liste()};
for(const b of $('l-art').children)b.onclick=()=>{bereich=b.dataset.b;neuPlatz=null;ton.knopf();liste()};
async function liste(){const nr=++anfrage,r=LISTEN.find(r=>r.id===wahlM),L=$('l-zeilen'),laender=bereich==='laender';$('l-mission').value=wahlM;$('l-mission').hidden=laender;$('l-art').hidden=!rang.ONLINE;$('l-land').textContent=rang.landName(rang.ich().land);
  for(const b of $('l-art').children)b.setAttribute('aria-pressed',b.dataset.b===bereich);
  const kopf=t=>{$('l-kopf').textContent=t};L.replaceChildren();kopf('Lädt');let d;try{d=await rang.holen(bereich,wahlM)}catch(e){if(nr===anfrage)kopf('Die Liste ist gerade nicht erreichbar. Unter „Gerät“ siehst du deine eigenen Einträge.');return}if(nr!==anfrage)return;
  if(laender){kopf(d.liste.length?'Erste Plätze und Plätze unter den besten drei, über alle Missionen gezählt':'Noch keine Einträge. Hol den ersten für dein Land.');
    d.liste.forEach((z,i)=>{const e=elem('li');e.append(elem('b','num',i+1),elem('span','fl',rang.flagge(z.land)),elem('span','n',rang.landName(z.land)),elem('small','',`${z.podest}× unter den ersten drei`),elem('span','num w',`${z.erste}× Platz 1`));L.append(e)});return}
  const ich=neuPlatz?.platz?`Du bist auf Platz ${neuPlatz.platz} von ${neuPlatz.von}`:neuPlatz?.warum?neuPlatz.warum:'';
  kopf(ich||(d.liste.length?(bereich==='geraet'?'Einträge auf diesem Gerät':bereich==='woche'?'Bestwerte, die in den letzten sieben Tagen aufgestellt wurden':`${fmt(d.von)} ${d.von===1?'Eintrag':'Einträge'}${d.von>100?', die besten 100':''}`):'Noch keine Einträge. Flieg die Mission und trag dich als Erstes ein.'));
  let ziel=null;d.liste.forEach(z=>{const e=elem('li',z.ich?'ich':''),[j,m,t]=z.tag.split('-');e.append(elem('b','num p'+z.p,z.p),elem('span','fl',rang.flagge(z.land)),elem('span','n',z.name),elem('small','',`${rang.landName(z.land)}, ${+t}.${+m}.${j}`),elem('span','num w',genau(r.art,z.wert)));e.querySelector('.fl').title=rang.landName(z.land);L.append(e);if(z.ich&&!ziel)ziel=e});
  if(neuPlatz&&ziel)ziel.scrollIntoView({block:'center'});else L.parentElement.scrollTop=0}

/* ---------- Anzeigen im Flug ---------- */
const gg=(()=>{const c=$('gauge'),r=Math.min(3,devicePixelRatio||1);c.width=c.height=112*r;const g=c.getContext('2d');g.scale(r,r);return g})();
const set=(id,t)=>{const e=$(id);if(e.textContent!==t)e.textContent=t};
// Welche Medaille ist noch drin?
function ziel(){const r=regel(level);if(F)return F.da.size<F.L.length?'Orte entdeckt':'Alle Orte entdeckt';if(level===SCHULE)return'Übung '+Math.min(UEB.length,lek+1)+' von '+UEB.length;
  if(r.art==='abstand')return'Triff die Mitte';
  if(r.art==='punkte'){const n=sterne(r,pts);return n===3?'Gold sicher':`${MED[n+1]} ab ${fmt([r.bronze,r.silber,r.gold][n])}`}
  const n=sterne(r,time);return n?`${MED[n]} bis ${clock([0,r.bronze,r.silber,r.gold][n])}`:'Flieg ins Ziel'}
let kartenBild=0; // die kleine Karte wird nur bei jedem fünften Bild neu gezeichnet
function hud(now){
  const T=mis?.up,A=mis?.tour,S=level===SCHULE;
  set('kmh',String(Math.round((st.v+(st.wind||0))*3.6)));set('alt',T?st.stage+' von '+traum.GATES.length+' Toren':Math.max(0,Math.round(st.h))+' m über Grund'+(A&&!tafel?', Ring '+Math.min(alpen.GATES.length,st.stage+1)+'/'+alpen.GATES.length:mis?.entdecken&&!tafel&&!st.chute?', Ring '+Math.min(muc.M.steps.length,st.stage+1)+'/'+muc.M.steps.length:''));set('pts',F?`${F.da.size} / ${F.L.length}`:mis?clock(time):S?'Flugschule':fmt(pts));set('best',ziel());
  tafelZeigen();const C=mis?.entdecken||F;$('karte').hidden=!(A&&cfg.strecke||C&&cfg.karte)||!!st.chute;$('karte').classList.toggle('stadt',!!C);muc.ZEIGE.karte=alpen.ZEIGE.karte=!!C&&!$('karte').hidden;$('hud').classList.toggle('stadtkarte',muc.ZEIGE.karte);if(!$('karte').hidden&&kartenBild++%5===0)C?zeichneStadt($('karte'),st,false,city.karte,mis.region,F):zeichneKarte($('karte'),st,false);
  $('goal').hidden=!mis||F&&!F.ziel;if(!$('goal').hidden){const t=F?F.ziel:G.target(st),dx=t.x-st.x,dz=t.z-st.z,a=wrap(Math.atan2(dx,-dz)-st.dir);set('aim',t.name+' '+(berge(mis)&&Math.hypot(dx,dz)>995?(Math.hypot(dx,dz)/1000).toFixed(1).replace('.',',')+' km':Math.round(Math.hypot(dx,dz)/10)*10+' m'));$('arrow').style.transform=`rotate(${a}rad)`}
  $('done').style.width=clamp(F?F.da.size/F.L.length*100:T?st.s/traum.LEN*100:A?st.s/alpen.LEN*100:mis?(mis.entdecken?st.stage/muc.M.steps.length:time/muc.M.limit)*100:S?lek/UEB.length*100:(st.s-START)/(FINISH-START)*100,0,100)+'%';
  set('near',phase==='run'&&!S&&!F&&!dead&&!st.chute&&st.clear<NEAR?Math.max(1,Math.round(st.clear))+' m'+(!mis&&mult>=2?'  ×'+Math.floor(mult):''):'');
  $('fade').style.opacity=dead>0?clamp((1.5-dead)*1.6,0,1)*(dead<.12?dead/.12:1)*.9:0;
  $('skip').hidden=!S;$('zero').hidden=!kipp();
  // Kippanzeige: Linie = Schräglage, Punkt = Neigung. Oben Sturz, unten Abfangen
  const g=gg,c=phase==='count'?[0,0]:controls();g.clearRect(0,0,112,112);g.fillStyle='#35160ee0';g.beginPath();g.arc(56,56,54,0,7);g.fill();
  g.fillStyle='#fff';g.font='600 13px Saira,sans-serif';g.textAlign='center';g.fillText(F?'Sinken':'Sturz',56,20);g.fillText(F?'Steigen':'Abfangen',56,100);
  g.fillStyle='#ffffff2e';g.beginPath();g.arc(56,56,5,0,7);g.fill();
  g.save();g.translate(56,56-c[1]*28);g.rotate(c[0]*1.1);g.strokeStyle=c[1]>.15?'#ffd7a3':'#fff';g.lineWidth=5;g.lineCap='round';g.beginPath();g.moveTo(-30,4);g.lineTo(0,-3);g.lineTo(30,4);g.stroke();g.restore();
  $('lost').hidden=!kipp()||alive();
  let t='',s='';
  if(phase==='count'){t=count>0?String(Math.ceil(count)):'';s=kipp()?'Halte das Handy quer und so, wie du geradeaus fliegen willst':keyMode&&!cfg.finger?'Steuere mit den Pfeiltasten oder zieh mit der Maus':'Leg den Finger irgendwo auf und zieh ihn zum Steuern';
    if(kipp()&&tilt.raw&&Math.abs(tilt.raw[1])>.75){t='Handy quer halten';s='Dann übernimmst du'}}
  else if(S){if(gut>0){t=lek>=UEB.length?'Bestanden':'Gut';s=UEB[lek-1].s}else{t=anweisung(UEB[lek].r);s=lek===4?'Beides gleichzeitig, kurz halten':'Kurz so halten'}}
  else if(!mis&&st.chute>0&&!dead){t='Geschafft';s='Der Schirm ist offen'}
  else if(flash&&now<flash.end){t=flash.t;s=flash.s}
  const key=t+'|'+s;if($('msg').dataset.k!==key){$('msg').dataset.k=key;$('msg').textContent=t;if(s){const e=document.createElement('small');e.textContent=s;$('msg').append(e)}}
}
const klang=()=>ton.tick({welt:mis?(mis.up?'traum':berge(mis)?'schlucht':'stadt'):'schlucht',fliegt:phase!=='menu',spannung:phase==='run'?clamp((st.v-25)/35,0,.7)+clamp(1-st.clear/NEAR,0,1)*.3:0,wind:phase!=='menu'&&!dead,tempo:clamp((st.v+(st.wind||0)*.25-15)/55,0,1.2),nah:clamp(1-st.clear/NEAR,0,1)});

/* ---------- Menü ---------- */
let back='home';
function show(v){const C=!!(mis?.entdecken||mis?.frei);$('gkarte').hidden=v!=='pause'||!(mis?.tour||C);$('gkarte').classList.toggle('stadt',C);$('app').classList.toggle('mitkarte',C);const m=$('menu');m.dataset.view=v;for(const s of m.children)s.hidden=s.dataset.v!==v;if(v==='home')karten();if(v==='settings')showSets();if(v==='suit')anzugMenue();if(v==='liste')liste();if(v==='buch')buch()}
const hin=v=>()=>{back=$('menu').dataset.view;show(v);ton.knopf()};
$('b-suit').onclick=hin('suit');$('b-set').onclick=$('p-set').onclick=hin('settings');$('b-info').onclick=hin('info');$('b-buch').onclick=hin('buch');
for(const b of document.querySelectorAll('[data-back]'))b.onclick=()=>show(back);
$('karten').innerHTML=ORDER.map(l=>`<button class="karte" data-l="${l}" style="background-image:url(${bild(l)})"><span>${title(l)}</span></button>`).join('');
for(const b of $('karten').children)b.onclick=()=>{ton.start();ton.knopf();waehle(+b.dataset.l)};
function karten(){ // Karten, Beschreibung und Startknopf auf den aktuellen Stand bringen
  $('summe').innerHTML=`<svg class="s" aria-hidden="true"><use href="#stern"/></svg>${summe()} / ${MAXST}`;
  for(const b of $('karten').children){const l=+b.dataset.l;b.setAttribute('aria-pressed',l===want);b.querySelector('.st,em')?.remove();
    b.insertAdjacentHTML('beforeend',l===SCHULE?(cfg.schule?'<em>Bestanden</em>':''):mission(l)?.frei?(([a,b])=>`<em>${a} von ${b}</em>`)(frei.stand(mission(l).region)):mission(l)?.up?`<em>${stern(l)} von 12 <svg class="s"><use href="#stern"/></svg></em>`:`<i class="st" role="img" aria-label="${stern(l)} von 3 Sternen">${drei(stern(l))}</i>`)}
  const m=mission(want),r=regel(want),S=want===SCHULE;$('name').textContent=title(want);
  $('text').textContent=S?'Lerne in einer Minute, wie du kippst, stürzt und abfängst. Abstürzen kannst du hier nicht.':(m||SCHLUCHT).text+(m&&!m.up&&!m.tour&&!m.frei?' Helle Aufwinde tragen dich hoch.':'');
  const b=bests[key(r)];$('ziele').innerHTML=S?'':m?.frei?`<span><i style="background:#37b45a"></i>${frei.stand(m.region)[0]} von ${frei.stand(m.region)[1]} Orten entdeckt</span>`:[['#ffc53d','gold'],['#d5dbe2','silber'],['#d08a4e','bronze']].map(([c,k])=>`<span><i style="background:${c}"></i>${wert(r.art,r[k])}</span>`).join('')+(b===undefined?'':`<span>Dein Bestwert: ${wert(r.art,b)}</span>`);
  $('b-buch').hidden=!mitFakten(m);$('b-buch').textContent=m?.frei?'Orte ansehen':'Fakten nachlesen';$('stufen').hidden=!m?.up;[...$('stufen').children].forEach((b,i)=>b.setAttribute('aria-pressed',i===cfg.stufe));
  if(!busy)$('start').textContent=S?'Losfliegen':want===level?(m?.frei?'Losfliegen':'Abspringen'):`${m.up?'Fantasiewelt':berge(m)?'Alpen':m.region==='alt'?'Altstadt':'Olympiapark'} laden (${Math.round((m.up?TRAUM:m.alp?SIZE_FREI:m.tour?ALPEN:Object.values(SIZES[m.region]).reduce((a,b)=>a+b))/1000)} MB)`}
traum.setStufe(clamp(cfg.stufe|0,0,3));
$('stufen').innerHTML=traum.STUFEN.map(s=>`<button>${s.name}</button>`).join('');
[...$('stufen').children].forEach((b,i)=>b.onclick=()=>{if(busy)return;cfg.stufe=i;traum.setStufe(i);save();ton.knopf();waehle(want)});
const anziehen=()=>{const a=ANZUEGE[cfg.anzug]||ANZUEGE[0];view?.setAnzug(a[1],cfg.anzug===5)};
function anzugMenue(){const n=summe();$('anzuege').innerHTML=ANZUEGE.map((a,i)=>`<button class="anzug" aria-pressed="${i===cfg.anzug}" ${a[3]>n?'data-zu':''}><i style="background:${a[2]}"></i><span>${a[3]>n?`<svg class="s"><use href="#stern"/></svg>${a[3]}`:a[0]}</span></button>`).join('');
  $('a-text').textContent=n>=MAXST?'Du hast alle Anzüge freigeschaltet.':`Du hast ${n} von ${MAXST} Sternen. Gold bringt drei, Silber zwei, Bronze einen.`;
  [...$('anzuege').children].forEach((b,i)=>b.onclick=()=>{if(ANZUEGE[i][3]>n){$('a-text').textContent=`${ANZUEGE[i][0]} bekommst du ab ${ANZUEGE[i][3]} Sternen. Du hast ${n}.`;return}cfg.anzug=i;save();anziehen();ton.knopf();anzugMenue()})}
let meldeAktion=null;
function note(t,a,f){$('note').hidden=!t;$('n-text').textContent=t||'';$('n-a').hidden=!a;$('n-a').textContent=a||'';meldeAktion=f}
$('n-a').onclick=()=>{const f=meldeAktion;note('');f?.()};$('n-b').onclick=()=>note('');

/* ---------- Ablauf ---------- */
function layout(){ // im Hochformat wird das Spiel selbst gedreht, so stört die Displaydrehung nicht
  const W=innerWidth,H=innerHeight,rot=began&&H>W?(tilt.hold===270?-90:90):0,w=rot?H:W,h=rot?W:H,a=$('app');grad=rot;
  a.style.width=w+'px';a.style.height=h+'px';a.style.transform=`translate(-50%,-50%) rotate(${rot}deg)`;
  a.classList.toggle('wide',w>h*1.15);a.classList.toggle('rot',!!rot);view?.resize(w,h);
}
addEventListener('resize',()=>{if(document.activeElement!==$('e-name'))layout()});$('e-name').onblur=()=>setTimeout(layout,300); // die Bildschirmtastatur soll das Spiel nicht umbauen
const wait=ms=>new Promise(r=>setTimeout(r,ms));
let lock=null;
async function stayAwake(){
  try{lock=await navigator.wakeLock.request('screen');return}catch(e){}
  try{const v=$('awake');if(!v.src)v.src=AWAKE;await v.play()}catch(e){}
}
const HILFE='Es kommen keine Daten vom Lagesensor an. Öffne das Spiel direkt in Chrome oder Safari, nicht in der Vorschau einer anderen App, und erlaube den Zugriff auf Bewegungsdaten. Du kannst auch mit dem Finger steuern.';
let busy=false;
async function go(){
  if(busy||!view)return;if(want!==level)return load();busy=true;note('');ton.start();const label=$('start').textContent;$('start').textContent='Sensor wird geprüft';
  try{
    if(!alive()&&kipp()){
      // Die Abfragen müssen direkt am Tippen hängen, sonst lehnt das iPhone sie ab
      const fragen=[self.DeviceMotionEvent,self.DeviceOrientationEvent].map(E=>{try{return E?.requestPermission?.()?.catch?.(()=>0)}catch(e){}});
      await Promise.all(fragen);listen();
      for(const t=performance.now();performance.now()-t<2000&&!alive();)await wait(100);
      if(!alive()){if(matchMedia('(pointer:fine)').matches)keyMode=true;
        else{note(HILFE,'Mit dem Finger steuern',()=>{cfg.finger=true;save();go()});return}}
    }
    try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen({navigationUI:'hide'})}catch(e){}
    try{await screen.orientation.lock('landscape')}catch(e){}
    stayAwake();
    if(!began||result)reset();if(level!==SCHULE&&!F&&!marke&&flug===0)marke=rang.startmarke(regel(level).id);
    began=true;phase='count';count=3;auto={};findHold();view.snap();$('menu').hidden=true;$('hud').hidden=false;layout();
  }finally{busy=false;if(phase==='menu')$('start').textContent=label}
}
function pause(){if(phase==='menu')return;phase='menu';los();$('hud').hidden=true;$('menu').hidden=false;if(!result){$('p-name').textContent=title(level)+(mis?.up?', '+traum.S.name:'');show('pause');if(mis?.tour)zeichneKarte($('gkarte'),st,true);grosseKarte()}
  try{lock?.release();lock=null;$('awake').pause()}catch(e){}}
// Große Stadtkarte in der Pause. Im freien Flug wählt ein Tipp auf einen Ort, wohin der Pfeil zeigt
function grosseKarte(t){if(!mis?.entdecken&&!F)return;zeichneStadt($('gkarte'),st,true,city.karte,mis.region,F);if(F)$('p-name').textContent=t||`${F.da.size} von ${F.L.length} Orten entdeckt. Tippe auf der Karte auf einen Ort, dann zeigt dir der Pfeil den Weg.`}
$('gkarte').onclick=e=>{if(!F)return;const n=ortBei($('gkarte'),mis.region,e.offsetX,e.offsetY);if(!n)return;ton.knopf();const neu=F.waehle(n);G.ZEIGE.ziel=F.ziel;grosseKarte(neu?`Der Pfeil zeigt jetzt zu: ${n}.`:`${n}: Hier warst du schon.`)};
$('start').onclick=$('resume').onclick=go;
$('again').onclick=()=>{reset();go()};
$('pause').onclick=pause;$('skip').onclick=()=>{cfg.schule=true;save();phase='run';pause();waehle(0)};
$('p-home').onclick=$('r-home').onclick=()=>waehle(level);
$('zero').onclick=()=>{setZero();say('Nullstellung gesetzt','Diese Haltung ist jetzt geradeaus')};
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();ton.ruhe()}else ton.weiter()});
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&phase==='run')pause()});

// Mission wählen. Ein Gebiet wird erst auf Knopfdruck geladen, weil es groß ist
function apply(l){const m=mission(l);level=want=l;mis=m;zeigen();G=m?.up?traum:berge(m)?alpen:muc;if(m){if(berge(m))alpen.setMission(m);else if(!m.up)muc.setMission(m);city.setup()}view.setLevel(m?city:null);began=false;phase='menu';reset();layout()}
function waehle(l){
  if(busy||!view)return;want=l;note('');const m=mission(l);
  if(!m||passt(m))apply(l);else if(began){began=false;result=false;layout()}
  show('home');$('karten').querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'center'});
}
async function load(){
  if(busy)return;busy=true;note('');const b=$('start'),l=want,m=mission(l),alle=[...$('karten').children,...$('stufen').children,b];for(const x of alle)x.disabled=true;let gut=false;
  try{if(city){if(mis)apply(0);const c=city;city=null;c.dispose()}want=l;karten();
    const p=t=>p=>{b.textContent=p<1?'Lädt '+Math.round(p*100)+' %':t};b.textContent='Lädt 0 %';
    city=await(m.up?createTraum(view,p('Welt wird aufgebaut')):berge(m)?createAlpen(view,p('Berge werden aufgebaut'),!!m.alp):createCity(view,m.region,p('Stadt wird aufgebaut')));apply(l);gut=true;
  }catch(e){console.error(e);want=l}
  finally{busy=false;for(const x of alle)x.disabled=false;karten()}
  if(!gut)note('Die Welt konnte nicht geladen werden. Prüfe die Verbindung.','Noch einmal versuchen',load);
}

let last=performance.now(),zahl=0;
function frame(now){
  requestAnimationFrame(frame);
  tick(Math.min(.1,Math.max(0,(now-last)/1000)),now);last=now;
}
function tick(dt,now){
  const n=Math.ceil(dt/.017)||1;
  if(phase==='count'){
    const h=tilt.hold;findHold();if(h!==tilt.hold)layout();
    const upright=kipp()&&tilt.raw&&Math.abs(tilt.raw[1])>.75,wait=upright||(kipp()&&!alive());
    if(wait)count=3;else{count-=dt;
      // Der Anflug läuft von selbst, bei null übernimmst du
      if(!mis&&level!==SCHULE&&!dead&&!st.chute)for(let i=0;i<n;i++){const[a,b]=pilot(st,auto);step(st,a,b,dt/n,view.hits);if(st.hit){place(st,...[STARTS[cp][0],0,STARTS[cp][1]]);auto={};view.snap()}}}
    const z=Math.ceil(count);if(z!==zahl){zahl=z;if(z>0&&z<3)ton.zaehler()}
    if(count<=0){if(!zeroed)setZero();zeroed=false;phase='run';ton.zaehler(1);F?say('','Flieg über die weißen Namen. Grün heißt: Hier warst du schon.',3500):mis?say('Los!',mis.up?'Triff jedes Tor':mis.tour?'Folge den Ringen ins Tal':(st.stage?'Weiter: ':'Erstes Ziel: ')+muc.target(st).name,1600):say('Du fliegst','',900)}
  }
  else if(phase==='run'){const c=controls();inp=c;for(let i=0;i<n&&phase==='run';i++){flug+=dt/n;fly(dt/n)}}
  else if(!began&&mis){for(let i=0;i<n;i++){const[a,b]=G.pilot(st,auto);G.step(st,a,b,dt/n);if(st.hit||st.done||st.chute){G.place(st);auto={}}}}
  else if(!began){for(let i=0;i<n;i++){const[a,b]=pilot(st,auto);step(st,a,b,dt/n,view.hits);if(st.hit||st.chute>0){place(st,START);auto={}}}}
  view.draw(st,phase==='menu'&&began||(mis||level===SCHULE)&&phase==='count'?0:dt,began&&!result?'run':'menu');if(phase==='run')view.tune(dt);if(phase!=='menu')hud(now);klang();
}
// Stummes Mini-Video, das den Bildschirm wach hält, wo es keine Wake-Lock-Schnittstelle gibt
const AWAKE='data:video/webm;base64,GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQRChYECGFOAZwEAAAAAAASqEU2bdLlNu4tTq4QVSalmU6yBbk27i1OrhBZUrmtTrIGTTbuLU6uEH0O2dVOsgdRNu4xTq4QcU7trU6yCBJjsrgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVSalmoCrXsYMPQkBEiYREr3zNTYCGQ2hyb21lV0GGQ2hyb21lFlSua7yuuteBAXPFh0qqKTXsDN+DgQFV7oEBhoVWX1ZQOOCdsIEguoEgU8CBAVWwkFWxgQFVuYECVbqBDVW7gQEfQ7Z1AQAAAAAAA7jngQCg0qGlgQAAAFACAJ0BKiAAIAAABwiFhYiZhIgBJBAAPIeeTgD+/7qRQHWhqKam7oEBpaFQAgCdASogACAAAAcIhYWImYSIASQQADyHnk4A/v+6gwCgu6GagQBjANEBAAAQCSAAwADyv6BgAHzA/v+6/0B1oZmml+6BAaWS0QEAABAJIADAAMLBf6AAQ4AA+4EAoLuhmoEAyADRAQAAEAkgAMAA8r+gYAB8wP7/upFAdaGZppfugQGlktEBAAAQCSAAwADCwX+gAEOAAPuBY6C7oZqBASwA0QEAABAJIADAAPK/oGAAfMD+/7r/QHWhmaaX7oEBpZLRAQAAEAkgAMAAwsF/oABDgAD7gcigvKGagQGQANEBAAAQCSAAwADyv6BgAHzA/v+6kUB1oZmml+6BAaWS0QEAABAJIADAAMLBf6AAQ4AA+4IBLKC8oZqBAfUA0QEAABAJIADAAPK/oGAAfMD+/7r/QHWhmaaX7oEBpZLRAQAAEAkgAMAAwsF/oABDgAD7ggGQoLyhmoECWQDRAQAAEAkgAMAA8r+gYAB8wP7/upFAdaGZppfugQGlktEBAAAQCSAAwADCwX+gAEOAAPuCAfWgvKGagQK9ANEBAAAQCSCjAAPK/oGAAfMA/v+6/0B1oZmml+6BAaWS0QEAABAJIKMAAwsF/oABDgAA+4ICWaC8oZqBAyIA0QEAABAJIADAAPK/oGAAfMD+/7qRQHWhmaaX7oEBpZLRAQAAEAkgAMAAwsF/oABDgAD7ggK9oLyhmoEDhgDRAQAAEAkgAMAA8r+gYAB8wP7/uv9AdaGZppfugQGlktEBAAAQCSAAwADCwX+gAEOAAPuCAyKgvKGagQPqANEBAAAQCSAAwADyv6BgAHzA/v+6kUB1oZmml+6BAaWS0QEAABAJIADAAMLBf6AAQ4AA+4IDhqC8oZqBBE8A0QEAABAJIADAAPK/oGAAfMD+/7r/QHWhmaaX7oEBpZLRAQAAEAkgAMAAwsF/oABDgAD7ggPqoLyhmoEEswDRAQAAEAkgAMAA8r+gYAB8wP7/upFAdaGZppfugQGlktEBAAAQCSAAwADCwX+gAEOAAPuCBE+gvKGagQUXANEBAAAQCSAAwADyv6BgAHzA/v+6/0B1oZmml+6BAaWS0QEAABAJIADAAMLBf6AAQ4AA+4IEs6C8oZqBBXsA0QEAABAJIKMAA8r+gYAB8wD+/7qRQHWhmaaX7oEBpZLRAQAAEAkgAMAAwsF/oABDgAD7ggUXHFO7a427i7OBALeG94EB8YHU';
layout();want=level=cfg.schule?0:SCHULE;show('home');
createScene({canvas:$('view'),progress:p=>{$('l-bar').style.width=p*100+'%';$('l-text').textContent=p<1?'Lädt '+Math.round(p*100)+' %':'Schlucht wird aufgebaut'}}).then(v=>{
  view=v;v.setHigh(cfg.fine);anziehen();layout();v.setLevel(null);last=performance.now();requestAnimationFrame(frame);$('laden').classList.add('weg');setTimeout(()=>$('laden').remove(),700);
  $('view').addEventListener('webglcontextlost',()=>{pause();note('Die Grafik wurde vom Handy angehalten, meist weil der Speicher knapp ist. Stell die Grafik auf „sparsam“, wenn das öfter passiert.','Neu laden',()=>location.reload())});
}).catch(e=>{console.error(e);$('l-text').textContent='Das Spiel konnte nicht geladen werden. Prüfe die Verbindung und lade die Seite neu. Es braucht einen aktuellen Browser mit WebGL.'});
if('serviceWorker'in navigator){const alt=navigator.serviceWorker.controller;navigator.serviceWorker.register('sw.js').catch(()=>{});navigator.serviceWorker.addEventListener('controllerchange',()=>{if(alt&&phase==='menu'&&!began&&!busy)location.reload()})}
