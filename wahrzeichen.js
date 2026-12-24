// Eigene Modelle für Münchner Wahrzeichen. Lage und Maße aus den LoD2-Daten, Verzierungen frei nachgebaut. Höhen y wie in city.js (über 505 m)
// WEG: Bauteile der LoD2-Daten, die ein Modell ersetzt: [x, z, Drehung, halbe Breite, halbe Tiefe, ab Höhe, nur Wände]
export const WEG={
 alt:[[-88.8,84,-.052,8.6,8.6,20],[-87.1,109.8,-.052,8.6,8.6,20],[102.6,209,.255,6.6,6.6,41.5],[112.7,314.5,.21,3.7,6.9,46.5],[207.6,297.1,.56,4.6,5.4,30],[274.3,362.2,.52,4.6,5,40],
  [200.9,-316.4,.21,5.6,5.6,43],[192.2,-276.4,.21,6,6,43],[158.8,-304.9,.21,11.2,11.2,44.5],[989.8,431.9,.23,9.6,9.6,50],[624.4,-348.2,.27,10.4,10.4,35.5],[-713,-96.8,.4,16.5,16.5,45.5]],
 muc:[[449,60.1,0,10.5,10.5,-20],[837.4,-195.2,0,21.5,21.5,-20,1]]};
// STIL: andere Fassade für diese Häuser: [x, z, Drehung, halbe Breite, halbe Tiefe, Stil aus fassade.js, Traufe höchstens so hoch über dem Fuß]
export const STIL={
 alt:[[129,176,.255,50,48,8],[345,-46,.24,10,17,9],[385,-27,.24,55,32,10],[222,-260,.24,19,8.5,14],[332,-175,.24,82,105,10],[-690,-78,.4,62,48,10],[-768,-717.5,.355,15,10,9,14.6],[-768,-718,.355,16,30,13],
  [-660.7,-750,.36,12.5,14,9],[-650,-785,.36,42,44,13],[-711,-622,.36,13,10,9],[-708,-606,.36,36,30,13],[569.3,445.5,.9,10,10,11],[598,457,0,7,7,11],[572,476,0,7,7,11],[582,462,-.65,11,3.5,11],[-466,603,-.55,11,8,11],[-455,623,-.55,11,7,11],[-479,610,0,6,6,11],[-468.5,628,0,6,6,11],[-474,619,1.05,9,2.5,11],[624,-349,.27,14,14,13]],
 muc:[[640,-250,0,95,75,6],[210,-790,0,330,190,12]]};
