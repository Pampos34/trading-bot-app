// Stars and planets seen from close by: exact spheres with air, relief and a boiling surface. The same drawing as in the trading app (app/solar/gl.js).
window.ORBS = (() => {
"use strict";
const HD=`#version 300 es
precision highp float;precision highp sampler3D;uniform vec2 res;uniform vec3 ro;uniform mat3 cam;uniform float fl,T;uniform vec2 shift;uniform sampler2D NZ;uniform sampler3D V;
float n3(vec3 p){return textureLod(V,p,0.).x;}float fb3(vec3 p){return n3(p)*.5+n3(p*2.03+.31)*.27+n3(p*4.1+.73)*.15+n3(p*8.3+.11)*.08;}
vec3 ray(vec2 f){vec2 u=(f-.5*res)/res.y-shift;return normalize(cam*vec3(u,fl));}
`;
const QV=`#version 300 es
in vec2 p;uniform vec4 box;void main(){gl_Position=vec4(mix(box.xy,box.zw,p*.5+.5),0,1);}`;
// a planet or a moon
const BF=HD+`out vec4 o;float sq(float x){return x*x;}uniform vec3 C,sunC;uniform float R,relief,atm,gas,heat,diss,cityN,auro,sunR,amb,det;uniform mat3 spin;uniform vec3 atmC,back;uniform sampler2D TX;uniform vec4 occ[5];uniform int no;uniform vec4 ring;uniform vec3 rn;uniform float ringB;uniform vec3 backD,tint,dissC;uniform float storm,warm,mono,halo;float hs(float x){return fract(sin(x*78.233)*43758.5453);}
vec4 tx(vec3 n,float l){n=spin*n;vec2 uv=vec2(atan(n.z,n.x)/6.28319+.5,.5-asin(clamp(n.y,-1.,1.))/3.14159);vec4 t=textureLod(TX,uv,l);return vec4(t.rgb*t.rgb,t.a);}
float shade(vec3 p,vec3 l,float ds){float s=1.;for(int i=0;i<5;i++){if(i>=no)break;vec3 k=occ[i].xyz-p;float t=dot(k,l);if(t<=0.||t>ds)continue;float d=length(k-l*t),w=max(sunR*t/ds,.0008);s*=smoothstep(occ[i].w-w,occ[i].w+w,d);}return s;}
float rg(float r){float x=(r-ring.x)/(ring.y-ring.x);if(x<0.||x>1.)return 0.;float a=textureLod(NZ,vec2(x*.9,.13),0.).x*.55+textureLod(NZ,vec2(x*3.7,.41),0.).x*.30+textureLod(NZ,vec2(x*13.,.77),0.).x*.22;a=smoothstep(.22,.78,a)*.9+.08;a*=smoothstep(0.,.05,x)*smoothstep(1.,.965,x);a*=1.-.93*smoothstep(.655,.665,x)*smoothstep(.725,.715,x);a*=1.-.8*smoothstep(.90,.905,x)*smoothstep(.922,.917,x);a*=mix(.35,1.,smoothstep(.08,.30,x));return a;}
vec4 ringAt(vec3 a,vec3 d,float tmin,float tmax){if(ring.y<=0.)return vec4(0);float dn=dot(d,rn);float t=dot(C-a,rn)/dn;if(t<tmin||t>tmax)return vec4(0);vec3 p=a+d*t;float r=length(p-C);float al=rg(r);if(al<=0.)return vec4(0);vec3 l=-p;float ds=length(l);l/=ds;vec3 k=C-p;float tk=dot(k,l);float sh=1.;if(tk>0.){float dd=length(k-l*tk);float w=max(sunR*tk/ds,.002);sh=smoothstep(R-w,R+w,dd);}
 float same=sign(dot(l,rn))*sign(-dn);float g=dot(d,l);float phase=same>0.?.75+.25*max(-g,0.):.22+1.9*pow(max(g,0.),8.);float x=(r-ring.x)/(ring.y-ring.x);vec3 c=mix(vec3(.62,.50,.38),vec3(.95,.86,.74),textureLod(NZ,vec2(x*2.3,.6),0.).y);float grain=.85+.3*textureLod(NZ,vec2(atan(dot(p-C,cross(rn,vec3(1,0,0))),dot(p-C,vec3(1,0,0)))*1.3+T*.02,x*9.),0.).x;
 al=clamp(1.-exp(-al*1.5/max(abs(dn),.12)),0.,.96);return vec4(c*sunC*phase*sh*ringB*grain*al,al);}
void main(){vec3 d=ray(gl_FragCoord.xy);vec3 oc=ro-C;float b=dot(oc,d),cc=dot(oc,oc)-R*R,D=b*b-cc;float px=(-b)/(fl*res.y);float h=sqrt(max(dot(oc,oc)-b*b,0.));vec3 col=vec3(0);float al=0.;float tS=1e9;
 vec3 L0=normalize(-C);
 if(h<R+px){float cov=clamp((R-h)/px+.5,0.,1.);float t=-b-sqrt(max(D,0.));tS=t;vec3 p=ro+d*t;vec3 n=normalize(p-C);vec3 l=-p;float ds=length(l);l/=ds;
  float lod=clamp(log2(px/R*330./max(dot(n,-d),.25)),0.,8.);vec4 a=tx(n,lod);a.rgb=mix(a.rgb,vec3(.12+1.0*dot(a.rgb,vec3(.35,.45,.20))),mono)*tint;vec3 N=n;
  if(relief>0.){vec3 e1=normalize(cross(n,abs(n.y)<.9?vec3(0,1,0):vec3(1,0,0))),e2=cross(n,e1);float e=max(.0022,px/R*.8);float h1=tx(normalize(n+e1*e),lod).a,h2=tx(normalize(n+e2*e),lod).a,h3=tx(normalize(n-e1*e),lod).a,h4=tx(normalize(n-e2*e),lod).a;vec3 g=(e1*(h1-h3)+e2*(h2-h4))/(2.*e)*relief*mix(.4,1.,smoothstep(.07,.010,px/R));
   if(det>0.){vec3 q=(spin*n)*3.1;float k=.012;float f0=fb3(q);g+=(e1*(fb3(spin*(n+e1*k*.4)*3.1)-f0)+e2*(fb3(spin*(n+e2*k*.4)*3.1)-f0))/(k*.4)*.020*det*smoothstep(.022,.004,px/R);}N=normalize(n-g);}
  float nl0=dot(n,l),nl=dot(N,l),nv=max(dot(n,-d),0.);float sh=shade(p,l,ds);
  if(ring.y>0.){float dn=dot(l,rn);float tr=dot(C-p,rn)/dn;if(tr>0.){float r=length(p+l*tr-C);sh*=1.-.82*rg(r);}}
  float lit;vec3 c=a.rgb;if(gas>0.){float w=.10;lit=max((nl0+w)/(1.+w),0.);lit*=lit*.35+.65*smoothstep(0.,.5,lit)+.0;lit*=mix(.55,1.,pow(nv,.45));c*=mix(vec3(1.),vec3(1.25,.72,.42),exp(-max(nl0,0.)*7.)*.75*(1.-mono));c=pow(c,vec3(1.08))*1.35;}
  else{lit=max(nl,0.)*smoothstep(-.06,.10,nl0);lit=mix(lit,lit/(lit+nv+.25)*1.35,.45);c*=1.5;}
  col=c*sunC*lit*sh*3.0+c*back*max(dot(n,backD),0.)+c*amb;
  if(atm>0.){float rim=pow(1.-nv,3.2);float day=smoothstep(-.22,.35,nl0);float fw=pow(max(dot(d,l),0.),5.);col=mix(col,atmC*sunC*day*(1.15+3.5*fw)*sh,clamp(rim*atm*.8,0.,.85)*smoothstep(-.3,.1,nl0));col+=atmC*sunC*rim*atm*day*sh*.35;}
  col+=atmC*halo*pow(1.-nv,2.6);      // a ring that also shows on the night side
  if(cityN>0.){vec3 q=spin*n;vec2 uv=vec2(atan(q.z,q.x)*max(.3,sqrt(1.-q.y*q.y)),asin(clamp(q.y,-1.,1.)));float g=0.;for(int k=0;k<3;k++){float s=26.*pow(1.9,float(k));vec2 c=floor(uv*s),f=fract(uv*s)-.5;vec2 h=fract(sin(vec2(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3)))+float(k))*43758.5453);float cl=smoothstep(.58,.80,textureLod(NZ,c/s*.42+.1,0.).x);float r=length(f-(h-.5)*.9);float w=max(.09,px/R*s*.8);g+=step(.62,h.x)*cl*(.3+1.4*textureLod(NZ,c*.173,0.).x)*exp(-r*r/(w*w))*(.4+h.y)*.0081/(w*w)*1.6;}col+=vec3(1.,.60,.24)*g*cityN*1.5*smoothstep(.04,-.16,nl0);}
  if(auro>0.){vec3 q=spin*n;float la=abs(q.y);float z=atan(q.z,q.x);float w=.88+.030*sin(z*3.+T*.5)+.05*(textureLod(NZ,vec2(z*.32+T*.02,.2),0.).x-.5);float k=exp(-sq((la-w)/.022))+.45*exp(-max(la-w,0.)*22.)*step(w,la);k*=.35+1.5*sq(textureLod(NZ,vec2(z*1.9+T*.07,T*.03),0.).x);col+=mix(vec3(.15,1.,.50),vec3(.55,.25,1.),smoothstep(0.,.08,la-w))*k*auro*.55*(.35+.9*smoothstep(.3,-.2,nl0))*(.6+1.2*(1.-nv));}
  if(storm>0.){vec3 q=spin*n;float f0=fb3(q*2.3);for(int k=0;k<3;k++){float tt=T*(1.1+.37*float(k))+float(k)*7.3,id=floor(tt),f=fract(tt);if(hs(id+float(k)*17.)<.45)continue;vec3 c=normalize(vec3(hs(id*1.3+float(k)),hs(id*2.1+float(k)*3.),hs(id*3.7+float(k)*5.))-.5);float d=1.-dot(q,c);float fl=exp(-f*9.)+.7*exp(-sq((f-.22)/.05));col+=vec3(.62,.74,1.25)*fl*storm*(exp(-d*70.)*2.4+exp(-d*9.)*.22)*(.35+1.5*f0)*smoothstep(.25,-.12,nl0);}}
  if(warm>0.)col+=vec3(1.2,.34,.07)*warm*(.04+2.4*smoothstep(.42,.80,fb3((spin*n)*1.9+T*.03)))*smoothstep(.10,-.30,nl0)*.55;
  if(heat>0.){float hh=a.a;float f=fb3(n*2.2+T*.02);float cr=smoothstep(.30+.45*heat,.10+.25*heat,f*.75+hh*.35-.12);vec3 lava=mix(vec3(1.4,.10,.01),vec3(3.4,1.35,.35),cr*cr)*cr;col=mix(col,lava*1.5+col*.3,clamp(heat*1.3,0.,1.)*max(cr,.25*heat));col+=vec3(1.6,.40,.08)*heat*heat*(.05+.5*smoothstep(.75,1.,heat)+.5*cr+1.1*sq(1.-nv));}
  float A=cov;if(diss>0.){float f=fb3((spin*n)*1.7);float sd=dot(n,L0)*.17;float k=f+sd;float th=mix(1.05,.12,diss);A*=1.-smoothstep(th-.004,th+.004,k);float e=smoothstep(th-.16,th,k);col=mix(col,dissC*(.4+1.6*e),clamp(e*1.0+diss*.45,0.,1.));}
  al=A;col*=A;}
 if(atm>0.&&h>R-px){float hh=(h-R)/R;vec3 pc=ro+d*max(-b,0.);vec3 n=normalize(pc-C),l=normalize(-pc);float nl=dot(n,l);float fw=pow(max(dot(d,l),0.),6.);float day=smoothstep(-.42,.25,nl+fw*.35);float g=exp(-max(hh,0.)/(.018+.022*atm))*atm*smoothstep(R-px,R+px,h);float sh=shade(pc,l,length(pc));col+=(1.-al)*atmC*sunC*g*day*(.55+7.*fw)*sh;}
 vec4 rf=ringAt(ro,d,0.,tS);vec4 rb=vec4(0);if(tS<1e8){/* ring behind the body is hidden */}else if(ring.y>0.)rb=vec4(0);
 col=rf.rgb+(1.-rf.a)*col;al=rf.a+(1.-rf.a)*al;
 o=vec4(col,al);}`;
// the sun
const SF=HD+`out vec4 o;float sq(float x){return x*x;}uniform float R,act,flare,spots;uniform int nsp;uniform vec3 cA,cB,cC,cK;uniform vec3 fd;
void main(){vec3 d=ray(gl_FragCoord.xy);float b=dot(ro,d);float h=sqrt(max(dot(ro,ro)-b*b,0.)),px=-b/(fl*res.y);vec3 col=vec3(0);float al=0.;vec3 pc=ro-d*b;vec3 e1=normalize(cross(d,vec3(0,1,0))),e2=cross(e1,d);float an=atan(dot(pc,e2),dot(pc,e1));
 if(h<R+px){float t=-b-sqrt(max(R*R-h*h,0.));vec3 n=normalize(ro+d*t);float mu=max(dot(n,-d),0.);float cs=cos(T*.03),sn=sin(T*.03);vec3 q=vec3(n.x*cs-n.z*sn,n.y,n.x*sn+n.z*cs);
  vec3 w=vec3(fb3(q*.55+T*.006),fb3(q*.55+7.3-T*.005),fb3(q*.55+3.1))-.5;float g1=fb3(q*1.1+w*.55+T*.004),g2=n3(q*4.6+w*1.7+T*.012),g3=n3(q*10.5+w*2.6-T*.02);float cell=1.-abs(2.*g2-1.);cell*=1.-.7*abs(2.*g3-1.);
  float a=smoothstep(.44,.66,g1);float v=.10+.62*cell+.80*a*a+.35*(g3-.5);
  float sp=0.,um=0.;for(int i=0;i<6;i++){if(i>=nsp)break;float f=float(i);vec3 c=normalize(vec3(sin(f*2.4+.9),.30*sin(f*4.7+.4)+.12,cos(f*2.4+.9)));float r=.055+.045*fract(f*.618+.2);float dd=length(q-c)+(n3(q*3.2+f)-.5)*.055+(g3-.5)*.02;sp=max(sp,smoothstep(r*1.45,r*1.1,dd));um=max(um,smoothstep(r*.85,r*.62,dd));}sp*=spots;v*=1.-.52*sp;float pl=a*(1.-sp)*smoothstep(.62,.80,n3(q*2.4+w*2.));
  vec3 c=mix(cA,cB,smoothstep(.10,.62,v));c=mix(c,cC,smoothstep(.62,1.5,v)*.85);c+=cC*pl*.55;c*=1.-.90*um*spots;float ld=.34+.66*pow(mu,.55);c*=ld;c=mix(c,cA*1.15,pow(1.-mu,3.)*.55);
  c+=cC*flare*4.*exp(-(1.-dot(n,fd))*70.);al=clamp((R-h)/px+.5,0.,1.);col=c*al;}
 float x=max(h/R-1.,0.);vec2 u=vec2(cos(an),sin(an));
 float sp=n3(vec3(u*2.6,x*1.2-T*.05))*.6+n3(vec3(u*7.,x*3.-T*.11+.4))*.4;float ch=exp(-x/(.010+.030*sp*sp));
 float st=pow(fb3(vec3(u*.85,T*.008+x*.05)),1.6)*1.5+.9*pow(n3(vec3(u*2.9,x*.12+T*.01)),2.5);float co=(.20*exp(-x*2.6)+.022*exp(-x*.75)+.55*exp(-x*7.5))*(.25+1.7*st);
 float ff=pow(max(dot(normalize(pc),fd),0.),26.)*flare*exp(-x*1.7)*(.5+1.2*sp);
 col+=(1.-al)*(cK*(ch*1.5+co*act)+cC*ff*1.1);o=vec4(col,al);}`;
return { HD, QV, BF, SF };
})();
