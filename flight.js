// Flugverhalten: Neigung des Handys -> Sturz, Abfangen, Schräglage. Ohne Grafik und ohne Bedienung.
import {LEN,FINISH,START,DS,ARCHES,archY,clamp,lerp,smooth,pos,get,locate,solid,clearance,rimAt} from './world.js';
export const NEAR=16; // ab diesem Abstand zum Fels gibt es Punkte
const G=9.81,o=[0,0,0];
export const fresh=()=>({x:0,y:0,z:0,dir:0,gam:.29,v:42,bank:0,p:0,dive:0,back:0,s:START,lat:0,h:0,clear:50,chute:0,hit:null,arch:null});
export function place(st,s,lat=0,h=150,v=42){pos(s,lat,h,o);Object.assign(st,fresh(),{x:o[0],y:o[1],z:o[2],dir:get('a',s),s,lat,h,v});return st}

// Stellen, an denen es nach einem Absturz weitergeht: frei im geraden Gleitflug
export const STARTS=[[START,150]];
for(let s=START+300;s<FINISH-150;s+=300){let best=null;for(let q=s-60;q<=s+60;q+=20)for(const h of [85,100,115,130]){let c=99;const st=place(fresh(),q,0,h);for(let k=0;k<16;k++){const L=k*10;pos(q,0,h,o);const a=get('a',q);locate(o[0]+Math.sin(a)*L,o[1]-L*.3,o[2]-Math.cos(a)*L,q+L,o);c=Math.min(c,clearance(o[0],o[1],o[2]))}if(!best||c>best[2])best=[q,h,c]}if(best[2]>9)STARTS.push(best)}

// Bewegung für beide Level. steer -1..1 (rechts positiv), pitch -1..1 (vorne = Sturz positiv), trim = Gleitwinkel ohne Kippen, c0 = Luftwiderstand
export function move(st,steer,pitch,dt,end=false,trim=.29,c0=.0016){
  st.p+=(pitch-st.p)*Math.min(1,dt*8);st.dive=Math.max(0,st.p);st.back=Math.max(0,-st.p);
  st.bank+=(steer*1.25-st.bank)*Math.min(1,dt*5.5);const sb=Math.sin(st.bank);
  // Neutral ein flacher Gleitflug, voller Sturz 54 Grad, volles Abfangen steigt kurz, bis das Tempo fehlt
  let t=st.p>0?lerp(trim,.95,st.p):lerp(trim,-.24,-st.p);t=lerp(t,.5,smooth(31,23,st.v))+.1*sb*sb;if(end)t=lerp(t,.42,st.chute);
  st.gam+=clamp((t-st.gam)*2.6,-1.0,1.25)*dt;
  let c=c0*(1+.35*st.back)+.00045*sb*sb;c+=st.chute*.06;
  st.v=Math.max(8,st.v+(G*Math.sin(st.gam)-c*st.v*st.v)*dt);
  // Der Kurvenradius bleibt gleich, also dreht mehr Tempo schneller. Nach vorne gekippt zieht die Kurve zusätzlich enger.
  st.dir+=clamp(Math.max(st.v,st.chute*24)*sb/74*(1+.35*st.dive),-1.15,1.15)*dt;
  const cg=Math.cos(st.gam);st.x+=Math.sin(st.dir)*cg*st.v*dt;st.z-=Math.cos(st.dir)*cg*st.v*dt;st.y-=Math.sin(st.gam)*st.v*dt;
}
export function step(st,steer,pitch,dt,trees){
  const end=st.s>FINISH||st.chute>0;
  if(end){st.chute=Math.min(1,st.chute+dt/1.3);steer*=.45;pitch=0}
  move(st,steer,pitch,dt,end);const sb=Math.sin(st.bank);
  const s0=st.s;locate(st.x,st.y,st.z,st.s+st.v*dt*Math.cos(st.dir-get('a',st.s)),o);st.s=o[0];st.lat=o[1];st.h=o[2];
  st.arch=null;for(const a of ARCHES)if(s0<a.s&&st.s>=a.s&&st.h<archY(a,st.lat))st.arch=a;
  st.clear=clearance(st.s,st.lat,st.h);st.hit=null;
  const w=Math.cos(st.bank)*.8;
  if(solid(st.s,st.lat,st.h-.35)||solid(st.s,st.lat+w,st.h-sb*.8)||solid(st.s,st.lat-w,st.h+sb*.8))st.hit='rock';
  else if(trees&&st.h<120){const b=Math.floor(st.s/40);for(let k=b-1;k<=b+1&&!st.hit;k++)for(const [s,l,h,H] of trees.get(k)||[]){const u=(st.h-h)/H;if(u>=0&&u<.97&&Math.hypot(st.s-s,st.lat-l)<H*.2*(1-u)+.5){st.hit='tree';break}}}
  if(!st.hit&&(Math.abs(st.lat)>430||st.h>rimAt(st.lat>0?1:0,st.s)+230||Math.cos(st.dir-get('a',st.s))<-.5&&st.s<START))st.hit='lost';
}
// Fliegt selbst durch die Schlucht: fürs Menü, für den Anflug beim Countdown und zum Testen
export function pilot(st,m){
  if(!m.t||st.s>m.t||st.s<m.t-120){m.t=st.s+st.v*.12;let b=-1e9;
    const L=clamp(st.v*1.7,45,110),hw=st.h+get('y',st.s);
    for(let l=-30;l<=30;l+=6)for(const g of [.02,.12,.22,.32,.45,.6]){const s=Math.min(LEN-5,st.s+L),h=hw-g*L-get('y',s);if(h<12)continue;let c=99;for(const f of [.4,.7,1,1.35]){const q=Math.min(LEN-5,st.s+L*f),k=Math.min(1,f);c=Math.min(c,clearance(q,lerp(st.lat,l,k),lerp(st.h,h,k)))}
      const e=Math.min(c,16)*2-Math.abs(l)*.12-Math.abs(h-(m.h||82))*.35;if(e>b){b=e;m.s=s;m.l=l;m.hh=h}}}
  pos(m.s,m.l,m.hh,o);const dx=o[0]-st.x,dz=o[2]-st.z,dy=o[1]-st.y,D=Math.hypot(dx,dz);let e=Math.atan2(dx,-dz)-st.dir;e=Math.atan2(Math.sin(e),Math.cos(e));const g=Math.atan2(-dy,D);
  return[clamp(e*2.6,-1,1),clamp(g>.29?(g-.29)/.6:(g-.29)/.5,-.75,.8)]}