const TAU=Math.PI*2,F={zier:[.62,.57,.46],kupfer:[.20,.40,.31],gold:[.95,.62,.16],ziegel:[.40,.17,.10],ziegelhell:[.52,.29,.20],tuff:[.47,.39,.28],tuffhell:[.62,.54,.41],putz:[.60,.56,.47],gelb:[.68,.48,.19],gelbhell:[.76,.62,.36],dach:[.36,.12,.07],beton:[.50,.49,.46],stahl:[.62,.64,.66],dunkel:[.05,.055,.06],schiefer:[.07,.07,.075]};
// Arten im Shader: 0 glatt, 1 Backstein, 2 Kupfer, 3 Gold, 4 Zifferblatt, 5 Glas, 6 Naturstein, 7 durchbrochene Brüstung, 8 Dachziegel, 9 Glasdach mit Sprossen, 10 Rundbogenfries
function bauer(){
  const P=[],C=[],K=[];let ox=0,oz=0,c=1,s=0;
  const tri=(a,b,d,ua,ub,ud,f,k)=>{for(const[p,u]of[[a,ua],[b,ub],[d,ud]]){P.push(ox+c*p[0]-s*p[2],p[1],oz+s*p[0]+c*p[2]);C.push(...f);K.push(u[0],u[1],k)}};
  const eck=(a,b,d,e,f,k=0,w=1,h=1,u0=0,v0=0)=>{tri(a,b,d,[u0,v0],[u0+w,v0],[u0+w,v0+h],f,k);tri(a,d,e,[u0,v0],[u0+w,v0+h],[u0,v0+h],f,k)};
  const B={tri,eck,ort(x,z,dreh){ox=x;oz=z;c=Math.cos(dreh);s=Math.sin(dreh)},P,C,K,
    // Ecke i eines n-Ecks, dessen Seiten hx bzw. hz von der Mitte entfernt sind. Seite 0 zeigt nach +x, bei n = 4 ist Seite 1 +z
    pt(n,i,hx,hz,y,cx,cz){const a=(i-.5)*TAU/n,q=1/Math.cos(Math.PI/n);return[cx+Math.cos(a)*hx*q,y,cz+Math.sin(a)*hz*q]},
    // Körper aus Ringen [halbe Breite, halbe Tiefe, Höhe]
    ringe(n,R,f,k=0,cx=0,cz=0,zu=true){for(let j=0;j<R.length-1;j++){const[a,b,y]=R[j],[d,e,t]=R[j+1];for(let i=0;i<n;i++){const p=B.pt(n,i,a,b,y,cx,cz),q=B.pt(n,i+1,a,b,y,cx,cz),r=B.pt(n,i+1,d,e,t,cx,cz),o=B.pt(n,i,d,e,t,cx,cz),w=Math.hypot(q[0]-p[0],q[2]-p[2])||.01;eck(p,q,r,o,f,k,w,Math.hypot(t-y,a-d)||.01,k===1||k===6?0:i*w,y)}}
      if(zu){const[a,b,y]=R[R.length-1];if(a>.05)for(let i=0;i<n;i++)tri([cx,y,cz],B.pt(n,i,a,b,y,cx,cz),B.pt(n,i+1,a,b,y,cx,cz),[0,0],[1,0],[1,1],f,k===7||k===10||k===5?0:k)}},
    rund(n,R,f,k=0,cx=0,cz=0){B.ringe(n,R.map(([r,y])=>[r,r,y]),f,k,cx,cz)},
    kasten(x0,x1,y0,y1,z0,z1,f,k=0){B.ringe(4,[[(x1-x0)/2,(z1-z0)/2,y0],[(x1-x0)/2,(z1-z0)/2,y1]],f,k,(x0+x1)/2,(z0+z1)/2)},
    kugel(x,z,y,r,f=F.gold,k=3){B.rund(8,[[.05*r,y-r],[.7*r,y-.7*r],[r,y],[.7*r,y+.7*r],[.05*r,y+r]],f,k,x,z)},
    kreuz(x,z,y,h){B.kugel(x,z,y,h*.16);B.kasten(x-.07,x+.07,y,y+h,z-.07,z+.07,F.gold,3);B.kasten(x-h*.24,x+h*.24,y+h*.62,y+h*.7,z-.07,z+.07,F.gold,3);B.kasten(x-.07,x+.07,y+h*.62,y+h*.7,z-h*.24,z+h*.24,F.gold,3)},
    // Bezug auf einer Seite: (u, Höhe, Abstand vor der Wand)
    seite(n,i,hx,hz,cx=0,cz=0){const a=i*TAU/n,C1=Math.cos(a),S1=Math.sin(a),dx=C1*hx,dz=S1*hz;return(u,y,d)=>[cx+dx+C1*d-S1*u,y,cz+dz+S1*d+C1*u]},
    // Fenster mit vorstehendem Rahmen. art: 's' spitz, 'r' rund, 'e' eckig
    fenster(f,u,y,w,h,art,o={}){const fr=o.farbe||F.zier,rd=o.rand??.22,vor=o.vor??.24,N=art==='e'?1:4,um=(e)=>{const W=w/2+e,l=[[-W,y-e],[W,y-e]],sp=y+h-(art==='e'?-e:art==='s'?w*.95:w/2);if(art==='e')l.push([W,sp],[-W,sp]);else{for(let i=0;i<=N;i++){const t=i/N;l.push(art==='s'?[W*(1-Math.pow(t,1.55)),sp+(w*.95+e*1.5)*t]:[W*Math.cos(t*Math.PI/2),sp+W*Math.sin(t*Math.PI/2)])}for(let i=N-1;i>=0;i--){const t=i/N;l.push(art==='s'?[-W*(1-Math.pow(t,1.55)),sp+(w*.95+e*1.5)*t]:[-W*Math.cos(t*Math.PI/2),sp+W*Math.sin(t*Math.PI/2)])}}return l.map(p=>[p[0]+u,p[1]])};
      const a=um(0),b=um(rd),m=[u,y+h*.45],G=o.glas||F.dunkel,gk=o.glas?0:5;
      for(let i=0;i<a.length;i++){const j=(i+1)%a.length,p=a[i],q=a[j],P1=b[i],Q=b[j];tri(f(...m,.05),f(...p,.05),f(...q,.05),[m[0]-u,m[1]-y],[p[0]-u,p[1]-y],[q[0]-u,q[1]-y],G,gk);
        eck(f(...p,vor),f(...q,vor),f(...Q,vor),f(...P1,vor),fr);eck(f(...p,.05),f(...q,.05),f(...q,vor),f(...p,vor),fr.map(v=>v*.6));eck(f(...P1,0),f(...Q,0),f(...Q,vor),f(...P1,vor),fr)}
      if(o.stab){const t=.06;eck(f(u-t,y,.12),f(u+t,y,.12),f(u+t,y+h*.8,.12),f(u-t,y+h*.8,.12),fr);if(o.stab>1)eck(f(u-w/2,y+h*.5-t,.12),f(u+w/2,y+h*.5-t,.12),f(u+w/2,y+h*.5+t,.12),f(u-w/2,y+h*.5+t,.12),fr)}},
    uhr(f,u,y,r,dunkel){const N=24,k=4;for(let i=0;i<N;i++){const a=i/N*TAU,b=(i+1)/N*TAU,p=(t,e,d)=>f(u+Math.cos(t)*e,y+Math.sin(t)*e,d);tri(f(u,y,.2),p(a,r,.2),p(b,r,.2),[0,0],[Math.cos(a),Math.sin(a)],[Math.cos(b),Math.sin(b)],dunkel?[.05,.07,.12]:[.72,.70,.62],k);eck(p(a,r,.32),p(b,r,.32),p(b,r*1.12,.32),p(a,r*1.12,.32),F.gold,3);eck(p(a,r*1.12,0),p(b,r*1.12,0),p(b,r*1.12,.32),p(a,r*1.12,.32),F.zier)}},
    sims(n,hx,hz,y,h,v,f,cx=0,cz=0){B.ringe(n,[[hx,hz,y],[hx+v*.45,hz+v*.45,y+h*.35],[hx+v,hz+v,y+h*.6],[hx+v,hz+v,y+h],[hx-.05,hz-.05,y+h+v*.25]],f,0,cx,cz,false)},
    fries(n,hx,hz,y,h,f,cx=0,cz=0){B.ringe(n,[[hx,hz,y],[hx,hz,y+h]],f,10,cx,cz,false)},
    bruestung(n,hx,hz,y,h,f,cx=0,cz=0){B.ringe(n,[[hx,hz,y],[hx,hz,y+h]],f,7,cx,cz,false);B.ringe(n,[[hx-.12,hz-.12,y+h],[hx+.12,hz+.12,y+h],[hx+.12,hz+.12,y+h+.18],[hx-.12,hz-.12,y+h+.18]],f,0,cx,cz,false)},
    fiale(x,z,y,h,r,f,n=4){B.rund(n,[[r,y],[r,y+h*.42]],f,0,x,z);B.rund(n,[[r*1.35,y+h*.42],[r*1.35,y+h*.47]],f,0,x,z);B.rund(n,[[r*.95,y+h*.47],[r*.12,y+h*.95]],f,0,x,z);B.rund(4,[[r*.1,y+h*.9],[r*.42,y+h*.94],[r*.1,y+h]],f,0,x,z)},
    lisenen(n,hx,hz,y0,y1,b,v,f,k=0){for(let i=0;i<n;i++){const g=B.seite(n,i,hx,hz),l=(n===4?(i%2?hx:hz):hx*Math.tan(Math.PI/n));for(const q of[-1,1]){const u0=q*l,u1=q*(l-b);eck(g(u0,y0,v),g(u1,y0,v),g(u1,y1,v),g(u0,y1,v),f,k,b,y1-y0,0,y0);eck(g(u1,y0,0),g(u1,y0,v),g(u1,y1,v),g(u1,y1,0),f,k,v,y1-y0,0,y0);eck(g(u0,y1,0),g(u0,y1,v),g(u1,y1,v),g(u1,y1,0),f)}}}};
  return B}

