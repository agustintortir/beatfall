// Todo en "unidades de diseño": el bloque de vidrio mide 960 x 600, y hacia abajo.
export const QUAD = `#version 300 es
in vec2 a; out vec2 vUv;
void main(){ vUv=a*.5+.5; gl_Position=vec4(a,0.,1.); }`;

const HEAD = `#version 300 es
precision highp float; precision highp sampler2D;
`;

/* Superficie: h (altura, m) y v = dh/dt (m/s).
   Ondas de gravedad + capilares en agua de profundidad H:
     v_t = g·H·∇²h − (σH/ρ)·∇⁴h + ν·∇²v − k·v
   Su relación de dispersión es ω² = gH·k² + (σH/ρ)·k⁴: las ondas cortas viajan más rápido,
   por eso delante de cada gota corre un anillo fino. Bordes con MIRRORED_REPEAT = pared rígida. */
export const STEP = HEAD + `
in vec2 vUv; out vec2 o;
uniform sampler2D uS; uniform vec2 uPx; uniform float uGH,uB,uNu,uK,uDt,uDx;
vec2 s(float x,float y){ return texture(uS,vUv+vec2(x,y)*uPx).rg; }
void main(){
  vec2 c=s(0.,0.);
  vec2 n1=s(1.,0.)+s(-1.,0.)+s(0.,1.)+s(0.,-1.);
  float d=s(1.,1.).x+s(-1.,1.).x+s(1.,-1.).x+s(-1.,-1.).x;
  float n2=s(2.,0.).x+s(-2.,0.).x+s(0.,2.).x+s(0.,-2.).x;
  float i2=1./(uDx*uDx);
  float dv=s(1.,1.).y+s(-1.,1.).y+s(1.,-1.).y+s(-1.,-1.).y;
  vec2 lap=(4.*n1+vec2(d,dv)-20.*c)*i2/6.;                     // 9 puntos: igual en todas las direcciones
  float bi=(20.*c.x-8.*n1.x+2.*d+n2)*i2*i2;
  vec2 e=min(vUv,1.-vUv)/uPx*uDx; float w=max(1.-min(e.x,e.y)/.030,0.);   // la orilla absorbe: sin eco no se arma una cuadrícula
  float v=c.y+uDt*(uGH*lap.x-uB*bi+uNu*lap.y-(uK+15.*w*w)*c.y);
  o=vec2(c.x+uDt*v,v);
}`;

/* Impulsos. Cada fuente es un golpe de presión gaussiano: la ecuación recibe su laplaciano,
   cuya integral es cero, así que el volumen de agua se conserva.
   uA: cambio de velocidad del recipiente (al arrastrar la ventana) → oleaje contra las paredes. */
export const FORCE = HEAD + `
in vec2 vUv; out vec2 o;
uniform sampler2D uS; uniform vec2 uSize; uniform vec4 uSrc[32]; uniform int uN; uniform vec2 uA; uniform float uH;
void main(){
  vec2 c=texture(uS,vUv).rg, p=vUv*uSize;
  for(int i=0;i<uN;i++){
    vec2 q=p-uSrc[i].xy; float R=uSrc[i].z, r=dot(q,q)/(2.*R*R);
    if(r<12.) c.y-=uSrc[i].w*(1.-r)*exp(-r);
  }
  const float w=.010;
  vec2 lo=exp(-p/w)/w, hi=exp(-(uSize-p)/w)/w;
  c.y+=uH*dot(uA,lo-hi);
  c=clamp(c,vec2(-.02,-2.),vec2(.02,2.));
  o=c;
}`;

