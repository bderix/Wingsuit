// Alpen-Mission ohne Grafik: Gelände, Wald, Strecke, Ringe, Föhn, Flug. Koordinaten: x Ost ab 640000, z Süd ab 5262000 (UTM 32), y Meereshöhe, in Metern.
import {clamp,lerp,smooth} from './world.js';
import {fresh,move} from './flight.js';
const KOENIG={id:'alpen',name:'Königsflug',region:'alpen',tour:true,art:'zeit',gold:410,silber:440,bronze:500,
  text:'Spring bei Garmisch von der Zugspitze, flieg über Eibsee und Schloss Linderhof und lande unter Schloss Neuschwanstein. Der Föhn trägt dich über die Berge, das dauert rund sieben Minuten.',
  goal:{x:-9120,z:-7440,r:36,name:'Schlosswiese'}};
// Zweite Alpen-Mission: Unterwegs stehen Fragen (wissen.js), zwei Tore nebeneinander sind die Antworten
const ENTDECKER={id:'wissen',name:'Entdeckerflug',region:'alpen',tour:true,quiz:10,art:'zeit',gold:440,silber:480,bronze:540,
  text:'Vom Tegelberg an Neuschwanstein vorbei bis zum Eibsee. Unterwegs warten zehn Fragen über die Alpen. Flieg durch das Tor mit der richtigen Antwort, danach erfährst du, was dahintersteckt.',
  goal:{x:6640,z:1850,r:40,name:'Loisachwiese'}};
export const MISSIONEN=[KOENIG,ENTDECKER];export let M=KOENIG;
export function setMission(m){if(M===m)return;M=m;if(D)strecke()}

/* ---------- Gelände: vier Raster, das feinste vorhandene gilt ---------- */
export const NEAR=16,LAKES=[[6800,3000,10150,4800,972.8],[-11400,-6900,-9600,-5000,815],[-11600,-7700,-9600,-5000,788.9]];
let D=null;const midAt=new Map(),fineAt=new Map(),key=(i,j)=>(i+64)*256+j+64;
export const mid=(i,j)=>midAt.get(key(i,j)),fine=(i,j)=>fineAt.get(key(i,j));
// d: weit (1025 x 769, 32 m), fern (513 x 513, 128 m), mit und fein (je Kachel 257 x 257, 8 und 4 m), wald (je Kachel 128 x 128), ob = Hindernisraster
export function setData(d,mids,fines){D=d;midAt.clear();fineAt.clear();mids.forEach(([i,j],k)=>midAt.set(key(i,j),k));fines.forEach(([i,j],k)=>fineAt.set(key(i,j),k));strecke()}
const bil=(a,w,u,v,h)=>{const i=Math.min(w-2,u|0),j=Math.min(h-2,v|0),f=u-i,g=v-j,k=j*w+i;return(a[k]*(1-f)+a[k+1]*f)*(1-g)+(a[k+w]*(1-f)+a[k+w+1]*f)*g};
export function ground(x,z){
  let i=Math.floor(x/1024),j=Math.floor(z/1024),k=fineAt.get(key(i,j));
  if(k!==undefined)return bil(D.fein[k],257,(x-i*1024)/4,(z-j*1024)/4,257);
  i>>=1;j>>=1;k=midAt.get(key(i,j));if(k!==undefined)return bil(D.mit[k],257,(x-i*2048)/8,(z-j*2048)/8,257);
  if(x>-16384&&x<16384&&z>-12288&&z<12288)return bil(D.weit,1025,(x+16384)/32,(z+12288)/32,769);
  return bil(D.fern,513,clamp((x+32768)/128,0,512),clamp((z+32768)/128,0,512),513)}
export function top(x,z){let g=ground(x,z);for(const o of D.ob){const i=Math.floor((x-o.x)/2),j=Math.floor((z-o.z)/2);if(i>=0&&j>=0&&i<o.w&&j<o.h)g=Math.max(g,o.d[j*o.w+i])}return g}