function frauenkirche(B){for(const[x,z]of[[-88.8,84],[-87.1,109.9]]){B.ort(x,z,-.052);const Z=F.ziegel,H=F.ziegelhell,h=6.85;
  B.ringe(4,[[h,h,8],[h,h,68.6]],Z,1);
  const st=[10,28.5,42,55.5,68.5];for(let j=0;j<4;j++){const a=st[j],b=st[j+1];B.lisenen(4,h,h,a,b-1.2,1.5,.32,Z,1);B.fries(4,h+.2,h+.2,b-2.6,1.4,Z);B.sims(4,h+.05,h+.05,b-1.2,1.1,.5,H);
    for(let i=0;i<4;i++){const f=B.seite(4,i,h,h);if(j<3)for(const u of[-2.1,2.1])B.fenster(f,u,a+2.6,1.5,b-a-7,'s',{farbe:H,rand:.3,vor:.18,stab:2});else B.uhr(f,0,61.6,2.5)}}
  // Übergang ins Achteck mit kleinen Kupferdächern über den Ecken
  for(const q of[-1,1])for(const e of[-1,1]){const a=[q*h,68.6,e*h],b=[q*2.6,68.6,e*h],d=[q*h,68.6,e*2.6],t=[q*4.7,72,e*4.7];B.tri(a,b,t,[0,0],[1,0],[1,1],F.kupfer,2);B.tri(a,d,t,[0,0],[1,0],[1,1],F.kupfer,2)}
  const o=6.8;B.rund(8,[[o,68.6],[o,101.4]],Z,1);for(const[a,b]of[[69.2,85],[85,101.4]]){B.lisenen(8,o,o,a,b-1.1,.75,.28,Z,1);B.fries(8,o+.15,o+.15,b-2.3,1.2,Z);B.sims(8,o,o,b-1.1,1,.45,H);for(let i=0;i<8;i++)B.fenster(B.seite(8,i,o,o),0,a+2.4,1.9,b-a-6,'s',{farbe:H,rand:.3,vor:.2,stab:2})}
  B.rund(16,[[6.75,101.5],[6.95,102.3],[7.1,103.4],[6.95,104.6],[6.45,105.7],[5.5,106.8],[4.2,107.8],[2.8,108.5],[1.5,109],[.8,109.5],[.55,110.2]],F.kupfer,2);B.kugel(0,0,110.8,.85)}}

