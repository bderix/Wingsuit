// Mission "Sternentor": Strecke, Form der Welt und Flug. Ohne Grafik, wird auch beim Berechnen der Netze benutzt (werkzeuge/traum_bau.mjs).
import {clamp,lerp,smooth} from './world.js';
import {fresh} from './flight.js';
const RAD=Math.PI/180,DS=4;
/* ---------- Strecke: [Länge, Richtungsänderung in Grad, Neigung in Grad (positiv = abwärts), Gebiet] ---------- */
const SEG=[
 [110,0,16,'A'],[150,0,40,'A'],[110,0,0,'A'],[160,55,-30,'A'],[160,-65,14,'A'],[170,-60,32,'A'],[170,50,-28,'A'],[170,65,-24,'A'],[170,-60,32,'A'],[170,15,-32,'A'],[120,0,6,'A'],
 [430,25,54,'K'],[190,0,50,'K'],
 [110,0,6,'B'],[160,85,-24,'B'],[160,-90,26,'B'],[150,-55,-28,'B'],[150,65,26,'B'],[160,75,-28,'B'],[160,-85,28,'B'],
 [170,0,34,'C'],[170,65,-14,'C'],[170,-85,-28,'C'],[170,80,30,'C'],[170,-65,-28,'C'],[170,0,32,'C'],
 [180,-40,2,'D'],[170,75,-26,'D'],[170,-85,26,'D'],[170,85,-28,'D'],[170,-80,28,'D'],[150,30,-6,'D'],
 [1080,440,-37,'L'],[160,0,-22,'E'],
 [170,-50,32,'E'],[170,70,-30,'E'],[170,-80,32,'E'],[170,80,-32,'E'],[170,-60,30,'E'],[170,35,-24,'E'],[210,0,42,'E'],[190,0,6,'E'],[160,0,8,'E']];
export const LEN=SEG.reduce((a,s)=>a+s[0],0),N=Math.round(LEN/DS)+1,W={x:[],y:[],z:[],a:[],g:[]},BREAK=[];
{const k=[],g=[];let s0=0;for(const [l,t,sl,z] of SEG){BREAK.push({s:s0,l,t,sl,z});for(let i=Math.round(s0/DS);i<Math.round((s0+l)/DS);i++){k[i]=t*RAD/l;g[i]=sl*RAD}s0+=l}
 const blur=(q,r)=>{const o=[];for(let i=0;i<N;i++){let a=0,w=0;for(let j=-3*r;j<=3*r;j++){const e=Math.exp(-j*j/(2*r*r));a+=(q[clamp(i+j,0,k.length-1)])*e;w+=e}o.push(a/w)}return o};
 const K=blur(k,7),Q=blur(g,7);let x=0,y=430,z=0,a=0;for(let i=0;i<N;i++){W.x.push(x);W.y.push(y);W.z.push(z);W.a.push(a);W.g.push(Q[i]);const c=Math.cos(Q[i])*DS;x+=Math.sin(a)*c;z-=Math.cos(a)*c;y-=Math.sin(Q[i])*DS;a+=K[i]*DS}}
