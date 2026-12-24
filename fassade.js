// Fassaden im Shader: Fenster mit Tiefe, Gesimse, Balkone, Läden, Farben. Eingang: vT = Meter auf der Wand (u, Höhe über Gebäudefuß), vW = Breite der Wand und Höhe der Traufe, vS = Stil * 32 + Variante
// Stile: 0 Putzbau, 1 Büro, 2 Glas, 3 Halle, 4 Kirche (1 Backstein, 2 Gelb, 3 Weiß), 5 BMW-Hochhaus, 6 Glas hoch, 8 Neues Rathaus, 9 Säulen, 10 Palast, 11 Stadttor, 13 Quader, 14 Bogenhalle
export const SAND='vec3(.47,.39,.28)',ZIEGEL='vec3(.40,.17,.10)',GELB='vec3(.66,.46,.18)',WEISS='vec3(.62,.58,.50)';
export const FASSADE_FN=`
    float bx(vec2 q,vec2 h,vec2 w){vec2 k=clamp((h-abs(q))/w+.5,0.,1.);return k.x*k.y;}
    float bog(vec2 q,vec2 h,vec2 w,float s){float x=min(abs(q.x)/h.x,1.),top=h.y-h.x*(s>.5?1.5*pow(x,1.7):1.-sqrt(1.-x*x));return clamp((h.x-abs(q.x))/w.x+.5,0.,1.)*clamp((top-q.y)/w.y+.5,0.,1.)*clamp((q.y+h.y)/w.y+.5,0.,1.);}
    float ln(float d,float h,float w){return clamp((h-abs(d))/w+.5,0.,1.);}
    float rausch(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+1.),f.x),f.y);}
    vec3 putz(float r){float k=floor(r*10.);return k<1.?vec3(.60,.50,.33):k<2.?vec3(.53,.36,.16):k<4.?vec3(.62,.59,.52):k<5.?vec3(.43,.43,.40):k<6.?vec3(.52,.32,.25):k<7.?vec3(.42,.47,.35):k<8.?vec3(.63,.51,.27):k<9.?vec3(.50,.41,.30):vec3(.42,.47,.50);}`;