function rathaus(B){const T=F.tuff,H=F.tuffhell,h=5.75;B.ort(102.6,209,.255);
  B.ringe(4,[[h,h,10],[h,h,58]],T,6);for(const q of[-1,1])for(const e of[-1,1]){B.rund(8,[[1.15,10],[1.15,58]],T,6,q*h,e*h);for(const y of[24,34,46])B.rund(8,[[1.15,y],[1.4,y+.3],[1.4,y+.7],[1.15,y+.9]],H,0,q*h,e*h);
    B.rund(8,[[1.25,58],[1.25,64.5]],H,0,q*h,e*h);B.rund(8,[[1.6,64.5],[1.6,65],[1.05,65.2],[.12,71]],F.kupfer,2,q*h,e*h);B.kugel(q*h,e*h,71.3,.25)}
  for(const y of[24,34,46,56.6])B.sims(4,h,h,y,.9,.45,H);B.fries(4,h+.12,h+.12,55.2,1.4,H);
  for(let i=0;i<4;i++){const f=B.seite(4,i,h,h);
    for(const u of[-2.7,0,2.7]){B.fenster(f,u,26,1.35,6.2,'s',{farbe:H,stab:2});if(i!==1)B.fenster(f,u,36.5,1.35,7.4,'s',{farbe:H,stab:2})}
    B.fenster(f,0,12.5,5.2,10,'s',{farbe:H,rand:.6,vor:.5,stab:1});B.uhr(f,0,51.4,2.1,true);for(const u of[-3.6,3.6])B.fenster(f,u,48.6,.8,5,'s',{farbe:H,rand:.18})}
  // Glockenspiel-Erker zum Marienplatz: zwei Bühnen mit Figuren unter einem Kupferdach
  {const f=B.seite(4,1,h,h),w=2.9,t=2.3,kn=[[-w,0],[-w*.62,t],[w*.62,t],[w,0]];const wand=(y0,y1,e0,e1,fa,k)=>{for(let i=0;i<3;i++){const[a,b]=kn[i],[d,e]=kn[i+1];B.eck(f(a*e0,y0,b*e0),f(d*e0,y0,e*e0),f(d*e1,y1,e*e1),f(a*e1,y1,b*e1),fa,k,3,y1-y0)}};
    const deckel=(y,e,fa)=>{for(let i=1;i<3;i++)B.tri(f(kn[0][0]*e,y,0),f(kn[i][0]*e,y,kn[i][1]*e),f(kn[i+1][0]*e,y,kn[i+1][1]*e),[0,0],[1,0],[1,1],fa,0)};
    wand(32.2,35,.25,1.08,H,0);for(const[y,b]of[[35,40.2],[40.8,45.4]]){wand(y,y+.7,1.08,1.08,H,7);deckel(y+.02,1.05,H);wand(y,b,.55,.55,[.05,.09,.14],0);wand(b-.9,b,1.05,1.05,F.kupfer,2);wand(b,b+.35,1.18,1.18,F.gold,3);deckel(b,1.15,H);
      for(const[u,d]of[[-w,.05],[-w*.62,t],[w*.62,t],[w,.05]]){const p=f(u,0,d);B.rund(6,[[.16,y],[.16,b]],H,0,p[0],p[2])}
      const bunt=[[.55,.06,.05],[.06,.14,.45],[.75,.55,.12],[.60,.58,.52],[.10,.32,.14]];for(let i=0;i<7;i++){const u=(i-3)*.72,d=1.95-Math.abs(i-3)*.24,p=f(u,0,d);B.rund(6,[[.24,y+.7],[.17,y+1.75],[.05,y+1.8]],bunt[i%5],0,p[0],p[2]);B.kugel(p[0],p[2],y+1.95,.17,[.62,.42,.30],0)}}
    wand(45.7,48.6,1.2,.12,F.kupfer,2)}
  B.bruestung(4,h+.7,h+.7,57.6,1.15,H);
  B.rund(8,[[4,57.6],[4,66]],T,6);for(let i=0;i<8;i++){B.fenster(B.seite(8,i,4,4),0,59.2,1.75,5.6,'s',{farbe:H,stab:2});const a=(i+.5)*TAU/8;B.fiale(Math.cos(a)*4.4,Math.sin(a)*4.4,63.4,6,.27,H)}B.sims(8,4,4,65.4,.7,.4,H);B.bruestung(8,4.25,4.25,66.1,.95,H);
  B.rund(8,[[2.85,66],[2.85,73.4]],T,6);for(let i=0;i<8;i++){B.fenster(B.seite(8,i,2.85,2.85),0,67.4,1.25,5,'s',{farbe:H,rand:.18,stab:1});const a=(i+.5)*TAU/8;B.fiale(Math.cos(a)*3.1,Math.sin(a)*3.1,71.4,4.6,.2,H)}B.sims(8,2.85,2.85,73,.5,.3,H);B.bruestung(8,3,3,73.5,.75,H);
  B.rund(8,[[1.75,73.4],[1.75,80]],T,6);for(let i=0;i<8;i++)B.fenster(B.seite(8,i,1.75,1.75),0,74.6,.75,4.4,'s',{farbe:H,rand:.13,vor:.15});B.sims(8,1.75,1.75,79.6,.5,.35,H);
  B.rund(8,[[1.7,80.2],[.22,91]],H,6);for(let i=0;i<8;i+=2)for(let j=0;j<8;j++){const t=(j+.5)/8.4,r=(1.7+(.22-1.7)*t)*1.06,a=(i+.5)*TAU/8;B.kugel(Math.cos(a)*r,Math.sin(a)*r,80.2+10.8*t,.2*(1-t*.4),H,0)}
  B.rund(8,[[.2,90.8],[.6,91.1],[.6,91.4]],H);B.rund(8,[[.42,91.4],[.24,92.8],[.1,93]],F.gold,3);B.kugel(0,0,93.2,.26);B.kasten(-.08,.08,92.3,92.5,-.7,.7,F.gold,3);
  // Giebelchen und Fialen über der Traufe zum Marienplatz
  B.ort(0,0,0);const reihe=(x0,z0,x1,z1,y,n)=>{const l=Math.hypot(x1-x0,z1-z0),w=Math.atan2(z1-z0,x1-x0);B.ort(x0,z0,w);for(let i=0;i<=n;i++){const u=l*i/n;B.fiale(u,0,y-1.5,6.2,.3,H);if(i<n){const m=u+l/n/2,b=Math.min(1.7,l/n*.36);B.kasten(m-b,m+b,y,y+2.6,-1.6,.12,T,6);for(const q of[-.02,.14])B.tri([m-b-.2,y+2.6,q],[m+b+.2,y+2.6,q],[m,y+5.6,q],[0,0],[1,0],[1,1],H,0);B.eck([m-b-.2,y+2.6,.12],[m,y+5.6,.12],[m,y+5.6,-3.4],[m-b-.2,y+2.6,-1.6],F.schiefer);B.eck([m+b+.2,y+2.6,.12],[m,y+5.6,.12],[m,y+5.6,-3.4],[m+b+.2,y+2.6,-1.6],F.schiefer);B.fenster((a,c,d)=>[m+a,c,.12+d],0,y+.4,1.1,2.5,'s',{farbe:H,rand:.14,vor:.12});B.fiale(m,.06,y+5.2,1.8,.14,H)}}};
  reihe(77.4,204.8,97,209.9,30,5);reihe(108.8,214.9,134.5,221.6,30,6);reihe(154.5,226.9,167.6,230.3,30,3)}

