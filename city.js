// München ohne Grafik: Gelände, Hindernisse, Aufwinde, Missionen. Koordinaten je Gebiet: x Ost, z Süd, y Höhe über 505 m, in Metern.
import {clamp,lerp,smooth} from './world.js';
import {fresh,move} from './flight.js';
import {ellipse,drin} from './ellipse.js';
// Gebiete: linke obere Ecke der 3 x 2 km mit genauen Daten, Mittelpunkt der Luftbildübersicht von 8 x 8 km
export const REGIONS={muc:{x0:-1400,z0:-1100,far:[-4200,-3100]},alt:{x0:-1500,z0:-1000,far:[-4000,-4000]}};
/* Eine Mission: Start auf einem Dach, dann path der Reihe nach, dann das Ziel.
   path: ['L',x,z] Aufwind, ['R',x,z,Höhe] Ring, ['P',x,z,Umkreis,Name,Seite] Ort anfliegen (mit Seite: erst dahinter gilt er)
   goal: Umkreis r in Metern oder oval = Innenraum des Olympiastadions. limit in Sekunden.
   art: was die Medaillen misst (zeit in Sekunden, abstand zur Zielmitte in Metern), darunter die Grenzen */
export const MISSIONS=[
 {id:'stadion',name:'Olympiastadion',region:'muc',limit:150,art:'zeit',gold:112,silber:126,bronze:150,start:{x:-1111,z:-167,roof:[-1135,-164],dir:1.52},
  text:'Spring vom Uptown-Hochhaus, flieg um den Olympiaturm und lande im Olympiastadion.',
  path:[['L',-740,-120],['L',-330,-50],['L',60,-160],['L',440,-150],['P',450,61,330,'Olympiaturm',[1,0]],['L',660,50],['L',440,270],['L',180,330]],goal:{x:-82,z:216,name:'Olympiastadion',oval:true}},
 {id:'ringe',name:'Ringflug',region:'muc',limit:190,art:'zeit',gold:134,silber:156,bronze:190,start:{x:462,z:88,h:185,dir:2.9},
  text:'Spring vom Olympiaturm, flieg durch alle Ringe und lande auf dem Olympiaberg.',
  path:[['R',500,270,140],['L',395,440],['R',180,480,110],['R',-20,420,95],['L',-230,330],['R',-330,110,120],['R',-200,-90,95],['L',20,-190],['R',250,-190,110],['R',460,-190,80],['L',625,-180],['R',735,90,92],['L',690,275],['L',500,480]],goal:{x:0,z:0,name:'Olympiaberg',r:25,peak:[400,560]}},
 {id:'punkt',name:'Punktlandung',region:'muc',limit:75,art:'abstand',gold:2,silber:5,bronze:11,start:{x:832,z:-190,roof:[860,-217],dir:3.9},
  text:'Spring vom BMW-Hochhaus und lande genau in der Zielscheibe am Olympiasee.',
  path:[['L',660,60]],goal:{x:401,z:332,name:'Zielscheibe',r:11}},
 {id:'altstadt',name:'Altstadtrunde',region:'alt',limit:200,art:'zeit',gold:142,silber:165,bronze:200,start:{x:-150,z:80,roof:[-117,92],dir:-1.0},
  text:'Spring von der Frauenkirche, flieg über Königsplatz, Theatinerkirche und Isartor und lande auf dem Marienplatz.',
  path:[['L',-330,-130],['L',-540,-420],['P',-683,-675,130,'Königsplatz'],['L',-420,-700],['L',-110,-520],['P',150,-308,120,'Theatinerkirche'],['L',330,-120],['L',520,190],['P',590,458,120,'Isartor'],['L',370,500]],goal:{x:104,z:239,name:'Marienplatz',r:22}},
 {id:'altringe',name:'Altstadt-Ringe',region:'alt',limit:200,art:'zeit',gold:132,silber:158,bronze:200,start:{x:100,z:325,roof:[145,322],dir:-1.75},
  text:'Spring vom Alten Peter, flieg durch die Ringe über der Altstadt und lande im Englischen Garten.',
  path:[['L',-30,358],['R',-220,400,110],['L',-400,385],['R',-540,260,120],['R',-615,50,95],['L',-560,-160],['R',-360,-330,115],['R',-110,-340,90],['L',90,-270],['R',290,-170,105],['L',440,-200],['R',590,-330,110],['L',670,-480],['R',760,-660,115]],goal:{x:925,z:-895,name:'Englischer Garten',r:30}}];
