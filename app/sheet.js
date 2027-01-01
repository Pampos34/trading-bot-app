// Helios: THE CURRENT SHEET. The surface behind every page: the sheet that the Sun's magnetic field draws through the solar system, as dark bronze with fine gold lines.
// Everything is worked out live: the shape, three lamps with soft shadows, the metal, the lens and the tones of film. tones.js holds the two tables for lamps and tones.
// SHEET.look("money") says which page is open; the picture glides there, nothing jumps. SHEET.light("up") lets a trade run over the lines. It knows no figures.
(() => {
  "use strict";
  function engine(g) {

 g.getExtension('EXT_color_buffer_float')||g.getExtension('EXT_color_buffer_half_float');g.getExtension('OES_texture_float_linear');
 const pg=(v,f)=>{const p=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,v],[g.FRAGMENT_SHADER,f]]){const h=g.createShader(t);g.shaderSource(h,'#version 300 es\nprecision highp float;precision highp int;precision highp sampler3D;\n'+s);g.compileShader(h);if(!g.getShaderParameter(h,g.COMPILE_STATUS)){if(!g.isContextLost())throw Error(g.getShaderInfoLog(h))};g.attachShader(p,h)}g.bindAttribLocation(p,0,'q');g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))console.error(g.getProgramInfoLog(p));const u={};for(let i=0;i<g.getProgramParameter(p,g.ACTIVE_UNIFORMS);i++){const n=g.getActiveUniform(p,i).name.replace('[0]','');u[n]=g.getUniformLocation(p,n)}return{p,u}};
 const H=`uniform float ph;
float hh(float r,float a){return .34*pow(r,.93)*sin(a-1.12*r+.22*sin(2.*a)+ph)*exp(-.018*r)+.05*pow(r,.8)*sin(3.*a-1.6*r+1.+ph*1.6);}
// height, slope outwards, slope around
vec3 hd(float r,float a){float A=.34*pow(r,.93)*exp(-.018*r),p=a-1.12*r+.22*sin(2.*a)+ph,s=sin(p),c=cos(p),B=.05*pow(r,.8),q=3.*a-1.6*r+1.+ph*1.6,s2=sin(q),c2=cos(q);return vec3(A*s+B*s2,A*(.93/r-.018)*s-1.12*A*c+B*.8/r*s2-1.6*B*c2,(A*c*(1.+.44*cos(2.*a))+3.*B*c2)/r);}
`;
 const QV='in vec2 q;out vec2 v;void main(){v=q*.5+.5;gl_Position=vec4(q,0,1);}';
 // lamps as in the original: place, half axes, light
 const nrm=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)},crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const LP=[[[-9,8,5],[0,0,0],2,9,1100,[1,.69387,.40724]],[[9,9,6],[0,2,0],1.2,10,900,[.62396,.69387,.82279]],[[0,-9,7],[0,-3,0],5,5,140,[1,.76052,.52712]]].map(([p,at,sx,sy,w,c])=>{const z=nrm(sub(p,at)),x=nrm(crs([0,0,1],z)),y=crs(z,x),L=w/(Math.PI*sx*sy);return{p,x:x.map(v=>v*sx/2),y:y.map(v=>-v*sy/2),c:c.map(v=>v*L)}});
 const PS=pg(H+`in vec2 q;out vec2 v;void main(){v=q*.5+.5;gl_Position=vec4(q,0,1);}`,H+`in vec2 v;uniform vec3 lp[3],lx[3],ly[3];layout(location=0)out vec4 o0;layout(location=1)out vec4 o1;
// how much of each quarter of the two long lamps is seen from this place of the sheet
float vis(vec3 P,int i,float y){float s=0.;for(int j=0;j<2;j++){vec3 D=lp[i]+ly[i]*(y+float(j)*.25-.125)-P;float L=length(D),soft=length(lx[i])/L,end=min(1.,(3.1-P.z)/max(D.z,.01)),m=1.;
  for(int n=1;n<=32;n++){float f=pow(float(n)/32.,1.5)*end;vec3 Q=P+D*f;float R=length(Q.xy);if(R>13.||R<.42)continue;m=min(m,(Q.z-hh(R,atan(Q.y,Q.x)))/(f*L*soft*2.)+.5);}s+=clamp(m,0.,1.);}return s*.5;}
void main(){float r=.42+v.y*12.58,a=v.x*6.2831853;vec3 P=vec3(r*cos(a),r*sin(a),hh(r,a));o0=vec4(vis(P,0,-.75),vis(P,0,-.25),vis(P,0,.25),vis(P,0,.75));o1=vec4(vis(P,1,-.75),vis(P,1,-.25),vis(P,1,.25),vis(P,1,.75));}`);
 const PM=pg(H+`in vec2 q;uniform mat4 VP;out vec3 P;out vec2 ra;void main(){float r=.42+12.58*pow(q.x,1.25),a=q.y*6.2831853;ra=vec2(r,a);P=vec3(r*cos(a),r*sin(a),hh(r,a));gl_Position=VP*vec4(P,1);}`,
 H+`in vec3 P;in vec2 ra;uniform vec3 eye,fwd;uniform float fl,fr,foc,coc,pr;uniform vec3 pc;uniform vec3 lp[3],lx[3],ly[3],lc[3];uniform vec4 T1[64],T2[64];uniform sampler2D sh,sh1;out vec4 o;
vec3 ef(vec3 a,vec3 b){float x=dot(a,b),y=abs(x),v=(.8543985+(.4965155+.0145206*y)*y)/(3.417594+(4.1616724+y)*y),t=x>0.?v:.5*inversesqrt(max(1.-x*x,1e-7))-v;return cross(a,b)*t;}
float rect(mat3 M,vec3 c,vec3 x,vec3 y){if(dot(cross(x,y),P-c)<0.)return 0.;vec3 a=normalize(M*(c-x-y-P)),b=normalize(M*(c+x-y-P)),d=normalize(M*(c+x+y-P)),e=normalize(M*(c-x+y-P));vec3 f=ef(a,b)+ef(b,d)+ef(d,e)+ef(e,a);float l=length(f);return max((l*l+f.z)/(l+1.),0.);}
// a line of this width, averaged over the pixel: it never flickers and never breaks
float ln(float x,float w){float d=abs(fract(x+.5)-.5),f=fwidth(x),W=max(w,f*1.05);float s=(1.-smoothstep(0.,W,d))*w/W;return mix(s,w,smoothstep(.45,1.1,f));}
void main(){float r=ra.x,a=ra.y;vec3 k=hd(r,a);vec2 e=vec2(cos(a),sin(a));vec3 N=normalize(vec3(-(e*k.y+vec2(-e.y,e.x)*k.z),1.)),V=normalize(eye-P);float sd=dot(N,V);if(sd<0.){N=-N;sd=-sd;}float nv=clamp(sd,.001,1.);
 float u=(a-.616*r)/6.2831853,l1=ln((u+fl)*240.,.10),l2=ln(r*2.+fr,.022);float F=max(l1*.55,l2);
 vec3 base=mix(vec3(.01161,.00913,.00802),vec3(.52712,.28315,.10224),F);
 float uv=sqrt(1.-nv)*63.;int i0=int(uv);int i1=min(i0+1,63);float fr_=uv-float(i0);vec4 t1=mix(T1[i0],T1[i1],fr_),t2=mix(T2[i0],T2[i1],fr_);
 vec3 tx=normalize(V-N*dot(V,N)),ty=-cross(N,tx);mat3 B=transpose(mat3(tx,ty,N));mat3 M=mat3(vec3(t1.x,0,t1.y),vec3(0,1,0),vec3(t1.z,0,t1.w))*B;
 vec3 f0=mix(vec3(.04),base,.92),sp=f0*t2.x+(vec3(1.)-f0)*t2.y*.92;vec2 su=vec2(a/6.2831853,(r-.42)/12.58);vec4 w0=texture(sh,su),w1=texture(sh1,su);vec3 c=vec3(0);
 for(int i=0;i<2;i++){vec4 w=i==0?w0:w1;float lo=min(min(w.x,w.y),min(w.z,w.w));if(lo>.985)c+=lc[i]*(rect(M,lp[i],lx[i],ly[i])*sp+rect(B,lp[i],lx[i],ly[i])*base*.08);else for(int j=0;j<4;j++)if(w[j]>.004){vec3 p=lp[i]+ly[i]*(float(j)*.5-.75);c+=lc[i]*w[j]*(rect(M,p,lx[i],ly[i]*.25)*sp+rect(B,p,lx[i],ly[i]*.25)*base*.08);}}
 c+=lc[2]*(rect(M,lp[2],lx[2],ly[2])*sp+rect(B,lp[2],lx[2],ly[2])*base*.08);
 vec3 R=reflect(-V,N);float z=R.z*.5+.5;vec3 en=mix(vec3(0.),vec3(.0021,.0024,.0033),smoothstep(0.,.5,z));en=mix(en,vec3(.0075,.0086,.0116),smoothstep(.5,.8,z));en=mix(en,vec3(.0232,.0242,.0296),smoothstep(.8,1.,z));c+=en*(f0*t2.x+(1.-f0)*t2.y);c+=(f0*.05+pow(1.-nv,4.)*.085)*vec3(1.,.55,.27)*smoothstep(.25,-.2,R.z)*smoothstep(-.75,-.1,R.z)*smoothstep(.2,.9,-R.x);
 float gp=(r-pr)/(.35+.05*pr);c+=pc*(.02+F)*exp(-gp*gp);float dz=dot(P-eye,fwd);o=vec4(min(c,vec3(6.)),clamp(coc*abs(dz-foc)/max(dz,.1),0.,1.));}`);
 // the lens: what lies nearer or further than the sharp distance softens as in the original
 const PD=pg(QV,`in vec2 v;uniform sampler2D t;uniform vec2 px;uniform float mx,rad;out vec4 o;void main(){vec4 c=texture(t,v);vec3 s=c.rgb;float w=1.;float a=0.;for(int i=1;i<=36;i++){a+=2.3999632;float q=sqrt(float(i)/36.);vec2 d=vec2(cos(a),sin(a))*q*rad;vec4 k=texture(t,v+d*px);float R=max(k.a,min(c.a,k.a+.02))*mx;float m=smoothstep(q*rad-1.,q*rad+1.,R+.001)/max(1.,1.);s+=k.rgb*m;w+=m;}o=vec4(s/w,1);}`);
 const PF=pg(QV,`in vec2 v;uniform sampler2D t;uniform sampler3D lut;uniform float T,ex;out vec4 o;
float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
void main(){vec3 c=texture(t,v).rgb*ex;vec3 l=clamp((log2(max(c,vec3(2.45e-4)))+12.)/18.,0.,1.);c=texture(lut,l*32./33.+.5/33.).rgb;float n=h(gl_FragCoord.xy+T)+h(gl_FragCoord.xy*1.37+T*1.7+9.)-1.;c+=n*.011;o=vec4(c,1);}`);
 const buf=(t,d)=>{const b=g.createBuffer();g.bindBuffer(t,b);g.bufferData(t,d,g.STATIC_DRAW);return b};const vao=b=>{const v=g.createVertexArray();g.bindVertexArray(v);g.bindBuffer(g.ARRAY_BUFFER,b);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);return v};
 const NR=340,NA=880,ms=new Float32Array((NR+1)*(NA+1)*2),ix=new Uint32Array(NR*NA*6);{let k=0;for(let i=0;i<=NR;i++)for(let j=0;j<=NA;j++){ms[k++]=i/NR;ms[k++]=j/NA}k=0;const w=NA+1;for(let i=0;i<NR;i++)for(let j=0;j<NA;j++){const a=i*w+j;ix[k++]=a;ix[k++]=a+1;ix[k++]=a+w;ix[k++]=a+1;ix[k++]=a+w+1;ix[k++]=a+w}}
 const vm=vao(buf(g.ARRAY_BUFFER,ms));buf(g.ELEMENT_ARRAY_BUFFER,ix);const vq=vao(buf(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3])));g.bindVertexArray(null);
 const mk=(w,h,ws)=>{const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texStorage2D(g.TEXTURE_2D,1,g.RGBA16F,w,h);for(const[a,b]of[[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,ws||g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,a,b);const f=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,f);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);return{t,f,w,h}};
 const sh=mk(512,256,g.REPEAT),s1=mk(512,256,g.REPEAT);g.bindFramebuffer(g.FRAMEBUFFER,sh.f);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT1,g.TEXTURE_2D,s1.t,0);g.drawBuffers([g.COLOR_ATTACHMENT0,g.COLOR_ATTACHMENT1]);const lt=g.createTexture();{const b=Uint8Array.from(atob(LUTB),c=>c.charCodeAt(0)),d=new Uint16Array(b.buffer),f=new Float32Array(33**3*4);for(let i=0;i<33**3;i++){for(let k=0;k<3;k++)f[i*4+k]=d[i*3+k]/65535;f[i*4+3]=1}g.bindTexture(g.TEXTURE_3D,lt);g.texImage3D(g.TEXTURE_3D,0,g.RGBA16F,33,33,33,0,g.RGBA,g.FLOAT,f);for(const[a,b]of[[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_R,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_3D,a,b)}
 let T={w:0};const targets=(w,h)=>{if(T.w){for(const k of['a','b']){g.deleteTexture(T[k].t);g.deleteFramebuffer(T[k].f)}g.deleteFramebuffer(T.m);g.deleteRenderbuffer(T.c);g.deleteRenderbuffer(T.d)}T={w,h,a:mk(w,h),b:mk(w,h)};const n=Math.min(4,...(g.getInternalformatParameter(g.RENDERBUFFER,g.RGBA16F,g.SAMPLES)||[0]).slice(0,1));T.m=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,T.m);for(const[k,f,a]of[['c',g.RGBA16F,g.COLOR_ATTACHMENT0],['d',g.DEPTH_COMPONENT24,g.DEPTH_ATTACHMENT]]){T[k]=g.createRenderbuffer();g.bindRenderbuffer(g.RENDERBUFFER,T[k]);g.renderbufferStorageMultisample(g.RENDERBUFFER,n,f,w,h);g.framebufferRenderbuffer(g.FRAMEBUFFER,a,g.RENDERBUFFER,T[k])}};
 const fl3=k=>new Float32Array(LP.flatMap(l=>l[k]));const U={lp:fl3('p'),lx:fl3('x'),ly:fl3('y'),lc:fl3('c')};const t1=new Float32Array(LTC[0]),t2=new Float32Array(LTC[1]);
 // the two cameras of the original picture
 const CAM={pc:{e:[-5.4,-9.6,3.9],a:[-4.3,.3,-.25],l:45.5,s:[-.272,-.094],d:9.6,f:1.6},ph:{e:[-6.4,-9.6,4.6],a:[-3.3,.2,-.5],l:34,s:[0,0],d:10.5,f:1.8}};
 const X={yaw:0,pit:0,zoom:1,ph:0,fl:0,fr:0,ex:1,sy:0,pr:99,pc:[0,0,0]};
 X.draw=(w,h,pc,T0)=>{if(T.w!==w||T.h!==h)targets(w,h);const C=CAM[pc?'pc':'ph'];let d=sub(C.e,C.a),L=Math.hypot(...d),az=Math.atan2(d[1],d[0])+X.yaw,el=Math.asin(d[2]/L)+X.pit;const e=[C.a[0]+L*Math.cos(el)*Math.cos(az),C.a[1]+L*Math.cos(el)*Math.sin(az),C.a[2]+L*Math.sin(el)],f=nrm(sub(C.a,e)),rt=nrm(crs(f,[0,0,1])),up=crs(rt,f),S=2*C.l/24*X.zoom,sx=S*h/w,n=.2,z=60,ox=-2*C.s[0]*h/w*X.zoom,oy=-2*(C.s[1]-(X.sy||0))*X.zoom;
  const vw=[rt[0],up[0],-f[0],0,rt[1],up[1],-f[1],0,rt[2],up[2],-f[2],0,-dot(rt,e),-dot(up,e),dot(f,e),1],pr=[sx,0,0,0,0,S,0,0,-ox,-oy,-(z+n)/(z-n),-1,0,0,-2*z*n/(z-n),0],VP=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let q=0;q<4;q++)s+=pr[q*4+r]*vw[c*4+q];VP[c*4+r]=s}
  const lights=u=>{g.uniform3fv(u.lp,U.lp);g.uniform3fv(u.lx,U.lx);g.uniform3fv(u.ly,U.ly);if(u.lc)g.uniform3fv(u.lc,U.lc)};g.disable(g.BLEND);g.activeTexture(g.TEXTURE0);
  if(X.shP!==X.ph||X.st){const all=X.shP==null||Math.abs(X.shP-X.ph)>.05;if(!X.st||all){X.shP=X.ph;X.st=0}g.disable(g.DEPTH_TEST);g.bindFramebuffer(g.FRAMEBUFFER,sh.f);g.viewport(0,0,sh.w,sh.h);g.useProgram(PS.p);lights(PS.u);g.uniform1f(PS.u.ph,X.shP);g.bindVertexArray(vq);if(!all){g.enable(g.SCISSOR_TEST);g.scissor(0,X.st*32,sh.w,32)}g.drawArrays(g.TRIANGLES,0,3);g.disable(g.SCISSOR_TEST);X.st=all?0:(X.st+1)%8}
  g.bindFramebuffer(g.FRAMEBUFFER,T.m);g.viewport(0,0,w,h);g.enable(g.DEPTH_TEST);g.clearColor(.00121,.00121,.00182,0);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);g.useProgram(PM.p);const u=PM.u;lights(u);g.uniformMatrix4fv(u.VP,false,VP);g.uniform3fv(u.eye,e);g.uniform3fv(u.fwd,f);g.uniform1f(u.ph,X.ph);g.uniform1f(u.fl,X.fl);g.uniform1f(u.fr,X.fr);g.uniform1f(u.pr,X.pr);g.uniform3fv(u.pc,X.pc);g.uniform4fv(u.T1,t1);g.uniform4fv(u.T2,t2);g.uniform1f(u.foc,C.d);const fo=C.l/1000;g.uniform1f(u.coc,fo*fo/(C.f*(C.d-fo))/.024*.5/.02);g.bindTexture(g.TEXTURE_2D,sh.t);g.uniform1i(u.sh,0);g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,s1.t);g.uniform1i(u.sh1,1);g.activeTexture(g.TEXTURE0);g.bindVertexArray(vm);g.drawElements(g.TRIANGLES,ix.length,g.UNSIGNED_INT,0);
  g.bindFramebuffer(g.READ_FRAMEBUFFER,T.m);g.bindFramebuffer(g.DRAW_FRAMEBUFFER,T.a.f);g.blitFramebuffer(0,0,w,h,0,0,w,h,g.COLOR_BUFFER_BIT,g.NEAREST);g.invalidateFramebuffer(g.READ_FRAMEBUFFER,[g.COLOR_ATTACHMENT0,g.DEPTH_ATTACHMENT]);g.disable(g.DEPTH_TEST);g.bindVertexArray(vq);
  g.bindFramebuffer(g.FRAMEBUFFER,T.b.f);g.useProgram(PD.p);g.bindTexture(g.TEXTURE_2D,T.a.t);g.uniform1i(PD.u.t,0);g.uniform2f(PD.u.px,1/w,1/h);g.uniform1f(PD.u.mx,.02*h);g.uniform1f(PD.u.rad,Math.max(1,.008*h));g.drawArrays(g.TRIANGLES,0,3);
  g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,w,h);g.useProgram(PF.p);g.bindTexture(g.TEXTURE_2D,T.b.t);g.uniform1i(PF.u.t,0);g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_3D,lt);g.uniform1i(PF.u.lut,1);g.uniform1f(PF.u.ex,X.ex);g.uniform1f(PF.u.T,T0%61);g.drawArrays(g.TRIANGLES,0,3);g.activeTexture(g.TEXTURE0)};
 return X;
  }
  let cv, gl, E = null, on = true, lost = false, raf = 0, last = 0, W = 0, H = 0, dirty = true, clock = 0, drawn = 0, q = 1, slow = 0, meter = [], spent = 0, long = 0, begun = false, first = true, key = "money";
  const still = matchMedia("(prefers-reduced-motion: reduce)"), VIEW = { money: [0, 0, 1], strategies: [-.10, .03, 1.06], strategy: [-.05, .04, 1.1], stocks: [.10, .02, 1.05], stock: [.05, .05, 1.1], orders: [-.16, .05, 1.08], engine: [.2, .06, 1.16], live: [.14, .03, 1.1] };
  const now = { yaw: 0, pit: 0, zoom: 1, sy: 0 }, pulse = { t: -99, c: [0, 0, 0] }; let turn = 0, speed = 0, finger = null;
  const wide = () => innerWidth >= 900, goal = () => { const v = VIEW[key] || [.08, .05, 1.1]; return { yaw: v[0], pit: v[1], zoom: v[2], sy: wide() ? 0 : .13 }; };
  function size() {
    const w = innerWidth, h = cv.clientHeight || innerHeight; if (w === W && h === H && !dirty) return; W = w; H = h; const d = Math.min(devicePixelRatio || 1, w < 900 ? 2.75 : 2), most = Math.sqrt(4.2e6 / (w * h * d * d)), k = d * Math.min(1, most) * q; cv.width = Math.max(2, Math.round(w * k)); cv.height = Math.max(2, Math.round(h * k)); dirty = false;
  }
  function paint(dt) {
    size(); const g = goal(), jump = first || still.matches, z = jump ? 1 : 1 - Math.exp(-dt * 2.4); first = false; for (const k in g) now[k] += (g[k] - now[k]) * z;
    if (!finger) { turn += speed * dt; speed *= Math.exp(-dt * 3); turn *= Math.exp(-dt * 1.1); }      // it springs back after a finger has turned it
    const t = still.matches ? 0 : clock, a = (clock - pulse.t) / 4.5, p = a >= 0 && a < 1 ? Math.sin(Math.PI * a) ** .7 : 0;
    Object.assign(E, { ph: .42 * Math.sin(t * 6.2832 / 38), fl: t / 240 * .16 % 1, fr: -(t * .035 % 1), yaw: now.yaw + turn + (still.matches ? 0 : .02 * Math.sin(t * .11)), pit: now.pit, zoom: now.zoom, sy: now.sy, pr: p ? .4 + 12 * a : 99, pc: pulse.c.map(v => v * p) });
    E.draw(cv.width, cv.height, W > H, clock); drawn++;
  }
  // finer on a strong device, coarser on a weak one; never by stuttering
  function govern(ms, want) {
    if (ms > 1500) { if (++long > 1) fail(Error("far too slow here")); return; } long = 0; const over = want ? 12 : 0; meter.push(ms); spent += ms; if (meter.length < 45 && (spent < 1200 || meter.length < 4)) return; const n = meter.length; spent = 0; const L = meter.sort((a, b) => a - b), m = L[n >> 1], bad = L[Math.floor(n * .85)]; meter = []; if (m > 110 && q < .45) { rest(); return fail(Error("too slow here")); }
    if (bad > 24 + 2 * over || m > 19 + 2 * over) { if (q > .45) { q = Math.max(.42, q * (m > 40 ? .6 : .84)); dirty = true; try { localStorage.setItem("tb_n_sheet", q.toFixed(2)); } catch (e) {} } else slow = 1; }
  }
  function frame(t) {
    raf = 0; if (!on || lost || document.hidden) return; raf = requestAnimationFrame(frame); if (key === "money" && scrollY > H * .75 && !first) { last = t; return; }      // under the figures nothing of it is seen
    const ms = t - last, want = slow === 1 || key !== "money" && !finger && Math.abs(speed) < .02 ? 30 : 0; if (ms < want) return; last = t; const dt = Math.min(.1, ms / 1000); clock += dt; try { paint(dt); } catch (e) { fail(e); return; } govern(ms, want);
  }
  const wake = () => { if (!raf && on && E && !lost && !document.hidden) { last = performance.now() - 16; raf = requestAnimationFrame(frame); } };
  const fail = e => { console.warn("The sheet stands still: " + e.message); E = null; cancelAnimationFrame(raf); raf = 0; document.documentElement.classList.remove("alive"); cv.remove(); };
  const rest = () => { try { localStorage.setItem("tb_n_still", Date.now()); } catch (e) {} };      // too slow on this device: the still picture alone for a week, then one more try
  function build() {
    gl = cv.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" }); if (!gl) throw Error("no WebGL2"); if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) throw Error("no fine colours");
    const who = gl.getExtension("WEBGL_debug_renderer_info"); if (who && /swiftshader|llvmpipe|software|basic render/i.test(gl.getParameter(who.UNMASKED_RENDERER_WEBGL))) throw Error("no graphics chip");      // working the surface out without one would slow the whole program down
    E = engine(gl); if (begun) return;
    // one small picture tells how fast this device is, before anyone has to wait for a large one
    const probe = () => { const t = performance.now(), px = new Uint8Array(4); cv.width = 90; cv.height = 190; Object.assign(E, { ph: 0, fl: 0, fr: 0 }); E.draw(90, 190, false, 0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; };
    probe(); let ms = probe(); if (ms > 70) ms = Math.min(ms, probe()); if (ms > 70) { rest(); throw Error("too slow here, " + Math.round(ms) + " ms"); } begun = dirty = true;
  }
  function start() {
    cv = document.createElement("canvas"); cv.id = "sheet"; cv.setAttribute("aria-hidden", "true"); document.body.prepend(cv); const v = document.createElement("div"); v.id = "veil"; cv.after(v);
    try { const k = +localStorage.getItem("tb_n_sheet"); q = k ? Math.min(1, k / .93) : 1; } catch (e) {}      // what this device managed last time, and a little more
    // the page comes first: the still picture of sheet-*.webp stands at once, and the living one fades in over it when everything else is done
    const live = () => { if (document.hidden) return document.addEventListener("visibilitychange", live, { once: true }); try { build(); } catch (e) { return fail(e); } wake(); const see = n => requestAnimationFrame(() => E && (drawn > 1 || n > 600 ? document.documentElement.classList.add("alive") : see(n + 1))); see(0); };
    let was = 0; try { was = +localStorage.getItem("tb_n_still") || 0; } catch (e) {}
    if (Date.now() - was > 6048e5) { const later = () => setTimeout(() => window.requestIdleCallback ? requestIdleCallback(live, { timeout: 2500 }) : live(), 600); document.readyState === "complete" ? later() : addEventListener("load", later, { once: true }); }
    cv.addEventListener("webglcontextlost", e => { e.preventDefault(); lost = true; }); cv.addEventListener("webglcontextrestored", () => { lost = false; try { build(); dirty = true; wake(); } catch (e) { fail(e); } });
    document.addEventListener("visibilitychange", wake); addEventListener("resize", () => { dirty = true; wake(); });
    // a finger that moves sideways turns the sheet; charts, fields and held buttons keep their own movements
    addEventListener("pointerdown", e => { if (!e.isPrimary || e.button || !on || e.target.closest && e.target.closest(".chart,#lw,input,[data-hold],dialog,nav,#sol")) return; finger = { x: e.clientX, y: e.clientY, go: false }; }, { passive: true });
    addEventListener("pointermove", e => { if (!finger || !e.isPrimary) return; const dx = e.clientX - finger.x; if (!finger.go) { if (Math.abs(dx) < 10) return; finger.go = true; } finger.x = e.clientX; const d = -dx / innerWidth * 1.2; turn = Math.max(-1.3, Math.min(1.3, turn + d)); speed = speed * .6 + d * 20; }, { passive: true });
    ["pointerup", "pointercancel"].forEach(n => addEventListener(n, () => { finger = null; }));
  }
  window.SHEET = {
    start, look(k) { key = k; wake(); },
    // a light runs outwards over the lines: green for a sale with profit, red for one with a loss, gold for a purchase
    light(c) { pulse.t = clock; pulse.c = c === "up" ? [.06, 1, .42] : c === "dn" ? [1.1, .12, .07] : [1, .55, .2]; },
    show(v) { on = v; if (cv) cv.style.visibility = v ? "" : "hidden"; if (v) wake(); else { cancelAnimationFrame(raf); raf = 0; } },
    get state() { return { q, slow, drawn, gl: !!E, w: cv && cv.width, h: cv && cv.height, turn, now: { ...now } }; },
    at(t) { clock = t; first = true; if (E) paint(.016); }
  };
})();