function alterPeter(B){const W=F.putz,H=F.zier,x=3.05,z=6.3;B.ort(112.7,314.5,.21);B.ringe(4,[[x,z,10],[x,z,67.4]],W,6);
  for(const[a,b]of[[46.5,57],[57,67.4]]){B.lisenen(4,x,z,a,b-.9,.8,.22,H);B.sims(4,x,z,b-.9,.9,.55,H)}B.lisenen(4,x,z,14,45.6,.8,.22,H);B.sims(4,x,z,45.6,.9,.45,H);
  for(let i=0;i<4;i++){const f=B.seite(4,i,x,z),lang=i%2===0;for(const u of lang?[-3.1,0,3.1]:[-1.3,1.3]){B.fenster(f,u,48.6,1.25,6,'r',{farbe:H,stab:2});B.fenster(f,u,32,1.1,6,'r',{farbe:H})}
    for(const u of lang?[-3,3]:[-1.42,1.42])B.uhr(f,u,63.3,lang?1.75:1.15);if(lang)B.fenster(f,0,60,1.3,5.2,'r',{farbe:H});for(const u of lang?[-3,3]:[])B.fenster(f,u,58.4,1,2.2,'r',{farbe:H,rand:.15})}
  B.ringe(4,[[x+.2,z+.2,67.4],[x+1,z+1,67.9],[x+1,z+1,68.3]],H);B.bruestung(4,x+.9,z+.9,68.3,1.2,F.dunkel);
  const a=2.35,b=5.3;B.ringe(4,[[a,b,68.3],[a,b,72]],W);B.lisenen(4,a,b,68.3,71.6,.5,.15,H);for(let i=0;i<4;i++)for(const u of i%2?[0]:[-2.6,0,2.6])B.fenster(B.seite(4,i,a,b),u,69,1,2.3,'r',{farbe:H,rand:.15,vor:.15});B.sims(4,a,b,71.6,.6,.5,H);
  B.ringe(4,[[a+.45,b+.45,72.2],[a+.35,b+.1,73.2],[a+.05,b-.8,74.6],[a-.55,b-2.4,76],[1.75,1.75,77.4]],F.kupfer,2);
  B.rund(8,[[1.9,77.2],[1.9,77.8]],H);for(let i=0;i<8;i++){const t=(i+.5)*TAU/8;B.rund(6,[[.2,77.8],[.17,82]],H,0,Math.cos(t)*1.6,Math.sin(t)*1.6)}B.rund(8,[[.55,77.8],[.55,82]],F.dunkel);B.sims(8,1.6,1.6,81.7,.7,.35,H);
  B.rund(8,[[1.95,82.4],[1.9,83.1],[1.45,84],[.8,84.7],[.55,85.4],[.8,86.2],[.75,86.9],[.42,87.6],[.34,88.5],[.1,102.5]],F.kupfer,2);B.kugel(0,0,102.7,.45);B.kreuz(0,0,102.9,2.6)}