export const at=s=>{const f=clamp(s/DS,0,N-1.001),i=f|0,t=f-i,q=k=>lerp(W[k][i],W[k][i+1],t);return{x:q('x'),y:q('y'),z:q('z'),a:q('a'),g:q('g')}};
const zs=c=>BREAK.find(b=>b.z===c).s;
export const Z={K:zs('K'),B:zs('B'),C:zs('C'),D:zs('D'),L:zs('L'),E:zs('E')};
export const zone=s=>s<Z.K?'A':s<Z.B?'K':s<Z.C?'B':s<Z.D?'C':s<Z.L?'D':s<Z.E?'L':'E';
// Weg nach rechts (r), nach oben (u) und voraus (f) von einem Streckenpunkt
export const off=(s,r,u=0,f=0)=>{const p=at(s);return[p.x+Math.cos(p.a)*r+Math.sin(p.a)*f,p.y+u,p.z+Math.sin(p.a)*r-Math.cos(p.a)*f]};
const minY=(a,b)=>{let m=1e9;for(let i=Math.round(a/DS);i<=Math.round(b/DS);i++)m=Math.min(m,W.y[i]);return m};
export const LAVA=minY(Z.C+60,Z.D-60)-40,LAKE=minY(Z.D+40,Z.L)-34;
// Lichtschacht: Mitte der Aufwärtsspirale
export const SHAFT=(()=>{const b=BREAK.find(b=>b.z==='L'),R=b.l*Math.cos(37*RAD)/(b.t*RAD),p=off(b.s+b.l/2,R);return{x:p[0],z:p[2],r:R+62,path:R,y0:LAKE-12,y1:at(Z.E).y-34}})();
export const CRATER=(()=>{const p=at(Z.K+70),q=at(Z.K);return{x:p.x,z:p.z,y:q.y-38,r:118}})();

/* ---------- Rauschen ---------- */
const h3=(x,y,z)=>{let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,1274126177);h=Math.imul(h^h>>>13,1103515245);return((h^h>>>16)&65535)/32767.5-1};
export function noise3(x,y,z){const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);let u=x-i,v=y-j,w=z-k;u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w);
 const a=h3(i,j,k),b=h3(i+1,j,k),c=h3(i,j+1,k),d=h3(i+1,j+1,k),e=h3(i,j,k+1),f=h3(i+1,j,k+1),g=h3(i,j+1,k+1),h=h3(i+1,j+1,k+1);
 const p=a+(b-a)*u,q=c+(d-c)*u,r=e+(f-e)*u,s=g+(h-g)*u;return lerp(p+(q-p)*v,r+(s-r)*v,w)}
export const rng=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};

/* ---------- Bausteine der Welt ----------
   air: Hohlraumkugel. isle: schwebende Insel (x, Oberkante y, z, Radius r, Tiefe h). post: Säule. bar: Felsbrücke. ring: steinerner Riesenring.
   pilz: Riesenpilz (Fuß y0, Hutunterkante y, Hutradius r, Stiel q). */
export const F=[];
const add=(t,x,y,z,b,o)=>{const f={t,x,y,z,b,...o};F.push(f);return f}; // b = Radius der umhüllenden Kugel
const cave=s=>{const u=(a,b)=>smooth(a,b,s);let r=lerp(96,58,u(Z.K+60,Z.K+330));r=lerp(r,44,u(Z.B-90,Z.B+60));r+=9*Math.sin(s*.021)*u(Z.B,Z.B+100)*(1-u(Z.C-150,Z.C));r=lerp(r,82,u(Z.C-40,Z.C+110));r=lerp(r,142,u(Z.D-20,Z.D+170));return r};
for(let s=Z.K+10;s<Z.L+70;s+=12){const p=at(s),r=cave(s);add('air',p.x,p.y,p.z,r+25,{r,s});
 // Feuerschlucht: überall offen bis hinunter zur Lava
 if(s>Z.C+50&&s<Z.D+40)for(let y=p.y-44;y>LAVA+30;y-=44)add('air',p.x,Math.max(y,LAVA+34),p.z,85,{r:58,s})}
