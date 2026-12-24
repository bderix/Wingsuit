// Grafik des Wingsuit-Spiels: Schlucht, Fluss, Bäume, Himmel, Flieger, Kamera. Die Form der Schlucht steht in world.js, der Flug in index.html.
import * as THREE from './three.module.min.js';
import {LEN,FINISH,ROWS,COLS,STEP,SUN as S,ARCHES,NEEDLES,archY,needleR,vertex,pos,get,wall,sunlit,solid,locate,noise,rnd,clamp,smooth,lerp} from './world.js';

const FILES={'fels.jpg':211,'fels_n.jpg':259,'licht.png':259,'flieger.json':807,'sky.jpg':243,'grass.jpg':340,'trees.jpg':869,'trees_a.jpg':1072}; // Größe in kB für die Ladeanzeige
const SUN=new THREE.Vector3(...S).normalize(),HAZE=new THREE.Color(.50,.56,.66);
const TREES=[[18.4,16],[15.5,15],[14.4,14],[17.5,17],[5.8,3.5]]; // Reihen im Baumatlas: [Bildgröße, Höhe] in Metern
// Dunst und Ausgabe für alle Geländematerialien
const OUT=`float fd=distance(vP,cameraPosition);float fg=1.-exp(-fd*fd*4.2e-8-fd*.00005);col=mix(col,vec3(${HAZE.toArray()}),fg);gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>`;