function weitere(B){
  // Altes Rathaus: Turm mit Ecktürmchen
  {B.ort(207.6,297.1,.56);const x=3.7,z=4.45,W=F.putz,H=F.zier;B.ringe(4,[[x,z,10],[x,z,43]],W,6);B.lisenen(4,x,z,12,42,.7,.2,H);for(const y of[24,34,42])B.sims(4,x,z,y,.7,.4,H);for(let i=0;i<4;i++){const f=B.seite(4,i,x,z);B.uhr(f,0,38.6,1.7,true);for(const u of[-1.5,1.5]){B.fenster(f,u,26,1.1,5.5,'s',{farbe:H,stab:1});B.fenster(f,u,16,1.1,5,'s',{farbe:H,stab:1})}}
    for(const q of[-1,1])for(const e of[-1,1]){B.rund(8,[[.3,39],[.95,41],[.95,46]],W,0,q*x,e*z);B.rund(8,[[1.2,46],[.1,50.6]],F.dach,8,q*x,e*z);B.kugel(q*x,e*z,50.8,.2)}
    B.ringe(4,[[x+.1,z+.1,43],[x-.9,z-1.1,47],[2.1,2.3,50]],F.dach,8);B.rund(8,[[1.85,49.8],[1.85,55]],W);for(let i=0;i<8;i++)B.fenster(B.seite(8,i,1.85,1.85),0,50.8,.8,3.2,'r',{farbe:H,rand:.12,vor:.12});B.sims(8,1.85,1.85,54.6,.5,.35,H);B.rund(8,[[2.15,55],[1.5,57.5],[.9,60.5],[.12,66]],F.dach,8);B.kreuz(0,0,66,1.8)}
  // Heilig-Geist-Kirche
  {B.ort(274.3,362.2,.52);const x=3.45,z=3.9,W=F.gelbhell,H=F.zier;B.ringe(4,[[x,z,10],[x,z,58]],W);B.lisenen(4,x,z,12,57.3,.8,.22,H);for(const y of[32,45,57])B.sims(4,x,z,y,.9,.5,H);for(let i=0;i<4;i++){const f=B.seite(4,i,x,z);B.uhr(f,0,54.2,1.35);B.fenster(f,0,47,1.8,5,'r',{farbe:H,stab:2});B.fenster(f,0,35,1.5,6.5,'r',{farbe:H});B.fenster(f,0,22,1.4,6,'r',{farbe:H})}
    B.ringe(4,[[x+.5,z+.5,57.9],[x+.35,z+.4,59.3],[x-.1,z,61.5],[x-1,z-1.1,63.8],[1.5,1.6,65.5]],F.kupfer,2);B.rund(8,[[1.35,65.4],[1.35,69]],W);for(let i=0;i<8;i+=2)B.fenster(B.seite(8,i,1.35,1.35),0,66,.75,2.4,'r',{farbe:H,rand:.12,vor:.12});B.rund(8,[[1.7,69],[1.6,70],[.9,71.2],[.5,72],[.75,73],[.4,74],[.08,77]],F.kupfer,2);B.kreuz(0,0,77,1.9)}
  // Theatinerkirche: zwei Türme und die Kuppel
  for(const[x0,z0,h]of[[200.9,-316.4,4.45],[192.2,-276.4,4.75]]){B.ort(x0,z0,.21);const G=F.gelb,H=F.gelbhell;B.ringe(4,[[h,h,10],[h,h,58.6]],G);for(const[a,b]of[[12,29],[29,44],[44,58.6]]){B.lisenen(4,h,h,a,b-1,1.1,.3,H);B.sims(4,h,h,b-1,1,.65,H);for(let i=0;i<4;i++){const f=B.seite(4,i,h,h);if(b>50){B.fenster(f,0,45.6,2.2,6.6,'r',{farbe:H,rand:.35,stab:2});B.uhr(f,0,55.1,1.35)}else B.fenster(f,0,a+3,1.9,b-a-6.5,'r',{farbe:H,rand:.35})}}
    // Voluten an den Ecken
    for(const q of[-1,1])for(const e of[-1,1])for(const[u,y,r]of[[.98,60,.95],[.82,61.9,.7],[.7,63.4,.5]])B.kugel(q*h*u,e*h*u,y,r,H,0);
    B.ringe(4,[[h-.2,h-.2,58.6],[h-.5,h-.5,60.5],[h-1.2,h-1.2,63.5]],G);for(let i=0;i<4;i++)B.fenster(B.seite(4,i,h-.6,h-.6),0,59.4,1.2,2.4,'r',{farbe:H,vor:.5});B.sims(4,h-1.25,h-1.25,63.2,.6,.5,H);B.rund(12,[[h-1,63.8],[h-1.15,65.2],[h-1.9,66.8],[h-3,67.9],[1.05,68.3]],F.kupfer,2);B.rund(8,[[.95,68.2],[.95,70.6]],H);B.rund(8,[[1.2,70.6],[.9,71.5],[.2,72.2]],F.kupfer,2);B.kreuz(0,0,72.4,2)}
  {B.ort(158.8,-304.9,.21);const G=F.gelb,H=F.gelbhell,r=10;B.rund(16,[[r,43],[r,59]],G);B.lisenen(16,r,r,45,58,.55,.35,H);B.sims(16,r,r,44,1,.6,H);B.sims(16,r,r,58,1.2,.9,H);for(let i=0;i<16;i++)B.fenster(B.seite(16,i,r,r),0,47.4,1.6,8,'r',{farbe:H,rand:.3,stab:2});
    B.rund(32,[[10.4,59.2],[10.25,60.6],[9.7,62.2],[8.7,64],[7.2,65.7],[5.2,67.1],[3.1,67.9]],F.kupfer,2);B.rund(8,[[2.7,67.7],[2.7,72.6]],G);for(let i=0;i<8;i++)B.fenster(B.seite(8,i,2.7,2.7),0,68.8,1,3,'r',{farbe:H,rand:.16,vor:.16});B.sims(8,2.7,2.7,72.2,.6,.45,H);B.rund(16,[[3,72.8],[2.7,74],[1.7,75.2],[.5,75.8],[.3,76.6]],F.kupfer,2);B.kreuz(0,0,76.9,2.6)}
  // St. Lukas: Kuppel mit Rippen
  {B.ort(989.8,431.9,.23);B.sims(8,8.1,8.1,49.7,1,.6,F.zier);B.rund(8,[[8.7,50.6],[8.2,52.5],[7.1,54.6],[5.6,56.8],[4,58.6],[2.6,59.8]],F.kupfer,2);B.rund(8,[[2.3,59.7],[2.3,63.2]],F.ziegelhell,1);for(let i=0;i<8;i++)B.fenster(B.seite(8,i,2.3,2.3),0,60.4,.85,2.3,'r',{rand:.14,vor:.14});B.rund(8,[[2.7,63.2],[1.5,65],[.2,68]],F.kupfer,2);B.kreuz(0,0,68,2)}
  // Staatskanzlei
  {B.ort(624.4,-348.2,.27);const r=9.2,W=F.zier;B.rund(24,[[r,35],[r,42]],W,6);B.sims(24,r,r,41.4,.9,.6,W);for(let i=0;i<24;i++)B.fenster(B.seite(24,i,r,r),0,37,1.1,3.6,'r',{rand:.16,vor:.16});B.rund(32,[[9.3,42.3],[9,44.2],[8.2,46.4],[6.8,48.6],[4.8,50.5],[2.6,51.7]],F.kupfer,2);B.rund(12,[[2.1,51.6],[2.1,54.4]],W);for(let i=0;i<12;i+=2)B.fenster(B.seite(12,i,2.1,2.1),0,52.2,.7,1.7,'r',{rand:.1,vor:.1});B.rund(16,[[2.4,54.4],[2,55.5],[.9,56.4],[.1,57.4]],F.kupfer,2)}
  // Justizpalast: Glaskuppel über der Halle
  {B.ort(-713,-96.8,.4);B.ringe(4,[[15.3,15.3,45],[15.3,15.3,47.5]],F.zier);B.sims(4,15.3,15.3,46.8,1,.6,F.zier);B.ringe(4,[[14.9,14.9,47.8],[14.6,14.6,51],[13.3,13.3,54.6],[10.9,10.9,58],[7.9,7.9,61],[5.3,5.3,62.9],[3,3,64]],F.stahl,9);B.ringe(4,[[2.7,2.7,63.9],[2.7,2.7,70.5]],F.zier);for(let i=0;i<4;i++)B.fenster(B.seite(4,i,2.7,2.7),0,65,1.7,4.2,'r',{rand:.2});B.sims(4,2.7,2.7,70,.7,.5,F.zier);B.ringe(4,[[3,3,70.8],[2.4,2.4,72.6],[1,1,74],[.1,.1,77]],F.kupfer,2);for(const q of[-1,1])for(const e of[-1,1]){B.rund(4,[[1,45],[1,50]],F.zier,0,q*15,e*15);B.rund(8,[[1.2,50],[.7,51.4],[.1,53.5]],F.kupfer,2,q*15,e*15)}}
}