/* Alturas → pendientes, en una textura filtrable. */
export const RESOLVE = HEAD + `
in vec2 vUv; out vec4 o;
uniform sampler2D uS; uniform vec2 uPx; uniform float uDx,uT,uAmb;
float h(float x,float y){ return texture(uS,vUv+vec2(x,y)*uPx).r; }
void main(){
  float l=h(-1.,0.),r=h(1.,0.),t=h(0.,-1.),b=h(0.,1.),c=h(0.,0.);
  vec2 g=vec2(r-l,b-t)/(2.*uDx);
  g/=sqrt(1.+dot(g,g)/.15);                                    // una ola real rompe antes de ponerse vertical
  vec2 q=vUv*vec2(9.34,5.74); float a=q.x*1.1+q.y*.7+uT*.42, d=q.x*-.8+q.y*1.5-uT*.33, e=q.x*.5-q.y*2.1+uT*.51, f=q.x*2.3+q.y*1.2-uT*.60;
  g+=uAmb*(vec2(1.1,.7)*cos(a+.6*sin(d))+vec2(-.8,1.5)*cos(d+.5*sin(f))+vec2(.5,-2.1)*.7*cos(e+.7*sin(a))+vec2(2.3,1.2)*.45*cos(f));
  o=vec4(c*1000.,g,(l+r+t+b-4.*c)/uDx);
}`;

/* Cáusticas: una malla de rayos entra por la superficie, se refracta y llega al fondo.
   La luz de cada celda se reparte en el área que le toca al caer. */
export const CAUSTIC_V = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 a; out vec2 vOld,vNew; uniform sampler2D uR; uniform vec2 uSizeU; uniform float uDepth,uIor;
void main(){
  vec4 w=textureLod(uR,a,0.);
  vec3 n=normalize(vec3(-w.yz,1.));
  vec3 L=refract(normalize(vec3(.30,.38,-1.)),n,1./uIor);
  vec3 L0=refract(normalize(vec3(.30,.38,-1.)),vec3(0.,0.,1.),1./uIor);
  vOld=a*uSizeU;
  vNew=vOld+(L.xy/-L.z-L0.xy/-L0.z)*uDepth;
  gl_Position=vec4(vNew/uSizeU*2.-1.,0.,1.);
}`;
export const CAUSTIC_F = HEAD + `
in vec2 vOld,vNew; out vec4 o; uniform vec3 uCh;
void main(){
  float A=abs(determinant(mat2(dFdx(vOld),dFdy(vOld)))), B=abs(determinant(mat2(dFdx(vNew),dFdy(vNew))));
  o=vec4(uCh*min(A/max(B,1e-4),7.),1.);
}`;

/* El sol no es un punto: su tamaño difumina las cáusticas. Dos pasadas gaussianas. */
export const BLUR = HEAD + `
in vec2 vUv; out vec4 o; uniform sampler2D uS; uniform vec2 uD;
void main(){
  vec3 c=texture(uS,vUv).rgb*.2270270;
  c+=(texture(uS,vUv+uD*1.3846154).rgb+texture(uS,vUv-uD*1.3846154).rgb)*.3162162;
  c+=(texture(uS,vUv+uD*3.2307692).rgb+texture(uS,vUv-uD*3.2307692).rgb)*.0702703;
  o=vec4(c,1.);
}`;

export const GLASS = HEAD + `
in vec2 vUv; out vec4 o;
uniform vec2 uRes,uOrg,uTex; uniform float uPxU,uT,uMix,uTileA,uTileB,uBass,uPlay,uShine,uVol,uVolOn,uProg,uProgOn,uBarR,uVolR,uHotA,uDrag,uGlow,uWave,uSheen,uLyrA,uEqOn;
uniform float uEq[24]; uniform vec2 uPar; uniform sampler2D uLyr;
uniform vec3 uRad,uBeadR; uniform vec4 uHot,uCtl; uniform vec2 uFront;
uniform vec3 cDeep,cMid,cAcc,cLite;
uniform vec4 uFly[12]; uniform int uFlyN; uniform int uQ;
uniform sampler2D uR,uC,uCovA,uCovB,uBedA,uBedB,uUiA,uUiB,uTime;

const vec2 B=vec2(960.,600.), C=B*.5; const float WALL=13., CAM=1500., D=150., DT=104.;
const vec2 TILE=vec2(206.,206.); const float TH=142.;
const vec4 BAR=vec4(64.,526.,868.,526.), VOL=vec4(912.,470.,912.,214.), LY=vec4(410.,240.,480.,246.);

