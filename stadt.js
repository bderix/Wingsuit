// Grafik für München: Luftbilder, Gebäude, Bäume, Zeltdach-Masten, Aufwinde, Ringe, Ziel.
// Daten: Bayerische Vermessungsverwaltung – www.geodaten.bayern.de, CC BY 4.0, bearbeitet (werkzeuge/stadt_nah.py, stadt_fern.py)
import {REGIONS,M,ZEIGE,ground,top,setData,setFern} from './city.js';
import {reifen} from './ellipse.js';
import {untergrund} from './stadtkarte.js';
import {createSchilder} from './schilder.js';
import {FASSADE,FASSADE_FN} from './fassade.js';
import {WEG,STIL,createWahrzeichen} from './wahrzeichen.js';
export const SIZES={muc:{'nah.json':4029,'fern.json':280,'hoehe.png':126,'fern.jpg':1138,'00f.jpg':381,'00h.jpg':2185,'01f.jpg':405,'01h.jpg':2253,'10f.jpg':360,'10h.jpg':2076,'11f.jpg':329,'11h.jpg':1854,'20f.jpg':420,'20h.jpg':2377,'21f.jpg':400,'21h.jpg':2188},
  alt:{'nah.json':11114,'fern.json':280,'hoehe.png':277,'fern.jpg':1164,'00f.jpg':421,'00h.jpg':2351,'01f.jpg':433,'01h.jpg':2333,'10f.jpg':420,'10h.jpg':2258,'11f.jpg':456,'11h.jpg':2431,'20f.jpg':408,'20h.jpg':2279,'21f.jpg':409,'21h.jpg':2242}}; // kB