function olympiapark(B,ground){
  // Olympiaturm: 291 m, Restaurant und Aussicht im Korb, darüber die Antennenplattformen
  {const x=449,z=60.1,g=ground(x,z),Y=l=>l.map(([r,y])=>[r,y+g]);B.ort(x,z,0);const b=F.beton,D=F.dunkel;B.rund(24,Y([[8.3,-4],[7.4,20],[6.7,70],[6.2,130],[6,170]]),b);
    for(let i=0;i<4;i++){const f=B.seite(4,i,6.6,6.6);for(let y=14;y<166;y+=9)B.fenster(f,0,g+y,.7,2,'e',{farbe:b,rand:.08,vor:y<60?.9:.35})}
    B.rund(32,Y([[6,169],[8.6,172],[11.2,174.6],[11.6,175.6]]),b);B.rund(32,Y([[11.2,175.6],[11.5,179.2]]),D,9);B.rund(32,Y([[11.9,179.2],[11.9,180.4]]),b);B.rund(32,Y([[11.1,180.4],[11.4,184]]),D,9);B.rund(32,Y([[12,184],[12,184.8]]),b);B.bruestung(32,11.8,11.8,g+184.8,1.3,F.stahl);B.rund(32,Y([[9,184.8],[9,188.6]]),D,9);B.rund(32,Y([[9.8,188.6],[9.8,189.3]]),b);B.bruestung(32,9.6,9.6,g+189.3,1.3,F.stahl);
    B.rund(24,Y([[5,189.3],[4.8,199]]),b);for(const[y,r]of[[196,7.6],[202,7.6],[208,6.8],[214,6]]){B.rund(24,Y([[4.2,y-1],[r,y],[r,y+.6]]),b);B.bruestung(24,r-.1,r-.1,g+y+.6,1,F.stahl);for(let i=0;i<7;i++){const a=i*TAU/7+y;B.rund(10,[[.95,g+y+.9],[.95,g+y+2.9]],[.70,.70,.68],0,Math.cos(a)*(r-1.2),Math.sin(a)*(r-1.2))}}
    B.rund(20,Y([[4.2,199],[3.6,218],[3.3,232]]),b);let y=232,i=0;for(const[r,h]of[[2.3,8],[2.3,8],[2,8],[2,8],[1.6,8],[1.3,7],[1,6],[.6,6]]){B.rund(14,Y([[r,y],[r,y+h]]),i++%2?[.62,.62,.60]:[.62,.05,.03]);y+=h}}
  // BMW Museum: die Schale wird nach oben weiter
  {const x=837.4,z=-195.2,g=ground(x,z);B.ort(x,z,0);B.rund(48,[[10,g-3],[11,g+1.5],[13.6,g+6],[16.8,g+11],[19.2,g+15],[20.2,g+18]].map(a=>a),F.stahl)}
}

