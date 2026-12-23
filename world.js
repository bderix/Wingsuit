// Form der Schlucht: Verlauf, Wände, Boden, Felsbögen und Nadeln. Ohne Grafik, damit Flug, Darstellung
// und das Vorberechnen des Lichts (werkzeuge/licht.mjs) genau dieselbe Form benutzen.
// Koordinaten: s = Meter entlang der Schlucht, lat = Meter nach rechts von der Mitte, h = Meter über der Talsohle.
export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
let seed=11;export const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
const R=new Float32Array(65536);for(let i=0;i<65536;i++)R[i]=rnd();
const cell=(i,j)=>R[((i&255)<<8)|(j&255)];
export const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let f=x-i,g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);
  const a=cell(i,j),b=cell(i+1,j),c=cell(i,j+1),d=cell(i+1,j+1);return a+(b-a)*f+(c-a)*g+(a-b-c+d)*f*g};
export const fbm=(x,y)=>noise(x,y)*.55+noise(x*2.1+5.3,y*2.1+1.7)*.29+noise(x*4.3+9.1,y*4.3+3.3)*.16;

/* ---------- Verlauf ---------- */
export const DS=2,DH=2.5,LEN=5600,N=LEN/DS+1,NH=112,START=240,FINISH=LEN-420;
export const SUN=[-.5614,.743,.3643]; // Richtung zur Sonne, passt zu den vorgerenderten Bäumen
// Ziel-Richtungen nacheinander, dazwischen weiche Kurven: [Länge in m, Richtung in rad]
const TURNS=[[420,0],[300,.55],[330,-.45],[300,.35],[120,.35],[380,-.95],[330,.1],[140,.1],[330,1.0],[380,-.3],[260,-.75],[380,.65],[120,.65],[420,-.8],[330,.25],[300,-.35],[330,.5]];
export const C={x:new Float32Array(N),y:new Float32Array(N),z:new Float32Array(N),a:new Float32Array(N),b:new Float32Array(N),k:new Float32Array(N),
  tight:new Float32Array(N),rim:[new Float32Array(N),new Float32Array(N)],w0:new Float32Array(N),river:new Float32Array(N)};
const at=(arr,s)=>{const f=clamp(s/DS,0,N-1.001),i=f|0;return arr[i]+(arr[i+1]-arr[i])*(f-i)};
export const get=(name,s)=>at(C[name],s);
// Engstellen: [Mitte, halbe Länge, Breite als Anteil]
const NARROW=[[1010,170,.5],[1950,200,.42],[2900,160,.5],[3650,220,.38],[4500,170,.46]];
{
  let s0=0,h0=0,t=0;const ends=TURNS.map(([l,h])=>{const o={s0,l,h0,h};s0+=l;h0=h;return o});
  for(let i=0;i<N;i++){const s=i*DS;while(t<ends.length-1&&s>ends[t].s0+ends[t].l)t++;const e=ends[t];C.a[i]=lerp(e.h0,e.h,smooth(e.s0,e.s0+e.l,s))}
  let x=0,y=0,z=0;for(let i=0;i<N;i++){const s=i*DS;C.x[i]=x;C.y[i]=y;C.z[i]=z;x+=Math.sin(C.a[i])*DS;z-=Math.cos(C.a[i])*DS;
    let sl=.262+.1*Math.sin(s/205+1)+.06*Math.sin(s/91);sl=lerp(sl,.05,smooth(LEN-560,LEN-200,s));y-=Math.max(.05,sl)*DS;
    C.k[i]=i?(C.a[i]-C.a[i-1])/DS:0;
    let q=1;for(const [c,l,w] of NARROW)q=Math.min(q,lerp(w,1,smooth(l*.35,l*1.5,Math.abs(s-c))));
    const open=smooth(LEN-620,LEN-200,s);C.tight[i]=lerp(q*(.8+.4*noise(s*.004,70)),3,open);
    for(const d of [0,1])C.rim[d][i]=lerp(178+70*(fbm(s*.0045,20+d*9)-.3),16,open);
    C.w0[i]=lerp(7+17*C.tight[i],90,open);C.river[i]=(fbm(s*.012,40)-.5)*C.w0[i]*.9}
  // stark geglättete Richtung für das Hochland, damit es sich in Kurven nicht überschneidet
  const M=130;let sum=0,n=0;for(let i=0;i<M;i++){sum+=C.a[i];n++}
  for(let i=0;i<N;i++){if(i+M<N){sum+=C.a[i+M];n++}if(i-M>=0){sum-=C.a[i-M];n--}C.b[i]=sum/n}
}
export const pos=(s,lat,h,o=[0,0,0])=>{const a=at(C.a,s);o[0]=at(C.x,s)+Math.cos(a)*lat;o[1]=at(C.y,s)+h;o[2]=at(C.z,s)+Math.sin(a)*lat;return o};
// Weltpunkt -> [s, lat, h], ausgehend von einer Schätzung für s
export function locate(x,y,z,s,o=[0,0,0]){let lat=0;
  for(let n=0;n<5;n++){s=clamp(s,0,LEN);const a=at(C.a,s),dx=x-at(C.x,s),dz=z-at(C.z,s),d=dx*Math.sin(a)-dz*Math.cos(a);lat=dx*Math.cos(a)+dz*Math.sin(a);
    s+=clamp(d/Math.max(.35,1-at(C.k,s)*lat),-60,60);if(Math.abs(d)<.05)break}
  o[0]=clamp(s,0,LEN);o[1]=lat;o[2]=y-at(C.y,o[0]);return o}