const isle=(x,y,z,r,h,o={})=>add('isle',x,y-h*.4,z,Math.hypot(r*1.25,h*.7)+14,{r,h,top:y,...o});
export const PILZE=[],RUINS=[];
const pilz=(s,side,y,r,o={})=>{const p=off(s,side,0,o.f||0),f=add('pilz',p[0],y,p[2],Math.max(r*1.1,y-LAKE)+20,{r,q:Math.max(4.5,r*.12),y0:LAKE-6,top:y+r*.42,hue:o.hue??PILZE.length%4});PILZE.push(f);return f};
{const R=rng(7);
 BREAK.forEach((b,i)=>{const m=b.s+b.l/2,sg=Math.sign(b.t),z=b.z,n=BREAK[i+1];
  if(Math.abs(b.t)>=50&&b.l<400){ // Kurveninnenseite: hier geht es außen herum
    if(z==='A'){const p=off(m,sg*62,38);isle(p[0],p[1],p[2],30+R()*10,150+R()*50,{spire:1})}
    else if(z==='B'||z==='C'){const q=z==='B'?6.5:9,p=off(m,sg*(q+(z==='B'?19:27)));add('post',p[0],p[1],p[2],200,{q,tilt:(R()-.5)*.35})}
    else if(z==='D'){const r=40+R()*16;pilz(m,sg*(r+22),at(m).y+4+R()*14,r)}
    else if(z==='E'){const p=off(m,sg*60,30);isle(p[0],p[1],p[2],27+R()*8,130+R()*40,{spire:1})}}
  if(n&&n.z===z&&Math.abs(n.sl-b.sl)>30){const s=n.s,up=n.sl<b.sl,p=off(s,0,0); // up: Senke, also etwas darüber. Sonst Kuppe, also etwas darunter
    if(z==='B'||z==='C'){const d=z==='B'?20:27,q=off(s,0,up?d:-d);add('bar',q[0],q[1],q[2],170,{q:z==='B'?5.5:8,a:p&&at(s).a+(R()-.5)*.5,k:up?1:-1})}
    else if(z==='D'){if(up)pilz(s,(R()<.5?-1:1)*42,p[1]+31,62);else pilz(s,(R()<.5?-1:1)*8,p[1]-46,52)}
    else if(z==='A'||z==='E'){if(up){const a=at(s);add('ring',p[0],p[1]+4,p[2],62,{r:z==='A'?39:42,q:z==='A'?6.5:5.5,a:a.a,gap:z==='E'?R()*6.28:-1});}
      else{const q=off(s,(R()<.5?-1:1)*14,-34);isle(q[0],q[1],q[2],46+R()*14,90+R()*40)}}}});
 // Startinsel und Kulisse neben der Strecke
 const o=off(0,0,-9,-34);isle(o[0],o[1],o[2],42,130,{start:1});
 const free=(x,y,z,r)=>{for(let i=0;i<N;i+=6)if(Math.abs(W.y[i]-y)<230&&Math.hypot(W.x[i]-x,W.z[i]-z)<r+62)return false;for(const f of F)if(f.t==='isle'&&Math.hypot(f.x-x,f.z-z)<f.r+r+25)return false;return Math.hypot(x-CRATER.x,z-CRATER.z)>500+r&&Math.hypot(x-SHAFT.x,z-SHAFT.z)>520+r};
 for(const [a,b,n] of [[0,Z.K-60,26],[Z.E+100,LEN,24]])for(let k=0,t=0;k<n&&t<900;t++){const s=lerp(a,b,R()),r=26+R()*R()*85,p=off(s,(R()<.5?-1:1)*(85+r+R()*230),-90+R()*190);if(p[1]>70&&free(p[0],p[1],p[2],r)){isle(p[0],p[1],p[2],r,r*(1.3+R()*.9));k++}}
 // Tropfsteine und Säulen am Rand, Pilze im Leuchtwald
 for(let k=0,t=0;k<34&&t<4000;t++){const s=lerp(Z.D+60,Z.L-20,R()),e=(R()<.5?-1:1)*(58+R()*78),r=16+R()*R()*42,y=LAKE+22+R()*R()*105,p=off(s,e);let ok=true;for(let i=Math.round(Z.D/DS);i<N&&i*DS<Z.L+80;i+=3){const d=Math.hypot(W.x[i]-p[0],W.z[i]-p[2]);if(d<r+20&&Math.abs(W.y[i]-y-r*.2)<r*.5+26||d<r*.12+24&&W.y[i]<y+10)ok=false}for(const f of PILZE)if(Math.hypot(f.x-p[0],f.z-p[2])<(f.r+r)*.8&&Math.abs(f.y-y)<30||Math.hypot(f.x-p[0],f.z-p[2])<20)ok=false;if(ok){pilz(s,e,y,r);k++}}
 // Zielinsel
 const g=off(LEN-6,0,-30);isle(g[0],g[1],g[2],58,150,{goal:1});
}
const at0=Math.max(CRATER.y,SHAFT.y1)+40;
/* ---------- Abstand zum nächsten Fels: > 0 in der Luft ---------- */
export const near=(x,y,z,r)=>F.filter(f=>{const d=r+f.b;if(f.t==='post'||f.t==='bar')return Math.hypot(f.x-x,f.z-z)<d&&Math.abs(f.y-y)<d;return(f.x-x)**2+(f.y-y)**2+(f.z-z)**2<d*d||f.t==='pilz'&&Math.hypot(f.x-x,f.z-z)<r+f.r+12&&y<f.top+r&&y>f.y0-r});
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};
export function dist(x,y,z,C,rough=true,rocks=true){
  const n1=rough?noise3(x*.016,y*.019,z*.016):0,n2=rough?noise3(x*.047+9,y*.06,z*.047):0,n3=rough?noise3(x*.13,y*.16,z*.13+5):0,nn=n1*6.5+(1-2*Math.abs(n2))*3.2+n3*1.15,ng=rough&&rocks?(1-2*Math.abs(noise3(x*.027+3,y*.022,z*.027)))*6.5:0;
  let air=-1e3,o=1e3;const sh=Math.hypot(x-SHAFT.x,z-SHAFT.z);
  for(const f of C){const dx=x-f.x,dy=y-f.y,dz=z-f.z;
    if(f.t==='air')air=Math.max(air,f.r-Math.sqrt(dx*dx+dy*dy+dz*dz));
    else if(f.t==='isle'){const t=(f.top-y)/f.h,e=Math.hypot(dx,dz)+nn*(f.r>34?1.1:.75),flat=y-f.top-(f.start||f.goal?0:n1*4+(1-smooth(0,f.r,e))*f.r*(f.spire?.5:.16));
      const p=t<0?1:Math.pow(Math.max(0,1-t),f.spire?.75:.62)*(1-.18*smooth(0,.12,t)),side=e-f.r*p;o=Math.min(o,Math.max(flat,side*.72,-(y-(f.top-f.h))*1))}
    else if(f.t==='post'){const e=Math.hypot(dx-dy*f.tilt,dz)-f.q*(1+Math.pow(Math.abs(dy)/62,2)*.9);o=smin(o,e*.9+nn*.42,8)}
    else if(f.t==='bar'){const u=dx*Math.cos(f.a)+dz*Math.sin(f.a),v=-dx*Math.sin(f.a)+dz*Math.cos(f.a),e=Math.hypot(v,dy-f.k*u*u*.0035)-f.q*(1+u*u*.00022);o=smin(o,e*.9+nn*.36,8)}
    else if(f.t==='ring'){const u=dx*Math.cos(f.a)+dz*Math.sin(f.a),v=-dx*Math.sin(f.a)+dz*Math.cos(f.a),a=Math.atan2(dy,u);let e=Math.max(Math.abs(Math.hypot(u,dy)-f.r)-f.q*.62,Math.abs(v)-f.q)+n3*.8+n2*.5;if(f.gap>=0){const d=Math.abs(Math.atan2(Math.sin(a-f.gap),Math.cos(a-f.gap)));e=Math.max(e,(.42-d)*f.r*.8+n2*3)}o=Math.min(o,e*.9)}
    else if(f.t==='pilz')o=Math.min(o,shroom(f,Math.hypot(dx,dz),y))}
  if(rocks&&y<at0){air=Math.max(air,Math.min(SHAFT.r-sh,y-SHAFT.y0,(y<SHAFT.y1+60?1e3:-1e3)));
    const rim=(c,r,y1)=>{const e=Math.hypot(x-c.x,z-c.z);return Math.max(y-y1-n1*16-n2*5,(e-r-46-(y1-y)*1.05)*.66)};
    const rock=Math.min(y-6,rim(CRATER,CRATER.r,CRATER.y),rim(SHAFT,SHAFT.r,SHAFT.y1));
    o=smin(o,Math.max(rock+nn*.8,air+nn+ng),6)}
  return o}