float rr(vec2 p,vec2 h,float r){ vec2 q=abs(p)-h+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
float outer(vec2 p){ return rr(p-C,C,36.); }
float inner(vec2 p){ return rr(p-C,C-WALL,25.); }
float seg(vec2 p,vec2 a,vec2 b){ vec2 d=b-a; return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.)); }
float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
vec3 lin(vec3 c){ return c*c*(c*.305306+.682171)+c*.012523; }
vec3 enc(vec3 c){ return max(1.055*pow(max(c,0.),vec3(.4166667))-.055,0.); }
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }

// B-spline bicúbica con 4 lecturas: pendientes suaves aunque la malla física sea más gruesa que la pantalla.
vec4 water(vec2 p){
  vec2 uv=(p-WALL)/(B-2.*WALL)*uTex-.5, f=fract(uv), i=uv-f;
  vec2 f2=f*f,f3=f2*f, w0=(1.-3.*f+3.*f2-f3)/6., w1=(4.-6.*f2+3.*f3)/6., w3=f3/6., w2=1.-w0-w1-w3;
  vec2 g0=w0+w1,g1=w2+w3, a=(i-.5+w1/g0)/uTex, b=(i+1.5+w3/g1)/uTex;
  return g0.y*(g0.x*texture(uR,a)+g1.x*texture(uR,vec2(b.x,a.y)))+g1.y*(g0.x*texture(uR,vec2(a.x,b.y))+g1.x*texture(uR,b));
}
// Frente de cambio de tema: sale de la tapa y barre el bloque.
float turn(vec2 p){ return uMix>=1.?1.:smoothstep(-90.,90.,uMix*1050.-90.-length(p-uFront)); }
vec3 bed(vec2 q,float m){
  vec2 uv=clamp(q/B,.01,.99);
  vec3 a=lin(texture(uBedB,uv).rgb); if(m<1.) a=mix(lin(texture(uBedA,uv).rgb),a,m);
  return a;
}
vec3 caus(vec2 q){ return texture(uC,(q-WALL)/(B-2.*WALL)).rgb; }