/* ---------- Wände ---------- */
const W=[new Float32Array(N*NH),new Float32Array(N*NH)];
for(const d of [0,1])for(let i=0;i<N;i++){
  const s=i*DS,q=C.tight[i],Hr=C.rim[d][i],b1=Hr*(.36+.1*noise(s*.003,d*7+1)),b2=Hr*(.70+.08*noise(s*.004,d*7+3)),open=smooth(LEN-620,LEN-300,s);
  // Pfeiler und Nischen: im großen Maßstab gefaltetes Rauschen
  const r1=1-Math.abs(noise(s*.0105,d*13+5)*2-1),r2=1-Math.abs(noise(s*.031,d*13+9)*2-1),butt=(r1*20+r2*8-12)*lerp(clamp(q,.4,1),.2,open);
  for(let j=0;j<NH;j++){const h=j*DH;
    const talus=30*Math.min(q,1.1)*(1-Math.pow(1-clamp(h/38,0,1),1.7));
    const bench=q*(13*smooth(b1-3,b1+7,h)+17*smooth(b2-3,b2+7,h))*(.6+.8*noise(s*.013,d*5+h*.004));
    const wob=(fbm(s*.028+d*50,h*.02)-.5)*17,fine=(noise(s*.12+d*30,h*.05)-.5)*3.4;
    const lh=h+noise(s*.02,d)*6,ly=Math.floor(lh/8),lf=lh/8-ly,ledge=(cell(ly,d+60)-.5)*3.2+smooth(.75,1,lf)*1.3;
    const up=smooth(4,30,h);W[d][i*NH+j]=Math.max(6,C.w0[i]+talus+bench+h*.09+up*(-butt*.8+wob+fine+ledge))}}
// Abstand der Wand von der Mitte. side: 0 = links, 1 = rechts
export function wall(side,s,h){const f=clamp(s/DS,0,N-1.001),i=f|0,u=f-i,g=clamp(h/DH,0,NH-1.001),j=g|0,v=g-j,t=W[side],k=i*NH+j;
  return (t[k]*(1-v)+t[k+1]*v)*(1-u)+(t[k+NH]*(1-v)+t[k+NH+1]*v)*u}
export const rimAt=(side,s)=>at(C.rim[side],s);
export function floorH(s,lat){const w=at(C.w0,s),r=Math.abs(lat-at(C.river,s)),e=clamp(Math.abs(lat)/w,0,1.4);
  return -1.6*(1-smooth(4,9+w*.05,r))+(fbm(s*.05,lat*.05+80)-.3)*3*smooth(5,16,r)+e*e*3}
// Hochland hinter der Kante: Höhe über der Kante in der Entfernung d
export const upland=(side,s,d)=>(fbm(s*.02,d*.02+side*30)-.4)*7*smooth(0,20,d)+smooth(45,420,d)*(60+190*fbm(s*.0035+side*8,d*.004))*(1-.85*smooth(LEN-900,LEN-300,s));

/* ---------- Felsbögen und Felsnadeln ---------- */
export const ARCHES=[[1230,92,9,8],[2180,84,11,9],[3280,100,9,9],[4130,80,12,10],[4830,88,10,9]].map(([s,h,a,b])=>({s,h,a,b,sag:.0042}));
export const NEEDLES=[[760,-14,10,96],[1560,20,11,108],[1660,-26,9,84],[2520,8,12,118],[2690,-30,9,92],[3070,22,10,88],[3900,-16,12,112],[4010,30,9,86],[4680,6,11,100]].map(([s,lat,r,top])=>({s,lat,r,top}));
export const archY=(a,lat)=>a.h-a.sag*lat*lat;
export const needleR=(n,h)=>{const t=clamp(h/n.top,0,1),l=(h+n.s)/7.5,i=Math.floor(l),f=l-i,q=lerp(cell(i&255,n.s&255),cell((i+1)&255,n.s&255),smooth(.72,1,f)); // Gesteinsschichten springen unterschiedlich weit vor
  return n.r*(1.3-.62*t+.8*smooth(.28,0,t)+(q-.5)*.42)*Math.sqrt(clamp((1-t)*22,0,1))};
