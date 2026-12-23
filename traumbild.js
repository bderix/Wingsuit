// Grafik der Mission "Sternentor". Netze mit eingebackenem Licht aus traum_welt.json, alles andere entsteht im Browser.
import {M,N,F,Z,LEN,at,off,near,dist,rng,GATES,PILZE,HUES,SUN,LAVA,LAKE,SHAFT,CRATER} from './traum.js';
import {clamp,lerp,smooth} from './world.js';
export const SIZE=18960; // kB
export async function createTraum(view,progress){
  const {THREE,renderer,scene,treeMat,TREES,quad,rockU}=view,group=new THREE.Group(),R=rng(5),V3=THREE.Vector3,junk=[];
  const r=await fetch('traum_welt.json');if(!r.ok)throw new Error('traum_welt.json');
  let J;{const rd=r.body.getReader(),parts=[];let got=0;for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;progress(Math.min(.99,got/SIZE/1000))}J=JSON.parse(await new Blob(parts).text());progress(1)}
  await new Promise(r=>setTimeout(r,30));
  const bin=(s,T)=>new T(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);

  /* ---------- Gemeinsames: Rauschbild, zwei Himmel, Dunst ---------- */
  const fs=new THREE.OrthographicCamera(-1,1,1,-1,0,1),paint=(w,h,frag,rep)=>{const t=new THREE.WebGLRenderTarget(w,h,{depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,wrapS:THREE.RepeatWrapping,wrapT:rep?THREE.RepeatWrapping:THREE.ClampToEdgeWrapping}),m=new THREE.ShaderMaterial({vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:frag,depthTest:false}),q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),m),s=new THREE.Scene();s.add(q);const o=renderer.getRenderTarget();renderer.setRenderTarget(t);renderer.render(s,fs);renderer.setRenderTarget(o);m.dispose();q.geometry.dispose();junk.push(t);return t.texture};
  const HASH=`float h1(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}`;
  const tN=paint(512,512,`varying vec2 u;${HASH}float n(vec2 p,float k){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=h1(vec3(mod(i,k),k)),b=h1(vec3(mod(i+vec2(1.,0.),k),k)),c=h1(vec3(mod(i+vec2(0.,1.),k),k)),d=h1(vec3(mod(i+1.,k),k));return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
    float fb(vec2 p,float k){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*n(p*k,k);k*=2.;a*=.5;}return s;}void main(){gl_FragColor=vec4(fb(u,4.),fb(u+.37,8.),n(u*32.,32.),1.);}`,true);
  const v3=a=>`vec3(${a.map(v=>v.toFixed(4)).join(',')})`,SA=new V3(...SUN.A).normalize(),SE=new V3(...SUN.E).normalize();
  const SKY=`varying vec2 u;${HASH}float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
    float fb(vec3 p){float s=0.,a=.5;for(int i=0;i<7;i++){s+=a*n3(p);p=p*2.03+7.1;a*=.5;}return s;}
    float moon(vec3 d,vec3 c,float r,out vec2 q){vec3 x=normalize(cross(c,vec3(0.,1.,0.))),y=cross(x,c);q=vec2(dot(d,x),dot(d,y))/r;return dot(d,c)>0.?length(q):9.;}
    void main(){float a=(u.x-.5)*6.2831853,e=(u.y-.5)*3.14159265;vec3 d=vec3(cos(e)*cos(a),sin(e),cos(e)*sin(a)),c;float h=max(d.y,0.);`,END=`c+=(h1(vec3(gl_FragCoord.xy,1.))-.5)*.006;gl_FragColor=vec4(sqrt(clamp(c/2.,0.,1.)),1.);}`;
  const tA=paint(2048,1024,SKY+`float s=max(dot(d,${v3(SA.toArray())}),0.);
      c=mix(vec3(1.02,.46,.34),vec3(.62,.42,.72),smoothstep(0.,.20,h));c=mix(c,vec3(.13,.30,.74),smoothstep(.12,.42,h));c=mix(c,vec3(.03,.11,.42),smoothstep(.4,.95,h));c+=vec3(1.1,.55,.22)*pow(s,5.)*(1.-h)*.7;
      vec2 q;float m=moon(d,normalize(vec3(.52,.40,-.78)),.17,q);if(m<1.){float l=clamp(dot(vec3(q,sqrt(1.-m*m)),normalize(vec3(-.75,.35,.45))),0.,1.);float cr=fb(vec3(q*3.,4.));c=mix(c,vec3(1.05,.86,.84)*(.75+.5*cr),l*.8*smoothstep(1.,.985,m));}
      m=moon(d,normalize(vec3(.80,.33,-.50)),.045,q);if(m<1.){float l=clamp(dot(vec3(q,sqrt(1.-m*m)),normalize(vec3(-.75,.35,.45))),0.,1.);c=mix(c,vec3(.80,.95,1.05),l*.8*smoothstep(1.,.95,m));}
      vec3 w=d/(h+.22);float k=fb(vec3(w.xz*vec2(1.1,2.4),1.)+fb(vec3(w.xz*2.,5.))*.9);k=smoothstep(.52,.86,k)*smoothstep(.02,.2,h);float li=fb(vec3((w.xz+${v3(SA.toArray())}.xz*.12)*vec2(1.1,2.4),1.));c=mix(c,mix(vec3(1.35,1.02,.88),vec3(.86,.62,.78),smoothstep(.4,.7,li)),k*.75);
      `+END),
   tE=paint(2048,1024,SKY+`float s=max(dot(d,${v3(SE.toArray())}),0.);
      c=mix(vec3(.30,.10,.26),vec3(.075,.045,.22),smoothstep(0.,.25,h));c=mix(c,vec3(.012,.015,.06),smoothstep(.15,.9,h));c+=vec3(1.3,.52,.20)*pow(s,7.)*exp(-h*3.);
      vec3 b=normalize(vec3(.35,.72,.6));float bd=exp(-pow(dot(d,b)+.06,2.)*14.),nb=fb(d*3.2+fb(d*5.)*1.3),nd=fb(d*7.+3.);c+=bd*(mix(vec3(.20,.10,.62),vec3(.80,.20,.45),smoothstep(.35,.7,nb))*pow(nb,2.)*1.3+vec3(.15,.45,.8)*pow(nd,3.)*1.3)*smoothstep(-.02,.2,h);c*=1.-.5*bd*smoothstep(.52,.72,fb(d*4.4+9.));
      for(float i=0.;i<3.;i++){vec3 p=d*(90.+i*70.),g=floor(p);float r=h1(g+i*17.);vec3 o=vec3(h1(g+1.),h1(g+2.),h1(g+3.))*.6+.2;float l=length(p-g-o);if(r>.90-bd*.12)c+=mix(vec3(.7,.8,1.2),vec3(1.2,.9,.7),h1(g+5.))*smoothstep(.16,0.,l)*(1.2+3.*pow(h1(g+7.),6.))*smoothstep(.02,.2,h);}
      float au=0.;for(float i=0.;i<3.;i++){float x=a*1.6+i*1.9+fb(vec3(a*3.,i*4.,2.))*1.6,y=.20+.13*sin(x*1.3+i)+.07*sin(x*3.1);float t=(e-y);au+=smoothstep(-.012,.02,t)*exp(-max(t,0.)*(6.5+i*2.))*(.45+.55*n3(vec3(a*42.,i*9.,1.)))*smoothstep(.2,.65,n3(vec3(a*1.7,i*5.,8.)));}c+=au*mix(vec3(.10,1.05,.55),vec3(.62,.20,1.),smoothstep(.2,.62,e))*.62;
      vec2 q;vec3 pc=normalize(vec3(-.36,.36,-.86));float m=moon(d,pc,.235,q);q=mat2(.92,.39,-.39,.92)*q;vec2 rq=vec2(q.x,q.y*4.6);float rr=length(rq),ring=smoothstep(1.32,1.38,rr)*smoothstep(2.35,2.25,rr)*(.35+.65*n3(vec3(rr*26.,1.,1.)))*(1.-.85*smoothstep(.03,.0,abs(rr-1.86)));
      vec3 L=normalize(vec3(.78,.05,.5));if(m<1.){vec3 n=vec3(q,sqrt(1.-dot(q,q)));float l=clamp(dot(n,L),0.,1.);float bn=fb(vec3(q.y*7.+fb(vec3(q*2.5,3.))*1.5,q.x*.5,2.));vec3 pcx=mix(vec3(.95,.52,.36),vec3(.98,.84,.66),smoothstep(.35,.62,bn));pcx=mix(pcx,vec3(.40,.22,.42),smoothstep(.62,.75,bn)*.7);c=mix(c,pcx*(l*1.3+.03)+vec3(.35,.25,.8)*pow(1.-n.z,3.)*(.25+l),smoothstep(1.,.988,m));}
      if(ring>0.&&dot(d,pc)>0.&&(m>1.||q.y<0.)){float sh=smoothstep(.2,.32,abs(q.y-q.x*.02))+step(-.2,q.x);c=mix(c,vec3(1.05,.82,.72)*clamp(sh,.12,1.),ring*.8);}
      else if(m>1.)c+=vec3(.42,.25,.55)*exp(-(m-1.)*3.5)*.35;
      `+END);
  const U={...rockU,tN:{value:tN},tA:{value:tA},tE:{value:tE},sky:{value:0},fogC:{value:new V3()},fogK:{value:new THREE.Vector2()},sunV:{value:SA.clone()},sunC:{value:new V3()},time:view.time,lum:{value:1}};
  // sky: 0 = Morgen, 1 = Sternenhimmel. fogK: x = Dichte, y = Anteil Himmelsfarbe im Dunst
  const COM=`uniform sampler2D tN,tA,tE;uniform float sky,time,lum;uniform vec3 fogC,sunV,sunC;uniform vec2 fogK;
    vec3 himmel(vec3 d,float l){vec2 q=vec2(atan(d.z,d.x)/6.2831853+.5,asin(clamp(d.y,-1.,1.))/3.14159265+.5);vec3 a=sky<.5?textureLod(tA,q,l).rgb:textureLod(tE,q,l).rgb;return a*a*2.;}
    vec3 dunst(vec3 c,vec3 p){vec3 v=p-cameraPosition;float d=length(v);v/=d;float f=1.-exp(-d*fogK.x-d*d*fogK.x*fogK.x*.6);vec3 g=fogC;if(fogK.y>.0)g=mix(g,himmel(normalize(vec3(v.x,max(v.y,.03),v.z)),4.),fogK.y);return mix(c,g,f);}
    float klar(vec3 p){float d=distance(p,cameraPosition);return exp(-d*fogK.x-d*d*fogK.x*fogK.x*.6);}`,
   FIN=`\n#include <tonemapping_fragment>\n#include <colorspace_fragment>`,WP='vP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);';
  const mat=o=>new THREE.ShaderMaterial({uniforms:U,...o}),ADD={transparent:true,depthWrite:false,blending:THREE.AdditiveBlending};
  const parts={A:new THREE.Group(),E:new THREE.Group(),C:new THREE.Group(),D:new THREE.Group(),L:new THREE.Group()};for(const k in parts)group.add(parts[k]);

  const dome=new THREE.Mesh(new THREE.SphereGeometry(10000,40,20),mat({side:THREE.BackSide,depthWrite:false,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 d;${COM}void main(){vec3 n=normalize(d),c=himmel(n,0.);c=mix(himmel(normalize(vec3(n.x,.03,n.z)),4.),c,smoothstep(-.005,.05,n.y));float s=max(dot(n,sunV),0.);c+=sky<.5?vec3(1.,.72,.45)*(pow(s,90.)*.8+pow(s,1400.)*9.):vec3(1.,.6,.4)*(pow(s,160.)*.35+pow(s,2600.)*5.);c=mix(fogC,c,fogK.y);gl_FragColor=vec4(c,1.);${FIN}}`}));dome.renderOrder=-5;dome.frustumCulled=false;group.add(dome);

  /* ---------- Fels, Inseln, Höhlen ---------- */
  const fels=mat({vertexShader:'attribute vec4 tin,lit;varying vec4 vT,vL;varying vec3 vP,vN;void main(){vT=tin;vL=lit;vN=normal;'+WP+'}',
    fragmentShader:`uniform sampler2D rock,rockN,grass;varying vec4 vT,vL;varying vec3 vP,vN;${COM}
    void main(){vec3 N=normalize(vN),w=pow(abs(N),vec3(4.));w/=w.x+w.y+w.z;float dist=distance(vP,cameraPosition);vec2 a=vP.zy/13.,b=vP.xz/13.,c=vP.xy/13.;
      vec3 r1=texture2D(rock,a).rgb*w.x+texture2D(rock,b).rgb*w.y+texture2D(rock,c).rgb*w.z;vec2 m=w.x>w.z?a:c;if(w.y>.6)m=b;vec3 r2=texture2D(rock,m*.21+.37).rgb;
      vec3 na=texture2D(rockN,a).xyz*2.-1.,nb=texture2D(rockN,b).xyz*2.-1.,nc=texture2D(rockN,c).xyz*2.-1.,nd=texture2D(rockN,m*.21+.37).xyz*2.-1.;
      float g=vT.a*smoothstep(.25,.6,vT.a+(texture2D(tN,vP.xz*.03).r-.5)*.8);vec3 n=normalize(N+(vec3(0.,na.y,na.x)*w.x+vec3(nb.x,0.,nb.y)*w.y+vec3(nc.xy,0.)*w.z+vec3(nd.x,nd.y,-nd.x)*.45)*.95*(1.-g*.8)*smoothstep(900.,200.,dist));
      vec3 al=mix(r1,r2,.45);al=mix(vec3(dot(al,vec3(.4,.5,.2))),al,.4)*vT.rgb*1.594*3.1;al*=.75+.5*texture2D(tN,vec2(vP.x+vP.z,vP.y*2.6)*.006).r;
      vec3 gr=mix(texture2D(grass,vP.xz*.16).rgb,texture2D(grass,vP.xz*.021).rgb,.5);float gl=dot(gr,vec3(.33));gr=sky<.5?mix(vec3(.55,.95,.20),vec3(1.25,.55,.62),smoothstep(.45,.62,texture2D(tN,vP.xz*.004).r))*gl*2.6:vec3(.30,.55,.95)*gl*2.3;if(fogK.y<.3)gr=vec3(.08,.75,.62)*gl*2.2;al=mix(al,gr,g);
      vec3 li=vL.rgb*vL.rgb*4.;float dt=clamp(.55+dot(n,N)*.5+(n.y-N.y)*.35,.25,1.6);
      vec3 col=al*(li*dt*lum+sunC*max(dot(n,sunV),0.)*vL.a);
      ${''/* leuchtende Adern dort, wo es dunkel ist */}
      gl_FragColor=vec4(dunst(col,vP),1.);${FIN}}`});
  const blocks=[];{const P=bin(J.pos,Int16Array),Q=bin(J.nor,Int8Array),T=bin(J.tin,Uint8Array),L=bin(J.lit,Uint8Array),I=bin(J.idx,Uint16Array);let v=0,i=0;
    for(const [x,y,z,rad,s0,s1,nv,ni] of J.bloecke){const g=new THREE.BufferGeometry(),A=(n,a,k,o,norm)=>g.setAttribute(n,new THREE.BufferAttribute(a.slice(v*o,(v+nv)*o),o,norm));A('position',P,0,3,false);A('normal',Q,0,3,true);A('tin',T,0,4,true);A('lit',L,0,4,true);g.setIndex(new THREE.BufferAttribute(I.slice(i,i+ni),1));v+=nv;i+=ni;g.boundingSphere=new THREE.Sphere(new V3(),rad*100);
      const m=new THREE.Mesh(g,fels);m.position.set(x,y,z);m.scale.setScalar(.01);m.userData={s0:s0-30,s1:s1+30};group.add(m);blocks.push(m)}}
  J.pos=J.nor=J.tin=J.lit=J.idx=null;
  const inst=(g0,data,names)=>{const g=new THREE.InstancedBufferGeometry();g.index=g0.index;for(const k in g0.attributes)g.setAttribute(k,g0.attributes[k]);let o=0;const n=data.length;for(const [k,c] of names){const a=new Float32Array(n*c);data.forEach((d,i)=>{for(let j=0;j<c;j++)a[i*c+j]=d[o+j]});g.setAttribute(k,new THREE.InstancedBufferAttribute(a,c));o+=c}g.instanceCount=n;return g};
  const mesh=(g,m,p,rng0)=>{const o=new THREE.Mesh(g,m);o.frustumCulled=false;if(rng0){o.userData={s0:rng0[0],s1:rng0[1]};blocks.push(o)}(p||group).add(o);return o};

  /* ---------- Leuchthöfe: ersetzen teures Nachleuchten ---------- */
  const haloMat=mat({...ADD,vertexShader:`attribute vec4 hP;attribute vec3 hC;varying vec2 q;varying vec3 vC;${COM}void main(){q=position.xy*2.-vec2(0.,1.);vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);vec3 p=hP.xyz;float d=distance(p,cameraPosition);vC=hC*klar(p)*smoothstep(hP.w*.3,hP.w*1.4,d);p+=normalize(cameraPosition-p)*min(hP.w*.35,d*.5);p+=(r*q.x+u*q.y)*hP.w;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:`varying vec2 q;varying vec3 vC;void main(){float d=max(0.,1.-length(q));gl_FragColor=vec4(vC*(d*d*.30+pow(d,6.)*.35),1.);}`});
  const halo=(list,p,rg)=>mesh(inst(quad,list,[['hP',4],['hC',3]]),haloMat,p,rg);

  /* ---------- Kristalle ---------- */
  {const P=[],I=[],Nn=[],ring=(k,a)=>[Math.cos(a)*k,0,Math.sin(a)*k];for(let i=0;i<6;i++){const a=i*Math.PI/3,b=(i+1)*Math.PI/3,p=[ring(.82,a),ring(.82,b),ring(1,b),ring(1,a)];p[2][1]=p[3][1]=.70;const c=(a+b)/2,o=P.length/3;for(const v of p){P.push(...v);Nn.push(Math.cos(c),0,Math.sin(c))}I.push(o,o+2,o+1,o,o+3,o+2);const t=[ring(1,a),ring(1,b),[.18,1,.1]];t[0][1]=t[1][1]=.70;for(const v of t){P.push(...v);Nn.push(Math.cos(c)*.75,.66,Math.sin(c)*.75)}I.push(o+4,o+6,o+5)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(Nn,3));g.setIndex(I);
    const m=mat({side:THREE.DoubleSide,vertexShader:`attribute vec3 kP,kD,kC;attribute vec2 kS;varying vec3 vP,vN,vC;varying vec3 vO;void main(){vec3 y=normalize(kD),x=normalize(cross(y,abs(y.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.))),z=cross(x,y);vO=position;vC=kC;vN=x*normal.x+y*normal.y+z*normal.z;vP=kP+x*position.x*kS.y+y*position.y*kS.x+z*position.z*kS.y;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
      fragmentShader:`uniform sampler2D rockN;varying vec3 vP,vN,vC,vO;${COM}void main(){vec3 V=normalize(cameraPosition-vP),N=normalize(vN);if(dot(N,V)<0.)N=-N;N=normalize(N+(texture2D(rockN,vO.xy*vec2(.3,.8)+vP.xz*.02).xyz-.5)*.35);float f=pow(1.-max(dot(N,V),0.),3.);
        vec3 rf=refract(-V,N,.62);float in1=texture2D(tN,rf.xy*.35+vP.xy*.013+rf.z*.2).r,in2=texture2D(tN,rf.zy*.8-vP.zy*.03).g;vec3 c=vC*(.16+1.7*pow(in1,3.)+1.6*smoothstep(.55,.8,in2)*(.4+vO.y))+vC*f*1.5+mix(vC,vec3(1.),.55)*pow(max(vO.y,0.),5.)*.55;
        c+=mix(vC,vec3(1.),.7)*pow(max(dot(reflect(-V,N),normalize(vec3(.3,.8,.2))),0.),24.)*1.4;c+=vC*(1.-smoothstep(0.,.35,vO.y))*.35;gl_FragColor=vec4(dunst(c*1.15,vP),1.);${FIN}}`});
    const K=J.K,step=360;for(let s=Z.K;s<Z.E;s+=step){const k=K.filter(q=>q[11]>=s&&q[11]<s+step);if(!k.length)continue;const rg=[s-480,s+step+90];mesh(inst(g,k.map(q=>[q[0],q[1],q[2],q[3],q[4],q[5],q[6],q[7],q[8],q[9],q[10]]),[['kP',3],['kD',3],['kS',2],['kC',3]]),m,null,rg);
      halo(k.filter(q=>q[6]>7).map(q=>[q[0]+q[3]*q[6]*.6,q[1]+q[4]*q[6]*.6,q[2]+q[5]*q[6]*.6,q[6]*1.35+4,q[8]*.42,q[9]*.42,q[10]*.42]),null,rg)}}

  /* ---------- Ströme: Lavafälle und Wasserfälle ---------- */
  const fall=(list,lava,p,rg)=>{const n=26,m=6,P=[],Q=[],I=[],C=[];for(const [x,y,z,dx,dz,w,y1,out] of list){const o=P.length/3,l=Math.hypot(dx,dz)||1,ex=dx/l,ez=dz/l;for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){const t=i/n,h=t*t,u=j/m-.5,ww=w*(1+.5*t),b=Math.sqrt(h)*out;P.push(x+ex*b-ez*u*ww+ex*Math.cos(u*3)*1.2,lerp(y,y1,h),z+ez*b+ex*u*ww+ez*Math.cos(u*3)*1.2);Q.push(j/m,(y-lerp(y,y1,h))/40,t);C.push(x*.13)}for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=o+i*(m+1)+j;I.push(a,a+1,a+m+1,a+1,a+m+2,a+m+1)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('q',new THREE.Float32BufferAttribute(Q,3));g.setAttribute('k',new THREE.Float32BufferAttribute(C,1));g.setIndex(I);
    return mesh(g,mat({side:THREE.DoubleSide,transparent:true,depthWrite:false,vertexShader:'attribute vec3 q;attribute float k;varying vec3 vQ;varying float vK;varying vec3 vP;void main(){vQ=q;vK=k;'+WP+'}',
      fragmentShader:`varying vec3 vQ,vP;varying float vK;${COM}void main(){float e=smoothstep(0.,.22,vQ.x)*smoothstep(1.,.78,vQ.x);float v=vQ.y-time*${lava?'.16':'.62'};float a=texture2D(tN,vec2(vQ.x*.35+vK,v*.45)).r,b=texture2D(tN,vec2(vQ.x*.9+vK*1.7,v*1.1)).g;
        ${lava?`float h=smoothstep(.34,.72,a*.6+b*.5);vec3 c=mix(vec3(.55,.035,.0),mix(vec3(2.6,.55,.05),vec3(4.,2.2,.6),smoothstep(.55,1.,h)),h);float al=smoothstep(.1,.45,e+a*.35);`:`float h=smoothstep(.3,.75,a*.5+b*.6);vec3 c=mix(vec3(.62,.74,.95),vec3(1.5,1.35,1.3),h);float al=smoothstep(.05,.9,e+h*.4-.15)*(.25+.75*h)*smoothstep(1.,.45,vQ.z);`}
        gl_FragColor=vec4(dunst(c,vP),al);${FIN}}`}),p,rg)};
  {const L=J.fall.map(([x,y,z,dx,dz,w,s])=>[x,y,z,-dx,-dz,w,LAVA-1,9]);fall(L,true,parts.C);halo(J.fall.flatMap(([x,y,z,dx,dz,w])=>[[x-dx*12,LAVA+7,z-dz*12,34,1.1,.36,.06],[x-dx*6,(y+LAVA)/2,z-dz*6,30,.5,.13,.02]]),parts.C)}

  /* ---------- Lavastrom und Leuchtsee ---------- */
  const sheet=(s0,s1,y,w,f,p)=>{const P=[],I=[];let k=0;for(let s=s0;s<=s1;s+=24,k++){const q=at(s);for(const e of [-1,1])P.push(q.x+Math.cos(q.a)*w*e,y,q.z+Math.sin(q.a)*w*e);if(k)I.push(k*2-2,k*2-1,k*2,k*2-1,k*2+1,k*2)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);return mesh(g,mat({side:THREE.DoubleSide,vertexShader:'varying vec3 vP;void main(){'+WP+'}',fragmentShader:f}),p)};
  sheet(Z.C-30,Z.D+30,LAVA,120,`varying vec3 vP;${COM}void main(){vec2 p=vP.xz*.008;float w=texture2D(tN,p*.7+time*.004).r;vec2 q=p+vec2(w*.35,time*.012+w*.2);float a=texture2D(tN,q).r,b=texture2D(tN,q*2.7+a*.3).g;float cr=abs(a-.5)*5.+abs(b-.5)*1.6;float h=1.-smoothstep(.10,.75,cr);
      vec3 c=mix(vec3(.05,.012,.01)*(1.+b*3.),mix(vec3(1.7,.20,.02),vec3(4.2,2.0,.45),smoothstep(.45,1.,h)),smoothstep(.05,.6,h));c+=vec3(.5,.07,.01)*(.6+.4*sin(time*.7+a*20.));gl_FragColor=vec4(dunst(c,vP),1.);${FIN}}`,parts.C);
  const lake=`uniform sampler2D rockN;varying vec3 vP;${COM}void main(){vec3 V=normalize(cameraPosition-vP);float ds=distance(vP,cameraPosition);vec3 n1=texture2D(rockN,vP.xz*.018+time*.01).xyz*2.-1.,n2=texture2D(rockN,vP.xz*.041-time*.013).xyz*2.-1.;vec3 n=normalize(vec3((n1.x+n2.x)*.22,1.,(n1.y+n2.y)*.22));float f=.03+.97*pow(1.-max(dot(V,n),0.),5.);
      float a=texture2D(tN,vP.xz*.0045+n.xz*.05+time*.002).r,b=texture2D(tN,vP.xz*.03+n.xz*.1).g,pl=texture2D(tN,vP.xz*.16).b;vec3 c=mix(vec3(.004,.05,.09),vec3(.03,.62,.62),smoothstep(.45,.78,a)*(.35+b));c+=mix(vec3(.2,1.,.75),vec3(.35,.5,1.),a)*smoothstep(.86,.97,pl)*(.4+.6*sin(time*1.7+a*60.+b*30.))*smoothstep(420.,40.,ds)*.9;
      c+=f*mix(vec3(.03,.10,.16),vec3(.20,.10,.30),smoothstep(.3,.7,texture2D(tN,reflect(-V,n).xz*.4).r))*2.2;gl_FragColor=vec4(dunst(c,vP),1.);${FIN}}`;
  sheet(Z.D-40,Z.L+60,LAKE,260,lake,parts.D);{const g=new THREE.CircleGeometry(SHAFT.r+20,48);g.rotateX(-Math.PI/2);g.translate(SHAFT.x,LAKE+.1,SHAFT.z);mesh(g,mat({vertexShader:'varying vec3 vP;void main(){'+WP+'}',fragmentShader:lake}),parts.L)}

  /* ---------- Riesenpilze: gewölbter Hut mit leuchtenden Lamellen ---------- */
  {const P=[],Nn=[],C=[],Q=[],I=[],H=[],nu=40;for(const f of PILZE){const c=HUES[f.hue],prof=[];
      for(let i=0;i<=12;i++){const a=i/12*Math.PI/2*1.0;prof.push([Math.sin(a)*f.r,f.y+Math.cos(a)*f.r*.42,0,i/12])}
      prof.push([f.r*.985,f.y-f.r*.085,0,1.02],[f.r*.93,f.y-f.r*.11,1,1]);for(let i=1;i<=6;i++){const u=lerp(.92,f.q/f.r*1.05,i/6);prof.push([u*f.r,f.y-f.r*(.02+.09*u*u),1,u])}
      for(let i=0;i<=9;i++){const t=i/9;prof.push([f.q*(1+.55*t*t+(i===0?.25:0)),lerp(f.y-f.r*.03,f.y0,t),2,t])}
      const o=P.length/3,m=prof.length;for(let i=0;i<m;i++)for(let j=0;j<=nu;j++){const a=j/nu*6.28318,[r,y,k,u]=prof[i],w=k<2?1+.035*Math.sin(a*5+f.x)*(k?1:u)+.02*Math.sin(a*11+f.z)*u:1+.10*Math.sin(a*5+y*.05)+.06*Math.sin(a*3-y*.03),p0=prof[Math.max(0,i-1)],p1=prof[Math.min(m-1,i+1)];let nr=-(p1[1]-p0[1]),ny=p1[0]-p0[0];const l=Math.hypot(nr,ny)||1;
        const droop=k<2?-Math.pow(u,4)*f.r*.05*(1+Math.sin(a*4+f.z)):0;P.push(f.x+Math.cos(a)*r*w,y+droop,f.z+Math.sin(a)*r*w);Nn.push(Math.cos(a)*nr/l,ny/l,Math.sin(a)*nr/l);C.push(...c);Q.push(k,u,a,f.r)}
      for(let i=0;i<m-1;i++)for(let j=0;j<nu;j++){const a=o+i*(nu+1)+j,b=a+nu+1;I.push(a,a+1,b,a+1,b+1,b)}
      H.push([f.x,f.y-f.r*.12,f.z,f.r*1.5,c[0]*.13,c[1]*.13,c[2]*.13])}
    const g=new THREE.BufferGeometry();for(const [k,a,n] of [['position',P,3],['normal',Nn,3],['kC',C,3],['q',Q,4]])g.setAttribute(k,new THREE.Float32BufferAttribute(a,n));g.setIndex(I);
    mesh(g,mat({side:THREE.DoubleSide,vertexShader:'attribute vec3 kC;attribute vec4 q;varying vec3 vP,vN,vC;varying vec4 vQ;void main(){vC=kC;vQ=q;vN=normal;'+WP+'}',
      fragmentShader:`uniform sampler2D rock;varying vec3 vP,vN,vC;varying vec4 vQ;${COM}void main(){vec3 V=normalize(cameraPosition-vP),N=normalize(vN);if(vQ.x<.5&&dot(N,V)<0.)N=-N;float f=pow(1.-abs(dot(N,V)),2.5);vec3 c;float t=texture2D(tN,vec2(vQ.z*.6,vQ.y*2.)).r;
        if(vQ.x<.5){vec2 k=vec2(vQ.z/6.28318*floor(8.+vQ.y*26.),vQ.y*vQ.w*.24);vec2 id=floor(k),h=fract(k)-.5;float rn=fract(sin(dot(id,vec2(12.98,78.2)))*43758.5);float sp=smoothstep(.36*rn+.08,.36*rn-.02,length(h))*step(.35,rn);
          c=mix(vC*vec3(.045,.04,.06)+vec3(.012,.006,.03),vC*.16,vQ.y*vQ.y)*(.4+1.2*t);c+=mix(vC,vec3(1.),.25)*sp*(.42+.25*sin(time*1.3+rn*20.));c+=vC*f*.35;c+=vC*smoothstep(.93,1.02,vQ.y)*.9;}
        else if(vQ.x<1.5){float l=.5+.5*sin(vQ.z*96.);c=vC*(.35+1.15*l*l)*(.45+.9*(1.-vQ.y)+.25*sin(time*.9+vQ.y*5.+vP.x*.02));}
        else{float st=.5+.5*sin(vQ.z*22.+t*9.);c=mix(vec3(.10,.10,.13),vC*.55+.12,exp(-vQ.y*5.))*(.45+.75*st)*(.55+t);c+=vec3(.04,.5,.5)*exp(-(vP.y+${(-LAKE).toFixed(1)})/14.)*.5;c+=vC*f*.3;c+=vC*smoothstep(.72,.8,texture2D(tN,vec2(vQ.z*.8,vP.y*.018-time*.02)).g)*1.2;}
        gl_FragColor=vec4(dunst(c,vP),1.);${FIN}}`}),parts.D);halo(H,parts.D)}

  /* ---------- Schwebende Wesen: Leuchtquallen, Himmelswale ---------- */
  {const P=[],Q=[],I=[],nu=20,pr=[];for(let i=0;i<=9;i++){const a=i/9*1.75;pr.push([Math.sin(a),Math.cos(a)*.8,0])}const m=pr.length;pr.forEach(([r,y],i)=>{for(let j=0;j<=nu;j++){const a=j/nu*6.28318;P.push(Math.cos(a)*r,y,Math.sin(a)*r);Q.push(0,i/9,a)}});for(let i=0;i<m-1;i++)for(let j=0;j<nu;j++){const a=i*(nu+1)+j,b=a+nu+1;I.push(a,a+1,b,a+1,b+1,b)}
    for(let t=0;t<9;t++){const a=t*.698,o=P.length/3,rr=t%2?.75:.3;for(let i=0;i<=12;i++)for(const e of [-1,1]){P.push(Math.cos(a)*rr-Math.sin(a)*e*.05,-.1-i*.27,Math.sin(a)*rr+Math.cos(a)*e*.05);Q.push(1,i/12,a)}for(let i=0;i<12;i++)I.push(o+i*2,o+i*2+1,o+i*2+2,o+i*2+1,o+i*2+3,o+i*2+2)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('q',new THREE.Float32BufferAttribute(Q,3));g.setIndex(I);
    const list=[];for(let k=0,t=0;k<46&&t<900;t++){const s=lerp(Z.D+40,Z.L+500,R()),e=(R()<.5?-1:1)*(20+R()*75),p=off(s,e,-20+R()*75),rad=3+R()*R()*8;let ok=p[1]>LAKE+rad*4;for(let q=-160;q<=160;q+=16){const w=at(s+q);if(Math.hypot(w.x-p[0],w.y-p[1]+rad,w.z-p[2])<rad*2.4+13)ok=false}if(ok&&dist(...p,near(...p,30))>rad+6){list.push([...p,rad,...HUES[(R()*4)|0],R()*6.28]);k++}}
    mesh(inst(g,list,[['hP',4],['kC',3],['ph',1]]),mat({...ADD,side:THREE.DoubleSide,vertexShader:`attribute vec4 hP;attribute vec3 kC,q;attribute float ph;varying vec3 vC,vQ,vP;varying float vF;uniform float time;void main(){float b=sin(time*1.6+ph);vec3 p=position;if(q.x<.5){float k=smoothstep(.3,1.,q.y);p.xz*=1.+b*.13*k;p.y-=b*.10*k-.05*b;}else{p.x+=sin(time*1.3+q.y*4.+ph+q.z)*.28*q.y;p.z+=cos(time*1.1+q.y*3.5+ph+q.z)*.28*q.y;p.y*=1.+.08*b;}vP=hP.xyz+vec3(sin(time*.2+ph)*5.,sin(time*.31+ph*2.)*4.,cos(time*.17+ph)*5.)+p*hP.w;vC=kC;vQ=q;vec3 n=normalize(vec3(position.x,position.y*1.2,position.z));vF=1.-abs(dot(n,normalize(cameraPosition-vP)));gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
      fragmentShader:`varying vec3 vC,vQ,vP;varying float vF;${COM}void main(){float r=.5+.5*cos(vQ.z*8.);vec3 c=vQ.x<.5?vC*(.12+.95*vF*vF+.30*pow(r,6.)*vQ.y+.5*smoothstep(.93,1.,vQ.y)):vC*.55*(1.-vQ.y)*(.6+.4*sin(vQ.y*30.-time*5.));gl_FragColor=vec4(c*klar(vP),1.);${FIN}}`}),parts.D);
    halo(list.map(l=>[l[0],l[1],l[2],l[3]*3,l[4]*.28,l[5]*.28,l[6]*.28]),parts.D)}
  const whales=[];{const n=44,m=20,P=[],Q=[],I=[],rad=t=>Math.pow(Math.sin(Math.PI*Math.pow(t,.62)),.75)*.16*(1-.45*t)+.004;
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){const t=i/n,a=j/m*6.28318,r=rad(t),sy=Math.sin(a);P.push(Math.cos(a)*r*1.12,sy*r*(sy<0?.82:1)+.02*Math.sin(t*3),t-.5);Q.push(t,sy)}for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*(m+1)+j,b=a+m+1;I.push(a,a+1,b,a+1,b+1,b)}
    const fin=(x0,y0,z0,l,w,sw,dy,s)=>{const o=P.length/3,k=14;for(let i=0;i<=k;i++){const u=i/k,c=w*Math.pow(Math.max(0,1-u*u),.6)*(1-.3*u)+.004;for(const e of [0,1]){P.push(s*(x0+u*l),y0+dy*u,z0+sw*u*u+(e-.35)*c);Q.push(2+u,e)}}for(let i=0;i<k;i++){const a=o+i*2;I.push(a,a+1,a+2,a+1,a+3,a+2)}};for(const s of [-1,1]){fin(.10,-.05,-.17,.40,.13,.20,-.04,s);fin(0,.02,.46,.19,.12,.11,.0,s);fin(.055,-.03,.16,.10,.06,.06,-.02,s)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('q',new THREE.Float32BufferAttribute(Q,2));g.setIndex(I);g.computeVertexNormals();
    const wm=mat({side:THREE.DoubleSide,vertexShader:`attribute vec2 q;varying vec2 vQ;varying vec3 vN,vP;uniform float time;void main(){vec3 p=position;vQ=q;float w=time*.75+modelMatrix[3].x*.01;p.y+=sin(w-p.z*4.)*.03*(.4+smoothstep(-.1,.5,p.z)*1.6);if(q.x>2.)p.y+=sin(w*1.0-.6)*.13*pow(q.x-2.,1.3)*(p.z<.3?1.:.45);vN=normalize(mat3(modelMatrix)*normal);vP=(modelMatrix*vec4(p,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
      fragmentShader:`varying vec2 vQ;varying vec3 vN,vP;${COM}void main(){vec3 V=normalize(cameraPosition-vP),N=normalize(vN);if(vQ.x>2.&&dot(N,V)<0.)N=-N;float be=vQ.x>2.?.3:smoothstep(.0,-.45,vQ.y+.25*sin(vQ.x*7.));vec3 al=mix(sky<.5?vec3(.10,.17,.33):vec3(.07,.06,.20),vec3(.78,.74,.80),be);al*=.8+.4*texture2D(tN,vec2(vQ.x*3.,vQ.y*.6)).r;if(vQ.x<2.&&be>.4)al*=.72+.28*smoothstep(-.3,.3,sin(vQ.y*40.));
        vec3 c=al*(sunC*max(dot(N,sunV),0.)+himmel(vec3(0.,1.,0.),6.)*(.6+.5*N.y)+himmel(normalize(vec3(sunV.x,.05,sunV.z)),5.)*.35);c+=himmel(normalize(vec3(sunV.x,.1,sunV.z)),4.)*pow(1.-abs(dot(N,V)),3.)*.7;
        float sp=texture2D(tN,vec2(vQ.x*2.2,vQ.y*.8)).b;if(sky>.5)c+=vec3(.25,.75,1.)*smoothstep(.80,.92,sp)*(1.-be)*(1.1+.5*sin(time*1.5+vQ.x*18.));gl_FragColor=vec4(dunst(c,vP),1.);${FIN}}`});
    const put=(s,r,u,len,p,sp)=>{const w=new THREE.Mesh(g,wm);w.frustumCulled=false;w.scale.setScalar(len);w.userData={p:off(s,r,u),a:at(s).a,sp,ph:R()*9};p.add(w);whales.push(w)};
    put(330,225,40,120,parts.A,7);put(520,265,-30,60,parts.A,8);put(980,-190,20,95,parts.A,6);put(Z.E+330,-255,50,150,parts.E,7);put(Z.E+520,-350,10,75,parts.E,8);put(Z.E+960,185,60,120,parts.E,6)}

  /* ---------- Wolkenmeer und einzelne Wolken ---------- */
  const CL=[];for(let i=0;i<5;i++){const g=new THREE.CircleGeometry(9000,72,0,6.28318);g.rotateX(-Math.PI/2);const m=mat({uniforms:{...U,k:{value:i/4}},transparent:i>0,depthWrite:i===0,side:THREE.DoubleSide,vertexShader:'varying vec3 vP;void main(){'+WP+'}',
      fragmentShader:`uniform float k;varying vec3 vP;${COM}float dn(vec2 p){return texture2D(tN,p*.00042+time*.0003).r*.72+texture2D(tN,p*.0021-time*.0005).g*.36;}
      void main(){if(distance(vP.xz,vec2(${CRATER.x.toFixed(1)},${CRATER.z.toFixed(1)}))<${(CRATER.r+25).toFixed(1)}||distance(vP.xz,vec2(${SHAFT.x.toFixed(1)},${SHAFT.z.toFixed(1)}))<${(SHAFT.r+25).toFixed(1)})discard;float d=dn(vP.xz),e=dn(vP.xz+sunV.xz*90.),fa=smoothstep(3500.,900.,distance(vP,cameraPosition));float a=k<.01?1.:smoothstep(.36+k*.30,.52+k*.30,d)*.62;a*=mix(k<.01?1.:.15,1.,fa);if(a<.01)discard;
        float l=clamp(.5+(d-e)*3.2+k*.35-.12+(d-.5)*1.1,0.,1.35);vec3 c=sky<.5?mix(vec3(.50,.40,.62),vec3(1.62,1.18,.98),l):mix(vec3(.045,.03,.13),vec3(.46,.20,.34),l*l);gl_FragColor=vec4(dunst(c,vP),a);${FIN}}`});const o=new THREE.Mesh(g,m);o.position.y=-14+i*13;o.renderOrder=1+i;o.frustumCulled=false;group.add(o);CL.push(o)}
  {const mk=(a,b,n,p)=>{const l=[];for(let i=0;i<n;i++){const s=lerp(a,b,R()),q=off(s,(R()<.5?-1:1)*(110+R()*420),-130+R()*170);if(q[1]<60)q[1]=60+R()*40;l.push([...q,55+R()*95,R(),R(),R()])}
      const m=mesh(inst(quad,l,[['hP',4],['hC',3]]),mat({transparent:true,depthWrite:false,vertexShader:`attribute vec4 hP;attribute vec3 hC;varying vec2 q;varying vec3 vC,vP;varying float vA;void main(){q=position.xy*2.-vec2(0.,1.);vC=hC;vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);r=normalize(vec3(r.x,0.,r.z));vP=hP.xyz+(r*q.x*1.7+vec3(0.,1.,0.)*q.y*.62)*hP.w;vA=smoothstep(hP.w*.8,hP.w*2.2,distance(hP.xyz,cameraPosition));gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
        fragmentShader:`varying vec2 q;varying vec3 vC,vP;varying float vA;${COM}void main(){vec2 p=q*vec2(.22,.12)+vC.xy*7.+time*.0012;float d=texture2D(tN,p).r*.75+texture2D(tN,p*2.6).g*.4,e=texture2D(tN,p+vec2(.012,.03)).r*.75+texture2D(tN,p*2.6+.03).g*.4;float b=1.-length(q*vec2(1.,q.y<0.?1.45:1.));float a=smoothstep(.30,.75,d*1.0+b*.75-.32)*smoothstep(0.,.25,b)*vA;if(a<.01)discard;float l=clamp(.55+(d-e)*3.+q.y*.45,0.,1.3);vec3 c=sky<.5?mix(vec3(.55,.45,.68),vec3(1.65,1.25,1.05),l):mix(vec3(.07,.045,.17),vec3(.50,.24,.36),l);gl_FragColor=vec4(dunst(c,vP),a*.82);${FIN}}`}),p);m.renderOrder=7};
    mk(0,Z.K+200,44,parts.A);mk(Z.E,LEN+300,40,parts.E)}

  /* ---------- Bäume und Wasserfälle auf den Inseln ---------- */
  const tm=mat({side:THREE.DoubleSide,uniforms:{...U,...treeMat.uniforms},vertexShader:treeMat.vertexShader,
    fragmentShader:`uniform sampler2D c,a;varying vec2 u0,u1;varying float vm,vt,vh,vs;varying vec3 vP;${COM}void main(){vec2 px=fwidth(u0*vec2(4096.,2560.));float lod=max(0.,log2(max(px.y,.001)));float al=mix(texture2D(a,u0).g,texture2D(a,u1).g,vm)*(1.+lod*.22);al=clamp((al-.5)/max(fwidth(al),.0001)+.5,0.,1.);if(al<.02)discard;vec3 k=mix(texture2D(c,u0).rgb,texture2D(c,u1).rgb,vm);float g=dot(k,vec3(.3,.6,.1))*3.4;float lf=smoothstep(0.,.03,k.g-k.r*.9);
      vec3 t=sky<.5?(vt<.45?vec3(1.35,.52,.66):vt<.7?vec3(1.4,.80,.34):vec3(.62,.85,.30)):(vt<.5?vec3(.34,.62,1.2):vec3(.85,.36,1.1));vec3 col=mix(k*1.6,t*g,lf)*mix(.55,1.1,smoothstep(0.,.5,vh));col*=sky<.5?vec3(1.15,1.,.92):vec3(.75,.62,.95);if(sky>.5)col+=t*g*g*.5*lf;gl_FragColor=vec4(dunst(col,vP),al);${FIN}}`});tm.alphaToCoverage=true;
  const treeG=[];{const mk=(isA,p)=>{const l=[],w=[];for(const f of F){if(f.t!=='isle'||(f.s0??=(()=>{let b=1e9,k=0;for(let s=0;s<LEN;s+=40){const q=at(s),d=Math.hypot(q.x-f.x,q.z-f.z);if(d<b){b=d;k=s}}return k})())<Z.B!==isA)continue;
        const n=Math.min(150,f.r*f.r*(f.start?.010:f.goal?.006:.028));for(let i=0;i<n;i++){const a=R()*6.283,e=Math.sqrt(R())*f.r*.88,x=f.x+Math.cos(a)*e,z=f.z+Math.sin(a)*e;if(f.start&&e<f.r*.62||f.goal&&e<f.r*.55)continue;let y=f.top+f.r*.8+6,d=9;for(let k=0;k<26&&d>.35;k++){d=dist(x,y,z,[f],true,false);y-=Math.max(.3,d*.9)}if(d>.6||y<f.top-14||dist(x+3,y+1,z,[f],true,false)<-1.2||dist(x-3,y+1,z,[f],true,false)<-1.2)continue;const row=R()<.22?4:[3,0,2][(R()*3)|0];l.push([x,y-.4,z,TREES[row][0]*(row===4?.6+R()*.5:.55+R()*.75),row,R(),1])}
        if(f.r>38&&!f.goal&&!f.start&&R()<.8)for(let k=0;k<(f.r>70?2:1);k++){const a=R()*6.283;let e=f.r*1.2;while(e>5&&dist(f.x+Math.cos(a)*e,f.top-2,f.z+Math.sin(a)*e,[f],true,false)>0)e-=1;w.push([f.x+Math.cos(a)*(e-1),f.top-.5,f.z+Math.sin(a)*(e-1),Math.cos(a),Math.sin(a),4+f.r*.07,Math.max(5,f.top-f.r*3.4),f.r*.22+5])}}
      l.sort(()=>R()-.5);const m=mesh(inst(quad,l,[['aP',4],['aD',3]]),tm,p);treeG.push([m.geometry,l.length]);if(w.length)fall(w,false,p).renderOrder=8};mk(true,parts.A);mk(false,parts.E);
    // Kraterrand: Wasserfälle stürzen mit in die Tiefe
    const c=[],p=at(Z.K+70);for(let i=0;i<9;i++){const a=i*.698+.3;if(Math.cos(a-(p.a+Math.PI/2))<-.72)continue;let e=CRATER.r+40,y=CRATER.y-26;while(e>30&&dist(CRATER.x+Math.cos(a)*e,y,CRATER.z+Math.sin(a)*e,near(CRATER.x+Math.cos(a)*e,y,CRATER.z+Math.sin(a)*e,30))<0)e-=1;c.push([CRATER.x+Math.cos(a)*(e+1),y+2,CRATER.z+Math.sin(a)*(e+1),-Math.cos(a),-Math.sin(a),9,-40,16])}fall(c,false,null,[Z.K-500,Z.K+430]).renderOrder=8}

  /* ---------- Lichtschacht ---------- */
  {const h=SHAFT.y1+520-LAKE;for(const [r,k] of [[13,1.5],[30,.55],[62,.22]]){const g=new THREE.CylinderGeometry(r,r*.9,h,40,1,true);g.translate(SHAFT.x,LAKE+h/2,SHAFT.z);const m=mesh(g,mat({...ADD,side:THREE.DoubleSide,vertexShader:'varying vec3 vP,vN;varying vec2 vU;void main(){vU=uv;vN=normal;'+WP+'}',fragmentShader:`varying vec3 vP,vN;varying vec2 vU;${COM}void main(){vec3 V=cameraPosition-vP;float d=abs(dot(normalize(V.xz),normalize(vN.xz)));float s=texture2D(tN,vec2(vU.x*3.,vP.y*.0016-time*.05)).r*texture2D(tN,vec2(vU.x*5.,vP.y*.004-time*.11)).g;gl_FragColor=vec4(mix(vec3(.18,.62,1.),vec3(.75,.55,1.),vU.y)*pow(d,2.2)*(.25+2.6*s)*${k.toFixed(2)}*klar(vP)*smoothstep(1.,.72,vU.y),1.);${FIN}}`}),parts.L);m.renderOrder=9}
    const n=900,P=[];for(let i=0;i<n;i++){const a=R()*6.283,e=8+Math.sqrt(R())*150,y=R();for(const q of [0,1])P.push(a,e,y+q*1e-6)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('e',new THREE.Float32BufferAttribute(P.map((_,i)=>i%6>2?1:0).filter((_,i)=>i%3===0),1));
    const l=new THREE.LineSegments(g,mat({...ADD,vertexShader:`attribute float e;varying float v;${COM}void main(){float y=fract(position.z+time*.05*(1.+position.z));vec3 p=vec3(${SHAFT.x.toFixed(1)}+cos(position.x+y*3.)*position.y,${LAKE.toFixed(1)}+y*${(SHAFT.y1-LAKE+80).toFixed(1)}+e*4.,${SHAFT.z.toFixed(1)}+sin(position.x+y*3.)*position.y);v=(.2+.8*e)*klar(p)*smoothstep(1.,.9,y);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,fragmentShader:`varying float v;void main(){gl_FragColor=vec4(vec3(.5,.85,1.)*v,1.);${FIN}}`}));l.frustumCulled=false;parts.L.add(l)}

  /* ---------- Schwebeteilchen um die Kamera ---------- */
  const mote={col:{value:new V3()},vel:{value:new V3()},siz:{value:1}};let motes;
  {const n=420,l=[];for(let i=0;i<n;i++)l.push([R()*110,R()*110,R()*110,R()]);motes=mesh(inst(quad,l,[['hP',4]]),mat({...ADD,uniforms:{...U,...mote},vertexShader:`attribute vec4 hP;uniform vec3 vel;uniform float siz,time;varying vec2 q;varying float v;void main(){q=position.xy*2.-vec2(0.,1.);vec3 p=mod(hP.xyz+vel*time*(.6+hP.w)+vec3(sin(time*.7+hP.w*40.),0.,cos(time*.6+hP.w*70.))*1.5-cameraPosition,110.)-55.;float d=length(p);v=smoothstep(55.,30.,d)*smoothstep(3.,9.,d)*(.5+.5*sin(time*2.+hP.w*90.));vec4 m=viewMatrix*vec4(p+cameraPosition,1.);m.xy+=q*siz*(.10+.22*hP.w);gl_Position=projectionMatrix*m;}`,
      fragmentShader:`uniform vec3 col;varying vec2 q;varying float v;void main(){float d=max(0.,1.-length(q));gl_FragColor=vec4(col*v*(d*d*.5+pow(d,6.)*.6),1.);}`}));motes.renderOrder=10}

  /* ---------- Tore und Sternentor ---------- */
  const gates=[];{const tg=new THREE.TorusGeometry(1,.045,10,64),dg=new THREE.RingGeometry(.55,1.32,64,1),m=(k,o)=>mat({uniforms:{...U,c:{value:new V3()},k:{value:1}},...o});
    for(let i=0;i<5;i++){const g=new THREE.Group(),a=new THREE.Mesh(tg,m(0,{vertexShader:'varying vec3 vP,vN;void main(){vN=normalize(mat3(modelMatrix)*normal);'+WP+'}',fragmentShader:`uniform vec3 c;uniform float k;varying vec3 vP,vN;${COM}void main(){float f=abs(dot(normalize(vN),normalize(cameraPosition-vP)));gl_FragColor=vec4(mix(c*1.1,c*.8+vec3(1.3),pow(f,3.)*.8*k)*(.4+.6*k),1.);${FIN}}`})),
      b=new THREE.Mesh(dg,m(0,{...ADD,side:THREE.DoubleSide,vertexShader:'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform vec3 c;uniform float k,time;varying vec2 q;void main(){float d=length(q);float g=exp(-abs(d-1.)*13.)*smoothstep(.55,.75,d)*smoothstep(1.32,1.15,d);float a=atan(q.y,q.x);gl_FragColor=vec4(c*k*g*(.42+.16*sin(a*3.+time*4.)),1.);}`}));
      g.add(a,b);group.add(g);b.renderOrder=11;gates.push(g)}}
  const G=GATES[GATES.length-1],portal=new THREE.Group();{portal.position.set(G.x,G.y,G.z);portal.rotation.set(-G.g,-G.a,0,'YXZ');
    const g=new THREE.TorusGeometry(G.r+3.5,3,16,72);portal.add(new THREE.Mesh(g,mat({vertexShader:'varying vec3 vP,vN;void main(){vN=normalize(mat3(modelMatrix)*normal);'+WP+'}',fragmentShader:`uniform sampler2D rock;varying vec3 vP,vN;${COM}void main(){vec3 n=normalize(vN),V=normalize(cameraPosition-vP);vec3 al=vec3(.85,.62,.34)*(.5+3.*texture2D(rock,vP.xy*.08).g);vec3 c=al*(sunC*max(dot(n,sunV),0.)*.7+himmel(reflect(-V,n),5.)*1.3+.12);c+=vec3(.35,.75,1.3)*pow(1.-abs(dot(n,V)),2.);gl_FragColor=vec4(dunst(c,vP),1.);${FIN}}`})));
    const d=new THREE.Mesh(new THREE.CircleGeometry(G.r+1,64),mat({...ADD,side:THREE.DoubleSide,vertexShader:'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 q;${COM}void main(){float r=length(q),a=atan(q.y,q.x);vec2 p=vec2(a/6.28318*2.+r*.9-time*.05,r*.6-time*.11);float n=texture2D(tN,p).r,m=texture2D(tN,p*2.+.3).g;vec3 c=mix(vec3(.10,.35,1.),vec3(1.,.35,.85),n)*(pow(n+m*.4,4.)*.75+pow(r,8.)*.6)+vec3(1.)*pow(m*n*1.9,6.)*.35;gl_FragColor=vec4(c*smoothstep(1.,.97,r),1.);}`}));d.renderOrder=11;portal.add(d);
    portal.traverse(o=>o.frustumCulled=false);group.add(portal);halo([[G.x,G.y,G.z,95,.20,.28,.62]],parts.E)}

  /* ---------- Stimmung entlang der Strecke: [s, Dunstfarbe, Dichte, Himmelsanteil, Licht auf dem Flieger, Stärke, Umgebung, Teilchen, Bewegung] ---------- */
  const MOOD=[[0,[.95,.55,.50],.00026,1,[1,.80,.60],3.6,1,[1,.62,.70],[1.5,-.8,1]],[Z.K,[.95,.55,.50],.00026,1,[1,.80,.60],3.6,1,[1,.62,.70],[1.5,-.8,1]],[Z.K+220,[.05,.065,.17],.0021,.12,[.55,.65,1],2,.55,[.35,.6,1],[0,-1,0]],
    [Z.B,[.022,.032,.12],.0034,0,[.45,.60,1.],2.1,.32,[.45,.65,1.1],[0,.5,0]],[Z.C-240,[.055,.020,.12],.0034,0,[.8,.45,1.],2.1,.32,[1,.45,1.1],[0,.5,0]],[Z.C+70,[.17,.032,.012],.0022,0,[1,.42,.16],2.6,.30,[2.4,.75,.12],[1,6,0]],[Z.D-90,[.17,.032,.012],.0022,0,[1,.42,.16],2.6,.30,[2.4,.75,.12],[1,6,0]],
    [Z.D+110,[.008,.050,.075],.0021,0,[.35,.85,1],1.9,.34,[.30,1.1,.75],[.5,.8,.3]],[Z.L-60,[.015,.055,.10],.0020,0,[.45,.80,1],2,.36,[.40,1.,.9],[.3,1.4,0]],[Z.L+700,[.07,.10,.24],.0013,.1,[.60,.72,1],2.4,.55,[.6,.85,1.2],[0,7,0]],[Z.E-60,[.22,.12,.30],.0005,.85,[.95,.62,.75],2.8,.9,[.9,.8,1.2],[0,3,0]],[Z.E+60,[.16,.08,.22],.00030,1,[1,.62,.52],3.2,1,[.8,.75,1.2],[.6,.4,0]],[LEN,[.16,.08,.22],.00030,1,[1,.62,.52],3.2,1,[.8,.75,1.2],[.6,.4,0]]];
  const mix=(i,j,t,k)=>{const a=MOOD[i][k],b=MOOD[j][k];return Array.isArray(a)?a.map((v,q)=>lerp(v,b[q],t)):lerp(a,b,t)};
  let sm=0,high=true,warm=0;const dirV=new V3();
  return{group,region:'traum',ownSky:true,sun:SA.clone(),setup(){sm=-1},
    setHigh(v){high=v;motes.geometry.instanceCount=v?420:180;for(const [g,n] of treeG)g.instanceCount=v?n:n*.5|0;CL[1].visible=CL[3].visible=v},
    update(st,now,o){
      // Beim ersten Bild einmal alles zeichnen, damit unterwegs nichts nachgeladen werden muss
      if(warm<2){warm++;const v=warm===1;group.traverse(m=>{if(m!==group&&v)m.visible=true;if(m.isMesh&&m.userData.fc===undefined)m.userData.fc=m.frustumCulled;if(m.isMesh)m.frustumCulled=v?false:m.userData.fc});if(v)return}
      const s=st.s;if(sm<0||Math.abs(s-sm)>250)sm=s;sm+=(s-sm)*.06;let i=0;while(i<MOOD.length-2&&sm>MOOD[i+1][0])i++;const j=i+1,t=smooth(0,1,clamp((sm-MOOD[i][0])/Math.max(1,MOOD[j][0]-MOOD[i][0]),0,1));
      U.fogC.value.fromArray(mix(i,j,t,1));U.fogK.value.set(mix(i,j,t,2),mix(i,j,t,3));const c=mix(i,j,t,4);o.sun.color.setRGB(...c);o.sun.intensity=mix(i,j,t,5);o.scene.environmentIntensity=mix(i,j,t,6);mote.col.value.fromArray(mix(i,j,t,7));mote.vel.value.fromArray(MOOD[t<.5?i:j][8]);mote.siz.value=MOOD[i][0]>=Z.C&&MOOD[i][0]<Z.D?1.25:1;
      const E=s>Z.L+300,isA=s<Z.K+330;U.sky.value=E?1:0;U.sunV.value.copy(E?SE:SA);U.sunC.value.set(...(E?[2.3,1.15,.85]:[3.5,2.5,1.75]));dome.position.copy(o.cam.position);
      const cave=s>Z.K-250&&s<Z.E+250;dirV.copy(isA?SA:E?SE:o.up);o.sun.position.copy(o.sun.target.position).addScaledVector(dirV,14);
      parts.A.visible=isA;parts.E.visible=s>Z.L+640;parts.C.visible=s>Z.C-420&&s<Z.D+260;parts.D.visible=s>Z.D-420&&s<Z.L+640;parts.L.visible=s>Z.L-420&&s<Z.E+420;
      for(const l of CL){l.visible=(s<Z.K+50||s>Z.L+760)&&(high||l!==CL[1]&&l!==CL[3]);l.position.x=o.cam.position.x;l.position.z=o.cam.position.z}
      for(const b of blocks)b.visible=s>=b.userData.s0&&s<=b.userData.s1;
      for(const w of whales){const u=w.userData,k=(now*u.sp)%900-300;w.position.set(u.p[0]+Math.sin(u.a)*k,u.p[1]+Math.sin(now*.3+u.ph)*8,u.p[2]-Math.cos(u.a)*k);w.rotation.set(Math.sin(now*.3+u.ph)*.05,-u.a,Math.sin(now*.2+u.ph)*.10,'YXZ')}
      gates.forEach((g,k)=>{const q=GATES[(st.stage||0)+k];g.visible=!!q&&!q.last&&!st.chute&&k<4+(q.zone==='L');if(!g.visible)return;g.position.set(q.x,q.y,q.z);g.rotation.set(-q.g,-q.a,0,'YXZ');const f=k?Math.max(.22,.5-k*.1):1;g.scale.setScalar((q.r+1.4)*(k?1:1+.025*Math.sin(now*6)));for(const m of g.children){m.material.uniforms.k.value=f;m.material.uniforms.c.value.set(...(k?[.55,.75,1]:q.zone==='C'?[.35,.85,1.1]:[1.25,.62,.12]))}});portal.visible=s>Z.L+640;
    },
    dispose(){group.traverse(m=>{if(m.geometry&&m.geometry!==quad)m.geometry.dispose();m.material?.dispose()});for(const t of junk)t.dispose()}};
}