// Zu enge Stellen: den Baustein so lange von der Strecke wegschieben, bis überall 15 m Platz sind
{const one=(f,p)=>dist(p.x,p.y,p.z,[f]);let n=1;for(let k=0;k<14&&n;k++){n=0;for(let s=60;s<LEN-60;s+=8){const p=at(s);for(const f of near(p.x,p.y,p.z,20)){if(f.t==='air'||one(f,p)>15)continue;n++;
  if(f.t==='bar'){f.y+=f.k*2.5;continue}if(f.t==='ring'){f.r+=1.5;continue}
  let dx=f.x-p.x,dz=f.z-p.z;const rx=Math.cos(p.a),rz=Math.sin(p.a),q=dx*rx+dz*rz>=0?1:-1;f.x+=rx*q*3;f.z+=rz*q*3;if(f.t==='isle'&&f.top<p.y){f.top-=1;f.y-=1}}}}}
// Pilz: Hut als gewölbte Schale, Stiel nach unten breiter
export function shroom(f,e,y){const u=e/f.r,k=(y-f.y)/f.r,cap=Math.max(Math.hypot(u,k/.42)-1,-(k+.03+.10*u*u))*f.r*.42;const t=(f.y-y)/(f.y-f.y0);return Math.min(k>-.35?cap:1e3,Math.max(e-f.q*(1+.55*Math.max(0,t)**2),y-f.y-f.r*.1))}

