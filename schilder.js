// Namensschilder in München: immer gleich groß, nur bei freier Sicht über die Dächer, ohne Überlappung, höchstens acht zugleich
import {ground,top,ZEIGE} from './city.js';
import {ORTE} from './orte.js';
import {clamp} from './world.js';
const WEIT=[0,2600,1300,650],VOR=[0,.55,1,1.5]; // Sichtweite und Vorrang je Rang
export function createSchilder({THREE,renderer},region,group){
  const texs=[],H=72,namen=ORTE[region].map(([t,x,z,rang,r,hoch])=>{
    let y=-99;if(r){let b=x,d=z;for(let i=-r;i<=r;i+=2)for(let j=-r;j<=r;j+=2){const h=top(x+i,z+j);if(i*i+j*j<=r*r&&h>y){y=h;b=x+i;d=z+j}}x=b;z=d;y+=5}else y=ground(x,z)+(hoch||(region==='alt'?30:16)); // in der Altstadt über den Dächern
    const c=document.createElement('canvas'),g=c.getContext('2d'),F='600 34px Saira,sans-serif';let w;
    // da = schon besucht (freier Flug): grün mit Haken
    const male=da=>{const e=da?34:0;g.font=F;w=Math.ceil(g.measureText(t).width)+28+e;c.width=w;c.height=H;g.font=F;g.textAlign='center';g.lineJoin='round';g.strokeStyle='#1b0a06cc';g.shadowColor='#1b0a06';g.lineWidth=7;g.shadowBlur=6;g.strokeText(t,w/2+e/2,36);if(da){const h=()=>{g.beginPath();g.moveTo(14,25);g.lineTo(22,34);g.lineTo(37,14);g.stroke()};g.lineCap='round';g.lineWidth=12;h();g.shadowBlur=0;g.strokeStyle='#5fe085';g.lineWidth=6;h();g.strokeStyle='#1b0a06cc'}g.shadowBlur=0;g.fillStyle=da?'#a8ecb8':'#fff';g.fillText(t,w/2+e/2,36);
    g.beginPath();g.moveTo(w/2-10,50);g.lineTo(w/2+10,50);g.lineTo(w/2,67);g.closePath();g.lineWidth=5;g.stroke();g.fillStyle=da?'#5fe085':'#ffd7a3';g.fill()};male(false);
    const m=new THREE.CanvasTexture(c);m.colorSpace=THREE.SRGBColorSpace;m.generateMipmaps=false;m.minFilter=THREE.LinearFilter;texs.push(m);
    const s=new THREE.Sprite(new THREE.SpriteMaterial({map:m,transparent:true,depthWrite:false,sizeAttenuation:false,toneMapped:false,opacity:0}));s.center.set(.5,0);s.visible=false;s.renderOrder=3;group.add(s);
    // Hohe Türme: Ist die Spitze verdeckt oder aus dem Bild, rutscht das Schild am Turm nach unten
    const g0=ground(x,z),H0=y-g0;return{t,da:false,neu(da){this.da=da;male(da);this.b=w/H;m.dispose();m.needsUpdate=true},s,x,y,z,yz:y,ys:r&&H0>75?[1,.85,.7,.55,.4].map(f=>g0+H0*f):[y],r,rang,b:w/H,frei:false,an:false,d:0,o:0}});
  const vS=new THREE.Vector2(),v=new THREE.Vector3();let nr=0,lt=0,lx=1e9,lz=0;
  const frei=(n,c)=>{const k=Math.ceil(n.d/7);for(let i=1;i<k;i++){const t=i/k;if(n.d*(1-t)<n.r+12)break;if(top(c.x+(n.x-c.x)*t,c.z+(n.z-c.z)*t)>c.y+(n.ys[0]-c.y)*t)return false}return true};
  const wert=n=>n.d*VOR[n.rang]*(n.an?.7:1)*(n.da?1.8:1); // was schon steht, bleibt eher stehen
  return{namen,
    update(cam,now){const c=cam.position,dt=clamp(now-lt,0,.1),jump=Math.hypot(c.x-lx,c.z-lz)>150;lt=now;lx=c.x;lz=c.z;renderer.getSize(vS);
      for(const n of namen){const da=!!ZEIGE.da?.has(n.t);if(da!==n.da)n.neu(da)}
      for(const n of namen)n.d=Math.hypot(n.x-c.x,n.z-c.z);
      if(ZEIGE.orte)for(let i=0;i<(jump?namen.length:4);i++){const n=namen[nr++%namen.length];n.frei=n.d>70&&n.d<WEIT[n.rang]&&frei(n,c)}
      const T=2*Math.tan(cam.fov*Math.PI/360),h=clamp(vS.y*.125,43,66)*H/104/vS.y,W=2*h/cam.aspect,X=x=>x*2/vS.x,Y=y=>y*2/vS.y,
        belegt=[...(ZEIGE.karte?[[1-X(216),1-Y(230),1,1]]:[]),[-X(75),-.85,X(75),-.1],[-1,1-Y(78),X(190)-1,1],[1-X(235),1-Y(62),1,1],[-X(165),1-Y(74),X(165),1],[-1,-1,X(130)-1,Y(130)-1],[1-X(150),-1,1,Y(105)-1],...(ZEIGE.tafel?[[-X(320),-1,X(320),Y(105)-1]]:[])]; // Flieger und Anzeigen bleiben frei
      cam.updateMatrixWorld();for(const n of[...namen].sort((a,b)=>wert(a)-wert(b))){
        let ok=ZEIGE.orte&&n.frei&&n.d>70&&belegt.length<(ZEIGE.karte?15:14);
        if(ok){ok=false;for(const y of n.ys){v.set(n.x,y,n.z).applyMatrix4(cam.matrixWorldInverse);if(v.z>=0)break;v.applyMatrix4(cam.projectionMatrix);const w=W*n.b/2+.01,r=[v.x-w,v.y,v.x+w,v.y+2*h];ok=r[0]>-1&&r[2]<1&&r[1]>-1&&r[3]<1&&!belegt.some(q=>r[0]<q[2]&&r[2]>q[0]&&r[1]<q[3]&&r[3]>q[1]);if(ok){belegt.push(r);n.y=y;break}}}
        n.an=ok;n.yz=jump||n.o<.02?n.y:n.yz+(n.y-n.yz)*Math.min(1,dt*7);n.o=jump?+ok:clamp(n.o+(ok?dt:-dt)*4,0,1);n.s.visible=n.o>.01;
        if(n.s.visible){n.s.material.opacity=n.o*(1-.3*clamp((n.d-800)/1500,0,1));n.s.scale.set(h*T*n.b,h*T,1);n.s.position.set(n.x,n.yz,n.z).lerp(c,.05)}}},
    dispose(){for(const t of texs)t.dispose()}}}