export async function createCity(view,region,progress){
  const {THREE,OUT,treeMat,TREES,quad,renderer}=view,FILES=SIZES[region],BOX=REGIONS[region],group=new THREE.Group(),sum=Object.values(FILES).reduce((a,b)=>a+b);let got=0;const ok=f=>progress((got+=FILES[f])/sum),url=f=>region+'_'+f;
  const img=f=>new Promise((y,n)=>{const i=new Image();i.onload=()=>{ok(f);y(i)};i.onerror=()=>n(new Error(f));i.src=url(f)}),js=f=>fetch(url(f)).then(r=>{if(!r.ok)throw new Error(f);return r.json()}).then(j=>{ok(f);return j});
  // Luftbild je Kachel: Farbe grob, Helligkeit fein. Die feinen Bilder nacheinander auf die Grafikkarte, sonst wird der Speicher knapp
  const gray=i=>{const t=new THREE.Texture(i);t.format=THREE.RedFormat;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());t.needsUpdate=true;renderer.initTexture(t);t.onUpdate=null;return t};
  const small=view.lowMemory()||renderer.capabilities.maxTextureSize<4096,fine=async f=>{let i=await img(f);if(small){const c=document.createElement('canvas');c.width=c.height=2048;c.getContext('2d').drawImage(i,0,0,2048,2048);i=c}const t=gray(i);t.source.data={width:i.width,height:i.height};return t};
  const [near,far,iH,iF,...iT]=await Promise.all([js('nah.json'),js('fern.json'),...['hoehe.png','fern.jpg','00f.jpg','01f.jpg','10f.jpg','11f.jpg','20f.jpg','21f.jpg'].map(img)]);
  const tH=[];for(const k of ['00h','01h','10h','11h','20h','21h'])tH.push(await fine(k+'.jpg'));
  await new Promise(r=>setTimeout(r,30));
  const bin=(s,T)=>new T(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
  {const c=document.createElement('canvas');c.width=1500;c.height=1000;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(iH,0,0);const d=g.getImageData(0,0,1500,1000).data,o=new Uint8Array(1500000);for(let i=0;i<o.length;i++)o[i]=d[i*4];
    const G=bin(near.ground,Int16Array);setData(region,G,o,[]);const t=bin(near.trees,Int16Array),l=[];for(let i=0;i<t.length;i+=3)l.push([t[i],ground(t[i],t[i+1])-.2,t[i+1],t[i+2]/10]);setData(region,G,o,l);group.userData.trees=l}
  const sun=new THREE.Vector3(.358,.774,.522).normalize(); // Sonnenstand der Luftbilder, aus dem Schatten des Olympiaturms

  /* ---------- Material: Luftbild für Boden und Dächer, erzeugte Fassaden ---------- */
  const mat=(t,x0,z0,w,h,o={})=>new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{air:{value:t},lum:{value:o.lum||null},box:{value:new THREE.Vector4(x0,z0,1/w,1/h)},sunD:{value:sun},pil:view.pil,time:view.time},
    vertexShader:`${o.inst?'attribute vec4 aB;attribute vec3 aC;varying vec3 vC;':''}attribute vec2 aT;attribute float aS;${o.inst||o.ground?'':'attribute vec2 aW;'}varying vec2 vT,vW;varying float vS;varying vec3 vP;
      void main(){vT=aT;vS=aS;vW=${o.inst||o.ground?'vec2(0.)':'aW*.1'};${o.inst?`float c=cos(aC.x),s=sin(aC.x);vec3 q=position;vC=aC;vec2 e=q.xz*aB.zw*(q.y>1.1?vec2(aB.z>aB.w?.55:.02,aB.z>aB.w?.02:.55):vec2(1.));float hh=aC.z,rf=min(4.5,hh*.28);
        vP=vec3(aB.x+c*e.x-s*e.y,aC.y+(q.y<.5?-3.:q.y>1.1?hh:hh-rf),aB.y+s*e.x+c*e.y);vT=vec2(aT.x*(abs(aT.y)>1.5?aB.w:aB.z),vP.y-aC.y);vW=vec2(abs(aT.y)>1.5?aB.w:aB.z,hh-rf);if(q.y>1.1||aT.x<-.5)vT.y=-1.;vS=floor(fract(aB.x*.137+aB.y*.071)*32.)+(hh>45.?32.:0.);`:'vP=position;'}
      gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
    fragmentShader:`uniform sampler2D air,lum;uniform vec4 box;uniform vec3 sunD,pil;uniform float time;varying vec2 vT,vW;varying float vS;varying vec3 vP;${o.inst?'varying vec3 vC;':''}
    #include <common>
    float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}${o.ground?'':FASSADE_FN}
    void main(){vec3 n=normalize(cross(dFdx(vP),dFdy(vP)));vec3 V=normalize(cameraPosition-vP);if(dot(n,V)<0.)n=-n;float dist=distance(vP,cameraPosition);
      vec2 a=clamp((vP.xz-box.xy)*box.zw,.0004,.9996);vec3 al=texture2D(air,vec2(a.x,1.-a.y)).rgb,col;
      ${o.lum?`al=pow(clamp(al+(texture2D(lum,vec2(a.x,1.-a.y)).r-dot(al,vec3(.299,.587,.114))),.004,1.),vec3(2.2));`:''}float sh=1.;
      {vec3 q=vP-pil;float t=-dot(q,sunD);if(t>0.&&t<260.)sh=mix(.45,1.,smoothstep(.45-t*.001,.95+t*.012,length(q+sunD*t)));}
      if(vT.y<-.5){ // Dach oder Boden
        col=pow(al,vec3(1.22))*1.5*sh;${o.ground?'':'if(vS>223.5&&vS<224.5)col*=.6+.5*max(dot(n,sunD),0.);if(vS>225.5){float e=pow(1.-abs(dot(n,V)),3.);col=mix(col*(.5+.65*abs(dot(n,sunD))),vec3(.50,.60,.74),.16+.5*e)+vec3(1.4)*pow(max(dot(reflect(-V,n),sunD),0.),60.);}'}
      }${o.ground?'':`else{
${FASSADE(region==='alt')}
        float d=max(dot(n,sunD),0.),ao=mix(.55,1.,smoothstep(0.,14.,vT.y));vec3 amb=vec3(.60,.70,.88)*.62*ao+vec3(.16,.14,.11);
        float fr=.05+.95*pow(1.-max(dot(n,V),0.),5.);vec3 R=reflect(-V,n);vec3 sky=mix(vec3(.52,.58,.68),vec3(.20,.32,.60),clamp(R.y*1.6,0.,1.))*(R.y<0.?.45:1.);
        vec3 gc=glass+sky*(fr+(st==6.?.34:st==2.?.24:.12))+vec3(5.)*pow(max(dot(R,sunD),0.),300.);
        col=mix(wall*(vec3(1.75,1.6,1.38)*d*sh*sch+amb*.72*mix(1.,sch,.5))*1.12,gc,m);
      }`}
      ${OUT.replace('fd*fd*4.2e-8-fd*.00005','fd*fd*3.2e-8-fd*.00004')}
    }`});
  const karte=untergrund(iF,region,BOX.far),T=iT.map(i=>view.tex(i,false,false)),tF=view.tex(iF,true,false),mats=T.map((t,k)=>mat(t,BOX.x0+Math.floor(k/2)*1000,BOX.z0+(k%2)*1000,1000,1000,{lum:tH[k]})),matsG=T.map((t,k)=>mat(t,BOX.x0+Math.floor(k/2)*1000,BOX.z0+(k%2)*1000,1000,1000,{ground:1,lum:tH[k]}));
  const FB=[...BOX.far,8000,8000],matF=mat(tF,...FB,{inst:1}),matFG=mat(tF,...FB,{ground:1});

  /* ---------- Boden ---------- */
  const sheet=(x0,z0,nx,nz,d,f,m)=>{const P=new Float32Array((nx+1)*(nz+1)*3),A=new Float32Array((nx+1)*(nz+1)*2).fill(-1),I=[];for(let j=0,k=0;j<=nz;j++)for(let i=0;i<=nx;i++,k++){const x=x0+i*d,z=z0+j*d;P[k*3]=x;P[k*3+1]=f(x,z);P[k*3+2]=z;if(i<nx&&j<nz)I.push(k,k+nx+1,k+1,k+1,k+nx+1,k+nx+2)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('aT',new THREE.BufferAttribute(A,2));g.setAttribute('aS',new THREE.BufferAttribute(new Float32Array(P.length/3),1));g.setIndex(I);group.add(new THREE.Mesh(g,m))};
  for(let k=0;k<6;k++)sheet(BOX.x0+Math.floor(k/2)*1000,BOX.z0+(k%2)*1000,100,100,10,ground,matsG[k]);
  sheet(FB[0],FB[1],100,100,80,(x,z)=>ground(x,z)-(x>BOX.x0+70&&x<BOX.x0+2930&&z>BOX.z0+70&&z<BOX.z0+1930?30:.3),matFG);
  {const g=new THREE.CircleGeometry(30000,48);g.rotateX(-Math.PI/2);g.translate(0,-14,0);const m=new THREE.Mesh(g,new THREE.ShaderMaterial({vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 vP;\n#include <common>\nvoid main(){vec3 col=vec3(.20,.22,.17);${OUT}}`}));group.add(m)}

  /* ---------- Gebäude im Detail, nach Luftbildkacheln getrennt ---------- */
  {const p=bin(near.pos,Int16Array),u=bin(near.uv,Int16Array),s=bin(near.st,Uint8Array),I=new Uint32Array(near.nix),dI=bin(near.idx,Int16Array),P=Float32Array.from(p,v=>v/10),A=Float32Array.from(u,v=>v/10),by=[[],[],[],[],[],[]];
    for(let i=0,v=0;i<I.length;i++)I[i]=v+=dI[i];
    // Zusammenhängende Flächen: Breite der Wand und Höhe der Traufe für die Fassaden. Bauteile, die ein eigenes Modell haben, fallen weg
    const n=s.length,aS=Float32Array.from(s),aW=new Uint16Array(n*2),aus=new Uint8Array(n),weg=WEG[region],stil=STIL[region],innen=(q,x,z,e)=>{const c=Math.cos(q[2]),d=Math.sin(q[2]),X=x-q[0],Z=z-q[1];return Math.abs(X*c+Z*d)<q[3]+e&&Math.abs(Z*c-X*d)<q[4]+e};
    for(let i=0;i<I.length;){let a=I[i],b=a,j=i;for(;j<I.length;j+=3){const l=Math.min(I[j],I[j+1],I[j+2]),h=Math.max(I[j],I[j+1],I[j+2]);if(j>i&&l>b)break;a=Math.min(a,l);b=Math.max(b,h)}
      let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,y0=1e9,y1=-1e9,w=0;for(let k=a;k<=b;k++){const x=P[k*3],y=P[k*3+1],z=P[k*3+2];x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);y0=Math.min(y0,y);y1=Math.max(y1,y);w=Math.max(w,A[k*2])}
      const X=(x0+x1)/2,Z=(z0+z1)/2,wand=s[a]<224;
      for(const q of weg)if(y0>=q[5]&&(!q[6]||wand)&&innen(q,X,Z,0)){let alle=true;for(let k=a;alle&&k<=b;k++)alle=innen(q,P[k*3],P[k*3+2],.6);if(alle){aus.fill(1,a,b+1);break}}
      if(wand){let l=0,r=0;for(let k=a;k<=b;k++){if(A[k*2]<.6)l=Math.max(l,A[k*2+1]);if(A[k*2]>w-.6)r=Math.max(r,A[k*2+1])}let t=Math.min(l,r);for(const q of stil)if(innen(q,X,Z,0)){aS.fill(q[5]*32+s[a]%32,a,b+1);if(q[6])t=Math.min(t,q[6]);break}for(let k=a;k<=b;k++){aW[k*2]=w*10;aW[k*2+1]=t*10}}
      i=j}
    for(let i=0;i<I.length;i+=3){if(aus[I[i]])continue;const a=I[i]*3,x=Math.min(2,Math.max(0,Math.floor((P[a]-BOX.x0)/1000))),z=P[a+2]<BOX.z0+1000?0:1;by[x*2+z].push(I[i],I[i+1],I[i+2])}
    const at={position:new THREE.BufferAttribute(P,3),aT:new THREE.BufferAttribute(A,2),aS:new THREE.BufferAttribute(aS,1),aW:new THREE.BufferAttribute(aW,2)};
    by.forEach((l,k)=>{const g=new THREE.BufferGeometry();for(const n in at)g.setAttribute(n,at[n]);g.setIndex(new THREE.BufferAttribute(new Uint32Array(l),1));g.boundingSphere=new THREE.Sphere(new THREE.Vector3(BOX.x0+Math.floor(k/2)*1000+500,80,BOX.z0+(k%2)*1000+500),790);group.add(new THREE.Mesh(g,mats[k]))})}
  group.add(createWahrzeichen(THREE,region,{OUT,sun,pil:view.pil,ground}));
  /* ---------- Übrige Stadt als Blöcke mit Satteldach ---------- */
  const fg=new THREE.InstancedBufferGeometry();
  {const P=[],A=[],I=[],q=(v,a)=>{const b=P.length/3;v.forEach((p,i)=>{P.push(...p);A.push(...a[i])});I.push(b,b+1,b+2);if(v.length>3)I.push(b,b+2,b+3)};const c=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]];
    for(let i=0;i<4;i++){const [a,b]=[c[i],c[(i+1)%4]],s=i%2?2:1;q([[a[0],0,a[1]],[b[0],0,b[1]],[b[0],1,b[1]],[a[0],1,a[1]]],[[0,s],[1,s],[1,s],[0,s]]);q([[a[0],1,a[1]],[b[0],1,b[1]],[b[0],1.5,b[1]],[a[0],1.5,a[1]]],[[-1,0],[-1,0],[-1,0],[-1,0]])}
    fg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));fg.setAttribute('aT',new THREE.Float32BufferAttribute(A,2));fg.setAttribute('aS',new THREE.Float32BufferAttribute(new Float32Array(P.length/3),1));fg.setIndex(I);
    const d=bin(far.d,Int16Array);setFern(d,far.n);const B=new Float32Array(far.n*4),C=new Float32Array(far.n*3);for(let i=0;i<far.n;i++){const k=i*7;B.set([d[k]/2,d[k+1]/2,d[k+2]/2,d[k+3]/2],i*4);C.set([d[k+4]/100,d[k+5]/10,d[k+6]/10],i*3)}
    fg.setAttribute('aB',new THREE.InstancedBufferAttribute(B,4));fg.setAttribute('aC',new THREE.InstancedBufferAttribute(C,3));fg.instanceCount=far.n;const m=new THREE.Mesh(fg,matF);m.frustumCulled=false;group.add(m)}

  /* ---------- Bäume an den Stellen aus den Laserdaten ---------- */
  const tl=group.userData.trees,tg=new THREE.InstancedBufferGeometry();
  {tg.index=quad.index;tg.attributes.position=quad.attributes.position;tg.attributes.uv=quad.attributes.uv;const a=new Float32Array(tl.length*4),b=new Float32Array(tl.length*3);
    tl.forEach((t,i)=>{const r=Math.abs(Math.sin(i*12.9898)*43758.5453)%1,row=t[3]<6?4:r<.5?0:r<.9?1:r<.94?2:3;a.set([t[0],t[1],t[2],t[3]*TREES[row][0]/TREES[row][1]],i*4);b.set([row,(r*7)%1*.7,.86],i*3)});
    tg.setAttribute('aP',new THREE.InstancedBufferAttribute(a,4));tg.setAttribute('aD',new THREE.InstancedBufferAttribute(b,3));tg.instanceCount=tl.length;const m=new THREE.Mesh(tg,treeMat);m.frustumCulled=false;group.add(m)}

  /* ---------- Masten und Seile des Zeltdachs: Spitzen und Fußpunkte aus den Laserdaten ---------- */
  if(region==='muc'){const steel=new THREE.MeshStandardMaterial({color:'#c9ccca',roughness:.5}),L=[],V=(x,y,z)=>new THREE.Vector3(x,y,z),w=(i,j)=>[i+BOX.x0,j+BOX.z0];
    const M=[[1187,1271,67,1130,1261,1262,1282],[1190,1340,72,1132,1348,1220,1335],[1207,1397,70,1160,1420,1262,1366],[1240,1190,56,1170,1190,1262,1262],[1257,1175,50,1225,1132,1290,1218],[1313,1154,44,1302,1125,1322,1175],[1245,1440,46,1212,1475,1280,1400],[1303,1470,44,1290,1495,1310,1445],[1557,1050,58,1562,995,1552,1115],[1621,1050,64,1612,998,1598,1125],[1707,1298,70,1795,1342,1690,1265],[1425,1045,50,1422,1000,1422,1105]];
    for(const [i,j,h,a,b,c,d] of M){const [x,z]=w(i,j),g=ground(x,z),[ax,az]=w(a,b),[cx,cz]=w(c,d),t=V(x,g+h,z),m=new THREE.Mesh(new THREE.CylinderGeometry(.5,1.3,h,8),steel);m.position.set(x,g+h/2,z);group.add(m);
      for(const s of [-1,0,1]){L.push(t,V(ax+s*4,ground(ax,az),az-s*4));L.push(t,V(cx+s*16,top(cx,cz)+1,cz+s*16))}}
    const ZIEL={x:-82,z:216};
    for(const [i,j,h] of [[1369,1222,56],[1408,1380,57]]){const [x,z]=w(i,j),g=ground(x,z),m=new THREE.Mesh(new THREE.CylinderGeometry(.6,1.2,h,8),steel),k=new THREE.Mesh(new THREE.BoxGeometry(9,5,1.4),steel);m.position.set(x,g+h/2,z);k.position.set(x,g+h,z);k.rotation.y=Math.atan2(ZIEL.x-x,ZIEL.z-z);group.add(m,k)}
    group.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(L),new THREE.LineBasicMaterial({color:'#b9bdbd',transparent:true,opacity:.75})))}

  const schilder=createSchilder(view,region,group);

  /* ---------- Aufwinde, Ringe und Zielmarke der gewählten Mission ---------- */
  const glow={blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,side:THREE.DoubleSide};let play=null,rings=[],beam=null;
  const free=o=>o.traverse(m=>{m.geometry?.dispose();m.material?.dispose()});
  function setup(){
    if(play){group.remove(play);free(play)}play=new THREE.Group();group.add(play);rings=[];
    const n=110,p=[],e=[],r=[];for(const l of M.lifts){const g=ground(l.x,l.z);for(let i=0;i<n;i++){const a=Math.random()*6.283,q=Math.sqrt(Math.random())*l.r*.8,h=Math.random();for(const k of [0,1]){p.push(l.x,g,l.z);r.push(a,q,h);e.push(k)}}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('r',new THREE.Float32BufferAttribute(r,3));g.setAttribute('e',new THREE.Float32BufferAttribute(e,1));
    const m=new THREE.LineSegments(g,new THREE.ShaderMaterial({...glow,uniforms:{time:view.time},vertexShader:'attribute vec3 r;attribute float e;uniform float time;varying float v;void main(){float h=fract(r.z+time*.13);float a=r.x+h*2.4+e*.05;vec3 q=position+vec3(cos(a)*r.y,h*205.+e*13.,sin(a)*r.y);v=smoothstep(0.,.12,h)*(1.-smoothstep(.75,1.,h))*(.25+.75*e);gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}',fragmentShader:'varying float v;void main(){gl_FragColor=vec4(1.,.86,.55,v*.8);}'}));m.frustumCulled=false;play.add(m);
    for(const l of M.lifts){const c=new THREE.CylinderGeometry(l.r*.85,l.r*.7,200,40,1,true),o=new THREE.Mesh(c,new THREE.ShaderMaterial({...glow,vertexShader:'varying vec2 u;varying vec3 w;void main(){u=uv;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',fragmentShader:'varying vec2 u;varying vec3 w;void main(){float n=smoothstep(8.,60.,distance(w,cameraPosition));gl_FragColor=vec4(1.,.82,.5,.05*n*smoothstep(0.,.2,u.y)*smoothstep(1.,.6,u.y));}'}));o.position.set(l.x,ground(l.x,l.z)+100,l.z);play.add(o)}
    // Der nächste Ring leuchtet rot, spätere sind blass, geschaffte verschwinden
    M.steps.forEach((s,i)=>{if(!s.ring)return;const o=new THREE.Mesh(s.rx?reifen(THREE,s.rx,s.ry,2):new THREE.TorusGeometry(s.r+1.6,1.7,10,56),new THREE.MeshBasicMaterial({color:'#fff',transparent:true}));
      const d=new THREE.Mesh(new THREE.CircleGeometry(s.r+1,48),new THREE.ShaderMaterial({...glow,vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;void main(){gl_FragColor=vec4(1.,.3,.12,.10+.6*pow(length(u),5.));}'}));if(s.rx)d.scale.set(s.rx/(s.r+1),s.ry/(s.r+1),1);o.add(d);o.position.set(s.x,s.y+(s.dy||0),s.z);o.rotation.y=Math.atan2(s.nx,s.nz);o.userData.i=i;play.add(o);rings.push(o)});
    if(M.frei){ // sanfter Schein über dem Ort, zu dem der Pfeil zeigt
      beam=new THREE.Mesh(new THREE.CylinderGeometry(14,14,240,40,1,true),new THREE.ShaderMaterial({...glow,vertexShader:'varying float u;void main(){u=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float u;void main(){gl_FragColor=vec4(1.,.8,.4,.17*(1.-u)*(1.-u));}'}));beam.visible=false;play.add(beam);return}
    const G=M.goal,R=G.oval?11:G.r,y=ground(G.x,G.z),goal=new THREE.Group();goal.position.set(G.x,y,G.z);
    [0,1,2,3].forEach(k=>{const N=48,g=new THREE.RingGeometry(R*(k?.2+.267*(k-1):0),R*(.2+.267*k),N,6);g.rotateX(-Math.PI/2);const q=g.attributes.position;for(let i=0;i<q.count;i++)q.setY(i,ground(G.x+q.getX(i),G.z+q.getZ(i))-y+.3);goal.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:k%2?'#d8321a':'#fff',transparent:true,opacity:R>14?.62:1,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-40})))});
    beam=new THREE.Mesh(new THREE.CylinderGeometry(R,R,260,40,1,true),new THREE.ShaderMaterial({...glow,vertexShader:'varying float u;void main(){u=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float u;void main(){gl_FragColor=vec4(1.,.25,.12,.42*(1.-u)*(1.-u));}'}));beam.position.y=130;goal.add(beam);play.add(goal);
  }
  return{group,sun,region,karte,schilder,setup,setHigh(v){tg.instanceCount=v?tl.length:Math.floor(tl.length*.4);fg.instanceCount=v?12000:5500},
    update(st,now,{cam}){schilder.update(cam,now);if(!beam)return;if(M.frei){const z=ZEIGE.ziel;beam.visible=!!z;if(z)beam.position.set(z.x,ground(z.x,z.z)+120,z.z);return}beam.visible=!(st.chute>0&&st.h<14);for(const o of rings){const d=o.userData.i-(st.stage||0);o.visible=d>=0;o.material.color.set(d?'#ffffff':'#ff4a26');o.children[0].visible=!d;o.material.opacity=d?.6:1;o.scale.setScalar(d?1:1+.03*Math.sin(now*5))}},
    dispose(){schilder.dispose();const keep=new Set([treeMat]);group.traverse(m=>{if(m.geometry&&m.geometry!==quad)m.geometry.dispose();if(m.material&&!keep.has(m.material))m.material.dispose()});for(const t of [...T,...tH,tF])t.dispose()}};
}