/* Entdecker-Mission: ruhige Runde ohne Zeitlimit, nach einem Absturz geht es am letzten Ring weiter. Breitere und höhere Aufwinde, damit Zeit zum Schauen bleibt.
   Die Fakten dazu stehen in stadtwissen.js */
export const ENTDECKER={id:'stadtwissen',name:'Stadtentdecker',region:'alt',entdecken:true,auf:75,limit:Infinity,art:'zeit',gold:235,silber:265,bronze:320,start:{x:-150,z:80,roof:[-117,92],dir:-1.35},
  text:'Eine ruhige Runde von der Frauenkirche über Königsplatz, Englischen Garten und Isar zum Marienplatz. Unterwegs erfährst du, was unter dir liegt.',
  path:[['L',-330,40],['R',-575,30,115],['L',-690,-190],['R',-690,-450,120],['L',-640,-720],['R',-390,-830,115],['L',-150,-720],['R',90,-480,120],['L',250,-290],['R',480,-250,115],['L',680,-390],['R',850,-600,120],['L',990,-780],['R',1130,-600,110],['L',1190,-330],['R',1200,-30,120],['L',1190,260],['R',1080,560,115],['L',900,790],['R',690,760,120],['L',590,600],['R',430,440,115],['L',270,490],['R',60,490,110],['L',-70,420]],goal:{x:104,z:239,name:'Marienplatz',r:22}};
/* Freier Flug: keine Ringe, keine Uhr, kein Absturz. Welche Orte es gibt, steht in orte.js, was man schon gesehen hat, in frei.js. rand = wie weit man fliegen kann (links, oben, rechts, unten) */
export const FREI=[
 {id:'frei-alt',name:'Freiflug Altstadt',region:'alt',frei:true,limit:Infinity,start:{x:-60,z:480,h:135,dir:-.1},rand:[-1400,-1600,1900,1100],path:[],goal:{x:104,z:239,name:'Marienplatz',r:22},
  text:'Entdecke die Stadt in Ruhe, ohne Uhr und ohne Absturz. Flieg über die Orte mit weißem Namen, dann erfährst du etwas über sie.'},
 {id:'frei-muc',name:'Freiflug Olympiapark',region:'muc',frei:true,limit:Infinity,start:{x:120,z:800,h:120,dir:0},rand:[-1400,-1100,1400,950],path:[],goal:{x:107,z:87,name:'Coubertinplatz',r:22},
  text:'Entdecke den Olympiapark und seine Nachbarn in Ruhe, ohne Uhr und ohne Absturz. Flieg über die Orte mit weißem Namen, dann erfährst du etwas über sie.'}];
