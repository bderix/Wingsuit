// Musik, Wind und Klänge. Alles wird live erzeugt, es gibt keine Tondateien.
const N=m=>440*2**((m-69)/12);
// Je Welt: Schläge pro Minute, vier Akkorde zu je zwei Takten [Bass, Töne], Läufe als Stufen im Akkord
const STUECKE={
  schlucht:{bpm:96,ch:[[38,[57,62,65,69]],[34,[58,62,65,70]],[41,[57,60,65,72]],[36,[55,60,64,67]]],lauf:[0,2,1,3,2,1,3,2],hell:900},
  stadt:{bpm:112,ch:[[45,[57,61,64,69]],[40,[56,59,64,71]],[42,[57,61,66,69]],[38,[57,62,66,74]]],lauf:[0,1,2,3,1,2,3,2],hell:1200},
  traum:{bpm:104,ch:[[40,[59,64,66,71]],[36,[60,64,66,71]],[43,[59,62,66,74]],[38,[57,62,66,69]]],lauf:[0,3,1,2,3,1,2,0],hell:1000}};
export function createTon(cfg,AC=self.AudioContext||self.webkitAudioContext){
  let c=null,out,mus,fx,echo,noise,w={},next=0,n16=0,welt='schlucht',lautheit=0;
  function start(ctx){
    if(c){c.resume?.();return}
    try{c=ctx||new AC()}catch(e){return}
    out=c.createDynamicsCompressor();out.threshold.value=-14;out.ratio.value=5;out.connect(c.destination);
    mus=c.createGain();mus.gain.value=0;mus.connect(out);fx=c.createGain();fx.gain.value=cfg.sound?1:0;fx.connect(out);
    // Echo statt Hall, das schont das Handy
    echo=c.createGain();const d=c.createDelay(1),f=c.createGain(),l=c.createBiquadFilter();d.delayTime.value=.42;f.gain.value=.42;l.frequency.value=2200;echo.connect(d);d.connect(l);l.connect(f);f.connect(d);l.connect(mus);
    noise=c.createBuffer(1,c.sampleRate*3,c.sampleRate);const b=noise.getChannelData(0);for(let i=0;i<b.length;i++)b[i]=Math.random()*2-1;
    const mk=(type,fr,q)=>{const s=c.createBufferSource(),l=c.createBiquadFilter(),g=c.createGain();s.buffer=noise;s.loop=true;l.type=type;l.frequency.value=fr;l.Q.value=q;g.gain.value=0;s.connect(l);l.connect(g);g.connect(fx);s.start(0,Math.random()*2);return{l,g}};
    w={low:mk('lowpass',300,.5),hiss:mk('bandpass',1400,.7),rush:mk('bandpass',500,1.2)};next=c.currentTime+.1;
  }
  const tone=(type,f,t,a,len,vol,ziel,cut)=>{const o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+a);g.gain.exponentialRampToValueAtTime(.0005,t+len);
    if(cut){const l=c.createBiquadFilter();l.frequency.setValueAtTime(cut,t);l.frequency.exponentialRampToValueAtTime(cut*.3,t+len);o.connect(l);l.connect(g)}else o.connect(g);for(const z of ziel)g.connect(z);o.start(t);o.stop(t+len+.05);return o};
  const rausch=(t,len,vol,fr)=>{const s=c.createBufferSource(),l=c.createBiquadFilter(),g=c.createGain();s.buffer=noise;l.type='highpass';l.frequency.value=fr;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0005,t+len);s.connect(l);l.connect(g);g.connect(mus);s.start(t,Math.random()*2,len+.05)};
  // Ein Sechzehntel. e = Spannung 0 (Menü) bis 1 (schnell und dicht am Fels)
  function schritt(t,S,e){
    const s16=60/S.bpm/4,i=n16%128,[bass,ton]=S.ch[i>>5],q=i%16;
    if(i%32===0){const len=s16*33;for(const m of ton.slice(0,3))for(const v of [-6,6]){const o=c.createOscillator(),l=c.createBiquadFilter(),g=c.createGain();o.type='sawtooth';o.frequency.value=N(m);o.detune.value=v;l.frequency.setValueAtTime(S.hell*.45,t);l.frequency.linearRampToValueAtTime(S.hell*(.8+e*.8),t+len*.5);l.frequency.linearRampToValueAtTime(S.hell*.45,t+len);
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.03,t+1);g.gain.setValueAtTime(.03,t+len-1);g.gain.linearRampToValueAtTime(0,t+len+.6);o.connect(l);l.connect(g);g.connect(mus);g.connect(echo);o.start(t);o.stop(t+len+.7)}}
    if(e<.05){if(i%8===4)tone('triangle',N(ton[S.lauf[(i>>3)%8]]+12),t,.02,1.6,.045,[mus,echo]);return}
    if(q%8===0||e>.45&&q%4===2)tone('triangle',N(bass),t,.01,s16*(q%8?1.8:3.5),.2,[mus]);
    if(q%2===0||e>.75)tone('sawtooth',N(ton[S.lauf[(i>>1)%8]]+(q>7&&e>.55?24:12)),t,.005,.32,.03+e*.02,[mus,echo],1400+e*2600);
    if(q%8===0){const o=tone('sine',110,t,.003,.28,.34,[mus]);o.frequency.setValueAtTime(130,t);o.frequency.exponentialRampToValueAtTime(42,t+.12)}
    if(q%8===4&&e>.3)rausch(t,.16,.10,1500);
    if(q%4===2)rausch(t,.05,.05+e*.03,7000);
  }
  // Jedes Bild: Musik ein Stück vorausplanen und Wind nachführen
  function tick(o,horizont=.35){
    if(!c)return;const t=c.currentTime,S=STUECKE[o.welt]||STUECKE.schlucht;
    if(o.welt!==welt){welt=o.welt;n16=0}
    lautheit+=(o.spannung-lautheit)*.03;mus.gain.setTargetAtTime(cfg.musik?(o.leise?.28:o.fliegt?.8:.85):0,t,.25);
    if(next<t-.2)next=t+.05;
    while(next<t+horizont){if(cfg.musik)schritt(next,S,o.fliegt?Math.max(.12,lautheit):0);next+=60/S.bpm/4;n16++}
    fx.gain.setTargetAtTime(cfg.sound?1:0,t,.05);const k=o.tempo,n=o.nah,an=o.wind?(cfg.musik?.7:1):0,z=(p,v,s)=>p.setTargetAtTime(v,t,s);
    z(w.low.l.frequency,180+k*620,.08);z(w.low.g.gain,an*(.04+k*.26),.1);z(w.hiss.l.frequency,800+k*2200,.08);z(w.hiss.g.gain,an*k*k*.14,.1);z(w.rush.g.gain,an*n*(.1+k*.33),.05)}
  const zeit=()=>c.currentTime+.01;
  return{start,tick,get ctx(){return c},ruhe(){c?.suspend?.()},weiter(){c?.resume?.()},
    tor(last,up=0){if(c)[660,last?990:880].forEach((f,i)=>tone('sine',f*2**([0,2,4,7,9,12,14,16,19,21,24,26,28][up]/24),zeit()+i*.09,.01,.32,.14,[fx]))},
    aufprall(){if(!c)return;const t=zeit(),o=tone('sine',120,t,.002,.45,.5,[fx]);o.frequency.setValueAtTime(120,t);o.frequency.exponentialRampToValueAtTime(35,t+.3)},
    zaehler(los){if(c)tone('triangle',los?1046:523,zeit(),.005,los?.6:.2,.16,[fx])},
    knopf(){if(c)tone('triangle',740,zeit(),.003,.09,.06,[fx])},
    jubel(n){if(!c)return;const t=zeit();[60,64,67,72,76,79].slice(0,3+n).forEach((m,i)=>tone('triangle',N(m+5),t+i*.11,.01,.9,.13,[fx]));if(n)[65,69,72].forEach(m=>tone('sawtooth',N(m),t+.11*(3+n),.03,1.8,.04,[fx],2400))}};
}