export function createWahrzeichen(THREE,region,{OUT,sun,pil,ground}){
  const B=bauer();if(region==='alt'){frauenkirche(B);rathaus(B);alterPeter(B);weitere(B)}else olympiapark(B,ground);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(B.P,3));g.setAttribute('aC',new THREE.Float32BufferAttribute(B.C,3));g.setAttribute('aK',new THREE.Float32BufferAttribute(B.K,3));
  const m=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{sunD:{value:sun},pil},vertexShader:'attribute vec3 aC,aK;varying vec3 vC,vK,vP;void main(){vC=aC;vK=aK;vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform vec3 sunD,pil;varying vec3 vC,vK,vP;
    #include <common>
    float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float rausch(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+1.),f.x),f.y);}
    float zeiger(vec2 p,float a,float l,float b){vec2 d=vec2(sin(a),cos(a));float t=dot(p,d);return step(-.12,t)*step(t,l)*step(abs(dot(p,vec2(d.y,-d.x))),b);}
    void main(){vec3 n=normalize(cross(dFdx(vP),dFdy(vP)));vec3 V=normalize(cameraPosition-vP);if(dot(n,V)<0.)n=-n;float k=floor(vK.z+.5),sh=1.,gl=0.;vec2 u=vK.xy,fw=max(fwidth(u),vec2(.002));vec3 c=vC;
      if(k==1.){vec2 z=vec2(u.x/.36+.5*floor(u.y/.16),u.y/.16);c*=mix(mix(.84,1.1,hs(floor(z))),1.,smoothstep(.05,.2,fw.y))*mix(.88,1.06,rausch(vP.xy*.3+vP.z*.2));}
      if(k==2.){float s=rausch(vec2(atan(vP.x,vP.z)*400.+u.x*2.5,vP.y*.35));c*=mix(.72,1.18,s);c=mix(c,vec3(.30,.44,.36),.3*rausch(vP.xz*1.3+vP.y));c*=mix(1.,.8,smoothstep(.42,.5,abs(fract(u.x/.8)-.5))*(1.-smoothstep(.1,.4,fw.x)));}
      if(k==4.){float r=length(u),a=atan(u.x,u.y);bool dk=c.r<.3;vec3 z=dk?vec3(.95,.66,.2):vec3(.03);float st=step(.70,r)*step(r,.90)*step(abs(fract(a/6.2831853*12.+.5)-.5),.10),w=step(.94,r);c=mix(c,z,max(max(st,w),max(zeiger(u,1.05,.52,.055),zeiger(u,4.55,.80,.035))));}
      if(k==6.){vec2 z=vec2(u.x/1.1+.5*step(.5,fract(u.y/1.1)),u.y/.55),f=abs(fract(z)-.5);c*=mix(.88,1.08,hs(floor(z)))*mix(.82,1.,step(f.y,.46)*step(f.x,.48)+smoothstep(.05,.2,fw.y));c*=mix(.86,1.05,rausch(vP.xy*.4));}
      if(k==7.){vec2 z=fract(vec2(u.x/.7,u.y))-.5;if(fw.x<.35&&length(vec2(z.x,(fract(vP.y*1.43)-.5)))<.33)discard;c*=mix(1.,.7,smoothstep(.1,.5,fw.x));}
      if(k==8.){c*=mix(mix(.82,1.12,hs(floor(vec2(u.x/.25,vP.y/.3)))),1.,smoothstep(.06,.2,fw.y));}
      if(k==10.){float x=fract(u.x/1.15)-.5,y=vP.y;float d=length(vec2(x*1.15,0.));c*=mix(mix(1.35,.5,step(d,.40)),.95,smoothstep(.2,.7,fw.x));}
      if(k==5.){vec2 z=abs(fract(u/vec2(.42,.6))-.5);c=mix(vec3(.035,.045,.06),vec3(.09,.09,.085),(1.-step(z.x,.44)*step(z.y,.46))*(1.-smoothstep(.1,.3,fw.x)));gl=.6;}
      if(k==9.){vec2 z=abs(fract(vec2(u.x/1.5,vP.y/1.8))-.5);float s=mix(1.-step(z.x,.45)*step(z.y,.45),.18,smoothstep(.15,.5,fw.x));c=mix(vec3(.08,.12,.14),vC*.8+.05,s);gl=1.-s;}
      {vec3 q=vP-pil;float t=-dot(q,sunD);if(t>0.&&t<260.)sh=mix(.45,1.,smoothstep(.45-t*.001,.95+t*.012,length(q+sunD*t)));}
      float d=max(dot(n,sunD),0.);vec3 amb=vec3(.60,.70,.88)*.62*(.72+.28*n.y)+vec3(.16,.14,.11)*(1.-.5*n.y);vec3 R=reflect(-V,n),sky=mix(vec3(.52,.58,.68),vec3(.20,.32,.60),clamp(R.y*1.6,0.,1.))*(R.y<0.?.45:1.);
      vec3 col=c*(vec3(1.75,1.6,1.38)*d*sh+amb*.72)*1.12;
      if(k==3.)col=col*.55+c*(sky*.9+vec3(2.6,2.3,1.8)*pow(max(dot(R,sunD),0.),24.)*sh);
      if(k==2.)col+=vec3(.25)*pow(max(dot(R,sunD),0.),14.)*sh;
      if(gl>0.)col=mix(col,c+sky*(.14+.86*pow(1.-max(dot(n,V),0.),5.)+(k==9.?.22:0.))+vec3(5.)*pow(max(dot(R,sunD),0.),300.),gl);
      ${OUT.replace('fd*fd*4.2e-8-fd*.00005','fd*fd*3.2e-8-fd*.00004')}
    }`});
  const o=new THREE.Mesh(g,m);g.computeBoundingSphere();o.name='wahrzeichen';o.userData.dreiecke=B.P.length/9;return o}