const LT=185; // so hoch über Grund tragen die Aufwinde
let gr=null,ob=null,B=null,buckets=new Map();
export const ZEIGE={orte:true,tafel:false,karte:false,da:null,ziel:null}; // Einstellung: Namen von Gebäuden und Plätzen. tafel = unten steht gerade ein Fakt, dort keine Schilder. karte = rechts oben ist die Karte. Freier Flug: da = Menge der schon besuchten Namen, ziel = Ort, zu dem der Pfeil zeigt
export let M=MISSIONS[0]; // die gewählte Mission
export const setData=(region,ground,obst,trees)=>{B=REGIONS[region];gr=ground;ob=obst;buckets=new Map();for(const t of trees){const k=Math.floor(t[0]/30)*1000+Math.floor(t[2]/30);if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(t)}};
export function ground(x,z){const u=clamp((x-B.x0)/10,0,299.999),v=clamp((z-B.z0)/10,0,199.999),i=u|0,j=v|0,f=u-i,g=v-j,k=j*301+i;return ((gr[k]*(1-f)+gr[k+1]*f)*(1-g)+(gr[k+301]*(1-f)+gr[k+302]*f)*g)/100}
export function top(x,z){const i=Math.floor((x-B.x0)/2),j=Math.floor((z-B.z0)/2);const aus=i<0||j<0||i>1499||j>999;return aus&&M.frei&&FG?Math.max(ground(x,z),fern(x,z)):ground(x,z)+(aus?0:ob[j*1500+i]*1.2)}
// Häuser außerhalb der genauen Daten als grobes Raster, nur für den freien Flug. d = Blöcke aus fern.json
const FQ=4,FR=800;let FG=null,FN=0;
export function setFern(d,n){FN=Math.ceil((3000+2*FR)/FQ);const m=Math.ceil((2000+2*FR)/FQ),x0=B.x0-FR,z0=B.z0-FR;FG=new Int16Array(FN*m).fill(-999);
  for(let i=0;i<n;i++){const k=i*7,x=d[k]/2,z=d[k+1]/2,a=d[k+2]/4,b=d[k+3]/4,r=Math.hypot(a,b);if(x<x0-r||x>x0+FN*FQ+r||z<z0-r||z>z0+m*FQ+r)continue;const c=Math.cos(d[k+4]/100),s=Math.sin(d[k+4]/100),h=d[k+5]/10+d[k+6]/10;
    for(let v=Math.max(0,Math.floor((z-r-z0)/FQ));v<Math.min(m,(z+r-z0)/FQ);v++)for(let u=Math.max(0,Math.floor((x-r-x0)/FQ));u<Math.min(FN,(x+r-x0)/FQ);u++){const p=x0+(u+.5)*FQ-x,q=z0+(v+.5)*FQ-z;if(Math.abs(c*p+s*q)<a+2&&Math.abs(c*q-s*p)<b+2)FG[v*FN+u]=Math.max(FG[v*FN+u],h)}}}
const fern=(x,z)=>{const u=Math.floor((x-B.x0+FR)/FQ),v=Math.floor((z-B.z0+FR)/FQ);return u<0||v<0||u>=FN?-999:FG[v*FN+u]??-999};
export const solid=(x,y,z)=>y<top(x,z);
export function tree(x,y,z){const a=Math.floor(x/30),b=Math.floor(z/30);for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++)for(const t of buckets.get(i*1000+j)||[]){const u=(y-t[1])/t[3];if(u>=0&&u<.95&&Math.hypot(x-t[0],z-t[2])<t[3]*.26*(1-u*.6))return true}return false}
export function clearance(x,y,z){let c=y-top(x,z);for(const r of [4,8,12,16])for(let k=0;k<8;k++){if(r>=c)break;const a=k*Math.PI/4;if(solid(x+Math.cos(a)*r,y,z+Math.sin(a)*r))c=r}return Math.max(0,c)}