// Color de lo que ve un rayo que entra al agua en p con dirección r.
vec3 scene(vec2 p,vec3 r){
  vec2 s=r.xy/max(-r.z,.15)+uPar, qF=p+s*D; float m=turn(p);
  float e=inner(qF), wall=smoothstep(-.9,.9,e*uPxU); vec3 col=vec3(0.),cw=col;
  if(wall<1.){
    vec3 k=caus(qF);
    col=bed(qF,m)*(.16+.90*k+.22*max(k-1.,0.));
    col+=cAcc*max(k-1.15,0.)*.15;
    col*=.42+.58*smoothstep(0.,110.,-e);                       // sombra de contacto con las paredes
    vec2 aF=C+(qF-C)/(1.+D/1995.);
    float sh=rr(aF-TILE-vec2(13.,17.),vec2(TH),12.);
    col*=1.-.62*mix(uTileA,uTileB,m)*smoothstep(34.,-26.,sh);
    float ha=max(rr(aF-TILE,vec2(TH),12.),0.);                 // la tapa ilumina el agua que la rodea, al pulso del tema
    col+=mix(cAcc,cLite,.25)*mix(uTileA,uTileB,m)*(exp(-ha/16.)*.10+exp(-ha/52.)*.09)*(.25+uGlow);
  }
  if(wall>0.){
    float a=0.,b=1.; for(int i=0;i<5;i++){ float t=(a+b)*.5; if(inner(p+s*D*t)<0.) a=t; else b=t; }
    vec2 q=p+s*D*a; vec3 k=caus(mix(q,C,.05));
    float up=1.-a; vec3 bq=bed(mix(q,C,.06),m);
    cw=bq*(.16+.50*a+.62*up*up*up)*(.35+.75*k)+mix(cAcc,cLite,.5)*(.20*pow(up,7.)+.035*up*max(k,0.));
  }
  col=mix(col,cw,wall);
  vec2 aT=C+(p+s*DT-C)/(1.+DT/1995.); float td=rr(aT-TILE,vec2(TH),10.), on=mix(uTileA,uTileB,m);
  if(td<1.5&&on>.003){
    vec2 uv=(aT-TILE)/(2.*TH)+.5;
    vec3 c=lin(texture(uCovB,uv).rgb); if(m<1.) c=mix(lin(texture(uCovA,uv).rgb),c,m);
    vec3 k=caus(p+s*DT);
    c*=.44+.58*k; c+=(max(k-1.1,0.))*.12;
    c+=cLite*.5*smoothstep(-2.2,-.2,td)*(.25+.75*smoothstep(80.,-160.,(aT.x-TILE.x)+(aT.y-TILE.y)));
    float sw=(uv.x*.8+uv.y*.6)-mix(-.35,1.75,uSheen); c+=cLite*.30*exp(-sw*sw*70.)*step(.001,uSheen);   // destello al llegar la tapa nueva
    col=mix(col,c,on*smoothstep(.8,-.8,td));
  }
  return col*exp(-(1.-cMid*.8-.1)*.16*length(vec3(s,1.)));     // el agua absorbe según el color del disco
}
vec3 look(vec2 p,vec3 d,vec3 n,float disp){
  if(uQ<1) return scene(p,refract(d,n,1./1.333));
  return vec3(scene(p,refract(d,n,1./(1.333-disp))).r,scene(p,refract(d,n,1./1.333)).g,scene(p,refract(d,n,1./(1.333+disp))).b);
}
// Estudio de foto: una luz suave arriba a la izquierda, otra alargada a la derecha y cielo tenue.
vec3 env(vec3 r,vec2 o,float big){
  vec2 a=(r.xy/max(r.z,.12)-o)*mix(1.,.25,big);
  // Luces redondas y difusas: una fuente rectangular se vería como un cuadradito en cada ola.
  vec2 q=a-vec2(-.27,-.34); float w=exp(-dot(q,q)/.0060)+.10*exp(-dot(q,q)/.040);
  vec2 u=(a-vec2(.44,.24))/vec2(.055,.20); float t=exp(-dot(u,u));
  return vec3(1.,.985,.96)*w*mix(46.,2.,big)+cLite*t*mix(10.,1.5,big)+mix(cMid,cLite,.4)*1.1*smoothstep(.06,.9,length(a));
}
vec3 shade(vec2 p,vec3 n,float disp,float gloss,float big){
  vec3 d=normalize(vec3(p-C,-CAM));
  float f=.02+.98*pow(1.-clamp(dot(-d,n),0.,1.),5.);
  return look(p,d,n,disp)*(1.-f)+env(reflect(d,n),(p-C)/CAM,big)*f*gloss;
}
float blob(vec2 p){
  vec2 q=p-uCtl.xy;
  float a=length(q)-uRad.x, l=length(q+vec2(uCtl.z,0.))-uRad.y, r=length(q-vec2(uCtl.z,0.))-uRad.z;
  return smin(smin(a,l,uCtl.w),r,uCtl.w);
}
// Gota apoyada sobre el vidrio: domo de agua que funciona como lente.
void dome(inout vec3 n,inout float k,vec2 g,float d,float R){
  float t=clamp(-d/R,0.,1.), z=sqrt(max(1.-(1.-t)*(1.-t),.0));
  vec3 m=normalize(vec3(g*(1.-t)*.86/max(z,.30)+n.xy*.3,1.));
  float c=smoothstep(.6,-.6,d*uPxU); n=normalize(mix(n,m,c)); k=max(k,c);
}
float icon(vec2 p){
  vec2 q=p-uCtl.xy; float s=uRad.x/33.; q/=s;
  float bars=rr(vec2(abs(q.x)-5.4,q.y),vec2(2.1,9.6),1.4);
  vec2 t=q-vec2(1.6,0.); t.y=abs(t.y); float tri=max(dot(t,vec2(.5145,.8575))-5.1,-t.x-7.2)-1.1;
  float d=mix(tri,bars,uPlay)*s;
  vec2 a=p-uCtl.xy-vec2(uCtl.z,0.), b=p-uCtl.xy+vec2(uCtl.z,0.); a.y=abs(a.y); b.y=abs(b.y);
  float sa=uRad.z/20., sb=uRad.y/20.;
  d=min(d,seg(a,vec2(3.2,0.)*sa,vec2(-2.4,5.8)*sa)-.95);
  d=min(d,seg(b,vec2(-3.2,0.)*sb,vec2(2.4,5.8)*sb)-.95);
  return d;
}
void main(){
  vec2 p=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uPxU-uOrg;
  float dO=outer(p), aa=.75/uPxU;
  if(dO>aa){                                                   // fuera del bloque: sombra y luz que lo atraviesa
    float s=rr(p-C-vec2(0.,15.),C-10.,40.);
    float sh=.50*exp(-max(s,0.)*max(s,0.)/520.)+.20*exp(-max(dO,0.)/5.);
    vec2 q=clamp(p-vec2(0.,26.),vec2(30.),B-30.);
    float g=exp(-max(rr(p-C-vec2(0.,20.),C-26.,40.),0.)/13.)*smoothstep(B.y-60.,B.y+14.,p.y);
    vec3 gl=enc(mix(cAcc,cLite,.35)*dot(caus(q),vec3(.33))*.30)*g*.55;
    float fade=smoothstep(0.,14.,min(min(p.x+uOrg.x,p.y+uOrg.y),min(uRes.x/uPxU-uOrg.x-p.x,uRes.y/uPxU-uOrg.y-p.y)));
    sh=clamp(sh*(1.-g*.45)*fade,0.,1.); o=vec4(gl*fade,sh); return;
  }
  vec2 e=vec2(.6,0.); vec2 gO=normalize(vec2(outer(p+e)-outer(p-e),outer(p+e.yx)-outer(p-e.yx))+1e-6);
  float dI=inner(p), light=dot(gO,normalize(vec2(-.55,-.83)));
  vec3 col; float alpha=1.;
  if(dI>0.){                                                   // pared de vidrio macizo
    float t=clamp(-dO/WALL,0.,1.);
    vec3 n=normalize(vec3(gO*pow(1.-t,1.6)*1.15,1.));
    vec2 q=p-gO*mix(74.,20.,t);                                // el canto muestra el interior comprimido y espejado
    vec3 d=normalize(vec3(q-C,-CAM));
    vec4 w=water(q);
    col=scene(q,refract(d,normalize(vec3(-w.yz*.8-gO*.12,1.)),1./1.5))*(.62+.5*t)+cMid*.05;
    col+=env(reflect(normalize(vec3(p-C,-CAM)),n),(p-C)/CAM,1.)*(.035+.16*pow(1.-n.z,2.))*.6;
    float edge=smoothstep(2.1,.3,-dO), lip=smoothstep(3.6,1.2,-dO)*.35;
    col+=mix(cLite,vec3(1.),.6)*(edge+lip)*(.10+.85*pow(max(light,0.),1.5)+.42*pow(max(-light,0.),2.5));
    float in1=smoothstep(1.9,.4,dI); col+=mix(cLite,vec3(1.),.5)*in1*(.05+.30*pow(max(-light,0.),1.4)+.12*max(light,0.));
    col+=cAcc*uDrag*(.25+.5*t);
    alpha=mix(.84,.985,smoothstep(0.,.8,t));
  } else {
    vec4 w=water(p); vec2 sl=w.yz;
    float men=exp(dI/5.5);                                     // menisco: el agua trepa por la pared
    vec3 n=normalize(vec3(-sl+gO*-.55*men*men,1.)); float disp=.012, gloss=1., k=0.;
    float b=blob(p), sh=0.;
    // progreso y volumen: canaletas talladas en el vidrio
    float px=mix(BAR.x,BAR.z,uProg), vy=mix(VOL.y,VOL.w,uVol);
    float by=BAR.y+uWave*sin(p.x*.105-uT*2.6)*smoothstep(BAR.x,BAR.x+34.,p.x)*smoothstep(px-4.,px-44.,p.x);   // lo ya escuchado ondula
    float dB=(p.x<px?seg(vec2(p.x,p.y-by+BAR.y),BAR.xy,BAR.zw):seg(p,BAR.xy,BAR.zw))-uBarR, dV=seg(p,VOL.xy,VOL.zw)-uVolR;
    vec2 beadP=vec2(px,BAR.y), beadV=vec2(VOL.x,vy);
    float bp=length(p-beadP)-uBeadR.x, bv=length(p-beadV)-uBeadR.y;
    float cB=smoothstep(aa,-aa,dB)*uProgOn, cV=smoothstep(aa,-aa,dV)*uVolOn;
    if(cB>0.) n=normalize(n+vec3(0.,-clamp((p.y-by)/uBarR,-1.,1.)*.75*cB,0.));
    if(cV>0.) n=normalize(n+vec3(-clamp((p.x-VOL.x)/uVolR,-1.,1.)*.75*cV,0.,0.));
    if(b<30.){
      sh=max(sh,.42*smoothstep(20.,-6.,blob(p-vec2(5.,8.))));
      if(b<1.){ vec2 g=vec2(blob(p+e)-blob(p-e),blob(p+e.yx)-blob(p-e.yx))/1.2; dome(n,k,g,b,min(uRad.x*.92,30.)); }
    }
    if(uProgOn>.01&&bp<1.) dome(n,k,(p-beadP)/max(length(p-beadP),.01),bp+(1.-uProgOn)*9.,uBeadR.x);
    if(uVolOn>.01&&bv<1.) dome(n,k,(p-beadV)/max(length(p-beadV),.01),bv+(1.-uVolOn)*9.,uBeadR.y);
    sh=max(sh,.35*uProgOn*smoothstep(7.,-3.,length(p-beadP-vec2(2.,4.))-uBeadR.x));
    sh=max(sh,.35*uVolOn*smoothstep(7.,-3.,length(p-beadV-vec2(2.,4.))-uBeadR.y));
    for(int i=0;i<uFlyN;i++){                                  // gotitas que saltan del impacto
      vec4 f=uFly[i]; vec2 c=C+(f.xy-C)*(1.+f.z/CAM); vec2 q=p-c; float R=f.w*(1.+f.z/500.), dd=length(q)-R;
      if(dd<1.) dome(n,k,q/max(length(q),.01),dd,R);
      sh=max(sh,.30*smoothstep(R+3.+f.z*.12,0.,length(p-f.xy-vec2(.3,.4)*f.z)));
    }
    disp=mix(disp,.020,k); gloss=mix(uShine,1.25,k)*(1.-3.6*k*(1.-k));
    col=shade(p,n,disp,gloss,k);
    col*=1.-sh*(1.-k);
    if(k>0.){                                                  // las gotas juntan luz del lado opuesto
      float rim=1.-n.z, a=dot(normalize(n.xy+1e-5),normalize(vec2(.55,.83)));
      col+=mix(cAcc,cLite,.55)*k*smoothstep(.12,.42,rim)*smoothstep(.1,1.,a)*.34; col*=1.-.30*k*smoothstep(.16,.45,rim)*smoothstep(.2,-1.,a);
      vec2 h=n.xy/max(n.z,.2)-vec2(-.58,-.80); h=vec2(h.x*.81-h.y*.58,h.x*.58+h.y*.81)/vec2(.40,.17);   // brillo de la ventana, siempre junto al borde
      col+=vec3(1.,.985,.96)*.62*exp(-dot(h,h)*1.3)*smoothstep(.6,1.,k)+cMid*k*.05;
    }
    // luz líquida dentro de las canaletas
    vec3 liq=mix(cAcc,cLite,.38)*(1.15+.55*uBass);
    float fB=smoothstep(.8,-.8,p.x-px), fV=smoothstep(-.8,.8,p.y-vy);
    col=mix(col,col*.62+cLite*.035,cB*(1.-k)); col=mix(col,col*.62+cLite*.035,cV*(1.-k));
    float yb=(p.y-by)/uBarR, xv=(p.x-VOL.x)/uVolR;
    col=mix(col,liq*(.80-.35*yb)+vec3(1.)*.35*smoothstep(.35,.0,abs(yb+.45)),cB*fB*(1.-k)*.94);
    col=mix(col,liq*(.80-.35*xv)+vec3(1.)*.35*smoothstep(.35,.0,abs(xv+.45)),cV*fV*(1.-k)*.94);
    float gB=seg(p,BAR.xy,beadP+vec2(.01,0.)), gV=seg(p,VOL.xy,beadV-vec2(0.,.01));
    col+=cAcc*(exp(-gB/8.)*uProgOn+exp(-gV/8.)*uVolOn)*(.16+.26*uBass)*(1.-k);
    // espectro: 24 cápsulas de luz entre la tapa y los controles
    if(uEqOn>.003&&abs(p.y-374.)<22.&&p.x>58.&&p.x<354.){
      float cw=284./24., c=clamp(floor((p.x-64.)/cw),0.,23.), v=uEq[int(c)], hh=1.25+v*11.5;
      float de=rr(p-vec2(64.+(c+.5)*cw,374.),vec2(1.6,hh+.4),1.6), body=smoothstep(.7,-.7,de*uPxU);
      col=mix(col,mix(cAcc,cLite,.35+.55*v)*(.55+.55*v),body*uEqOn*(.34+.56*v)*(1.-k)); col+=cAcc*exp(-max(de,0.)/4.)*v*.13*uEqOn*(1.-k);
    }
    // pictogramas grabados
    float ic=smoothstep(.75,-.75,icon(p)*uPxU)*step(b,0.);
    col=mix(col,vec3(.96),ic*.96);
    // tipografía: vive en la cara del vidrio; apenas se mueve con el agua
    vec2 tp=p+clamp(sl,-.5,.5)*1.5, uv=tp/B; float m=turn(p);
    vec4 ui=texture(uUiB,uv); float halo=textureLod(uUiB,uv+vec2(0.,1.5)/B,3.4).a;
    if(m<1.){ ui=mix(texture(uUiA,uv),ui,m); halo=mix(textureLod(uUiA,uv,3.4).a,halo,m); }
    if(tp.y>536.&&tp.y<576.){ vec2 tu=vec2(uv.x,(tp.y-536.)/40.); vec4 t=texture(uTime,tu); ui=ui+t*(1.-ui.a); halo=max(halo,textureLod(uTime,tu,2.6).a); }
    if(uLyrA>.003&&tp.x>LY.x&&tp.y>LY.y&&tp.x<LY.x+LY.z&&tp.y<LY.y+LY.w){   // la letra
      vec2 lu=(tp-LY.xy)/LY.zw; vec4 t=textureLod(uLyr,lu,0.)*uLyrA; float lh=textureLod(uLyr,lu+vec2(0.,1.5)/LY.zw,3.2).a*uLyrA, lg=textureLod(uLyr,lu,4.2).a*uLyrA;
      halo=max(halo,lh); ui=ui+t*(1.-ui.a); col+=mix(cAcc,cLite,.3)*smoothstep(.12,.55,lg)*(.05+.16*uGlow);
    }
    float hot=uHotA*smoothstep(7.,-5.,rr(p-uHot.xy,uHot.zw,9.));
    col*=1.-.62*clamp(halo*1.5,0.,1.);
    col+=cLite*hot*.028;
    float ta=min(ui.a*(1.+hot*.5),1.);
    vec3 tc=ui.a>0.?lin(clamp(ui.rgb/max(ui.a,.004),0.,1.)):vec3(1.);
    col=mix(col,tc,ta);
    col+=cAcc*uDrag*exp(dI/26.)*.5;
    col*=1.-.55*exp(dI/2.2)*(.5+.5*light);
  }
  col=mix(col,1.-exp(-(col-.72)/.28)*.28,step(.72,col));       // hombro suave en las altas luces
  col=enc(col)+(hash(gl_FragCoord.xy+fract(uT)*61.)-.5)/255.*1.4;
  alpha*=smoothstep(aa,-aa,dO);
  o=vec4(clamp(col,0.,1.)*alpha,alpha);
}`;