export async function createScene({canvas,progress}){
  const rock=new THREE.Group(); // alles, was nur zur Schlucht gehört
  const total=Object.values(FILES).reduce((a,b)=>a+b);let got=0;const step=f=>{got+=FILES[f];progress(got/total)};
  const img=f=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>{step(f);ok(i)};i.onerror=()=>no(new Error(f));i.src=f});
  const [suit,iRock,iRockN,iLight,iSky,iGrass,iTr,iTrA]=await Promise.all([fetch('flieger.json').then(r=>{if(!r.ok)throw new Error('flieger.json');return r.json()}).then(j=>{step('flieger.json');return j}),
    ...['fels.jpg','fels_n.jpg','licht.png','sky.jpg','grass.jpg','trees.jpg','trees_a.jpg'].map(img)]);
  await new Promise(r=>setTimeout(r,30));

  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.9;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const aniso=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  const tex=(i,srgb,rep=true)=>{const t=new THREE.Texture(i);t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=aniso;t.needsUpdate=true;return t};
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(62,2,.4,14000);

  /* ---------- Himmel mit fernen Bergketten ---------- */
  const tSky=tex(iSky,false);tSky.wrapT=THREE.ClampToEdgeWrapping;tSky.generateMipmaps=false;tSky.minFilter=THREE.LinearFilter;
  const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{t:{value:tSky},haze:{value:HAZE},az:{value:Math.atan2(SUN.z,SUN.x)},alps:{value:0}},
    vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform sampler2D t;uniform vec3 haze;uniform float az,alps;varying vec3 d;
    float rg(float a,float f,float o){return abs(fract(sin(o)*9.+a*f)*2.-1.);}
    float ridge(float a,float o){return rg(a,3.,o)*.5+rg(a,7.,o+1.)*.27+rg(a,17.,o+2.)*.13+rg(a,41.,o+3.)*.06+rg(a,97.,o+4.)*.03;}
    void main(){vec3 n=normalize(d);float e=asin(n.y),a=atan(n.z,n.x);vec2 uv=vec2((a-az)/6.2831853+.5947,1.-(.5-max(e,-.02)/3.14159265)/.53);
      vec3 c=pow(texture2D(t,uv).rgb,vec3(2.2));c=c/max(1.-c,.03);c=mix(haze,c,smoothstep(-.01,.16,e));float q=a/6.2831853;
      float r2=.03+.075*ridge(q,3.),r1=.005+.05*ridge(q,8.),w=.0012;
      if(alps>.5){r2=(.012+.034*ridge(q*2.,3.))*smoothstep(-.1,.75,n.z);r1=-1.;}if(alps>1.5)r2=-1.; // Alpen-Mission: echte Berge. München: die Alpen nur im Süden
      c=mix(c,mix(haze,vec3(.30,.36,.50),.62),1.-smoothstep(r2-w,r2+w,e));c=mix(c,mix(haze,vec3(.24,.27,.34),.72),1.-smoothstep(r1-w,r1+w,e));c=mix(c,haze,smoothstep(.02,-.05,e));
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
  const sky=new THREE.Mesh(new THREE.SphereGeometry(11000,48,24),skyMat);sky.renderOrder=-5;sky.frustumCulled=false;scene.add(sky);
  {const es=new THREE.Scene();es.add(new THREE.Mesh(sky.geometry,skyMat));const g=new THREE.Mesh(new THREE.CircleGeometry(9000,32),new THREE.MeshBasicMaterial({color:new THREE.Color(.26,.17,.11)}));g.rotation.x=-Math.PI/2;g.position.y=-60;es.add(g);
    const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromScene(es,0,.1,14000).texture;pm.dispose()}
  const sun=new THREE.DirectionalLight(new THREE.Color(1,.93,.82),5);sun.castShadow=true;scene.add(sun,sun.target);
  {const s=sun.shadow,c=s.camera;s.mapSize.set(1024,1024);c.left=c.bottom=-1.7;c.right=c.top=1.7;c.near=1;c.far=30;s.bias=-.0008;s.normalBias=.012;s.radius=3}

  /* ---------- Felsmaterial ---------- */
  const tLight=tex(iLight,false,false);tLight.flipY=false;tLight.generateMipmaps=false;tLight.minFilter=THREE.LinearFilter;
  const U={rock:{value:tex(iRock,true)},rockN:{value:tex(iRockN)},grass:{value:tex(iGrass,true)},light:{value:tLight},sunD:{value:SUN},pil:{value:new THREE.Vector3(0,1e5,0)},time:{value:0}};
  const mat=(baked)=>new THREE.ShaderMaterial({uniforms:U,side:THREE.DoubleSide,
    vertexShader:`attribute vec4 aU;attribute vec2 aL;varying vec4 vU;varying vec2 vL;varying vec3 vP,vN;void main(){vU=aU;vL=aL;vP=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D rock,rockN,grass,light;uniform vec3 sunD,pil;uniform float time;varying vec4 vU;varying vec2 vL;varying vec3 vP,vN;
    #include <common>
    void main(){vec3 N=normalize(vN);float dist=distance(vP,cameraPosition);vec2 L=${baked?'texture2D(light,vL).rg':'vL'};L.g=max(L.g,.1);
      float fl=smoothstep(.70,.88,N.y+(texture2D(rock,vP.xz*.03).g-.09)*1.1)*step(-.5,vU.w);
      // Fels: feine Textur, große Wiederholung gegen Muster, farbige Schichten, dunkle Streifen
      vec2 uv=vU.xy/12.;vec3 r1=texture2D(rock,uv).rgb,r2=texture2D(rock,uv*.23+.37).rgb,bd=texture2D(rock,vec2(vU.x*.0006,vU.y*.0105+.1)).rgb;float st=texture2D(rock,vec2(vU.x*.0052+.5,vU.y*.0011),2.5).g*.65+texture2D(rock,vec2(vU.x*.017,vU.y*.0023+.3),2.).g*.35;
      vec3 al=mix(r1,r2,.38+.3*smoothstep(150.,900.,dist));al*=.72+bd*vec3(2.1,4.2,8.);al=mix(al,vec3(dot(al,vec3(.4,.45,.15))),.12)*1.62;al*=mix(.66,1.1,smoothstep(.055,.11,st));
      al=mix(al,vec3(.50,.36,.24)*(.6+2.*r1.g),smoothstep(.10,.17,bd.g)*.45);
      vec3 T=normalize(cross(N,vec3(0.,1.,0.))+vec3(1e-4,0.,0.)),B=cross(T,N);vec3 tn=texture2D(rockN,uv).xyz*2.-1.,tm=texture2D(rockN,uv*.23+.37).xyz*2.-1.;
      vec2 b=tn.xy*1.25*(1.-smoothstep(120.,700.,dist))+tm.xy*.8;vec3 n=normalize(N+(T*b.x+B*b.y)*(1.-fl));
      // Flache Stellen: Geröll, Sand und Gras
      {float dk=1.-smoothstep(12.,70.,dist);if(dk>0.){vec3 r4=texture2D(rock,uv*4.7+.13).rgb;al*=mix(1.,.45+r4.g*6.2,dk*.6);}}
      vec3 g1=texture2D(grass,vP.xz*.21).rgb,g2=texture2D(grass,mat2(.8,.6,-.6,.8)*vP.xz*.017+.3,1.).rgb,g3=texture2D(rock,vP.xz*.09).rgb;float gr=smoothstep(.09,.2,g2.g+(g1.g-.1)*.6);
      vec3 ground=mix(g3*vec3(1.75,1.9,2.2),mix(g1,g2,smoothstep(20.,200.,dist)*.7)*vec3(1.35,1.0,.68),gr*.8)*mix(.62,1.12,smoothstep(.05,.2,texture2D(grass,vP.xz*.0021+.6).g*.6+texture2D(rock,vP.zx*.00047).g*.5));al=mix(al,ground,fl);
      float sh=L.r;
      {vec3 q=vP-pil;float t=-dot(q,sunD);if(t>0.&&t<220.){float d=length(q+sunD*t);sh*=mix(.2,1.,smoothstep(.45-t*.001,.95+t*.012,d));}}
      float w=1.-smoothstep(4.2,5.4,abs(vU.z)+(g1.g-.1)*4.);
      float dif=max(dot(n,sunD),0.);vec3 V=normalize(cameraPosition-vP);
      vec3 amb=mix(vec3(.62,.38,.24),vec3(.62,.72,.92),clamp(n.y*.5+.62,0.,1.))*(.32+1.1*L.g);
      vec3 col=al*(vec3(4.1,3.7,3.15)*dif*sh+amb);
      if(w>0.){vec2 a=vec2(vU.z*.09,(vU.w-time*7.)*.02),c=vec2(vU.z*.16+.4,(vU.w-time*10.)*.035);vec3 n1=texture2D(rockN,a).xyz*2.-1.,n2=texture2D(rockN,c).xyz*2.-1.;vec3 wn=normalize(vec3((n1.x+n2.x)*.35,1.,(n1.y+n2.y)*.35));
        float fr=.04+.96*pow(1.-max(dot(V,wn),0.),5.);float foam=smoothstep(.10,.20,texture2D(rock,a*1.7).g*.6+texture2D(rock,c*1.3).g*.6);
        vec3 wc=mix(vec3(.02,.10,.10)*(.4+sh),vec3(.42,.50,.62)*(.3+.7*L.g),fr)+vec3(3.,2.8,2.5)*pow(max(dot(reflect(-V,wn),sunD),0.),180.)*sh;wc=mix(wc,vec3(.75,.8,.82)*(.35+.85*sh),foam*.75);col=mix(col,wc,w);}
      ${OUT}
    }`});
  const rockMat=mat(true),rockMat2=mat(false);

  /* ---------- Netz der Schlucht ---------- */
  const NV=ROWS*COLS,P=new Float32Array(NV*3),A=new Float32Array(NV*4),Lm=new Float32Array(NV*2),half=(COLS-1)/2,o=[0,0,0,0,0,0];
  for(let i=0,k=0;i<ROWS;i++)for(let c=0;c<COLS;c++,k++){const s=i*STEP;vertex(s,c,o);P[k*3]=o[0];P[k*3+1]=o[1];P[k*3+2]=o[2];A[k*4]=c<half?-s:s;A[k*4+1]=o[3];A[k*4+2]=o[4];A[k*4+3]=s;Lm[k*2]=s/LEN;Lm[k*2+1]=c/(COLS-1)}
  const Nn=new Float32Array(NV*3);
  for(let i=0;i<ROWS;i++)for(let c=0;c<COLS;c++){const k=i*COLS+c,a=(i<ROWS-1?k+COLS:k)*3,b=(i?k-COLS:k)*3,d=(c<COLS-1?k+1:k)*3,e=(c?k-1:k)*3;
    const tx=P[a]-P[b],ty=P[a+1]-P[b+1],tz=P[a+2]-P[b+2],qx=P[d]-P[e],qy=P[d+1]-P[e+1],qz=P[d+2]-P[e+2],x=qy*tz-qz*ty,y=qz*tx-qx*tz,z=qx*ty-qy*tx,l=Math.hypot(x,y,z)||1;Nn[k*3]=x/l;Nn[k*3+1]=y/l;Nn[k*3+2]=z/l}
  const at={position:new THREE.BufferAttribute(P,3),normal:new THREE.BufferAttribute(Nn,3),aU:new THREE.BufferAttribute(A,4),aL:new THREE.BufferAttribute(Lm,2)},CH=35,chunks=[];
  for(let r=0;r<ROWS-1;r+=CH)for(const [c0,c1] of [[0,half-6],[half-6,half+6],[half+6,COLS-1]]){const I=[],r1=Math.min(ROWS-1,r+CH),bb=new THREE.Box3(),v=new THREE.Vector3();
    for(let i=r;i<=r1;i++)for(let c=c0;c<=c1;c++){const a=i*COLS+c;bb.expandByPoint(v.fromArray(P,a*3));if(i<r1&&c<c1){const b=a+1,d=a+COLS,e=d+1;(i+c)%2?I.push(a,b,d,b,e,d):I.push(a,b,e,a,e,d)}}
    const g=new THREE.BufferGeometry();for(const n in at)g.setAttribute(n,at[n]);g.setIndex(new THREE.BufferAttribute(new Uint32Array(I),1));g.boundingSphere=bb.getBoundingSphere(new THREE.Sphere());
    const m=new THREE.Mesh(g,rockMat);m.matrixAutoUpdate=false;rock.add(m);chunks.push(m)}
  { // Ebene am Ausgang der Schlucht
    const g=new THREE.PlaneGeometry(26000,26000,40,40);g.rotateX(-Math.PI/2);g.translate(get('x',LEN),get('y',LEN)-1.5,get('z',LEN));const n=g.attributes.position.count,a=new Float32Array(n*4).fill(99),l=new Float32Array(n*2).fill(1);
    g.setAttribute('aU',new THREE.BufferAttribute(a,4));g.setAttribute('aL',new THREE.BufferAttribute(l,2));rock.add(new THREE.Mesh(g,rockMat2));
  }
  /* ---------- Bögen und Nadeln ---------- */
  const Q=[0,0,0];
  const solidMesh=(nu,nv,f,s0)=>{const P=[],Ua=[],I=[];for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const [p,u,v]=f(i/nu,j/nv);P.push(...p);Ua.push(u,v,99,-1)}
    for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*(nv+1)+j,b=a+1,c=a+nv+1,d=c+1;I.push(a,c,b,b,c,d)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('aU',new THREE.Float32BufferAttribute(Ua,4));g.setIndex(I);g.computeVertexNormals();
    const n=g.attributes.normal,L=[];for(let i=0;i<=nu;i++){const a=i*(nv+1),b=a+nv;const x=n.getX(a)+n.getX(b),y=n.getY(a)+n.getY(b),z=n.getZ(a)+n.getZ(b),l=Math.hypot(x,y,z)||1;n.setXYZ(a,x/l,y/l,z/l);n.setXYZ(b,x/l,y/l,z/l)}
    for(let i=0;i<n.count;i++){const N=[n.getX(i),n.getY(i),n.getZ(i)],p=[P[i*3]+N[0]*2.5,P[i*3+1]+N[1]*2.5,P[i*3+2]+N[2]*2.5];L.push(N[0]*S[0]+N[1]*S[1]+N[2]*S[2]>-.2?sunlit(p,s0):0,.55+.3*N[1])}
    g.setAttribute('aL',new THREE.Float32BufferAttribute(L,2));rock.add(new THREE.Mesh(g,rockMat2))};
  for(const a of ARCHES){const l=-wall(0,a.s,a.h-10)-14,r=wall(1,a.s,a.h-10)+14;
    solidMesh(44,20,(i,j)=>{const lat=lerp(l,r,i),t=j*Math.PI*2,q=.86+.22*noise(lat*.11+a.s,(j%1)*6)+.35*Math.pow(Math.abs(i*2-1),3);const s=a.s+Math.cos(t)*a.a*q,h=archY(a,lat)+Math.sin(t)*a.b*q;return[pos(s,lat,h),lat*1.,j*52]},a.s)}
  for(const n of NEEDLES)solidMesh(72,34,(i,j)=>{const h=(1-Math.pow(1-i,1.25))*n.top-(i?0:4),t=-j*Math.PI*2,r=i>=1?0:needleR(n,h)*(.80+.34*Math.abs(noise(Math.abs(j*2-1)*5+n.s,h*.022)*2-1)+.10*noise(Math.abs(j*2-1)*16,h*.12+n.s));return[pos(n.s+Math.cos(t)*r,n.lat+Math.sin(t)*r,h),j*66,h]},n.s);

  /* ---------- Bäume: Bildtafeln mit acht vorgerenderten Ansichten ---------- */
  const list=[],hits=new Map();
  {
    const v=[0,0,0,0,0,0];let n=0;
    for(let t=0;t<90000&&list.length<5200;t++){const s=20+rnd()*(LEN-40),c=rnd()*(COLS-1),k=Math.round(s/STEP)*COLS+Math.round(c),ny=Nn[k*3+1];if(ny<.74)continue;
      vertex(s,c,v);if(Math.abs(v[4])<8.5)continue;const up=c<13||c>COLS-14,cl=noise(v[0]*.02,v[2]*.02);if(cl<(up?.38:.45)+rnd()*.12)continue;if(!up&&rnd()<.35)continue;
      const bush=rnd()<(up?.3:.5),row=bush?4:rnd()<.86?3:0,k2=bush?.5+rnd()*.6:.45+rnd()*.55,p=[v[0],v[1]+1,v[2]];
      list.push([v[0],v[1]-.25,v[2],TREES[row][0]*k2,row,rnd(),sunlit(p,s)]);
      if(!up&&!bush){locate(v[0],v[1],v[2],s,Q);const b=Math.floor(Q[0]/40);if(!hits.has(b))hits.set(b,[]);hits.get(b).push([Q[0],Q[1],Q[2],TREES[row][1]*k2])}}
    const mx=get('x',LEN),mz=get('z',LEN),y=get('y',LEN)-1.6;for(let t=0;t<900;t++){const a=(rnd()-.5)*2.6+get('a',LEN),r=60+rnd()*1500,x=mx+Math.sin(a)*r,z=mz-Math.cos(a)*r;if(noise(x*.008,z*.008)<.5)continue;const row=rnd()<.6?3:0;list.push([x,y,z,TREES[row][0]*(.6+rnd()*.5),row,rnd(),1])}
  }
  const tTr=tex(iTr,true,false),tTrA=tex(iTrA,false,false);tTr.anisotropy=tTrA.anisotropy=2;
  const treeMat=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{c:{value:tTr},a:{value:tTrA}},
    vertexShader:`attribute vec4 aP;attribute vec3 aD;varying vec2 u0,u1;varying float vm,vt,vh,vs;varying vec3 vP;
      void main(){vec2 to=normalize(cameraPosition.xz-aP.xz+vec2(1e-3));float f=atan(to.x,to.y)/.78539816;f=mod(f+8.,8.);float i=floor(f);vm=smoothstep(.34,.66,f-i);vt=aD.y;vs=aD.z;vh=uv.y;
        vec2 q=vec2(clamp(uv.x,.004,.996),clamp(uv.y,.004,.996));float r=${TREES.length-1}.-aD.x;u0=vec2((i+q.x)/8.,(r+q.y)/${TREES.length}.);u1=vec2((mod(i+1.,8.)+q.x)/8.,u0.y);
        // von oben gesehen kippt die Tafel etwas zur Kamera
        float dn=clamp((cameraPosition.y-aP.y)/distance(cameraPosition,aP.xyz),0.,.9)*.6;
        vP=aP.xyz+vec3(to.y,0.,-to.x)*position.x*aP.w+vec3(-to.x*dn,sqrt(1.-dn*dn),-to.y*dn)*position.y*aP.w;gl_Position=distance(cameraPosition,aP.xyz)>2600.?vec4(0.,0.,2.,1.):projectionMatrix*viewMatrix*vec4(vP,1.);}`,
    fragmentShader:`uniform sampler2D c,a;varying vec2 u0,u1;varying float vm,vt,vh,vs;varying vec3 vP;
      #include <common>
      void main(){vec2 px=fwidth(u0*vec2(4096.,2560.));float lod=max(0.,log2(max(px.y,.001)));float al=mix(texture2D(a,u0).g,texture2D(a,u1).g,vm)*(1.+lod*.22);
        al=clamp((al-.5)/max(fwidth(al),.0001)+.5,0.,1.);if(al<.02)discard;vec3 col=mix(texture2D(c,u0).rgb,texture2D(c,u1).rgb,vm);
        col*=mix(vec3(.95,.92,.8),vec3(1.4,1.15,1.),vt)*mix(.6,1.,smoothstep(0.,.35,vh))*mix(vec3(.38,.44,.56),vec3(1.05),vs);
        ${OUT.replace('vec4(col,1.)','vec4(col,al)')}
      }`});treeMat.alphaToCoverage=true;
  list.sort(()=>rnd()-.5);const quad=new THREE.PlaneGeometry(1,1);quad.translate(0,.5,0);
  const tg=new THREE.InstancedBufferGeometry();{tg.index=quad.index;tg.attributes.position=quad.attributes.position;tg.attributes.uv=quad.attributes.uv;const a=new Float32Array(list.length*4),b=new Float32Array(list.length*3);list.forEach((l,i)=>{a.set(l.slice(0,4),i*4);b.set(l.slice(4),i*3)});tg.setAttribute('aP',new THREE.InstancedBufferAttribute(a,4));tg.setAttribute('aD',new THREE.InstancedBufferAttribute(b,3));tg.instanceCount=list.length}
  const trees=new THREE.Mesh(tg,treeMat);trees.frustumCulled=false;rock.add(trees);scene.add(rock);

  /* ---------- Flieger ---------- */
  const man=new THREE.Group(),un={fl:{value:0},tm:{value:0},sw:{value:0}},anzug={ton:{value:new THREE.Color(.62,.045,.02)},an:{value:0},glanz:{value:0}};
  // Anzugfarbe: Rote Flächen an Flieger und Schirm bekommen den gewählten Ton, glanz = schillernd
  const FARBE='#include <color_fragment>\n{vec3 c=diffuseColor.rgb;float hi=max(c.r,.001),k=smoothstep(.45,.8,(c.r-max(c.g,c.b))/hi)*an;vec3 t=ton;if(glanz>.5)t=mix(t,.32+.32*cos(6.2832*(vec3(0.,.33,.67)+dot(normalize(vNormal),vec3(.55,.8,.2))*.9)),.75);diffuseColor.rgb=mix(c,t*hi/.62,k);}',faerbe=s=>{Object.assign(s.uniforms,anzug);s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 ton;uniform float an,glanz;').replace('#include <color_fragment>',FARBE)};
  {
    const bin=(s,T)=>new T(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer),g=new THREE.BufferGeometry(),p=bin(suit.pos,Int16Array),f=new Float32Array(p.length);for(let i=0;i<p.length;i++)f[i]=p[i]/20000;
    g.setAttribute('position',new THREE.BufferAttribute(f,3));g.setAttribute('normal',new THREE.BufferAttribute(bin(suit.nor,Int8Array),3,true));const c=bin(suit.col,Uint8Array),cf=new Float32Array(c.length);for(let i=0;i<c.length;i++)cf[i]=Math.pow(c[i]/255,2.2);g.setAttribute('color',new THREE.BufferAttribute(cf,3));
    g.setAttribute('rr',new THREE.BufferAttribute(bin(suit.rough,Uint8Array),1,true));g.setIndex(new THREE.BufferAttribute(bin(suit.idx,Uint16Array),1));
    // Stoffflattern und Anlegen der Arme im Sturzflug
    const V=s=>{Object.assign(s.uniforms,un);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float rr;varying float vR;uniform float fl,tm,sw;')
      .replace('#include <begin_vertex>',`vec3 transformed=position;vR=rr;{float ax=abs(position.x),k=smoothstep(.2,.95,ax)*(1.-smoothstep(.45,.75,position.z));transformed.z+=k*sw*.42;transformed.x*=1.-k*sw*.16;transformed.y+=k*(.05-.05*sw);
        float m=smoothstep(.24,.4,ax)*smoothstep(-.32,.1,position.z)*(1.-smoothstep(.5,.7,position.z))+smoothstep(.6,.95,position.z)*(1.-smoothstep(.2,.3,ax));transformed.y+=m*fl*(sin(position.z*21.-tm*46.+position.x*9.)*.012+sin(position.z*37.-tm*71.)*.005);}`)};
    const m=new THREE.MeshStandardMaterial({vertexColors:true,envMapIntensity:.9});m.onBeforeCompile=s=>{V(s);faerbe(s);s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vR;').replace('#include <roughnessmap_fragment>','float roughnessFactor=vR;')};
    const b=new THREE.Mesh(g,m);b.castShadow=b.receiveShadow=true;b.frustumCulled=false;b.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});b.customDepthMaterial.onBeforeCompile=V;man.add(b);scene.add(man);
  }
  /* ---------- Fallschirm fürs Ziel ---------- */
  const chute=new THREE.Group();
  {
    const n=36,m=8,P=[],C=[],I=[],p=(i,j,low)=>{const a=(i/n-.5)*1.5,c=j/m,rib=Math.abs(Math.sin(i/n*Math.PI*9)),r=6.4+(low?0:Math.sin(Math.pow(c,.6)*Math.PI)*.34+.06*rib);return[Math.sin(a)*r*.82,Math.cos(a)*r-.6-c*.22,(c-.42)*2.5*(1-.25*a*a)]};
    for(const low of [0,1])for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){P.push(...p(i,j,low));const q=Math.floor(i/n*8.99);C.push(...(q%4==2||q%4==3?[.8,.78,.73]:[.62,.045,.02]))}
    for(const l of [0,1])for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=l*(n+1)*(m+1)+i*(m+1)+j;I.push(a,a+1,a+m+1,a+1,a+m+2,a+m+1)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();
    const cm=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.7});cm.onBeforeCompile=faerbe;chute.add(new THREE.Mesh(g,cm));
    const L=[];for(let i=0;i<=n;i+=4)for(const j of [1,4,7]){L.push(...p(i,j,1),i<n/2?-.2:.2,.15,-.3)}const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(L,3));chute.add(new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:'#ddd8cc',transparent:true,opacity:.7})));chute.traverse(o=>o.frustumCulled=false);chute.visible=false;scene.add(chute);
  }
  /* ---------- Staub in der Luft, macht das Tempo sichtbar ---------- */
  const dust={vel:{value:new THREE.Vector3()},op:{value:0}};
  {const n=230,p=new Float32Array(n*6),e=new Float32Array(n*2);for(let i=0;i<n;i++){const q=[rnd()*60,rnd()*60,rnd()*60];p.set(q,i*6);p.set(q,i*6+3);e[i*2+1]=1}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('e',new THREE.BufferAttribute(e,1));
    const l=new THREE.LineSegments(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:dust,vertexShader:`attribute float e;uniform vec3 vel;varying float v;void main(){vec3 q=mod(position-cameraPosition,60.)-30.;float d=length(q);v=smoothstep(30.,18.,d)*smoothstep(2.5,7.,d)*e;q-=vel*e*.026;gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+q,1.);}`,
      fragmentShader:'uniform float op;varying float v;void main(){gl_FragColor=vec4(1.,.95,.88,v*op);}'}));l.frustumCulled=false;scene.add(l)}

  /* ---------- Bild für Bild ---------- */
  let lean=false,level=null,high=true,scale=1,W=2,H=1,acc=0,cnt=0,fast=0,first=true,lit=1,roll=0;const D=new THREE.Vector3(),F=new THREE.Vector3(),R=new THREE.Vector3(),Up=new THREE.Vector3(),Y=new THREE.Vector3(0,1,0),X=new THREE.Vector3();
  const size=()=>{renderer.setPixelRatio(Math.min(devicePixelRatio||1,high?1.6:1.1)*scale);renderer.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix()};
  const own=SUN.clone();
  return{renderer,scene,cam,hits,THREE,treeMat,tex,OUT,TREES,quad,rockU:{rock:U.rock,rockN:U.rockN,grass:U.grass},pil:U.pil,time:U.time,lowMemory:()=>!high||(navigator.deviceMemory||8)<4,
    // null = Schlucht, sonst eine Stadt aus stadt.js
    setLevel(l){if(level)scene.remove(level.group);level=l;rock.visible=!l;sky.visible=!l?.ownSky;if(!l?.ownSky)sun.color.setRGB(1,.93,.82);if(l)scene.add(l.group);SUN.copy(l?l.sun:own);skyMat.uniforms.az.value=Math.atan2(SUN.z,SUN.x);skyMat.uniforms.alps.value=l?.ohneBerge?2:l?1:0;cam.far=l?.far||14000;l?.setHigh(high);lit=1;first=true},
    resize(w,h){W=w;H=h;size()},
    setHigh(v){high=v;lean=false;scale=1;tg.instanceCount=v?list.length:Math.floor(list.length*.45);level?.setHigh(v);size()},
    setAnzug(c,glanz){anzug.an.value=c?1:0;if(c)anzug.ton.value.setRGB(...c);anzug.glanz.value=glanz?1:0},
    snap(){first=true}, // Kamera ohne Übergang neu ansetzen
    tune(dt){if(dt>.09)return;acc+=dt;if(++cnt<45)return;const ms=acc/cnt*1000;acc=cnt=0;if(ms>21&&scale>.56){scale=Math.max(.55,scale*.86);fast=0;size()}else if(ms>24&&!lean){lean=true;tg.instanceCount=Math.floor(list.length*.45);level?.setHigh(false)}else if(ms<17.6&&scale<1&&++fast>5){fast=0;scale=Math.min(1,scale*1.08);size()}},
    get info(){return{scale,high,calls:renderer.info.render.calls,tris:renderer.info.render.triangles,trees:list.length}},
    draw(st,dt,mode){
      const cg=Math.cos(st.gam),now=performance.now()/1000;D.set(Math.sin(st.dir)*cg,-Math.sin(st.gam),-Math.cos(st.dir)*cg);
      man.position.set(st.x,st.y,st.z);man.rotation.set(-st.gam+.10+st.back*.16+st.chute*1.15,-st.dir,-st.bank,'YXZ');
      un.tm.value=now%100;un.fl.value=clamp(st.v/45,.3,1.6);un.sw.value=clamp(st.dive,0,1)*.9;U.time.value=now%1000;U.pil.value.copy(man.position);
      chute.visible=st.chute>.02;if(chute.visible){const k=st.chute;chute.position.copy(man.position);chute.scale.set(.15+.85*k,.6+.4*k,.3+.7*k);chute.rotation.set(0,-st.dir,-st.bank*.6,'YXZ')}
      X.copy(man.position);lit+=((level?1:sunlit([X.x,X.y,X.z],st.s))-lit)*Math.min(1,dt*9);sun.intensity=.15+4.9*lit;scene.environmentIntensity=.62+.38*lit;
      sun.target.position.copy(X);sun.position.copy(X).addScaledVector(SUN,14);
      if(mode==='menu'){const a=-st.dir+Math.PI+.75+Math.sin(now/7)*.35,low=level&&st.h<8?3:0,r=(W>H*1.15?(level?4.9:4.1):5)+low;cam.fov=W>H*1.15?46:58;cam.up.copy(Y);
        cam.position.set(st.x+Math.sin(a+Math.PI)*r,st.y+1.35+low,st.z+Math.cos(a+Math.PI)*r);const k=W>H*1.15?1.05:0;cam.lookAt(st.x-Math.cos(a+Math.PI)*k,st.y-(k?(level?1.1:.75):.75),st.z+Math.sin(a+Math.PI)*k);first=true;roll=0}
      else{
        // Die Kamera folgt der Flugrichtung verzögert: Beim Eintauchen kippt erst der Flieger, dann der Blick
        if(first){F.copy(D);roll=st.bank*.72;first=false}F.lerp(D,Math.min(1,dt*5.2)).normalize();roll+=(st.bank*.72-roll)*Math.min(1,dt*6);
        R.crossVectors(F,Y).normalize();Up.crossVectors(R,F);const c=Math.cos(roll),s=Math.sin(roll);X.copy(Up).multiplyScalar(c).addScaledVector(R,s);
        const d=4.0+st.chute*7+clamp((st.v-40)*.018,-.3,.7),q=Math.max(0,st.v-38)*.00035,ph=now*31;
        cam.fov=clamp(60+(st.v-34)*.55,56,84);cam.up.copy(X);let e=d;
        cam.position.copy(man.position).addScaledVector(F,-e).addScaledVector(X,1.05+st.chute);
        cam.position.x+=Math.sin(ph)*q*2;cam.position.y+=Math.sin(ph*1.31)*q*2;
        X.copy(cam.position).addScaledVector(F,30).addScaledVector(cam.up,-1.2);cam.lookAt(X)}
      cam.updateProjectionMatrix();sky.position.copy(cam.position);
      dust.vel.value.copy(D).multiplyScalar(st.v);dust.op.value=mode==='menu'?0:clamp((st.v-26)/45,0,1)*.42;
      level?.update(st,now,{sun,scene,cam,up:Y});renderer.render(scene,cam);
    }
  };
}