/* ---------- Licht ---------- */
export const SUN={A:[-.62,.42,-.66],E:[.55,.20,-.81]};
export const HUES=[[.10,.85,1],[1,.28,.75],[.45,1,.45],[.60,.38,1]]; // Pilzfarben
export const kristallFarbe=s=>{const c=[[.12,.55,1],[.55,.2,1],[1,.16,.62],[.1,.9,.85]],f=(s-Z.K-200)/330,i=Math.floor(f),t=smooth(.25,.75,f-i),a=c[(i%4+4)%4],b=c[((i+1)%4+4)%4];return a.map((v,k)=>lerp(v,b[k],t))};

/* ---------- Tore ---------- */
export const GATES=[];
{let last=60;const put=(s,r=15)=>{if(s-last<78||s>LEN-90)return;last=s;const p=at(s);GATES.push({s,...p,r,z:p.z,zone:zone(s)})};
 const L=[];for(const b of BREAK){if(b.l>400){for(let q=60;q<b.l-30;q+=118)L.push(b.s+q)}else{L.push(b.s);L.push(b.s+b.l/2)}}L.sort((a,b)=>a-b).forEach(s=>put(s));
 const s=LEN-150,p=at(s);while(GATES[GATES.length-1].s>s-70)GATES.pop();GATES.push({s,...p,r:27,zone:'E',last:true});
 for(const g of GATES){const c=Math.cos(g.g);g.nx=Math.sin(g.a)*c;g.ny=-Math.sin(g.g);g.nz=-Math.cos(g.a)*c}}