// Mission vorbereiten, sobald die Daten ihres Gebiets da sind
export function setMission(m){M=m;const g=m.goal;
  if(g.peak){let b=-99;const [px,pz]=g.peak;for(let x=px-250;x<=px+250;x+=5)for(let z=pz-250;z<=pz+250;z+=5){const h=ground(x,z);if(h>b){b=h;g.x=x;g.z=z}}delete g.peak}
  m.lifts=m.path.filter(p=>p[0]==='L').map(p=>({x:p[1],z:p[2],r:m.auf||48}));
  const at=i=>i<0?m.start:m.path[i]?{x:m.path[i][1],z:m.path[i][2]}:g;
  m.steps=[];m.path.forEach((p,i)=>{if(p[0]==='L')return;const o={x:p[1],z:p[2],ring:p[0]==='R'};if(o.ring){const a=at(i-1),b=at(i+1),l=Math.hypot(b.x-a.x,b.z-a.z);o.nx=(b.x-a.x)/l;o.nz=(b.z-a.z)/l;o.y=ground(o.x,o.z)+p[3];o.r=17;if(m.entdecken)ellipse(o,58,44,9,top);o.name='Ring '+(m.steps.length+1)}else Object.assign(o,{r:p[3],name:p[4],side:p[5]});m.steps.push(o)});
  // Vom höchsten Punkt des Startgebäudes in Absprungrichtung bis hinter die Dachkante
  const s=m.start;if(s.roof){let b=-99,q=s.roof;for(let x=q[0]-45;x<=q[0]+45;x+=2)for(let z=q[1]-45;z<=q[1]+45;z+=2){const h=top(x,z);if(h>b){b=h;s.x=x;s.z=z}}s.y=b+2.5;let d=0;while(d<45&&(d<4||top(s.x+Math.sin(s.dir)*d,s.z-Math.cos(s.dir)*d)>b-12))d++;s.x+=Math.sin(s.dir)*(d+1);s.z-=Math.cos(s.dir)*(d+1);delete s.roof}else if(s.h){s.y=ground(s.x,s.z)+s.h;delete s.h}
}
export function place(st){const s=M.start;Object.assign(st,fresh(),{x:s.x,z:s.z,dir:s.dir,v:24,gam:.42,s:0,stage:0,lift:0,done:null,note:null});st.y=s.y;st.h=st.y-ground(st.x,st.z);return st}
// Nach einem Absturz: am letzten Ring, Blick zum nächsten Punkt des Wegs
export function respawn(st){const n=st.stage,t=M.steps[n-1];if(!t)return place(st);place(st);const b=M.path[M.path.findIndex(p=>p[1]===t.x&&p[2]===t.z)+1];return Object.assign(st,{x:t.x,y:t.y+15,z:t.z,dir:b?Math.atan2(b[1]-t.x,t.z-b[2]):Math.atan2(t.nx,-t.nz),stage:n,h:t.y+15-ground(t.x,t.z)})}
export const target=st=>M.steps[st.stage]||M.goal;
// Abstand zur Zielmitte im Verhältnis zum erlaubten Bereich, bis 1 gilt es
export function inGoal(x,z){const e=x-M.goal.x,n=-(z-M.goal.z);if(!M.goal.oval)return Math.hypot(e,n)/M.goal.r;const s=e*.147-n*.989,q=e*.989+n*.147;return Math.hypot(s/90,q/62)/1.02}
// Freier Flug: ohne Kippen geradeaus auf gleicher Höhe, nach vorne sinken und schneller, nach hinten steigen und langsamer. Über Dächer hebt es dich, um Türme herum lenkt es dich
function stepFrei(st,steer,pitch,dt){
  st.p+=(pitch-st.p)*Math.min(1,dt*6);st.dive=Math.max(0,st.p);st.back=Math.max(0,-st.p);st.bank+=(steer-st.bank)*Math.min(1,dt*4.5);
  st.v+=(32+13*st.dive-9*st.back-st.v)*Math.min(1,dt*.9);st.dir+=st.v*Math.sin(st.bank)/46*dt;st.note=st.hit=null;st.chute=0;
  const wand=a=>{for(let d=10;d<=100;d+=10)if(top(st.x+Math.sin(a)*d,st.z-Math.cos(a)*d)>st.y+22)return d;return 110},w=wand(st.dir);
  if(w<110){st.seite||=wand(st.dir+.5)>=wand(st.dir-.5)?1:-1;st.dir+=st.seite*(.4+1.5*(1-w/110))*dt;st.bank+=st.seite*dt*1.5}else st.seite=0;
  const R=M.rand,rx=st.x<R[0]?1:st.x>R[2]?-1:0,rz=st.z<R[1]?1:st.z>R[3]?-1:0;st.rand=!!(rx||rz); // am Rand der Karte dreht es dich sanft zurück
  if(st.rand){let e=Math.atan2(rx*2+(M.goal.x-st.x)/2000,-(rz*2+(M.goal.z-st.z)/2000))-st.dir;e=Math.atan2(Math.sin(e),Math.cos(e));st.dir+=clamp(e,-1,1)*1.1*dt;st.bank+=clamp(e,-1,1)*3*dt}
  let gam=st.p>0?.55*st.p:.42*st.p;const g0=ground(st.x,st.z);gam=lerp(gam,Math.max(gam,.12),smooth(g0+250,g0+300,st.y));st.gam+=(gam-st.gam)*Math.min(1,dt*2.6);
  let soll=g0+22;for(let d=0;d<=90;d+=9){const t=top(st.x+Math.sin(st.dir)*d,st.z-Math.cos(st.dir)*d);if(t<=st.y+22)soll=Math.max(soll,t+10)}
  st.lift+=(clamp((soll-st.y)*1.3,0,24)-st.lift)*Math.min(1,dt*5);
  const cg=Math.cos(st.gam),x=st.x+Math.sin(st.dir)*cg*st.v*dt,z=st.z-Math.cos(st.dir)*cg*st.v*dt,y=st.y-Math.sin(st.gam)*st.v*dt*(st.gam>0?smooth(-2,14,st.y-soll):1)+st.lift*dt,t=top(x,z)+2.5;
  if(t-y>2.5){if(t-y>22)st.dir+=(st.seite||=1)*2.6*dt}else{st.x=x;st.z=z} // vor einer Wand hebt es dich erst darüber oder dreht dich weg
  st.y=t-y>2.5&&t-y<=22?Math.max(y,st.y+30*dt):Math.max(y,Math.min(top(st.x,st.z)+2.5,y+30*dt));st.h=st.y-ground(st.x,st.z);st.clear=clearance(st.x,st.y,st.z);
}
export function step(st,steer,pitch,dt){
  if(M.frei)return stepFrei(st,steer,pitch,dt);
  const x0=st.x,y0=st.y,z0=st.z;st.note=null;
  if(st.chute>0){ // am Schirm: seitlich drehen, nach vorne schneller sinken, nach hinten bremsen
    st.chute=Math.min(1,st.chute+dt/1.1);const k=smooth(.2,1,st.chute);
    st.p+=(pitch-st.p)*Math.min(1,dt*5);st.dive=st.back=0;st.bank+=(steer*.75-st.bank)*Math.min(1,dt*3.5);st.dir+=st.bank*1.35*dt;
    const vh=11+4.5*st.p,vs=5.2+(st.p>0?3.6:1.7)*st.p,v=Math.hypot(vh,vs);st.v+=(v-st.v)*Math.min(1,dt*lerp(1.2,3,k));st.gam+=(Math.atan2(vs,vh)-st.gam)*Math.min(1,dt*3);
    const cg=Math.cos(st.gam);st.x+=Math.sin(st.dir)*cg*st.v*dt;st.z-=Math.cos(st.dir)*cg*st.v*dt;st.y-=Math.sin(st.gam)*st.v*dt;
  }else{
    move(st,steer,pitch,dt,false,.22,.00125);
    let l=0;const h=st.y-ground(st.x,st.z);for(const a of M.lifts)l=Math.max(l,smooth(a.r,a.r*.45,Math.hypot(st.x-a.x,st.z-a.z)));l*=smooth(LT+(M.entdecken?55:25),LT-(M.entdecken?0:25),h);
    st.lift+=(l-st.lift)*Math.min(1,dt*6);st.y+=st.lift*27*dt;
  }
  const g=ground(st.x,st.z);st.h=st.y-g;st.clear=clearance(st.x,st.y,st.z);st.hit=null;
  const t=M.steps[st.stage];
  if(t){const dx=st.x-t.x,dz=st.z-t.z,D=Math.hypot(dx,dz);
    if(t.ring){const a=(x0-t.x)*t.nx+(z0-t.z)*t.nz,b=dx*t.nx+dz*t.nz; // Durchflug: Vorzeichenwechsel vor und hinter der Ringebene
      if(a<0&&b>=0&&D<(M.entdecken?260:130)){const f=a/(a-b),px=lerp(x0,st.x,f)-t.x,pz=lerp(z0,st.z,f)-t.z,py=lerp(y0,st.y,f)-t.y;st.note=(t.rx?drin(t,px,py,pz)<1:Math.hypot(px,py,pz)<t.r)?'ring':'miss';st.stage++}}
    else if(D<t.r&&(!t.side||dx*t.side[0]+dz*t.side[1]>8)){st.note='pass';st.stage++}}
  const d=Math.hypot(st.x-M.goal.x,st.z-M.goal.z);
  // Der Schirm öffnet sich von selbst, wenn alle Stationen geschafft sind und du tief genug am Ziel bist
  if(st.stage>=M.steps.length&&!st.chute&&d<175&&st.y-ground(M.goal.x,M.goal.z)<95)st.chute=.01;
  if(st.chute>0){if(st.y<=top(st.x,st.z)+1.1)st.done=inGoal(st.x,st.z)<=1?'ziel':'daneben';return}
  const w=Math.cos(st.bank)*.8,q=Math.sin(st.bank)*.8,cx=Math.cos(st.dir),cz=Math.sin(st.dir);
  if(solid(st.x,st.y-.35,st.z)||solid(st.x+cx*w,st.y-q,st.z+cz*w)||solid(st.x-cx*w,st.y+q,st.z-cz*w))st.hit='haus';
  else if(st.h<36&&tree(st.x,st.y,st.z))st.hit='tree';
  else if(st.x<B.x0+40||st.x>B.x0+2960||st.z<B.z0+40||st.z>B.z0+1960)st.hit='lost';
}
// Fliegt die Mission selbst: fürs Menü und zum Testen
export function pilot(st,m){
  if(M.frei){const t=ZEIGE.ziel;if(!t)return[.3,clamp((st.h-130)/80,-.4,.4)];let e=Math.atan2(t.x-st.x,st.z-t.z)-st.dir;e=Math.atan2(Math.sin(e),Math.cos(e));const D=Math.hypot(t.x-st.x,t.z-st.z);return[D<130&&Math.abs(e)>1.2?0:clamp(e*1.6,-1,1),clamp((st.h-95)/80,-.5,.5)]}
  const W=M.path;if(m.i===undefined)m.i=0;const near=p=>Math.hypot(st.x-p[1],st.z-p[2]);
  while(m.i<W.length&&(W[m.i][0]==='R'?M.steps.findIndex(s=>s.x===W[m.i][1]&&s.z===W[m.i][2])<st.stage:near(W[m.i])<(W[m.i][0]==='L'?30:W[m.i][5]?0:60)||W[m.i][5]&&st.x>W[m.i][1]-60))m.i++;
  const p=W[m.i],t=p?[p[1],p[2],p[0]==='R'?p[3]:110]:[M.goal.x,M.goal.z,st.chute?0:62],dx=t[0]-st.x,dz=t[1]-st.z,D=Math.hypot(dx,dz);let e=Math.atan2(dx,-dz)-st.dir;e=Math.atan2(Math.sin(e),Math.cos(e));
  if(p&&p[0]!=='R'&&D<95&&Math.abs(e)>1.1)m.i++;
  if(st.chute){const need=D/Math.max(4,(st.y-ground(M.goal.x,M.goal.z))/5.2);return[clamp(e*1.6,-1,1),clamp((need-11)/5,-1,1)]}
  const g=Math.atan2(st.y-ground(t[0],t[1])-t[2],D);return[clamp(e*2.6,-1,1),clamp((g-.22)/(g>.22?.7:.46),-.6,.8)]}