/* ---------- Marienbrücke: Mitte, Richtung, Fahrbahnhöhe ---------- */
export const BRIDGE={x:-8391.5,z:-6324.5,a:.2,y:995,half:19};
const bridge=(x,y,z)=>{const dx=x-BRIDGE.x,dz=z-BRIDGE.z,c=Math.cos(BRIDGE.a),s=Math.sin(BRIDGE.a),u=dx*c+dz*s,v=-dx*s+dz*c;return{u,v,hit:Math.abs(u)<BRIDGE.half&&Math.abs(v)<1.9&&y<BRIDGE.y+2&&y>BRIDGE.y-1.6-u*u*.024}};
export const solid=(x,y,z)=>y<top(x,z)||bridge(x,y,z).hit;

/* ---------- Wald: Bäume entstehen je 16-m-Zelle immer gleich ---------- */
const h1=(a,b)=>{let h=Math.imul(a,374761393)+Math.imul(b,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
export function cell(i,j,max,out){ // ruft out(x,z,Höhe,Zufall) für jeden Baum der Zelle
  const k=midAt.get(key(i>>7,j>>7));if(k===undefined)return;const d=D.wald[k*16384+(j&127)*128+(i&127)];if(!d)return;
  const n=Math.min(max,Math.floor(d*3.4+h1(i,j)));for(let t=0;t<n;t++){const r=h1(i*7+t,j*13+5);out((i+h1(i+t*31,j))*16,(j+h1(i,j+t*17))*16,13+r*13,h1(i+t,j*3+1))}}
export function tree(x,y,z){let hit=false;const a=Math.floor(x/16),b=Math.floor(z/16);for(let i=a-1;i<=a+1&&!hit;i++)for(let j=b-1;j<=b+1&&!hit;j++)cell(i,j,4,(tx,tz,H)=>{const d=Math.hypot(x-tx,z-tz);if(d>6)return;const g=ground(tx,tz);H*=hoch(g);const u=(y-g)/H;if(u>=0&&u<.95&&d<H*.17*(1-u*.8))hit=true});return hit}
export const hoch=g=>clamp(1.15-(g-900)/1500,.45,1); // oben im Gebirge bleiben die Bäume klein
export function clearance(x,y,z){let c=y-top(x,z);for(const r of [4,8,12,16])for(let k=0;k<8;k++){if(r>=c)break;const a=k*Math.PI/4;if(solid(x+Math.cos(a)*r,y,z+Math.sin(a)*r))c=r}return Math.max(0,c)}

/* ---------- Strecke ----------
   Wegpunkte: [x, z, Höhe über Grund]. Daraus wird eine glatte Bahn, die nie zu steil steigt oder fällt */
const WEG_K=[[9752,8080,30],[9820,7300,60],[9800,6400,70],[9560,5400,70],[9080,4400,48],[8640,3700,60],[8560,2600,130],[8620,1300,170],[8300,-60,150],[8820,-1220,130],[9480,-2300,120],[9400,-3500,130],[9140,-4900,120],[9060,-6200,120],[8480,-7500,110],[7470,-8470,85],[6200,-8260,110],[5000,-7980,130],[3800,-8120,120],[2500,-8210,120],[1500,-8300,110],[700,-8300,100],[-200,-8300,120],[-1400,-8290,130],[-2560,-8330,130],[-3300,-7720,120],[-3980,-6980,110],[-4620,-6330,90],[-5120,-5680,100],[-5700,-5080,110],[-6500,-4990,110],[-7200,-5450,85],[-7900,-5960,60],[-8360,-6225,58],[-8391,-6325,46],[-8330,-6480,80],[-8225,-6640,76],[-8300,-6860,95],[-8520,-7350,130],[-8900,-7850,150],[-9380,-7960,165],[-9620,-7760,170],[-9120,-7440,60]];
const ORTE_K=[['Zugspitze',0],['Eibsee',4],['Loisachtal',7],['Elmautal',9],['Schloss Linderhof',14],['Sägertal',18],['Ammergauer Alpen',22],['Pöllatschlucht',30],['Marienbrücke',33],['Schloss Neuschwanstein',35]];
const WEG_E=[[-5566,-6878,30],[-6150,-7120,70],[-6850,-7420,110],[-7500,-7540,130],[-8030,-7340,130],[-8270,-6930,110],[-8225,-6640,90],[-8330,-6480,90],[-8391,-6325,70],[-8330,-6200,75],[-7900,-5950,80],[-7200,-5450,95],[-6500,-4990,90],[-5700,-5080,95],[-5120,-5680,95],[-4620,-6330,95],[-3980,-6980,100],[-3300,-7720,100],[-2560,-8330,110],[-1400,-8290,110],[-200,-8300,110],[700,-8300,100],[1500,-8300,95],[2500,-8210,95],[3800,-8120,100],[5000,-7980,110],[6200,-8260,110],[7470,-8470,100],[8480,-7500,110],[9060,-6200,120],[9140,-4900,120],[9400,-3500,120],[9480,-2300,120],[8820,-1220,130],[8300,-60,140],[8560,1300,170],[8620,2500,150],[8780,3300,130],[8600,3950,120],[8130,4230,125],[7660,3930,130],[7520,3300,120],[7640,2500,80],[7480,1960,60],[7080,1790,60],[6640,1850,50]];
const ORTE_E=[['Tegelberg',0],['Schloss Neuschwanstein',6],['Pöllatschlucht',10],['Ammergauer Alpen',17],['Schloss Linderhof',23],['Elmautal',27],['Loisachtal',33],['Eibsee',37]];
export let ORTE=ORTE_K;
// Bekannte Gipfel: Name, amtliche Höhe, Lage. Die Lage ist der höchste Punkt im Gelände (geprüft: höchstens gut 50 m Höhenunterschied, im Kerngebiet unter 20 m)
export const GIPFEL=[['Zugspitze',2962,9822,8118],['Alpspitze',2628,14433,7075],['Hochwanner',2744,15104,10784],['Dreitorspitze',2682,20226,10110],['Großer Waxenstein',2277,12542,5282],['Hohe Munde',2662,16510,16127],['Daniel',2340,1762,7042],['Ehrwalder Sonnenspitze',2417,5122,14205],['Kramerspitz',1985,14146,-1539],['Wank',1780,21376,-1920],['Frieder',2050,7522,-3006],['Kreuzspitze',2185,4320,-3295],['Geierköpfe',2161,1150,-2562],['Notkarspitze',1889,14622,-6718],['Ettaler Manndl',1633,17918,-10242],['Große Klammspitze',1924,2006,-6530],['Hochplatte',2082,-1397,-6182],['Hoher Straußberg',1933,-4978,-5142],['Säuling',2047,-7896,-4110],['Tegelberg',1881,-5566,-6878]];
export const ZEIGE={gipfel:true,strecke:true}; // Einstellungen: Gipfelnamen, Streckenband mit Karte
export const DS=20;export let W=null,LEN=1,GATES=[],F0=0,F1=0,ZIEL=0,RINGE=0;let ortS=[];
export function at(s){const f=clamp(s/DS,0,W.n-1.001),i=f|0,t=f-i,L=a=>a[i]+(a[i+1]-a[i])*t;const dx=W.x[i+1]-W.x[i],dy=W.y[i+1]-W.y[i],dz=W.z[i+1]-W.z[i],h=Math.hypot(dx,dz);return{x:L(W.x),y:L(W.y),z:L(W.z),a:Math.atan2(dx,-dz),g:Math.atan2(-dy,h)}}
// Antwort-Tore: Halbmesser und Abstand von der Mitte. QUIZ.links[k] = die richtige Antwort k steht links
export const TOR={r:38,ab:47},QUIZ={links:[]};
const seite=(g,l)=>{const d=l?-TOR.ab:TOR.ab;return{x:g.x+Math.cos(g.a)*d,y:g.y,z:g.z+Math.sin(g.a)*d}}; // Mitte des linken oder rechten Tors
export {seite};
function strecke(){
  const E=M===ENTDECKER;ORTE=E?ORTE_E:ORTE_K;
  const P=E?WEG_E:WEG_K,cr=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t),R=[],mark=[];
  for(let i=0;i<P.length-1;i++){const p=[P[Math.max(0,i-1)],P[i],P[i+1],P[Math.min(P.length-1,i+2)]],n=60;mark.push(R.length);for(let k=0;k<n;k++){const t=k/n;R.push([0,1].map(q=>cr(p[0][q],p[1][q],p[2][q],p[3][q],t)).concat(lerp(P[i][2],P[i+1][2],t)))}}
  R.push(P[P.length-1]);const S=[0];for(let i=1;i<R.length;i++)S.push(S[i-1]+Math.hypot(R[i][0]-R[i-1][0],R[i][1]-R[i-1][1]));
  const L=S[S.length-1],n=Math.floor(L/DS)+1;W={n,x:new Float64Array(n),y:new Float64Array(n),z:new Float64Array(n)};LEN=(n-1)*DS;
  for(let i=0,k=0;i<n;i++){const s=i*DS;while(k<S.length-2&&S[k+1]<s)k++;const t=(s-S[k])/(S[k+1]-S[k]||1);W.x[i]=lerp(R[k][0],R[k+1][0],t);W.z[i]=lerp(R[k][1],R[k+1][1],t);
    let g=-1e9;const a=E?[-88,-44,0,44,88]:[-30,0,30];for(const u of a)for(const v of a)g=Math.max(g,ground(W.x[i]+u,W.z[i]+v)-(E?Math.hypot(u,v)*.35:u||v?10:0));W.y[i]=g+lerp(R[k][2],R[k+1][2],t)}
  ortS=ORTE.map(o=>S[mark[o[1]]]);F0=E?S[mark[6]]:S[mark[4]]+100;F1=S[mark[E?40:30]];
  W.y[0]=E?1896:2963;const up=i=>i*DS>F0&&i*DS<F1?(E?.21:.17):E&&i*DS<F0?-.12:.02,dn=i=>i*DS<F0?(E?.36:.80):i*DS<F1?.24:.42;
  for(let i=n-2;i>=0;i--)if(i)W.y[i]=Math.max(W.y[i],W.y[i+1]-up(i)*DS); // rechtzeitig steigen
  for(let i=1;i<n;i++)W.y[i]=Math.max(W.y[i],W.y[i-1]-dn(i)*DS); // nicht zu steil fallen
  for(let r=0;r<12;r++){let q=W.y[0];for(let i=1;i<n-1;i++){const o=W.y[i];W.y[i]=(q+2*o+W.y[i+1])/4;q=o}}
  GATES=[];ZIEL=S[mark[P.length-2]]-20;if(E)ZIEL=LEN-240;const put=(s,r,q)=>{const p=at(s),c=Math.cos(p.g);GATES.push({s,...p,r,nx:Math.sin(p.a)*c,ny:-Math.sin(p.g),nz:-Math.cos(p.a)*c,q})};
  RINGE=0;if(E){ // zehn Fragen, dazwischen je zwei bis drei Ringe
    const q=[S[mark[3]]+150];for(let k=0;k<9;k++)q.push(lerp(S[mark[12]],S[mark[37]]+150,k/8));
    put(620,34);put(1250,34);
    q.forEach((s,k)=>{put(s,TOR.r,k);const e=q[k+1]??ZIEL+(ZIEL-s)/4,n=k===9?3:k?2:3;for(let i=1;i<=n;i++)put(lerp(s,e,i/(n+1)),k?40:32)});RINGE=GATES.length-10;return}
  const br=S[mark[34]],end=ZIEL;
  for(let s=620;s<F0-250;s+=560)put(s,30);
  for(let s=F0+120;s<F1-300;s+=(F1-F0-420)/23)put(s,46);
  for(let s=F1+120;s<br-120;s+=430)put(s,30);
  put(br,24);put(br+330,26);put(S[mark[38]],28);put(S[mark[39]]+60,30);put(end,30);RINGE=GATES.length;
}
const boe=()=>M.quiz?[72,22]:[98,28]; // Föhn und Schub durch Ringe, m/s. Im Entdeckerflug ruhiger, damit Zeit zum Lesen bleibt
const wind=s=>smooth(F0-250,F0+250,s)*(1-smooth(F1-700,F1+150,s)); // hier weht der Föhn
const hang=s=>smooth(F1-700,F1+100,s)*(1-smooth(ZIEL-60,ZIEL+60,s))*.8; // Hangaufwind in der Pöllatschlucht und am Schloss

/* ---------- Flug ---------- */
export function place(st,k=0){const s=k?GATES[k-1].s:0,p=at(s);Object.assign(st,fresh(),{x:p.x,y:p.y,z:p.z,dir:p.a,gam:k?p.g:.35,v:k?42:24,s,stage:k,wind:0,lift:0,schub:0,hitN:st.hitN&&k?st.hitN:0,done:null,note:null,ort:k?null:ORTE[0][0],oi:ortS.filter(o=>o<=s).length,bonus:false,over:0});st.h=st.y-ground(st.x,st.z);st.wind=wind(s)*boe()[0]*.97;if(!k){st.recht=0;for(let i=0;i<(M.quiz||0);i++)QUIZ.links[i]=Math.random()<.5}return st}
export const respawn=st=>place(st,st.stage);
export const target=st=>{const g=GATES[st.stage];return g?{x:g.x,y:g.y,z:g.z,name:g.q===undefined?'Ring':'Frage '+(g.q+1)}:M.goal};
export function step(st,steer,pitch,dt){
  const x0=st.x,y0=st.y,z0=st.z;st.note=null;st.ort=null;st.hit=null;
  if(st.chute>0){ // am Schirm wie in München
    st.chute=Math.min(1,st.chute+dt/1.1);const k=smooth(.2,1,st.chute);st.wind*=1-Math.min(1,dt*2);
    st.p+=(pitch-st.p)*Math.min(1,dt*5);st.dive=st.back=0;st.bank+=(steer*.75-st.bank)*Math.min(1,dt*3.5);st.dir+=st.bank*1.35*dt;
    const vh=11+4.5*st.p,vs=5.2+(st.p>0?3.6:1.7)*st.p,v=Math.hypot(vh,vs);st.v+=(v-st.v)*Math.min(1,dt*lerp(1.2,3,k));st.gam+=(Math.atan2(vs,vh)-st.gam)*Math.min(1,dt*3);
    const cg=Math.cos(st.gam);st.x+=Math.sin(st.dir)*cg*st.v*dt;st.z-=Math.cos(st.dir)*cg*st.v*dt;st.y-=Math.sin(st.gam)*st.v*dt;
  }else{
    // Föhn: schiebt in Blickrichtung und hält das Tempo, darum steigt man mit ihm beim Abfangen wirklich
    const f=wind(st.s),k=Math.max(f,hang(st.s));st.schub=Math.max(0,st.schub-dt/14);
    move(st,steer,pitch,dt,false,lerp(.22,.03,k),.00125);st.v+=k*Math.max(0,45-st.v)*1.6*dt;
    const[b0,b1]=boe();st.wind+=(f*(b0+b1*st.schub)-st.wind)*Math.min(1,dt*.9);
    const cg=Math.cos(st.gam),q=st.wind*dt;st.x+=Math.sin(st.dir)*cg*q;st.z-=Math.cos(st.dir)*cg*q;st.y-=Math.sin(st.gam)*q;
  }
  let b=1e18,bi=0;const i0=Math.round(st.s/DS);for(let i=Math.max(0,i0-12);i<=Math.min(W.n-1,i0+16);i++){const d=(W.x[i]-st.x)**2+(W.z[i]-st.z)**2;if(d<b){b=d;bi=i}}st.s=bi*DS;st.lat=Math.sqrt(b);
  while(st.oi<ortS.length&&st.s>=ortS[st.oi]-250)st.ort=ORTE[st.oi++][0];
  const g=ground(st.x,st.z);st.h=st.y-g;st.clear=clearance(st.x,st.y,st.z);
  const t=GATES[st.stage];
  if(t){const a=(x0-t.x)*t.nx+(y0-t.y)*t.ny+(z0-t.z)*t.nz,c=(st.x-t.x)*t.nx+(st.y-t.y)*t.ny+(st.z-t.z)*t.nz;
    if(a<0&&c>=0&&a>-40||st.s>t.s+60){const f=a<0&&c>=0?a/(a-c):1,ab=p=>Math.hypot(lerp(x0,st.x,f)-p.x,lerp(y0,st.y,f)-p.y,lerp(z0,st.z,f)-p.z),q=ab(t);
      if(t.q!==undefined){const l=ab(seite(t,true)),r=ab(seite(t,false));st.frage=t.q;if(Math.min(l,r)>t.r)st.note='keine';else if(l<r===QUIZ.links[t.q]){st.note='richtig';st.recht++;st.schub=1;st.v+=3}else st.note='falsch';st.stage++}
      else if(q<t.r){st.note='ring';st.hitN++;st.schub=1;st.v+=2;st.stage++}else{st.note='miss';st.stage++}}}
  if(!M.quiz){const p=bridge(x0,y0,z0),q=bridge(st.x,st.y,st.z);if(p.v*q.v<0&&Math.abs(q.u)<BRIDGE.half&&st.y<BRIDGE.y&&!st.bonus){st.bonus=true;st.note='bridge'}}
  const d=Math.hypot(st.x-M.goal.x,st.z-M.goal.z);
  if(st.stage>=GATES.length&&!st.chute&&d<(M.quiz?Math.min(230,(st.y-ground(M.goal.x,M.goal.z))*1.9+20):230)&&st.y-ground(M.goal.x,M.goal.z)<120)st.chute=.01;
  if(st.chute>0){if(st.y<=top(st.x,st.z)+1.1)st.done=d<=M.goal.r?'ziel':'daneben';return}
  const w=Math.cos(st.bank)*.8,q=Math.sin(st.bank)*.8,cx=Math.cos(st.dir),cz=Math.sin(st.dir);
  if(solid(st.x,st.y-.35,st.z)||solid(st.x+cx*w,st.y-q,st.z+cz*w)||solid(st.x-cx*w,st.y+q,st.z-cz*w))st.hit=LAKES.some(l=>Math.abs(g-l[4])<.05&&st.x>l[0]&&st.x<l[2]&&st.z>l[1]&&st.z<l[3])?'wasser':'fels';
  else if(st.h<28&&tree(st.x,st.y,st.z))st.hit='tree';
  else if(st.lat>1100||st.y>at(st.s).y+750||(st.stage>=GATES.length&&d>1500))st.hit='lost';
}
export const inGoal=(x,z)=>Math.hypot(x-M.goal.x,z-M.goal.z)/M.goal.r;
// Fliegt die Strecke selbst: fürs Menü und zum Testen
export function pilot(st,m={}){
  const f=Math.max(wind(st.s),hang(st.s)),trim=lerp(.22,.03,f),V=st.v+st.wind,end=st.stage>=GATES.length;let p=at(Math.min(LEN,st.s+Math.max(45,V*(m.look||1.05))));
  if(end)p={...M.goal,y:ground(M.goal.x,M.goal.z)+(st.chute?0:85)};
  {const g=GATES[st.stage];if(g?.q!==undefined&&g.s-st.s<700){const l=m.falsch?!QUIZ.links[g.q]:QUIZ.links[g.q],k=smooth(700,350,g.s-st.s)*(l?-1:1)*TOR.ab;p.x+=Math.cos(g.a)*k;p.z+=Math.sin(g.a)*k}}
  const dx=p.x-st.x,dz=p.z-st.z,E=Math.hypot(dx,dz);let e=Math.atan2(dx,-dz)-st.dir;e=Math.atan2(Math.sin(e),Math.cos(e));
  if(st.chute){const need=E/Math.max(4,(st.y-ground(M.goal.x,M.goal.z))/5.2);return[clamp(e*1.6,-1,1),clamp((need-11)/5,-1,1)]}
  const g=Math.atan2(st.y-p.y,E);return[clamp(e*2.6,-1,1),clamp(g>trim?(g-trim)/(.95-trim):(g-trim)/(trim+.24),-1,1)]}
