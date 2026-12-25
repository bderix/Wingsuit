// Karte von München und vom Freiflug über die Alpen: Luftbild oder Relief mit Norden oben, dazu die Ringe des Stadtentdeckers oder die Orte des freien Flugs. Klein im Flug, groß in der Pause
import {M} from './city.js';
import {ORTE} from './orte.js';
import {clamp} from './world.js';
export const FENSTER={alt:[-1450,-1650,2050,1150],muc:[-1480,-1350,1520,1050],'alpen-frei':[-14600,-13300,23400,17100]}; // Ausschnitt in Metern: links, oben, rechts, unten (5 zu 4)
// Ausschnitt aus dem Übersichtsluftbild (8 x 8 km), etwas ruhiger, damit die Punkte darauf gut zu sehen sind
export function untergrund(img,r,far){const[a,b,c,d]=FENSTER[r],k=img.width/8000,o=document.createElement('canvas');o.width=Math.round((c-a)*k);o.height=Math.round((d-b)*k);const g=o.getContext('2d');g.drawImage(img,(a-far[0])*k,(b-far[1])*k,(c-a)*k,(d-b)*k,0,0,o.width,o.height);g.fillStyle='#2a1410';g.globalAlpha=.34;g.fillRect(0,0,o.width,o.height);return o}
// F = Stand des freien Flugs aus frei.js, sonst null
export function zeichneStadt(c,st,gross,bild,r,F){
  const q=Math.min(3,devicePixelRatio||1),b=c.clientWidth,h=c.clientHeight;if(!b||!bild)return;const w=Math.round(b*q),v=Math.round(h*q);if(c.width!==w||c.height!==v){c.width=w;c.height=v}
  const[X0,Z0,X1,Z1]=FENSTER[r],g=c.getContext('2d'),px=x=>(x-X0)/(X1-X0)*b,pz=z=>(z-Z0)/(Z1-Z0)*h;g.setTransform(q,0,0,q,0,0);g.imageSmoothingQuality='high';g.drawImage(bild,0,0,b,h);g.lineCap=g.lineJoin='round';g.textAlign='center';g.textBaseline='middle';
  const kreis=(x,z,s,f,rand='#1b0a06',l=1.2)=>{g.beginPath();g.arc(px(x),pz(z),s,0,7);if(f){g.fillStyle=f;g.fill()}g.lineWidth=l;g.strokeStyle=rand;g.stroke()};
  const gipfel=(x,z,s,f)=>{const X=px(x),Y=pz(z);g.beginPath();g.moveTo(X-s*1.25,Y+s);g.lineTo(X+s*1.25,Y+s);g.lineTo(X,Y-s*1.2);g.closePath();g.fillStyle=f;g.fill();g.lineWidth=1.2;g.strokeStyle='#1b0a06';g.stroke()};
  const voll=[],text=(t,x,z,f,ab=11)=>{const m=g.measureText(t).width/2+2,X=clamp(px(x),m,b-m),Y=[pz(z)-ab,pz(z)+ab].find(y=>y>7&&y<h-7&&!voll.some(e=>X-m<e[2]&&X+m>e[0]&&y-6.5<e[3]&&y+6.5>e[1]));if(Y===undefined)return;voll.push([X-m,Y-6.5,X+m,Y+6.5]);g.lineWidth=3;g.strokeStyle='#1b0a06e0';g.strokeText(t,X,Y);g.fillStyle=f;g.fillText(t,X,Y)};
  const L=ORTE[r];g.font=`600 ${gross?11:10}px Saira,sans-serif`;
  if(F){const s=gross?4.2:3; // besucht = grün mit Haken, offen = weiß
    for(const[n,x,z,,,,G]of[...L].sort((a,b)=>F.da.has(b[0])-F.da.has(a[0]))){const da=F.da.has(n);(G?gipfel:kreis)(x,z,s,da?'#37b45a':'#fff');if(da&&gross&&!G){g.beginPath();g.moveTo(px(x)-2,pz(z));g.lineTo(px(x)-.5,pz(z)+1.8);g.lineTo(px(x)+2.2,pz(z)-1.6);g.lineWidth=1.3;g.strokeStyle='#fff';g.stroke()}}
    if(F.ziel)kreis(F.ziel.x,F.ziel.z,s+3,null,'#ffc53d',2.2);
    if(gross){voll.push([px(st.x)-9,pz(st.z)-9,px(st.x)+9,pz(st.z)+9]);if(F.ziel)text(F.ziel.name,F.ziel.x,F.ziel.z,'#ffc53d');for(const[n,x,z]of[...L].sort((a,b)=>a[3]-b[3]))if(n!==F.ziel?.name)text(n,x,z,F.da.has(n)?'#a8ecb8':'#fff',10)}
  }else{const i=st.stage||0,W=[M.start,...M.steps,M.goal],B=gross?1.5:1,linie=(a,e,f,s)=>{g.beginPath();for(let k=a;k<=e;k++)g.lineTo(px(W[k].x),pz(W[k].z));g.strokeStyle=f;g.lineWidth=s*B;g.stroke()},N=W.length-1;
    linie(0,N,'#1b0a06b0',4);linie(i,N,'#fff',2);if(i)linie(0,i,'#ff6a3c',2);
    M.steps.forEach((s,k)=>kreis(s.x,s.z,(k===i?4:2.6)*B,k<i?'#ff6a3c':k===i?'#ffc53d':'#fff'));kreis(M.goal.x,M.goal.z,4*B,'#d8321a','#fff',1.6);
    if(gross){voll.push([px(st.x)-9,pz(st.z)-9,px(st.x)+9,pz(st.z)+9]);for(const[n,x,z]of[...L].sort((a,b)=>a[3]-b[3]).slice(0,40))text(n,x,z,'#fff')}}
  g.save();g.translate(px(clamp(st.x,X0,X1)),pz(clamp(st.z,Z0,Z1)));g.rotate(st.dir);g.beginPath();const s=gross?11:8;g.moveTo(0,-s);g.lineTo(s*.72,s*.75);g.lineTo(0,s*.35);g.lineTo(-s*.72,s*.75);g.closePath();g.fillStyle='#ffc53d';g.fill();g.lineWidth=1.5;g.strokeStyle='#1b0a06';g.stroke();g.restore();
  g.fillStyle='#fff';g.strokeStyle='#1b0a06e0';g.lineWidth=3;g.strokeText('N',b-9,16);g.fillText('N',b-9,16);g.beginPath();g.moveTo(b-9,2);g.lineTo(b-5,9);g.lineTo(b-13,9);g.closePath();g.fill()}
// Welcher Ort liegt an dieser Stelle der Karte?
export function ortBei(c,r,x,y){const[X0,Z0,X1,Z1]=FENSTER[r],b=c.clientWidth,h=c.clientHeight;let n=null,d=26;for(const o of ORTE[r]){const e=Math.hypot((o[1]-X0)/(X1-X0)*b-x,(o[2]-Z0)/(Z1-Z0)*h-y);if(e<d){d=e;n=o[0]}}return n}