// alt: Altstadt mit Zierrat, sonst schlichtere Nachkriegshäuser. Ergebnis: wall (Farbe), m (Anteil Glas), glass, st, laib (Schatten durch Tiefe)
export const FASSADE=alt=>`
        float S0=floor(vS+.5),st=floor(S0/32.),k=S0-st*32.,r=fract(S0*.61803),r2=fract(S0*.3247),r3=fract(S0*.7549),W=max(vW.x,.1),TR=vW.y,u=vT.x,v=vT.y;
        vec3 wall=vec3(.5),glass=vec3(.035,.045,.055),licht=vec3(0.);float m=0.,sch=1.;
        vec2 fw=max(fwidth(vT),vec2(.004));
        // Blick in die Tiefe: um so viel verschiebt sich eine Fläche, die 1 m hinter der Wand liegt
        vec3 Tn=normalize(cross(vec3(0.,1.,0.),n)+vec3(1e-5,0.,0.));float sg=dFdx(vT.x)*dot(dFdx(vP),Tn)+dFdy(vT.x)*dot(dFdy(vP),Tn);if(sg<0.)Tn=-Tn;
        vec2 par=-vec2(dot(V,Tn),V.y)/max(dot(V,n),.22);
        if(st==0.||st==10.){
          bool pal=st==10.;wall=pal?mix(vec3(.56,.46,.29),vec3(.52,.48,.40),r):putz(fract(r*3.7+r2));vec3 zier=pal?vec3(.62,.57,.46):mix(vec3(.66,.63,.56),wall*1.25,step(.6,r3));
          float eg=pal?5.4:4.3,bay=pal?4.3:mix(2.6,3.3,r2),flo=pal?5.6:mix(3.2,3.7,r3),E=TR-(pal?1.:.6);
          float N=max(1.,floor(W/bay+.35)),bw=W/N,M=max(1.,floor((E-eg)/flo+.3)),fh=max((E-eg)/M,.5);vec2 h=pal?vec2(.72,1.45):vec2(mix(.48,.62,r),min(mix(.85,1.05,r2),fh*.36));
          float weit=smoothstep(.22,.6,max(fw.x/bw,fw.y/fh));
          if(W<1.7||E<eg*.7){}
          else if(v<eg&&TR>7.){ // Erdgeschoss: Läden, bei Palästen Quader und Bogenfenster
            float sb=pal?bw:W/max(1.,floor(W/4.4+.4)),x=(fract(u/sb)-.5)*sb;vec2 q=vec2(x,v-(pal?2.6:2.05)),hg=pal?vec2(.8,1.5):vec2(sb*.5-.42,1.62);float a=pal?bog(q,hg,fw,0.):bx(q,hg,fw),b=pal?bog(q+par*.35,hg,fw,0.):bx(q+par*.3,hg,fw);
            wall*=mix(.80,.66,step(.5,fract(v/.62+.1))*ln(fract(v/.62)-.5,.44,fw.y/.62)*(1.-weit)*.5);
            m=mix(b*a,a*.8,weit);wall=mix(wall,wall*.42,a);glass=mix(glass,vec3(.20,.15,.09),.7*hs(vec2(floor(u/sb),S0)));
            if(!pal){float id=hs(vec2(floor(u/sb)+7.,S0));float mk=step(.62,id)*bx(vec2(x,v-3.75),vec2(sb*.5-.25,.42),fw);vec3 mc=id<.75?vec3(.30,.05,.04):id<.87?vec3(.06,.16,.10):vec3(.55,.50,.40);wall=mix(wall,mc,mk);m*=1.-mk;m*=1.-ln(x-sb*.18,.05,fw.x)*(1.-weit);}
          }else if(v<E&&v>eg){
            vec2 g=vec2(u/bw,(v-eg)/fh),c=floor(g),q=(fract(g)-.5)*vec2(bw,fh);q.y+=.08;float id=hs(c+S0),reich=pal?1.:${alt?'step(.38,r3)':'step(.86,r3)'}*step(c.y,M-1.5);
            float a=bx(q,h,fw),b=bx(q+par*.24,h,fw);
            // Rahmen, Sohlbank, Verdachung
            float ra=bx(q,h+vec2(.17,.15),fw),bank=bx(q-vec2(0.,-h.y-.2),vec2(h.x+.26,.075),fw);vec2 qd=q-vec2(0.,h.y+.34);
            float dach=0.,ds=0.;if(reich>.5){bool gieb=pal?mod(c.x+c.y,2.)<.5:c.y<.5&&r>.4;float hh=gieb?max(.09,.42*(1.-abs(q.x)/(h.x+.34))):.10;dach=bx(qd-vec2(0.,hh-.1),vec2(h.x+.34,hh),fw);ds=bx(qd+vec2(0.,.16),vec2(h.x+.32,.13),fw);}
            float bs=bx(q-vec2(0.,-h.y-.40),vec2(h.x+.22,.12),fw);
            sch*=mix(1.-.42*max(bs,ds),.96,weit);wall=mix(wall,zier,mix(max(max(ra,bank),dach),.25,weit));
            // Klappläden
            if(!pal&&r3<.2){float ld=bx(vec2(abs(q.x)-h.x-.36,q.y),vec2(.27,h.y),fw);wall=mix(wall,r<.5?vec3(.10,.20,.13):vec3(.28,.16,.09),ld*(1.-weit*.6)*(.8+.2*step(.5,fract(v/.12))));}
            m=mix(a*b,h.x*h.y*4./(bw*fh)*.85,weit);wall=mix(wall,wall*mix(.45,.8,step(0.,-par.y*sign(q.y))),a*(1.-weit));
            // Flügel, Vorhänge
            vec2 qi=q+par*.24;float spr=max(ln(qi.x,.04,fw.x),max(ln(qi.y-h.y*.38,.04,fw.y),1.-bx(qi,h-.07,fw)));vec3 vh=mix(vec3(.30,.28,.24),vec3(.42,.36,.27),r);float vo=step(.45,id)*step(h.x*(.25+.5*fract(id*7.)),abs(qi.x))+step(.8,id)*step(h.y*(1.-2.*fract(id*13.)),qi.y);
            glass=mix(glass*(.6+.9*id),vh,min(vo,1.)*.55*(1.-weit));float w1=a*b*spr*(1.-weit);wall=mix(wall,vec3(.60,.58,.53),w1);m*=1.-spr*(1.-weit);
            // Balkone an einzelnen Achsen
            if(!pal&&r2>.55&&hs(vec2(c.x,S0+3.))<.26&&N>2.5&&c.y<M){vec2 qb=q-vec2(0.,-h.y+.32);float pl=bx(qb+vec2(0.,.62),vec2(bw*.46,.09),fw),gt=bx(qb,vec2(bw*.45,.52),fw)*mix(max(ln(fract(u/.14)-.5,.16,fw.x/.14),ln(qb.y-.47,.05,fw.y)),.4,smoothstep(.02,.09,fw.x)),sd=bx(qb+vec2(par.x*0.,1.05),vec2(bw*.46,.36),fw);
              sch*=1.-.4*sd;wall=mix(wall,zier*.9,pl);m*=1.-max(pl,gt);wall=mix(wall,vec3(.05,.055,.06),gt*.9);}
          }
          // Gurtgesims über dem Erdgeschoss, Traufgesims mit Zahnschnitt, Eckquader
          float gu=ln(v-eg,.16,fw.y)*step(7.,TR);if(pal)gu=max(gu,ln(fract((v-eg)/fh+.5)-.5,.12/fh,fw.y/fh)*step(eg,v)*step(v,E));
          float tg=step(E,v)*step(v,TR+.02);wall=mix(wall,zier*(tg>.5&&v<E+.22?mix(mix(.86,1.,step(.5,fract(u/.42))),.93,smoothstep(.08,.25,fw.x)):1.),max(gu,tg*step(7.,TR))*(1.-m));sch*=1.-.45*ln(v-E+.18,.2,fw.y)*step(7.,TR);m*=1.-max(gu,tg);
          if((r2<${alt?'.35':'.06'}||pal)&&W>6.){float ec=step(min(u,W-u),.42+.22*step(.5,fract(v/.9)));wall=mix(wall,zier*mix(.8,1.,ln(fract(v/.45)-.5,.45,fw.y/.45)),ec*(1.-m)*.9);}
        }else if(st==4.){ // Kirchen: hohe Fenster zwischen Strebepfeilern
          wall=k<1.5?${ZIEGEL}:k<2.5?${GELB}:${WEISS};float go=k<1.5?1.:0.,hoch=step(36.,TR),N=max(1.,floor(W/6.4+.3)),bw=W/N,y0=hoch>.5?mod(v,15.):v,H=hoch>.5?15.:max(TR,3.);vec2 q=vec2((fract(u/bw)-.5)*bw,y0-H*.52),h=vec2(min(1.25,bw*.22),H*.29);float weit=smoothstep(.2,.55,fw.x/bw);
          vec3 zier=k<1.5?vec3(.50,.27,.18):wall*1.22;if(W>3.6&&TR>5.5&&v<TR){float a=bog(q,h,fw,go),b=bog(q+par*.5,h,fw,go),ra=bog(q,h+.28,fw,go);wall=mix(wall,zier,ra*(1.-weit));wall=mix(wall,wall*.5,a*(1.-weit));m=mix(a*b,.2,weit);vec2 qi=q+par*.5;float sp=max(ln(qi.x,.07,fw.x),ln(fract(qi.y/1.9)-.5,.03,fw.y/1.9));m*=1.-sp*(1.-weit)*.9;glass=vec3(.05,.055,.07)*(.7+.6*hs(floor(qi/vec2(.6,.9))));}
          float lis=ln(fract(u/bw+.5)-.5,.48/bw,fw.x/bw);wall=mix(wall,zier,lis*.55);sch*=1.-.3*ln(fract(u/bw+.5)-.5-.62/bw,.14/bw,fw.x/bw);
          float fr=ln(v-TR+.45,.45,fw.y);wall=mix(wall,zier,fr);sch*=1.-.35*ln(v-TR+1.15,.25,fw.y);
          if(k<1.5)wall*=mix(mix(.86,1.08,hs(floor(vec2(u/.33+.5*floor(v/.15),v/.15)))),1.,smoothstep(.05,.25,fw.y));
        }else if(st==8.){ // Neues Rathaus: Spitzbogenlauben, gekuppelte Fenster, Maßwerkbrüstung
          wall=${SAND}*mix(1.,.86,step(.5,r2));float eg=6.,N=max(1.,floor(W/4.1+.3)),bw=W/N,E=TR-1.3,M=max(1.,floor((E-eg)/4.9+.3)),fh=max((E-eg)/M,1.);vec3 zier=wall*1.32;float weit=smoothstep(.16,.45,max(fw.x/bw,fw.y/fh));
          if(W>2.4&&v<eg){vec2 q=vec2((fract(u/bw)-.5)*bw,v-2.4),h=vec2(bw*.36,2.75);float a=bog(q,h,fw,1.),b=bog(q+par*1.2,h,fw,1.);wall=mix(wall,zier,bog(q,h+.25,fw,1.));wall=mix(wall,wall*.35,a);m=a*b*.9;}
          else if(W>2.4&&v<E){vec2 g=vec2(u/bw,(v-eg)/fh),c=floor(g),q=(fract(g)-.5)*vec2(bw,fh);vec2 h=vec2(.40,fh*.30),q2=vec2(abs(q.x)-.56,q.y+.25);float a=bog(q2,h,fw,1.),b=bog(vec2(abs(q.x+par.x*.35)-.56,q2.y+par.y*.35),h,fw,1.),ra=bog(q-vec2(0.,.15),vec2(1.24,fh*.44),fw,1.),au=length(q-vec2(0.,fh*.30));
            wall=mix(wall,zier,ra*(1.-weit)*.8+.3*weit);sch*=1.-.35*(bog(q-vec2(0.,.15),vec2(1.42,fh*.44+.16),fw,1.)-ra)*(1.-weit);float ro=1.-smoothstep(.24,.27+fw.x,au);wall=mix(wall,wall*.4,max(a,ro)*(1.-weit));m=mix(max(a*b,ro*.8),.26,weit);
            float fi=bx(vec2(abs(q.x)-bw*.5,q.y),vec2(.24,fh*.36),fw);wall=mix(wall,wall*.72,fi*step(.4,fract(g.y*2.))*(1.-weit));}
          float gu=ln(fract((v-eg)/fh+.5)-.5,.2/fh,fw.y/fh)*step(eg-.3,v)*step(v,E);wall=mix(wall,zier,gu*(1.-m));
          if(v>E&&v<=TR+.05){m=0.;float mw=ln(length(vec2((fract(u/.9)-.5)*.9,v-E-.6))-.3,.09,fw.x);wall=mix(wall*.45,zier,mix(max(mw,max(ln(v-E,.14,fw.y),ln(v-TR,.16,fw.y))),.55,smoothstep(.1,.4,fw.x)));}
          wall*=mix(.88,1.06,rausch(vT/vec2(.8,.4)));
        }else if(st==9.){ // Säulenhalle
          wall=vec3(.56,.51,.42);float N=max(1.,floor(W/3.9+.5)),bw=W/N,E=TR-2.6,x=(fract(u/bw)-.5)*bw,R=.72*mix(1.,.86,clamp(v/max(E,1.),0.,1.));if(W>3.7&&v<E&&v>1.){float c=ln(x,R,fw.x),cx=clamp(x/R,-1.,1.);vec3 cn=normalize(Tn*cx+n*sqrt(1.-cx*cx));float kap=step(E-.9,v)*ln(x,1.05,fw.x);
            vec3 hin=wall*.20*(.6+.6*rausch(vT*.4));sch=mix(.55,mix(.35,1.35,max(dot(cn,sunD),0.)/max(dot(n,sunD),.35)),max(c,kap));sch=min(sch,1.25);wall=mix(hin,wall*mix(1.,.82,step(.5,fract(cx*4.))*c*(1.-kap)*step(fw.x,.12)),max(c,kap));}
          else if(v>E&&v<TR){wall*=mix(.78,1.05,step(.18,abs(fract((v-E)/1.3)-.5)));}else if(v>=TR)wall*=mix(.74,.92,rausch(vT*vec2(1.3,.9)));
        }else if(st==11.){ // Stadttore
          wall=mix(vec3(.52,.40,.27),${ZIEGEL}*1.25,.35+.3*rausch(vT*.35));vec2 g=vT/vec2(4.2,5.2),q=(fract(g)-.5)*vec2(4.2,5.2);float an=step(.45,hs(floor(g)+S0))*step(5.,v),a=bog(q,vec2(.42,.9),fw,0.);m=a*bog(q+par*.5,vec2(.42,.9),fw,0.)*an;wall=mix(wall,wall*.5,a*an);wall=mix(wall,wall*1.3,ln(v-TR+.35,.35,fw.y));wall*=mix(.9,1.06,hs(floor(vT/vec2(.7,.35))));
        }else if(st==12.){ // Olympisches Dorf: heller Beton, durchlaufende Balkone mit Brüstung
          wall=mix(vec3(.56,.55,.52),vec3(.50,.47,.41),r);float bw=5.6,fh=2.9;vec2 g=vec2(u/bw,v/fh),c=floor(g),f=fract(g)*vec2(bw,fh);float id=hs(c+S0),weit=smoothstep(.25,.7,max(fw.x/bw,fw.y/fh)),off=clamp((f.y-1.05)/fw.y+.5,0.,1.)*clamp((2.62-f.y)/fw.y+.5,0.,1.)*ln(f.x-bw*.5,bw*.5-.14,fw.x);if(W<3.)off=0.;
          vec2 q=f+par*1.3;float gl=step(abs(q.x-bw*.5),bw*.5-.5)*step(q.y,2.35);m=mix(off*gl*.8,.38,weit);wall=mix(wall,wall*.45,off*(1.-weit));wall=mix(wall,mix(vec3(.20,.30,.12),vec3(.45,.20,.08),step(.8,id)),ln(f.y-1.08,.12,fw.y)*step(.35,hs(vec2(floor(u/.7),c.y)))*(1.-weit)*.8*step(3.,W));sch*=1.-.25*ln(f.y-.05,.08,fw.y);glass=mix(glass,vec3(.40,.37,.30),step(.55,id)*.5);
        }else if(st==13.){ // glatte Quaderwände, Nischen
          wall=vec3(.55,.50,.41);vec2 g=vec2(vT.x/1.5+.5*step(.5,fract(vT.y/1.4)),vT.y/.7),fg=fract(g);wall*=mix(.92,1.05,hs(floor(g)))*mix(1.,.8,(1.-ln(fg.y-.5,.46,fw.y/.7)*ln(fg.x-.5,.48,fw.x/1.5))*(1.-smoothstep(.1,.35,fw.y)));
          wall=mix(wall,wall*1.2,ln(v-TR+.6,.55,fw.y));sch*=1.-.35*ln(v-TR+1.35,.25,fw.y);float N=floor(W/6.5);if(N>.5&&TR<20.){float bw=W/N;vec2 q=vec2((fract(u/bw)-.5)*bw,v-TR*.45);float a=bog(q,vec2(.85,2.1),fw,0.);wall=mix(wall,wall*mix(.45,.8,bog(q+par*.5,vec2(.85,2.1),fw,0.)),a);wall=mix(wall,wall*1.2,bx(q-vec2(0.,2.6),vec2(1.3,.16),fw));}
        }else if(st==14.){ // Feldherrnhalle: drei weite Bögen
          wall=vec3(.55,.49,.38);float N=max(1.,floor(W/10.5+.4)),bw=W/N,H=TR-4.;vec2 q=vec2((fract(u/bw)-.5)*bw,v-H*.5),h=vec2(bw*.39,H*.5);float a=bog(q,h,fw,0.);if(W>8.){wall=mix(wall,wall*1.15,bog(q,h+.5,fw,0.));vec2 qi=q+par*5.;wall=mix(wall,wall*mix(.22,.42,bog(qi,h,fw,0.)*(.6+.4*step(.0,qi.y))),a);sch=mix(sch,.5,a);}
          wall=mix(wall,wall*1.2,max(ln(v-TR+.4,.4,fw.y),ln(v-TR+3.,.2,fw.y)));
        }else{ // Büros, Hallen, Glasbauten
          vec2 cell=vec2(1.9,3.4),win=vec2(.78,.52);float D=.16;
          if(st==1.){wall=mix(vec3(.50,.48,.43),vec3(.34,.35,.36),r);if(r2>.6){cell=vec2(3.1,3.5);win=vec2(.62,.56);wall=mix(vec3(.55,.50,.40),vec3(.42,.32,.24),r3);}else if(r2>.35){win=vec2(1.1,.46);}}
          if(st==2.){cell=vec2(1.6,3.5);win=vec2(.86,.6);wall=vec3(.50,.49,.46);}
          if(st==3.){cell=vec2(6.,7.);win=vec2(.8,.22);wall=vec3(.50,.52,.53)*(.8+.3*r);wall*=mix(.86,1.,ln(fract(u/.5)-.5,.4,fw.x/.5));}
          if(st==5.){cell=vec2(2.4,3.9);win=vec2(.88,.44);wall=vec3(.52,.55,.58);D=.4;}
          if(st==6.){cell=vec2(1.35,3.7);win=vec2(.93,.93);wall=vec3(.26,.30,.34);glass=vec3(.07,.11,.14);D=.05;}
          vec2 g=vT/cell,f=(fract(g)-.5)*cell,hh=win*cell*.5;float weit=smoothstep(.3,.8,max(fw.x/cell.x,fw.y/cell.y)),a=bx(f,hh,fw),b=bx(f+par*D,hh,fw),id=hs(floor(g)+S0);
          m=mix(a*b,min(win.x,1.)*win.y,weit);wall=mix(wall,wall*.5,a*(1.-weit));if(st==1.||st==2.){float sto=step(.62,id)*step(hh.y*(1.-1.6*fract(id*9.)),f.y);glass=mix(glass*(.6+.9*id),vec3(.42,.41,.38),sto*.7*(1.-weit));wall=mix(wall,wall*1.15,ln(v-TR+.3,.3,fw.y));}else glass*=.7+.6*id*(1.-weit);
        }
        wall*=mix(.90,1.05,rausch(vec2(u*.35+S0,v*.12)))*mix(.93,1.03,rausch(vT*1.7));
        if(TR>4.)wall*=mix(.80,1.,smoothstep(0.,1.6,v));`;