/* ---------- Mission ---------- */
// Stufen: r = Torgröße (Sternentor bleibt groß), wind = Tempo, das der Sternenwind hält, sog = Hilfe zur Strecke hin, miss = Strafe in s, back = Tore zurück nach einem Absturz
export const STUFEN=[
  {id:'traum-leicht',name:'Leicht',r:21,wind:30,sog:.45,miss:1,back:0,gold:290,silber:320,bronze:370,text:'Große Tore, ruhiges Tempo, und ein sanfter Sog hilft dir auf der Strecke.'},
  {id:'traum-mittel',name:'Mittel',r:18,wind:35,sog:.18,miss:2,back:0,gold:245,silber:270,bronze:310,text:'Etwas größere Tore, etwas weniger Tempo und ein leichter Sog zur Strecke.'},
  {id:'traum',name:'Schwer',r:15,wind:39,sog:0,miss:3,back:0,gold:215,silber:240,bronze:280,text:'Enge Tore, volles Tempo, keine Hilfe. Ein verfehltes Tor kostet 3 Sekunden.'},
  {id:'traum-meister',name:'Meister',r:11,wind:46,sog:0,miss:5,back:3,gold:190,silber:210,bronze:240,text:'Winzige Tore, hohes Tempo. Nach einem Absturz geht es drei Tore zurück.'}];
export let S=STUFEN[2];
export const setStufe=i=>{S=STUFEN[i];Object.assign(M,{id:S.id,gold:S.gold,silber:S.silber,bronze:S.bronze,text:'Durch die Fantasiewelt hinauf zu den Sternen. '+S.text});for(const g of GATES)if(!g.last)g.r=S.r};
export const M={id:'traum',name:'Sternentor',region:'traum',up:true,
  text:'Folge den Toren durch schwebende Inseln, Kristallhöhle, Feuerschlucht und Leuchtwald hinauf zu den Sternen. Abfangen steigt hier richtig hoch. Jedes Tor gibt Schwung.',gold:215,silber:240,bronze:280};
