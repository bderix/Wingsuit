// Große Ellipsen der beiden Entdecker-Missionen statt runder Ringe: breiter als hoch und weit nach unten gezogen. Nur Rechnen, dazu das Gitter für die Grafik
/* Sucht zu einem Ring die größte Ellipse, die frei über Dächern, Bäumen und Hängen steht. Der obere Rand bleibt, wo er beim Ring war.
   g: x, y, z = Punkt der Flugbahn, r = alter Radius, nx, ny, nz = Flugrichtung. breit und tief = halbe Breite und halbe Höhe, die höchstens erreicht werden, luft = Abstand nach unten, top(x,z) = Höhe der Hindernisse.
   Danach: rx, ry = Halbachsen, dy = Mitte gegenüber dem Punkt der Flugbahn, ux, uy, uz = oben in der Ebene, qx, qz = rechts */
export function ellipse(g,breit,tief,luft,top){
  const h=Math.hypot(g.nx,g.nz),ny=g.ny||0,N=24;g.qx=-g.nz/h;g.qz=g.nx/h;g.ux=-g.nx/h*ny;g.uy=h;g.uz=-g.nz/h*ny;
  let best=0;g.rx=g.ry=g.r;g.dy=0;
  for(let i=0;i<=12;i++){const rx=g.r+(breit-g.r)*i/12,H=[];for(let k=0;k<=N;k++){const u=-rx+2*rx*k/N;let t=-1e9;for(const v of[-8,0,8])t=Math.max(t,top(g.x+g.qx*u+g.nx*v,g.z+g.qz*u+g.nz*v));H.push(t+luft)}
    for(let j=0;j<=12;j++){const ry=g.r+(tief-g.r)*j/12,dy=g.r-ry;if(rx*ry<=best||ry>rx*.8&&j)continue;let frei=true;for(let k=0;k<=N&&frei;k++){const u=2*k/N-1;frei=g.y+(dy-ry*Math.sqrt(1-u*u))*g.uy>H[k]}if(frei){best=rx*ry;g.rx=rx;g.ry=ry;g.dy=dy}}}
  return g}
// Lage in der Ellipse: unter 1 heißt mittendurch. dx, dy, dz = Abstand zum Punkt der Flugbahn
export const drin=(g,dx,dy,dz)=>Math.hypot((dx*g.qx+dz*g.qz)/g.rx,(dx*g.ux+dy*g.uy+dz*g.uz-g.dy)/g.ry);
// Reifen mit gleichmäßiger Dicke entlang der Ellipse, d = halbe Dicke
export function reifen(THREE,rx,ry,d){const a=10,b=80,g=new THREE.TorusGeometry(1,.1,a,b),p=g.attributes.position;rx+=d;ry+=d;
  for(let j=0,n=0;j<=a;j++)for(let i=0;i<=b;i++,n++){const u=i/b*Math.PI*2,v=j/a*Math.PI*2,c=Math.cos(u),s=Math.sin(u),l=Math.hypot(c/rx,s/ry),k=d*Math.cos(v)/l;p.setXYZ(n,rx*c+k*c/rx,ry*s+k*s/ry,d*Math.sin(v))}
  return g}
