// Grafik der Alpen-Mission: Gelände in Stufen, Wald, Seen, Schlösser, Marienbrücke, Seilbahn, Ringe.
// Daten: Bayerische Vermessungsverwaltung – www.geodaten.bayern.de, CC BY 4.0, bearbeitet; Tirol: Copernicus Sentinel-2 und Terrain Tiles (werkzeuge/alpen_*.py)
import {LAKES,BRIDGE,DS,ground,top,mid,fine,setData,cell,hoch,at,LEN} from './alpen.js';
import * as A from './alpen.js';
import {reifen} from './ellipse.js';
import {relief} from './alpenkarte.js';
import {FENSTER} from './stadtkarte.js';
import {clamp} from './world.js';
export const FILES={'bau.json':1186,'h_weit.png':866,'h_fern.png':315,'h_mit.png':2306,'h_fein.png':521,'wald.png':120,'fern.jpg':308,'weit_f.jpg':922,'weit_h.jpg':2152,'mit_f.jpg':821,'mit0.jpg':1645,'mit1.jpg':1893,'mit2.jpg':1635,'mit3.jpg':1113,'f_f.jpg':573,'f0.jpg':351,'f1.jpg':132,'f2.jpg':593,'f3.jpg':488,'f4.jpg':455,'f5.jpg':571,'f6.jpg':299,'f7.jpg':414,'f8.jpg':418}; // kB
// Zusatzdaten für den freien Flug (werkzeuge/alpen_frei.py): Kacheln abseits der Strecken und grobe Streifen im Osten und Süden
export const FILES_X={'x_bau.json':4014,'x_fo.jpg':285,'x_fs.jpg':308,'x_go.jpg':690,'x_gs.jpg':651,'x_hm.png':2174,'x_ho.png':293,'x_hs.png':301,'x_m0.jpg':1417,'x_m1.jpg':1527,'x_m2.jpg':1644,'x_m3.jpg':737,'x_mf.jpg':761,'x_wald.png':115}; // kB
const sum=o=>Object.values(o).reduce((a,b)=>a+b);export const SIZE=sum(FILES),SIZE_FREI=SIZE+sum(FILES_X);
export async function createAlpen(view,progress,freiflug=false){
  const {THREE,TREES,quad,renderer,treeMat}=view,group=new THREE.Group();let got=0;const ok=f=>progress((got+=FILES[f]||FILES_X[f])/(freiflug?SIZE_FREI:SIZE)),url=f=>'alp_'+f;
  const img=f=>new Promise((y,n)=>{const i=new Image();i.onload=()=>{ok(f);y(i)};i.onerror=()=>n(new Error(f));i.src=url(f)});
  const small=view.lowMemory()||renderer.capabilities.maxTextureSize<4096,aniso=Math.min(8,renderer.capabilities.getMaxAnisotropy()),texs=[];
  // Ausschnitt eines Bildes als Textur. Sofort auf die Grafikkarte, danach wird das Bild freigegeben
  const tex=(i,x,y,w,h,ow,oh,gray)=>{const c=document.createElement('canvas');c.width=ow;c.height=oh;c.getContext('2d').drawImage(i,x,y,w,h,0,0,ow,oh);const t=new THREE.Texture(c);if(gray)t.format=THREE.RedFormat;t.flipY=false;t.anisotropy=aniso;t.needsUpdate=true;renderer.initTexture(t);t.source.data={width:ow,height:oh};c.width=c.height=1;texs.push(t);return t};
  const json=f=>fetch(url(f)).then(r=>{if(!r.ok)throw new Error(f);return r.json()}).then(j=>{ok(f);return j});
  const [zu,xO,xS,xM,xWald]=freiflug?await Promise.all([json('x_bau.json'),...['x_ho.png','x_hs.png','x_hm.png','x_wald.png'].map(img)]):[{mid:[],bau:[]}];
  const [bau,iW,iF,iM,iN,iWald]=await Promise.all([json('bau.json'),...['h_weit.png','h_fern.png','h_mit.png','h_fein.png','wald.png'].map(img)]);
  const bin=(s,T)=>new T(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
  {const px=i=>{const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(i,0,0);return g.getImageData(0,0,i.width,i.height).data};
    // Höhen: je Punkt nur die Abweichung von der Vorhersage aus den Nachbarn, zwei Bytes in Rot und Grün
    const dec=(d,W,x0,y0,w,h,st)=>{const o=new Float32Array(w*h),p=new Int32Array(w);for(let y=0;y<h;y++){let l=0;for(let x=0;x<w;x++){const k=((y0+y)*W+x0+x)*4,u=d[k]<<8|d[k+1];l+=u&1?-((u+1)>>1):u>>1;p[x]+=l;o[y*w+x]=(p[x]&65535)*st}}return o};
    const dM=px(iM),dN=px(iN),dWa=px(iWald),n=bau.mid.length,wald=new Float32Array((n+zu.mid.length)*16384);
    for(let k=0;k<n;k++){const r=k>>3,c=k&7;for(let y=0;y<128;y++)for(let x=0;x<128;x++)wald[k*16384+y*128+x]=dWa[((r*128+y)*1024+c*128+x)*4]/224}
    if(freiflug){const w=px(xWald);for(let k=0;k<zu.mid.length;k++)for(let y=0;y<128;y++)for(let x=0;x<128;x++)wald[(n+k)*16384+y*128+x]=w[(((k>>3)*128+y)*1024+(k&7)*128+x)*4]/224}
    const kacheln=(d,m)=>m.map((_,k)=>dec(d,2056,(k&7)*257,(k>>3)*257,257,257,.125));
    setData({ost:freiflug?dec(px(xO),257,0,0,257,1025,.25):null,sued:freiflug?dec(px(xS),1025,0,0,1025,257,.25):null,weit:dec(px(iW),1025,0,0,1025,769,.25),fern:dec(px(iF),513,0,0,513,513,.5),mit:[...kacheln(dM,bau.mid),...(freiflug?kacheln(px(xM),zu.mid):[])],fein:bau.fine.map((_,k)=>dec(dN,771,k%3*257,(k/3|0)*257,257,257,.0625)),wald,ob:bau.ob.map(o=>({...o,d:Float32Array.from(bin(o.d,Uint16Array),v=>v/5)}))},[...bau.mid,...zu.mid],bau.fine)}
  await new Promise(r=>setTimeout(r,20));
  const T={},ld=async(f,g)=>{const i=await img(f);g(i)};const q=small?.5:1;
  await ld('fern.jpg',i=>T.fern=tex(i,0,0,1024,1024,1024,1024));await ld('weit_f.jpg',i=>T.weitF=tex(i,0,0,2048,1536,2048*q,1536*q));await ld('weit_h.jpg',i=>T.weitH=tex(i,0,0,4096,3072,4096*q,3072*q,true));
  T.mF=[];T.mH=[];T.fF=[];T.fH=[];await ld('mit_f.jpg',i=>bau.mid.forEach((_,k)=>T.mF.push(tex(i,(k&7)*256,(k>>3)*256,256,256,256,256))));
  for(let a=0;a<4;a++)await ld(`mit${a}.jpg`,i=>{for(let k=0;k<9&&a*9+k<bau.mid.length;k++)T.mH.push(tex(i,k%3*1024,(k/3|0)*1024,1024,1024,1024*q,1024*q,true))});
  if(freiflug){await ld('x_fo.jpg',i=>T.ostF=tex(i,0,0,512,2048,512*q,2048*q));await ld('x_go.jpg',i=>T.ostH=tex(i,0,0,1024,4096,1024*q,4096*q,true));await ld('x_fs.jpg',i=>T.suedF=tex(i,0,0,2048,512,2048*q,512*q));await ld('x_gs.jpg',i=>T.suedH=tex(i,0,0,4096,1024,4096*q,1024*q,true));
    await ld('x_mf.jpg',i=>zu.mid.forEach((_,k)=>T.mF.push(tex(i,(k&7)*256,(k>>3)*256,256,256,256,256))));for(let a=0;a*9<zu.mid.length;a++)await ld(`x_m${a}.jpg`,i=>{for(let k=0;k<9&&a*9+k<zu.mid.length;k++)T.mH.push(tex(i,k%3*1024,(k/3|0)*1024,1024,1024,1024*q,1024*q,true))})}
  await ld('f_f.jpg',i=>bau.fine.forEach((_,k)=>T.fF.push(tex(i,k%3*512,(k/3|0)*512,512,512,512*q,512*q))));
  for(let k=0;k<bau.fine.length;k++)await ld(`f${k}.jpg`,i=>T.fH.push(tex(i,0,0,2048,2048,2048*q,2048*q,true)));
  await new Promise(r=>setTimeout(r,20));

  const sun=new THREE.Vector3(.56,.62,.55).normalize(); // Vormittagssonne aus Südosten wie in den Luftbildern
  const OUT=`float fd=distance(vP,cameraPosition);float fg=1.-exp(-fd*2.0e-5-fd*fd*7.5e-10);col=mix(col,vec3(.50,.57,.68),fg);gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>`;
  const PIL='{vec3 q=vP-pil;float t=-dot(q,sunD);if(t>0.&&t<260.)sh=mix(.5,1.,smoothstep(.45-t*.001,.95+t*.012,length(q+sunD*t)));}';

  /* ---------- Geländematerial ---------- */
  const U={rock:view.rockU.rock,rockN:view.rockU.rockN,grass:view.rockU.grass,sunD:{value:sun},pil:view.pil,time:view.time,lk:{value:LAKES.map(l=>new THREE.Vector4(...l.slice(0,4)))},ly:{value:LAKES.map(l=>l[4])}};
  const VS='varying vec3 vP,vN;void main(){vP=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}';
  const mat=(f,h,x0,z0,w,d,nah)=>new THREE.ShaderMaterial({uniforms:{...U,cT:{value:f},hT:{value:h},box:{value:new THREE.Vector4(x0,z0,1/w,1/d)}},vertexShader:VS,
    fragmentShader:`uniform sampler2D cT,hT,rock,rockN,grass;uniform vec4 box;uniform vec3 sunD,pil;uniform float time;uniform vec4 lk[3];uniform float ly[3];varying vec3 vP,vN;
    #include <common>
    void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vP);float dist=distance(vP,cameraPosition),sh=1.;vec2 a=clamp((vP.xz-box.xy)*box.zw,.0005,.9995);
      vec3 c0=texture2D(cT,a).rgb,al=c0;${h?'float hh=texture2D(hT,a).r;al=clamp(c0+hh-dot(c0,vec3(.299,.587,.114)),.004,1.);':''}
      al=pow(al,vec3(2.2));vec3 base=pow(c0,vec3(2.2));float lum=dot(al,vec3(.3,.59,.11));
      ${nah?`float gn=smoothstep(.0,.35,(al.g-max(al.r,al.b))/max(al.g,.01)),steep=smoothstep(.74,.48,N.y);
      // Aus der Nähe ist das Luftbild zu grob: Fels, Gras und Baumkronen bringen die feine Struktur
      if(dist<2600.){float k1=1.-smoothstep(60.,420.,dist),k2=1.-smoothstep(500.,2600.,dist);vec3 w=pow(abs(N),vec3(4.));w/=w.x+w.y+w.z;
        #define TR(s,b) (texture2D(rock,vP.zy*s,b).g*w.x+texture2D(rock,vP.xz*s,b).g*w.y+texture2D(rock,vP.xy*s,b).g*w.z)
        float r1=TR(.075,0.)/.095,r2=TR(.016,0.)/.095;
        float rk=mix(1.,r1,.55*k1)*mix(1.,r2,.62*k2);
        float g1=texture2D(grass,vP.xz*.19).g/.14,g2=texture2D(grass,mat2(.8,.6,-.6,.8)*vP.xz*.031).g/.14;float gr=mix(1.,g1,.6*k1)*mix(1.,g2,.4*k2);
        al=mix(al,base*mix(1.,.8,gn),steep*.55*k2);al*=mix(rk,gr,gn*(1.-steep));}
      al=mix(al,vec3(dot(al,vec3(.33)))*vec3(1.04,1.,.95),steep*(1.-gn)*.35);`:''}
      ${PIL}
      float d=max(dot(N,sunD),0.),lit=mix(1.,.42+.95*d,.62);vec3 col=al*1.7*lit*sh*mix(vec3(.86,.95,1.12),vec3(1.05,1.,.94),smoothstep(.1,.7,d));
      ${nah?`for(int i=0;i<3;i++){vec4 b=lk[i];if(abs(vP.y-ly[i])<.32&&vP.x>b.x&&vP.z>b.y&&vP.x<b.z&&vP.z<b.w){
        float fr=1.-smoothstep(200.,3000.,dist);vec3 n1=texture2D(rockN,vP.xz*.045+time*vec2(.012,.008)).xyz*2.-1.,n2=texture2D(rockN,vP.zx*.013-time*vec2(.005,.007)).xyz*2.-1.;vec3 wn=normalize(vec3((n1.x*.6+n2.x)*.10*fr,1.,(n1.y*.6+n2.y)*.10*fr));
        float F=.03+.97*pow(1.-max(dot(V,wn),0.),5.);vec3 R=reflect(-V,wn);float az=atan(R.z,R.x);float berg=.16+.07*sin(az*3.+1.)+.04*sin(az*9.);
        vec3 sky=mix(vec3(.035,.06,.045),mix(vec3(.55,.64,.78),vec3(.20,.36,.68),clamp(R.y*1.5,0.,1.)),smoothstep(berg-.03,berg+.03,R.y));
        vec3 wc=pow(c0,vec3(2.2))*vec3(.9,1.5,1.45)*sh+vec3(.0,.012,.016);col=mix(wc,sky,F)+vec3(3.,2.7,2.3)*pow(max(dot(R,sunD),0.),260.);}}`:''}
      ${OUT}
    }`});
  const mFern=mat(T.fern,null,-32768,-32768,65536,65536),mWeit=mat(T.weitF,T.weitH,-16384,-12288,32768,24576,1),mOst=freiflug&&mat(T.ostF,T.ostH,16384,-12288,8192,32768,1),mSued=freiflug&&mat(T.suedF,T.suedH,-16384,12288,32768,8192,1),mMid=[...bau.mid,...zu.mid].map(([i,j],k)=>mat(T.mF[k],T.mH[k],i*2048,j*2048,2048,2048,1)),mFine=bau.fine.map(([i,j],k)=>mat(T.fF[k],T.fH[k],i*1024,j*1024,1024,1024,1));

  /* ---------- Gelände als Baum aus Quadraten: nah feiner, fern gröber ---------- */
  const Q=64,NV=(Q+1)*(Q+1)+4*(Q+1),terr=new THREE.Group();group.add(terr);
  const idx=(()=>{const I=[],w=Q+1;for(let j=0;j<Q;j++)for(let i=0;i<Q;i++){const a=j*w+i;(i+j)%2?I.push(a,a+w,a+1,a+1,a+w,a+w+1):I.push(a,a+w,a+w+1,a,a+w+1,a+1)}
    const s=w*w;for(let e=0;e<4;e++)for(let i=0;i<Q;i++){const v=e==0?i:e==1?Q*w+i:e==2?i*w:i*w+Q,d=e<2?1:w,b=s+e*w+i;e==0||e==3?I.push(v,v+d,b,v+d,b+1,b):I.push(v,b,v+d,v+d,b,b+1)}return new THREE.BufferAttribute(new Uint16Array(I),1)})();
  const node=(x,z,s)=>({x,z,s,kids:null,mesh:null,used:0,y0:0,y1:3000,min:0});
  const material=n=>{if(n.s<=1024){const k=fine(Math.floor(n.x/1024),Math.floor(n.z/1024));if(k!==undefined)return mFine[k]}if(n.s<=2048){const k=mid(Math.floor(n.x/2048),Math.floor(n.z/2048));if(k!==undefined)return mMid[k]}if(n.x>=-16384&&n.x+n.s<=16384&&n.z>=-12288&&n.z+n.s<=12288)return mWeit;if(freiflug&&n.x>=16384&&n.x+n.s<=24576&&n.z>=-12288&&n.z+n.s<=20480)return mOst;return freiflug&&n.x>=-16384&&n.x+n.s<=16384&&n.z>=12288&&n.z+n.s<=20480?mSued:mFern};
  const RO=freiflug?24576:16384,RU=freiflug?20480:12288; // bis hierhin reichen die 32-m-Höhen
  // Kleinste sinnvolle Kachel, abhängig davon, wie fein die Daten hier sind
  const least=n=>{if(n.s<=1024&&fine(Math.floor(n.x/1024),Math.floor(n.z/1024))!==undefined)return 256;if(n.s<=2048&&mid(Math.floor(n.x/2048),Math.floor(n.z/2048))!==undefined)return fineIn(n)?256:512;
    if(n.x+n.s<=-16384||n.x>=RO||n.z+n.s<=-12288||n.z>=RU)return 8192;return n.s>2048?512:2048};
  const fineIn=n=>{for(let i=0;i<2;i++)for(let j=0;j<2;j++)if(fine(Math.floor(n.x/1024)+i,Math.floor(n.z/1024)+j)!==undefined)return true;return false};
  const G=new Float32Array((Q+3)*(Q+3));let live=[],built=0;
  const build=n=>{const d=n.s/Q,w=Q+3,P=new Float32Array(NV*3),Nn=new Int8Array(NV*3);let lo=1e9,hi=-1e9;for(let j=0;j<w;j++)for(let i=0;i<w;i++)G[j*w+i]=ground(n.x+(i-1)*d,n.z+(j-1)*d);
    let k=0;for(let j=0;j<=Q;j++)for(let i=0;i<=Q;i++,k++){const c=(j+1)*w+i+1,y=G[c],a=G[c-1]-G[c+1],b=G[c-w]-G[c+w],l=127/Math.hypot(a,2*d,b);P[k*3]=n.x+i*d;P[k*3+1]=y;P[k*3+2]=n.z+j*d;Nn[k*3]=a*l;Nn[k*3+1]=2*d*l;Nn[k*3+2]=b*l;if(y<lo)lo=y;if(y>hi)hi=y}
    for(let e=0;e<4;e++)for(let i=0;i<=Q;i++,k++){const v=e==0?i:e==1?Q*(Q+1)+i:e==2?i*(Q+1):i*(Q+1)+Q;P[k*3]=P[v*3];P[k*3+1]=P[v*3+1]-d*2.2-3;P[k*3+2]=P[v*3+2];Nn[k*3]=Nn[v*3];Nn[k*3+1]=Nn[v*3+1];Nn[k*3+2]=Nn[v*3+2]}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(Nn,3,true));g.setIndex(idx);
    n.y0=lo;n.y1=hi;g.boundingSphere=new THREE.Sphere(new THREE.Vector3(n.x+n.s/2,(lo+hi)/2,n.z+n.s/2),Math.hypot(n.s*.708,(hi-lo)/2+d*2));n.mesh=new THREE.Mesh(g,material(n));n.mesh.matrixAutoUpdate=false;n.mesh.visible=false;terr.add(n.mesh);live.push(n);built++};
  const root=node(-32768,-32768,65536);build(root);let frame=0,budget=0,fein=1.12;
  const far=(n,c)=>{const x=Math.max(n.x-c.x,0,c.x-n.x-n.s),z=Math.max(n.z-c.z,0,c.z-n.z-n.s),y=Math.max(n.y0-c.y,0,c.y-n.y1);return Math.hypot(x,y,z)};
  const sel=(n,c)=>{n.used=frame;if(!n.min)n.min=least(n);
    if(n.s>n.min&&far(n,c)<n.s*fein){if(!n.kids){const h=n.s/2;n.kids=[node(n.x,n.z,h),node(n.x+h,n.z,h),node(n.x,n.z+h,h),node(n.x+h,n.z+h,h)]}
      let all=true;for(const k of n.kids){k.used=frame;if(!k.mesh){if(budget>0){budget--;build(k)}else all=false}}if(all){for(const k of n.kids)sel(k,c);return}}
    n.mesh.visible=true};
  const terrain=(c,b)=>{frame++;budget=b;for(const n of live)n.mesh.visible=false;sel(root,c);
    if(live.length>340){live=live.filter(n=>{if(frame-n.used<240||n===root)return true;n.mesh.geometry.index=null;n.mesh.geometry.dispose();terr.remove(n.mesh);n.mesh=null;return false})}};

  /* ---------- Bäume rund um die Kamera ---------- */
  const CAP=small?14000:26000,tg=new THREE.InstancedBufferGeometry(),aP=new THREE.InstancedBufferAttribute(new Float32Array(CAP*4),4),aD=new THREE.InstancedBufferAttribute(new Float32Array(CAP*3),3);
  tg.index=quad.index;tg.attributes.position=quad.attributes.position;tg.attributes.uv=quad.attributes.uv;aP.setUsage(THREE.DynamicDrawUsage);aD.setUsage(THREE.DynamicDrawUsage);tg.setAttribute('aP',aP);tg.setAttribute('aD',aD);tg.instanceCount=0;
  const R2={value:1150},tm=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{c:treeMat.uniforms.c,a:treeMat.uniforms.a,r2:R2},
    vertexShader:treeMat.vertexShader.replace('varying vec3 vP;','varying vec3 vP;uniform float r2;').replace(/position\.x\*aP\.w/,'position.x*aP.w*wk').replace(/position\.y\*aP\.w/,'position.y*aP.w*wk').replace('void main(){','void main(){float wk=1.-smoothstep(r2-220.,r2-20.,distance(cameraPosition.xz,aP.xz));'),
    fragmentShader:treeMat.fragmentShader.replace(/float fd=distance[\s\S]*?gl_FragColor=vec4\(col,al\);/,'col=pow(max(col,0.),vec3(1.08))*vec3(.72,.82,.66);float fd=distance(vP,cameraPosition);col=mix(col,vec3(.50,.57,.68),1.-exp(-fd*2.0e-5));gl_FragColor=vec4(col,al);')});tm.alphaToCoverage=true;
  {const m=new THREE.Mesh(tg,tm);m.frustumCulled=false;group.add(m)}
  let tx=1e9,tz=0,dicht=true;
  const wald=c=>{if(Math.hypot(c.x-tx,c.z-tz)<55)return;tx=c.x;tz=c.z;let n=0;const r=Math.ceil(R2.value/16),ci=Math.floor(tx/16),cj=Math.floor(tz/16),nah=dicht?26:14,P=aP.array,D=aD.array;
    const put=(x,z,H,u)=>{if(n>=CAP)return;const g=ground(x,z);H*=hoch(g);const row=u<.86||g>1300?3:1;P[n*4]=x;P[n*4+1]=g-.4;P[n*4+2]=z;P[n*4+3]=H*TREES[row][0]/TREES[row][1];D[n*3]=row;D[n*3+1]=u*3.7%1*.8;D[n*3+2]=.7+.3*(u*9.1%1);n++};
    // von innen nach außen, damit bei voller Liste nur ferne Bäume fehlen
    for(let q=0;q<=r&&n<CAP;q++){const mx=q<nah?4:q<44?2:1,f=(i,j)=>{if(i*i+j*j<=r*r)cell(ci+i,cj+j,mx,put)};if(!q){f(0,0);continue}for(let i=-q;i<=q;i++){f(i,-q);f(i,q)}for(let j=-q+1;j<q;j++){f(-q,j);f(q,j)}}
    tg.instanceCount=n;aP.needsUpdate=aD.needsUpdate=true};

  /* ---------- Gebäude ---------- */
  const mBau=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{sunD:U.sunD,pil:view.pil,rock:U.rock},vertexShader:'attribute vec2 aT;attribute vec3 aC;attribute float aS;varying vec2 vT;varying vec3 vC,vP;varying float vS;void main(){vT=aT;vC=aC;vS=aS;vP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}',
    fragmentShader:`uniform vec3 sunD,pil;uniform sampler2D rock;varying vec2 vT;varying vec3 vC,vP;varying float vS;
    #include <common>
    float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float win(vec2 uv,vec2 c,vec2 w,float arch,out float rim){vec2 g=uv/c,f=(fract(g)-.5)*c,fw=fwidth(uv);w*=.5;float y=f.y,top=w.y-w.x*arch;float dx=abs(f.x)-w.x,dy=max(-y-w.y,y-w.y);if(arch>.5&&y>top)dx=max(length(vec2(f.x,y-top))-w.x,-9.);float d=max(dx,dy),e=max(fw.x,fw.y);rim=1.-smoothstep(.16,.16+e,d);
      float m=1.-smoothstep(-e*.5,e*.5,d),av=w.x*w.y*4./(c.x*c.y);float k=smoothstep(.25,.7,max(fw.x/c.x,fw.y/c.y));rim=mix(rim,0.,k);return mix(m,av,k);}
    void main(){vec3 n=normalize(cross(dFdx(vP),dFdy(vP))),V=normalize(cameraPosition-vP);if(dot(n,V)<0.)n=-n;float st=floor(vS+.5),sh=1.,m=0.,rim=0.;vec3 al=pow(vC,vec3(2.2)),glas=vec3(.035,.042,.05);${PIL}
      if(st<1.5){float fwy=fwidth(vP.y);float r=mix(.8+.4*fract(vP.y/(st>.5?.32:.42)),1.,smoothstep(.1,.35,fwy));al*=r*(.86+.28*hs(floor(vec2((vP.x+vP.z)/.5,vP.y/.32)))*(1.-smoothstep(.1,.4,fwy)));}
      else{float gr=texture2D(rock,vec2(vT.x,vT.y)*.05).g/.095;al*=.9+.1*gr;
        if(st==2.){ // Alpenhaus: unten verputzt, oben Holz
          if(vT.y>3.3)al=mix(vec3(.17,.088,.045),vec3(.25,.145,.08),hs(floor(vec2(vT.x*2.2,3.))))*(.85+.2*gr);m=win(vT-vec2(0.,.1),vec2(2.9,2.9),vec2(1.,1.25),0.,rim);if(rim>.5)al=mix(al,vec3(.82,.80,.74),rim*(1.-m));}
        if(st==3.){m=win(vT,vec2(2.6,3.4),vec2(2.1,1.7),0.,rim);glas=vec3(.05,.07,.09);}
        if(st==5.){m=vT.y>4.?win(vT,vec2(5.5,14.),vec2(1.1,5.5),1.,rim):0.;}
        if(st==7.){m=win(vT,vec2(3.6,4.2),vec2(1.2,2.),0.,rim);if(rim>.5)al=mix(al,vec3(.75,.62,.42),1.-m);}
        if(st==4.||st==6.){ // Neuschwanstein: heller Kalkstein, Gesimse, Rundbogenfenster
          vec2 b=vec2(vT.x/1.15+.5*mod(floor(vT.y/.55),2.),vT.y/.55),fb=fract(b),fw=fwidth(b);float fu=max(1.-smoothstep(.0,.06+fw.y,fb.y),1.-smoothstep(.0,.04+fw.x,fb.x));float nb=1.-smoothstep(.2,.7,fw.y);al*=1.-.16*fu*nb;al*=1.-.12*(hs(floor(b))-.5)*nb*2.;
          float y=vP.y-962.;if(st==4.&&y>4.){float s=mod(y,4.7);al*=1.+.18*smoothstep(.32,.2,abs(s-.25))-.22*smoothstep(.25,.05,abs(s-.0));if(vP.y<1012.||fract(vT.x*.07)>.3)m=win(vec2(vT.x,y-.4),vec2(3.1,4.7),vec2(1.15,2.5),1.,rim);if(rim>.5&&m<.9)al*=1.13;float mul=smoothstep(.10,.04,abs(mod(vT.x,3.1)-1.55));m*=1.-.9*mul*step(fwidth(vT.x),.2);}
          if(st==6.){m=win(vec2(vT.x,y),vec2(3.4,4.4),vec2(1.,2.1),1.,rim);if(rim>.5)al=mix(al,vec3(.66,.60,.48),1.-m);}
        }}
      float d=max(dot(n,sunD),0.);vec3 amb=mix(vec3(.30,.31,.28),vec3(.52,.62,.80),n.y*.5+.5)*.62*(st==4.?1.55:1.15);vec3 col=al*(vec3(2.25,2.08,1.8)*d*sh+amb);
      float fr=.05+.95*pow(1.-max(dot(n,V),0.),5.);vec3 R=reflect(-V,n);vec3 sky=mix(vec3(.5,.57,.68),vec3(.2,.34,.62),clamp(R.y*1.5,0.,1.));col=mix(col,glas+sky*(fr+.08),m);
      ${OUT}
    }`});
  for(const g of[...bau.bau,...zu.bau]){const p=bin(g.p,Int16Array),u=bin(g.u,Int16Array),d=bin(g.i,Int16Array),I=new Uint32Array(d.length);for(let i=0,v=0;i<d.length;i++)I[i]=v+=d[i];const b=new THREE.BufferGeometry();
    b.setAttribute('position',new THREE.BufferAttribute(Float32Array.from(p,v=>v*g.e),3));b.setAttribute('aT',new THREE.BufferAttribute(Float32Array.from(u,v=>v/10),2));b.setAttribute('aC',new THREE.BufferAttribute(bin(g.c,Uint8Array),3,true));b.setAttribute('aS',new THREE.BufferAttribute(bin(g.s,Uint8Array),1));b.setIndex(new THREE.BufferAttribute(I,1));
    const m=new THREE.Mesh(b,mBau);m.position.set(...g.o);m.updateMatrix();group.add(m)}

  /* ---------- Marienbrücke, Gipfelkreuz, Eibsee-Seilbahn ---------- */
  const teile=[],V3=(x,y,z)=>new THREE.Vector3(x,y,z),stab=(a,b,r,m,seg=5)=>{const d=b.clone().sub(a),g=new THREE.CylinderGeometry(r,r,d.length(),seg),o=new THREE.Mesh(g,m);o.position.copy(a).addScaledVector(d,.5);o.quaternion.setFromUnitVectors(V3(0,1,0),d.normalize());return o};
  const steel=new THREE.MeshStandardMaterial({color:'#6d7274',roughness:.6,metalness:.3}),holz=new THREE.MeshStandardMaterial({color:'#8a6f50',roughness:.9}),gold=new THREE.MeshStandardMaterial({color:'#ffcf5a',roughness:.28,metalness:1}),beton=new THREE.MeshStandardMaterial({color:'#b9bcbb',roughness:.8});
  const fuege=(o,g=group)=>{g.add(o);teile.push(o)};
  {const b=new THREE.Group();b.position.set(BRIDGE.x,BRIDGE.y,BRIDGE.z);b.rotation.y=-BRIDGE.a;const L=BRIDGE.half,deck=new THREE.Mesh(new THREE.BoxGeometry(L*2,.35,2.6),holz);fuege(deck,b);
    const N=14,bg=i=>-1.2-(i/N*2-1)**2*8.4,px=i=>(i/N*2-1)*L*.98;
    for(const s of[-1.15,1.15]){for(let i=0;i<N;i++){fuege(stab(V3(px(i),bg(i),s),V3(px(i+1),bg(i+1),s),.17,steel),b);fuege(stab(V3(px(i),-.3,s),V3(px(i+1),bg(i+1),s),.07,steel,4),b)}for(let i=0;i<=N;i++){fuege(stab(V3(px(i),bg(i),s),V3(px(i),1.15,s),.07,steel,4),b)}for(const y of[.55,1.15])fuege(stab(V3(-L,y,s),V3(L,y,s),.05,steel,4),b)}
    for(const s of[-1,1]){const w=new THREE.Mesh(new THREE.BoxGeometry(4,16,4.2),beton);w.position.set(s*(L+1),-8.2,0);fuege(w,b)}group.add(b)}
  {const x=9820,z=8116,y=ground(x,z)-1;fuege(stab(V3(x,y,z),V3(x,y+6.4,z),.16,gold,8));fuege(stab(V3(x-1.5,y+4.5,z),V3(x+1.5,y+4.5,z),.14,gold,8));for(const a of[0,1,2,3,4,5,6,7])fuege(stab(V3(x,y+4.5,z),V3(x+Math.cos(a*.785+.39)*1.15,y+4.5+Math.sin(a*.785+.39)*1.15,z),.045,gold,4))}
  {const a=V3(10150,1010,4180),c=V3(9765,2956,8096),t=.28,mx=a.x+(c.x-a.x)*t,mz=a.z+(c.z-a.z)*t,y0=ground(mx,mz),b=V3(mx,y0+127,mz);a.y=ground(a.x,a.z)+14; // Stütze 127 m, dann ein freies Feld bis zum Gipfel
    for(const[sx,sz]of[[-1,-1],[1,-1],[1,1],[-1,1]]){fuege(stab(V3(mx+sx*11,y0-3,mz+sz*11),V3(mx+sx*2.2,y0+124,mz+sz*2.2),.8,steel,6))}for(let i=0;i<9;i++){const h0=i*14,h1=h0+14,w=h=>11-h/124*8.8;for(let k=0;k<4;k++){const p=[[-1,-1],[1,-1],[1,1],[-1,1]],q=p[k],r=p[(k+1)%4];fuege(stab(V3(mx+q[0]*w(h0),y0+h0,mz+q[1]*w(h0)),V3(mx+r[0]*w(h1),y0+h1,mz+r[1]*w(h1)),.3,steel,4))}}
    const arm=new THREE.Mesh(new THREE.BoxGeometry(18,2,4),steel);arm.position.copy(b);fuege(arm);
    const L=[],seil=(p,q,h,o)=>{const n=60;for(let i=0;i<n;i++)for(const k of[i,i+1]){const f=k/n,v=p.clone().lerp(q,f);v.y-=4*h*f*(1-f);v.x+=o;L.push(v)}};for(const o of[-7.6,-6.6,6.6,7.6]){seil(a,b,18,o);seil(b,c,150,o)}
    const l=new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(L),new THREE.LineBasicMaterial({color:'#2c3032',transparent:true,opacity:.8}));fuege(l);
    for(const[f,o]of[[.35,-7.1],[.72,7.1]]){const v=b.clone().lerp(c,f);v.y-=600*f*(1-f);v.x+=o;const k=new THREE.Mesh(new THREE.BoxGeometry(4.4,3.2,7),new THREE.MeshStandardMaterial({color:'#e8ecee',roughness:.4}));k.position.set(v.x,v.y-7,v.z);fuege(k);fuege(stab(V3(v.x,v.y,v.z),V3(v.x,v.y-5.5,v.z),.2,steel))}}

  // highline179 bei Reutte: 406 m lange Hängebrücke zwischen den beiden Talseiten, Lage nach dem Gelände
  if(freiflug){const L=[],dunkel=new THREE.LineBasicMaterial({color:'#3a3f42'}),p=(t,o,h)=>V3(-10462+248*t+o*.78,1080-9.8*t-4*15*t*(1-t)+h,3612+316*t-o*.62);for(let i=0;i<60;i++){const a=i/60,b=(i+1)/60;for(const o of[-.9,.9]){for(const h of[0,1.3])L.push(p(a,o,h),p(b,o,h));L.push(p(a,o,0),p(a,o,1.3))}const m=stab(p(a,0,0),p(b,0,0),.6,steel,4);fuege(m)}fuege(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(L),dunkel))}

  /* ---------- Ringe, Wegweiser aus Licht, Ziel ---------- */
  const glow={blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,side:THREE.DoubleSide};let play=null,rings=[],beam=null;
  const weg=new THREE.BufferGeometry(),WN=70,wegP=new THREE.BufferAttribute(new Float32Array(WN*3),3);weg.setAttribute('position',wegP);
  const wegM=new THREE.Points(weg,new THREE.ShaderMaterial({...glow,uniforms:{time:view.time},vertexShader:'uniform float time;varying float v;void main(){vec4 q=modelViewMatrix*vec4(position,1.);float i=float(gl_VertexID);v=(.35+.65*pow(.5+.5*sin(i*.55-time*7.),3.))*smoothstep(50.,160.,-q.z)*smoothstep(2200.,900.,-q.z);gl_PointSize=clamp(2600./-q.z,2.,14.);gl_Position=projectionMatrix*q;}',fragmentShader:'varying float v;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.86,.6,v*smoothstep(.5,.1,d));}'}));wegM.frustumCulled=false;group.add(wegM);
  // Eingeblendete Strecke: ein Lichtband knapp unter der Flugbahn, Pfeile laufen voraus
  const BN=130,BS=22,bandP=new THREE.BufferAttribute(new Float32Array(BN*6),3),band=(()=>{const g=new THREE.BufferGeometry(),u=new Float32Array(BN*4),I=[];for(let i=0;i<BN;i++){u.set([-1,i*BS,1,i*BS],i*4);if(i<BN-1)I.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2)}
    bandP.setUsage(THREE.DynamicDrawUsage);g.setAttribute('position',bandP);g.setAttribute('aB',new THREE.BufferAttribute(u,2));g.setIndex(I);
    const m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{time:view.time,s0:{value:0}},vertexShader:'attribute vec2 aB;varying vec2 b;varying float d;void main(){b=aB;vec4 q=modelViewMatrix*vec4(position,1.);d=-q.z;gl_Position=projectionMatrix*q;}',
      fragmentShader:`uniform float time,s0;varying vec2 b;varying float d;void main(){float x=abs(b.x),rand=smoothstep(.66,.8,x),p=fract((b.y+s0+x*14.)/44.-time*1.1),pf=smoothstep(.0,.08,p)*smoothstep(.42,.34,p)*smoothstep(1100.,500.,d);
        float a=(.20+.75*max(rand,pf))*smoothstep(25.,90.,d)*smoothstep(${(BN*BS).toFixed(1)},1500.,b.y);gl_FragColor=vec4(mix(vec3(1.,.42,.10),vec3(1.,.86,.55),max(rand*.7,pf)),a);}`}));m.frustumCulled=false;m.renderOrder=2;group.add(m);return m})();

  /* ---------- Gipfelnamen: immer gleich groß, nur bei freier Sicht, ohne Überlappung ---------- */
  // da = schon besucht (freier Flug): grün mit Haken. Orte aus ZIELE gibt es nur im freien Flug
  const schild=(n,h,x,y,z,weit,nur)=>{const c=document.createElement('canvas'),hs=h?h.toLocaleString('de-DE')+' m':'',o={x,y,z,weit,nur,n,da:false,frei:false,an:false,d:0,o:0},F='600 34px Saira,sans-serif',F2='400 28px Saira,sans-serif',H=hs?104:72;
    const male=da=>{const g=c.getContext('2d'),e=da?34:0;g.font=F;const w=Math.ceil(g.measureText(n).width)+28+e;c.width=w;c.height=H;o.b=w/104;o.h=H/104;const m=w/2+e/2;
      g.textAlign='center';g.lineJoin=g.lineCap='round';g.strokeStyle='#1b0a06cc';g.shadowColor='#1b0a06';for(const[t,f,y,k]of[[n,F,34,da?'#a8ecb8':'#fff'],...(hs?[[hs,F2,68,'#ffd7a3']]:[])]){g.font=f;g.lineWidth=7;g.shadowBlur=6;g.strokeText(t,m,y);g.shadowBlur=0;g.fillStyle=k;g.fillText(t,m,y)}
      if(da)for(const[f,l]of[['#1b0a06cc',12],['#5fe085',6]]){g.beginPath();g.moveTo(14,23);g.lineTo(22,32);g.lineTo(37,12);g.strokeStyle=f;g.lineWidth=l;g.stroke()}
      const u=H-22;g.beginPath();g.moveTo(m-10,u);g.lineTo(m+10,u);g.lineTo(m,H-5);g.closePath();g.strokeStyle='#1b0a06cc';g.lineWidth=5;g.stroke();g.fillStyle=da?'#5fe085':'#ffd7a3';g.fill();return m/w};
    const mitte=male(false),t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;texs.push(t);
    const s=o.s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false,sizeAttenuation:false,toneMapped:false,opacity:0}));s.center.set(mitte,0);s.visible=false;s.renderOrder=3;group.add(s);
    o.neu=da=>{o.da=da;s.center.x=male(da);t.dispose();t.needsUpdate=true};return o};
  const hoch=(x,z,r)=>{let y=ground(x,z);for(let i=-r;i<=r;i+=2)for(let j=-r;j<=r;j+=2)if(r)y=Math.max(y,top(x+i,z+j));return y};
  const namen=[...A.GIPFEL.map(([n,h,x,z])=>schild(n,h,x,ground(x,z)+22,z,24000,false)),...(freiflug?A.ZIELE.map(([n,x,z,weit,r,h])=>schild(n,0,x,hoch(x,z,r)+h,z,weit,true)):[])];
  const vS=new THREE.Vector2(),vV=new THREE.Vector3();let nr=0,lt=0;
  const frei=(n,c)=>{for(let k=1;k<72;k++){const t=k/72;if(n.d*(1-t)<160)break;if(ground(c.x+(n.x-c.x)*t,c.z+(n.z-c.z)*t)>c.y+(n.y-c.y)*t)return false}return true};
  const wert=n=>(n.d-(n.an?1500:0))*(n.da?1.6:1); // was schon steht, bleibt eher stehen, Offenes hat Vorrang
  const beschriften=(cam,now,jump)=>{const Fr=!!A.M.frei,Z=A.ZEIGE,c=cam.position,dt=Math.min(.1,Math.max(0,now-lt));lt=now;renderer.getSize(vS);
    for(const n of namen)n.d=Math.hypot(n.x-c.x,n.z-c.z);
    for(let i=0;i<(jump?namen.length:2);i++){const n=namen[nr++%namen.length];n.frei=n.d>(Fr?250:450)&&n.d<n.weit&&(Fr||!n.nur)&&frei(n,c)}
    if(freiflug)for(const n of namen){const da=Fr&&!!Z.da?.has(n.n);if(da!==n.da)n.neu(da)}
    const px=clamp(vS.y*.125,43,66)*2*Math.tan(cam.fov*Math.PI/360)/vS.y,W=px*vS.y/Math.tan(cam.fov*Math.PI/360)/vS.y/cam.aspect,H=W*cam.aspect,X=x=>x*2/vS.x,Y=y=>y*2/vS.y,belegt=Fr?[...(Z.karte?[[1-X(216),1-Y(230),1,1]]:[]),[-X(75),-.85,X(75),-.1],[-1,1-Y(78),X(190)-1,1],[1-X(235),1-Y(62),1,1],[-X(165),1-Y(74),X(165),1],[-1,-1,X(130)-1,Y(130)-1],[1-X(150),-1,1,Y(105)-1],...(Z.tafel?[[-X(320),-1,X(320),Y(105)-1]]:[])]:[],voll=belegt.length+14; // W, H = Schildhöhe in Bildkoordinaten, quer und hoch
    cam.updateMatrixWorld();for(const n of[...namen].sort((a,b)=>wert(a)-wert(b))){let ok=(Fr||Z.gipfel)&&n.frei&&(!Fr||belegt.length<voll);if(ok){vV.set(n.x,n.y,n.z).applyMatrix4(cam.matrixWorldInverse);if(vV.z>0)ok=false;else{vV.applyMatrix4(cam.projectionMatrix);const w=W*n.b/2,r=[vV.x-w,vV.y,vV.x+w,vV.y+H*n.h];ok=Math.abs(vV.x)<1.1&&Math.abs(vV.y)<1.1&&!belegt.some(q=>r[0]<q[2]&&r[2]>q[0]&&r[1]<q[3]&&r[3]>q[1]);if(ok)belegt.push(r)}}
      n.an=ok;n.o=jump?+ok:clamp(n.o+(ok?dt:-dt)*4,0,1);n.s.visible=n.o>.01;if(n.s.visible){n.s.material.opacity=n.o*(1-.35*clamp((n.d-9000)/15000,0,1));n.s.scale.set(px*n.b,px*n.h,1);n.s.position.set(n.x,n.y,n.z).lerp(c,.05)}}};
  function setup(){
    if(play){group.remove(play);play.traverse(m=>{m.geometry?.dispose();m.material?.dispose()})}play=new THREE.Group();group.add(play);rings=[];beam=null;wegM.visible=band.visible=false;if(A.M.frei)return;
    A.GATES.forEach((s,i)=>{const o=new THREE.Mesh(s.rx?reifen(THREE,s.rx,s.ry,s.r*.08):new THREE.TorusGeometry(s.r+s.r*.07,s.r*.07,10,64),new THREE.MeshBasicMaterial({color:'#fff',transparent:true}));
      o.add(new THREE.Mesh(new THREE.CircleGeometry(s.r,48),new THREE.ShaderMaterial({...glow,vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;void main(){gl_FragColor=vec4(1.,.34,.12,.10+.65*pow(length(u),5.));}'})));
      o.position.set(s.x,s.y,s.z);o.lookAt(s.x+s.nx,s.y+s.ny,s.z+s.nz);if(s.rx){o.children[0].scale.set(s.rx/s.r,s.ry/s.r,1);o.position.set(s.x+s.ux*s.dy,s.y+s.uy*s.dy,s.z+s.uz*s.dy)}o.userData.i=i;play.add(o);rings.push(o)});
    const Z=A.M.goal,R=Z.r,y=ground(Z.x,Z.z),goal=new THREE.Group();goal.position.set(Z.x,y,Z.z);
    [0,1,2,3].forEach(k=>{const g=new THREE.RingGeometry(R*(k?.2+.267*(k-1):0),R*(.2+.267*k),48,8);g.rotateX(-Math.PI/2);const q=g.attributes.position;for(let i=0;i<q.count;i++)q.setY(i,ground(Z.x+q.getX(i),Z.z+q.getZ(i))-y+.35);goal.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:k%2?'#d8321a':'#fff',transparent:true,opacity:.72,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-40})))});
    beam=new THREE.Mesh(new THREE.CylinderGeometry(R,R,120,40,1,true),new THREE.ShaderMaterial({...glow,vertexShader:'varying float u;void main(){u=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float u;void main(){gl_FragColor=vec4(1.,.25,.12,.30*(1.-u)*(1.-u));}'}));beam.position.y=60;goal.add(beam);play.add(goal)}
  let lx=1e9,ly=0,lz=0;
  return{group,sun,region:freiflug?'alpen-frei':'alpen',karte:freiflug?relief(1000,800,FENSTER['alpen-frei'],1):null,far:60000,ohneBerge:true,setup,setHigh(v){dicht=v;fein=v?1.12:.85;R2.value=v?1150:760;tx=1e9},
    get info(){return{built,live:live.length,vis:live.filter(n=>n.mesh.visible).length,baum:tg.instanceCount}},
    update(st,now,{cam}){const c=cam.position,jump=Math.hypot(c.x-lx,c.y-ly,c.z-lz)>250;lx=c.x;ly=c.y;lz=c.z;terrain(c,jump?400:3);wald(c);beschriften(cam,now,jump);
      if(!beam)return;beam.visible=!(st.chute>0&&st.h<14);const n=st.stage||0;
      for(const o of rings){const d=o.userData.i-n;o.visible=d>=0&&d<6;o.material.color.set(d?'#ffffff':'#ff4a26');o.children[0].visible=!d;o.material.opacity=d?.55:1;o.scale.setScalar(d?1:1+.03*Math.sin(now*5))}
      const s0=Math.ceil((st.s||0)/40)*40+80;for(let i=0;i<WN;i++){const p=at(Math.min(LEN,s0+i*30));wegP.setXYZ(i,p.x,p.y-(st.stage>=A.GATES.length?0:0),p.z)}wegP.needsUpdate=true;wegM.visible=!st.chute&&!A.ZEIGE.strecke;
      band.visible=!st.chute&&A.ZEIGE.strecke&&st.stage<A.GATES.length;if(band.visible){const b0=st.s||0;for(let i=0;i<BN;i++){const p=at(Math.min(LEN,b0+i*BS)),cx=Math.cos(p.a)*7,cz=Math.sin(p.a)*7;bandP.setXYZ(i*2,p.x-cx,p.y-9,p.z-cz);bandP.setXYZ(i*2+1,p.x+cx,p.y-9,p.z+cz)}bandP.needsUpdate=true;band.material.uniforms.s0.value=b0}},
    dispose(){for(const n of live)n.mesh.geometry.dispose();for(const t of texs)t.dispose();group.traverse(m=>{if(m.geometry&&m.geometry!==quad)m.geometry.dispose();if(m.material&&m.material!==treeMat)m.material.dispose()})}};
}