export function solid(s,lat,h){
  if(h<0||h<floorH(s,lat))return true;
  const d=lat>0?1:0,r=at(C.rim[d],s),l=Math.abs(lat);
  if(h<r){if(l>wall(d,s,h))return true}else{const o=l-wall(d,s,r);if(o>0&&h<r+upland(d,s,o))return true}
  for(const a of ARCHES){const u=(s-a.s)/a.a,v=(h-archY(a,lat))/a.b;if(u*u+v*v<1)return true}
  for(const n of NEEDLES)if(h<n.top&&Math.abs(s-n.s)<30&&Math.hypot(s-n.s,lat-n.lat)<needleR(n,h))return true;
  return false}
// Abstand zum nächsten Fels in Metern (angenähert)
export function clearance(s,lat,h){
  let c=h-Math.max(0,floorH(s,lat));
  for(const d of [0,1]){const r=at(C.rim[d],s),L=d?lat:-lat;
    if(h<r+4)for(const ds of [-10,0,10])for(const dh of [-8,0,8])if(h+dh<=r)c=Math.min(c,Math.hypot(Math.max(0,wall(d,s+ds,h+dh)-L),ds*.8,dh*.8));
    if(h>=r){const o=L-wall(d,s,r);if(o>0)c=Math.min(c,h-r-upland(d,s,o))}}
  for(const a of ARCHES){if(Math.abs(s-a.s)>50)continue;const u=s-a.s,v=h-archY(a,lat),q=Math.hypot(u/a.a,v/a.b);c=Math.min(c,q>0?Math.hypot(u,v)*(1-1/q):0)}
  for(const n of NEEDLES){if(Math.abs(s-n.s)>50)continue;const hh=Math.min(h,n.top*.93),q=Math.hypot(s-n.s,lat-n.lat)-needleR(n,hh);c=Math.min(c,Math.hypot(Math.max(0,q),Math.max(0,h-n.top)))}
  return Math.max(0,c)}
const Q=[0,0,0];
// Freie Sicht vom Punkt in eine Richtung? Liefert 1, solange nichts im Weg ist
export function ray(p,s,dx,dy,dz,max=420,first=1.5,grow=1.13){let t=first,st=first;
  while(t<max){locate(p[0]+dx*t,p[1]+dy*t,p[2]+dz*t,s,Q);s=Q[0];if(Q[2]>450)return 1;if(solid(Q[0],Q[1],Q[2]))return 0;t+=st;st=Math.min(9,st*grow)}return 1}
export const sunlit=(p,s)=>ray(p,s,SUN[0],SUN[1],SUN[2]);

/* ---------- Netz der Schlucht: Reihen entlang s, Spalten von links außen über den Boden nach rechts außen ---------- */
export const STEP=4,ROWS=LEN/STEP+1,OUT=[3,8,16,28,45,70,100,140,190,250,330,430],WC=38,FC=16;
export const COLS=2*(OUT.length+WC)+FC+1;
// Liefert [x,y,z, Texturkoordinate quer, Abstand zum Fluss, Höhe über Boden]
export function vertex(s,c,o){
  const half=(COLS-1)/2,side=c<half?0:1,sg=side?1:-1;let k=Math.abs(c-half);
  const w=wall(side,s,3),r=rimAt(side,s);let lat,h;
  if(k<=FC/2){lat=sg*w*k/(FC/2);h=floorH(s,lat);const e=smooth(.8,1,k/(FC/2));h=lerp(h,3,e);pos(s,lat,h,o);o[3]=lat;o[4]=lat-get('river',s);o[5]=h;return o}
  k-=FC/2;
  if(k<=WC){h=3+(r-3)*k/WC;lat=sg*wall(side,s,h);pos(s,lat,h,o);o[3]=h;o[4]=sg*99;o[5]=h;return o}
  const fk=k-WC-1,i=Math.min(OUT.length-1,Math.floor(fk)),d=fk<0?OUT[0]*(fk+1):lerp(OUT[i],OUT[Math.min(OUT.length-1,i+1)],fk-i);
  const wr=wall(side,s,r);pos(s,sg*wr,r+upland(side,s,d),o);const b=at(C.b,s);o[0]+=Math.cos(b)*sg*d;o[2]+=Math.sin(b)*sg*d;o[3]=r+d;o[4]=sg*99;o[5]=r;return o}