let cand=[],cx=1e9,cy=0,cz=0;
const D=(x,y,z)=>{if((x-cx)**2+(y-cy)**2+(z-cz)**2>900){cx=x;cy=y;cz=z;cand=near(x,y,z,75)}return dist(x,y,z,cand)};
export const clearance=(x,y,z)=>Math.max(0,D(x,y,z));
export function place(st,s=0,stage=0){const p=at(s);Object.assign(st,fresh(),{x:p.x,y:p.y,z:p.z,dir:p.a,gam:p.g,v:s?S.wind:26,s,stage,cp:stage,hits:[],hitN:0,done:null,note:null,h:0,over:0});return st}
export const respawn=st=>{const k=Math.max(0,st.stage-S.back),h=st.hits.slice(0,k);place(st,k?GATES[k-1].s:0,k);st.hits=h;st.hitN=h.filter(Boolean).length;return st};
export const target=st=>{const g=GATES[st.stage];return g?{x:g.x,y:g.y,z:g.z,name:g.last?'Sternentor':'Tor '+(st.stage+1)}:{...at(LEN-6),name:'Zielinsel'}};
export function step(st,steer,pitch,dt){
  const x0=st.x,y0=st.y,z0=st.z;st.note=null;st.hit=null;
  if(st.chute>0){st.chute=Math.min(1,st.chute+dt/1.2);st.over+=dt;steer*=.4;pitch=0}
  // Rollen und Drehen wie überall. Der Sternenwind hält das Tempo, darum steigt man hier beim Abfangen wirklich.
  st.p+=(pitch-st.p)*Math.min(1,dt*8);st.dive=Math.max(0,st.p);st.back=Math.max(0,-st.p);st.bank+=(steer*1.25-st.bank)*Math.min(1,dt*5.5);const sb=Math.sin(st.bank);
  let t=st.p>0?lerp(.05,1.02,st.p):lerp(.05,-.80,-st.p);if(st.chute)t=lerp(t,.3,st.chute);
  st.gam+=clamp((t-st.gam)*3.0,-1.25,1.35)*dt;
  st.v=Math.max(9,st.v+(9.81*Math.sin(st.gam)*.8+Math.max(0,S.wind-st.v)*1.15*(1-st.chute)-(.0021+.05*st.chute)*st.v*st.v*(st.v>S.wind||st.chute?1:.35))*dt);
  st.dir+=clamp(Math.max(st.v,36)*sb/74*(1+.35*st.dive),-1.15,1.15)*dt;
  if(S.sog&&!st.chute){const q=at(Math.min(LEN,st.s+st.v*1.1)),dx=q.x-st.x,dz=q.z-st.z,e=Math.atan2(dx,-dz)-st.dir,u=Math.atan2(st.y-q.y,Math.hypot(dx,dz))-st.gam;st.dir+=clamp(Math.atan2(Math.sin(e),Math.cos(e)),-.6,.6)*S.sog*1.6*dt;st.gam+=clamp(u,-.6,.6)*S.sog*1.6*dt}
  const cg=Math.cos(st.gam);st.x+=Math.sin(st.dir)*cg*st.v*dt;st.z-=Math.cos(st.dir)*cg*st.v*dt;st.y-=Math.sin(st.gam)*st.v*dt;
  // Fortschritt auf der Strecke
  let b=1e9,bi=0;const i0=Math.round(st.s/DS);for(let i=Math.max(0,i0-6);i<=Math.min(N-1,i0+8);i++){const d=(W.x[i]-st.x)**2+(W.y[i]-st.y)**2+(W.z[i]-st.z)**2;if(d<b){b=d;bi=i}}st.s=bi*DS;st.lat=Math.sqrt(b);
  const g=GATES[st.stage];
  if(g){const a=(x0-g.x)*g.nx+(y0-g.y)*g.ny+(z0-g.z)*g.nz,c=(st.x-g.x)*g.nx+(st.y-g.y)*g.ny+(st.z-g.z)*g.nz;
    if(a<0&&c>=0&&a>-20||st.s>g.s+30){const f=a<0&&c>=0?a/(a-c):1,q=Math.hypot(lerp(x0,st.x,f)-g.x,lerp(y0,st.y,f)-g.y,lerp(z0,st.z,f)-g.z);
      if(q<g.r){st.note='ring';st.hits[st.stage]=1;st.hitN++;st.v=Math.min(S.wind+27,st.v+S.wind*.09)}else st.note='miss';st.stage++;if(g.last)st.chute=.01}}
  const d=D(st.x,st.y,st.z);st.clear=Math.max(0,d);st.h=st.y;
  if(st.chute>0){if(st.over>4.2||d<1.5)st.done='ziel';return}
  const w=Math.cos(st.bank)*.8,q=sb*.8,cx=Math.cos(st.dir),cz=Math.sin(st.dir);
  if(d<3&&(D(st.x,st.y-.35,st.z)<0||D(st.x+cx*w,st.y-q,st.z+cz*w)<0||D(st.x-cx*w,st.y+q,st.z-cz*w)<0))st.hit='haus';
  else{const z=zone(st.s);if(z==='C'&&st.y<LAVA+1)st.hit='lava';else if((z==='D'||z==='L')&&st.y<LAKE+.8)st.hit='wasser';else if(st.lat>(z==='A'||z==='E'||z==='K'?150:190)||st.y<14&&(z==='A'||z==='E'))st.hit='lost'}
}
// Fliegt selbst von Tor zu Tor: fürs Menü und zum Testen. m.err = Unsauberkeit, m.lag = Trägheit in Sekunden
export function pilot(st,m={}){
  const g=GATES[st.stage],L=clamp(st.v*(m.look||.95),30,60);let t=at(Math.min(LEN,st.s+L));
  let dx=t.x-st.x,dy=t.y-st.y,dz=t.z-st.z;const D=Math.hypot(dx,dz);let e=Math.atan2(dx,-dz)-st.dir;e=Math.atan2(Math.sin(e),Math.cos(e));
  const q=Math.atan2(-dy,D);return[clamp(e*2.7,-1,1),clamp(q>.05?(q-.05)/.97:(q-.05)/.85,-1,1)]}
