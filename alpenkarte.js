// Karte der Alpen-Mission: Relief aus den Höhendaten, Strecke, Gipfel und Orte. Klein im Flug, groß in der Pause.
import {W,GIPFEL,LAKES,M,at,ground,LEN} from './alpen.js';
import {clamp,lerp} from './world.js';
const X0=-11500,Z0=-9900,X1=15500,Z1=8900,[X0_,Z0_,X1_,Z1_]=[X0,Z0,X1,Z1]; // Ausschnitt in Metern
const ORT=[['Eibsee',8700,3900,1],['Linderhof',2500,-8210,-1],['Neuschwanstein',-8369,-6600,1]];
const grund=new Map(); // fertige Untergründe je Größe
const PLANSEE=[-7600,0,0,5600,975.3];
export function relief(w,h,R=[X0_,Z0_,X1_,Z1_],q=w>500?2:1){
  const[X0,Z0,X1,Z1]=R,k=w+'x'+h+R;if(grund.has(k))return grund.get(k);const c=document.createElement('canvas'),a=Math.ceil(w/q),b=Math.ceil(h/q);c.width=a;c.height=b;
  const g=c.getContext('2d'),I=g.createImageData(a,b),d=(X1-X0)/a,e=(Z1-Z0)/b,H=new Float32Array((a+1)*(b+1));for(let j=0;j<=b;j++)for(let i=0;i<=a;i++)H[j*(a+1)+i]=ground(X0+i*d,Z0+j*e);
  for(let j=0;j<b;j++)for(let i=0;i<a;i++){const o=j*(a+1)+i,y=H[o],l=clamp(.86+((H[o+1]-y)/d+(H[o+a+1]-y)/e)*.62,.45,1.35),t=clamp((y-750)/1000,0,1),s=clamp((y-1750)/500,0,1),x=X0+i*d,z=Z0+j*e,see=[...LAKES,PLANSEE].some(q=>Math.abs(y-q[4])<(q===PLANSEE?.8:.3)&&x>q[0]&&x<q[2]&&z>q[1]&&z<q[3]),n=(j*a+i)*4;
    for(let v=0;v<3;v++)I.data[n+v]=see?[58,120,160][v]:lerp(lerp([104,122,74][v],[70,92,60][v],t),[176,170,160][v],s)*l;I.data[n+3]=255}
  g.putImageData(I,0,0);if(grund.size>3)grund.clear();grund.set(k,c);return c}
export function zeichneKarte(c,st,gross){
  const r=Math.min(3,devicePixelRatio||1),b=c.clientWidth,h=c.clientHeight;if(!b||!W)return;const w=Math.round(b*r),v=Math.round(h*r);if(c.width!==w||c.height!==v){c.width=w;c.height=v}
  const g=c.getContext('2d'),px=x=>(x-X0)/(X1-X0)*b,pz=z=>(z-Z0)/(Z1-Z0)*h;g.setTransform(1,0,0,1,0,0);g.drawImage(relief(w,v),0,0,w,v);g.scale(r,r);
  const linie=(a,e,f,s)=>{g.beginPath();for(let i=a;i<=e;i+=8)g.lineTo(px(W.x[Math.min(i,W.n-1)]),pz(W.z[Math.min(i,W.n-1)]));g.strokeStyle=f;g.lineWidth=s;g.stroke()},B=gross?1.6:1,hier=Math.min(W.n-1,Math.round(st.s/LEN*(W.n-1)));
  g.lineCap=g.lineJoin='round';linie(0,W.n+7,'#1b0a06b0',4.5*B);linie(hier,W.n+7,'#ffffff',2.2*B);if(hier>8)linie(0,hier,'#ff6a3c',2.2*B);
  const punkt=(x,z,f,s)=>{g.beginPath();g.arc(px(x),pz(z),s,0,7);g.fillStyle=f;g.fill();g.lineWidth=1.5;g.strokeStyle='#1b0a06';g.stroke()};
  const voll=[],text=(t,x,ys,f)=>{const m=g.measureText(t).width/2+3;x=clamp(x,m,b-m);const y=ys.find(y=>y>8&&y<h-8&&!voll.some(q=>x-m<q[2]&&x+m>q[0]&&y-8<q[3]&&y+8>q[1]));if(y===undefined)return;voll.push([x-m,y-8,x+m,y+8]);g.lineWidth=3.5;g.strokeStyle='#1b0a06d0';g.strokeText(t,x,y);g.fillStyle=f;g.fillText(t,x,y)};
  g.textAlign='center';g.textBaseline='middle';
  if(gross){g.font='600 13px Saira,sans-serif';for(const[n,x,z,s]of ORT){punkt(x,z,'#fff',3.5);text(n,px(x),[pz(z)+s*15,pz(z)-s*15],'#fff')}
    for(const[n,,x,z]of[...GIPFEL].sort((a,b)=>b[1]-a[1])){if(x<X0+300||x>X1-300||z<Z0+300||z>Z1-300)continue;const X=px(x),Y=pz(z);g.beginPath();g.moveTo(X-5,Y+4);g.lineTo(X+5,Y+4);g.lineTo(X,Y-5);g.closePath();g.fillStyle='#ffd7a3';g.fill();g.lineWidth=1;g.strokeStyle='#1b0a06';g.stroke();text(n,X,[Y+14,Y-14],'#ffd7a3')}}
  punkt(at(0).x,at(0).z,'#fff',gross?5:3);punkt(M.goal.x,M.goal.z,'#d8321a',gross?6:4);
  g.save();g.translate(px(st.x),pz(st.z));g.rotate(st.dir);g.beginPath();const s=gross?11:8;g.moveTo(0,-s);g.lineTo(s*.72,s*.75);g.lineTo(0,s*.35);g.lineTo(-s*.72,s*.75);g.closePath();g.fillStyle='#ffc53d';g.fill();g.lineWidth=1.5;g.strokeStyle='#1b0a06';g.stroke();g.restore();
}
