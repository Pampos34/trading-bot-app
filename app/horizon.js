// THE HORIZON: the living sea, sky and sun behind every page. Real waves: a wind spectrum, moved on by the law of deep water, turned into heights and slopes
// 60 times a second (three transforms of 128 x 128 points). The light is worked out for every pixel: sky, clouds, the sun's disc and its mirror image in the waves.
// SEA.to({...}) says where the camera looks; everything glides there, nothing jumps. SEA knows no figures: app.js only gives it the height of the sun.
(() => {
  "use strict";
  const N = 128, NN = N * N, TAU = Math.PI * 2, LA = 61, LB = 8.7, PERIOD = 240, TAB = 4096, SIN = new Float32Array(TAB + TAB / 4);
  for (let i = 0; i < SIN.length; i++) SIN[i] = Math.sin(i / TAB * TAU);
  const still = matchMedia("(prefers-reduced-motion:reduce)");

  // ---------- waves ----------
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(TAU * rnd());
  // one patch of sea of L metres: only waves between two lengths, scaled to the wanted steepness
  function patch(L, from, to, steep, wind, spread) {
    const hr = new Float32Array(NN), hi = new Float32Array(NN), kx = new Float32Array(NN), ky = new Float32Array(NN), w = new Int32Array(NN); let sum = 0;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x, a = (x < N / 2 ? x : x - N) * TAU / L, b = (y < N / 2 ? y : y - N) * TAU / L, k = Math.hypot(a, b); kx[i] = a; ky[i] = b; if (!k) continue;
      const len = TAU / k; w[i] = Math.round(Math.sqrt(9.81 * k * (1 + k * k * 7e-5)) * PERIOD / TAU); if (len > from || len < to || x === N / 2 || y === N / 2) continue;
      const big = wind * wind / 9.81, c = (a * .28 - b * .96) / k, p = Math.exp(-1 / (k * big) ** 2) / k ** 4 * (c > 0 ? c ** spread : .06 * (-c) ** spread + 1e-4), s = Math.sqrt(p / 2); hr[i] = gauss() * s; hi[i] = gauss() * s; sum += 2 * p * k * k;
    }
    const f = steep / Math.sqrt(sum); for (let i = 0; i < NN; i++) { hr[i] *= f; hi[i] *= f; } return { hr, hi, kx, ky, w };
  }
  const BIT = new Uint16Array(N), CO = new Float32Array(N / 2), SI = new Float32Array(N / 2); for (let i = 0; i < N; i++) { let r = 0; for (let b = 0; b < 7; b++) if (i >> b & 1) r |= 64 >> b; BIT[i] = r; } for (let i = 0; i < N / 2; i++) { CO[i] = Math.cos(i / N * TAU); SI[i] = Math.sin(i / N * TAU); }
  const lr = new Float32Array(N), li = new Float32Array(N);
  function line(re, im, at, step) {
    for (let i = 0; i < N; i++) { const j = at + BIT[i] * step; lr[i] = re[j]; li[i] = im[j]; }
    for (let m = 1; m < N; m <<= 1) { const t = N / (m << 1); for (let q = 0; q < m; q++) { const c = CO[q * t], s = SI[q * t]; for (let a = q; a < N; a += m << 1) { const b = a + m, x = lr[b] * c - li[b] * s, y = lr[b] * s + li[b] * c; lr[b] = lr[a] - x; li[b] = li[a] - y; lr[a] += x; li[a] += y; } } }
    for (let i = 0, j = at; i < N; i++, j += step) { re[j] = lr[i]; im[j] = li[i]; }
  }
  const fft = (re, im) => { for (let i = 0; i < N; i++) line(re, im, i * N, 1); for (let i = 0; i < N; i++) line(re, im, i, N); };
  let PA, PB; const two = () => [new Float32Array(NN), new Float32Array(NN)], [ar, ai] = two(), [br, bi] = two(), [cr, ci] = two(), outA = new Float32Array(NN * 4), outB = new Float32Array(NN * 4);
  // h(k,t) of one patch. Slopes are i k h: two real fields share one transform (x + i y).
  function moment(t, P, sr, si, hr2, hi2) {
    const u = ((t / PERIOD) % 1) * TAB; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x, j = ((N - y) % N) * N + (N - x) % N, a = P.hr[i], b = P.hi[i], c = P.hr[j], d = P.hi[j]; if (!a && !c) { sr[i] = si[i] = 0; if (hr2) hr2[i] = hi2[i] = 0; continue; }
      const q = (P.w[i] * u) & (TAB - 1), s = SIN[q], k = SIN[q + TAB / 4], re = (a + c) * k + (b + d) * s, im = (b - d) * k - (a - c) * s, X = P.kx[i], Y = P.ky[i];
      sr[i] = -im * X - re * Y; si[i] = re * X - im * Y; if (hr2) { hr2[i] = re; hi2[i] = im; }
    }
  }
  let peak = .3;
  function waves(t) {
    moment(t, PA, ar, ai, br, bi); moment(t, PB, cr, ci); fft(ar, ai); fft(br, bi); fft(cr, ci);
    let m = 0; for (let i = 0, o = 0; i < NN; i++, o += 4) { outA[o] = ar[i]; outA[o + 1] = ai[i]; outA[o + 2] = br[i]; if (br[i] > m) m = br[i]; else if (-br[i] > m) m = -br[i]; outB[o] = cr[i]; outB[o + 1] = ci[i]; }
    peak = m;
  }

  // ---------- clouds: long thin veils, drawn once ----------
  function veils() {
    const W = 512, H = 256, D = new Uint8Array(W * H), G = {}, at = (o, x, y, nx, ny) => { const g = G[o] = G[o] || Float32Array.from({ length: nx * ny }, rnd), xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), q = (a, b) => g[((b + ny) % ny) * nx + (a + nx) % nx]; return (q(xi, yi) * (1 - u) + q(xi + 1, yi) * u) * (1 - v) + (q(xi, yi + 1) * (1 - u) + q(xi + 1, yi + 1) * u) * v; };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0, a = .5; for (let o = 0; o < 6; o++) { const nx = 4 << o, ny = 5 << o; s += a * at(o, x / W * nx, y / H * ny, nx, ny); a *= .54; } D[y * W + x] = Math.max(0, Math.min(255, s / 1.05 * 255)); }
    return { W, H, D };
  }

  // ---------- light ----------
  const VS = `#version 300 es
in vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }`, FS = `#version 300 es
precision highp float; precision highp sampler2D;
uniform vec2 R; uniform float T, F, hz, top, calm, gnd, amp, lit, low, peak, dk; uniform vec4 sun; uniform vec3 mood, pulse, G0; uniform vec4 ring[4]; uniform float pulseAt;
uniform sampler2D A, B, C, S; out vec4 o;
const float H=2.35;
float veil(vec2 q){ float a=texture(C,vec2(q.x*.42+T*.0016,q.y*1.9)).r, b=texture(C,vec2(q.x*.9-T*.0011+.4,q.y*4.6+.3)).r; return a*.68+b*.42; }
// the colour of the sky at a point of the picture plane (x to the side, y above the horizon); w = how far to blur
vec3 sky(vec2 q, float w, float k){
  float e=q.y/top; vec3 c=texture(S,vec2(clamp(e,0.,1.),.5)).rgb; c*=c;
  vec2 d=q-sun.xy; float r=length(d*vec2(1.,1.03)), g=max(r-sun.z*.9,0.)/sun.z;
  c+=(vec3(1.,.42,.13)*.34*exp(-g*2.6)+vec3(.9,.25,.16)*.16*exp(-g*.9)*(1.-e*.8))*lit*exp(-e*2.6);
  return c; }
vec3 disc(float r, float y){ float m=sqrt(max(0.,1.-r*r)); return mix(vec3(.98,.16,.028),mix(vec3(1.,.34,.052),vec3(.98,.56,.17),smoothstep(.30,.95,m)),smoothstep(0.,.50,m))*mix(.80,1.,smoothstep(0.,1.5,y)); }
float hash(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
void main(){
  vec2 f=gl_FragCoord.xy; float y0=(f.y-hz)/F, px=1./F; vec2 q=vec2((f.x-.5*R.x)/F,y0); vec3 c;
  float seaK=smoothstep(.75,-.75,f.y-hz);
  vec3 up=vec3(0.), wa=vec3(0.);
  if(seaK<1.){
    vec2 s=vec2(q.x,max(q.y,0.)); s.x+=sin(s.y*900.+T*1.9)*.00018*exp(-s.y/sun.z*7.); up=sky(s,0.,1.);
    float e=s.y/top; vec2 st=s*F/R.y*260.; vec2 ci=floor(st); float h=hash(ci); vec2 sp=vec2(hash(ci+7.1),hash(ci+3.7))*.7+.15; float z=step(.972,h)*smoothstep(.3,.95,e); if(z>0.) up+=vec3(.75,.85,1.)*z*(1.3-lit)*.75*smoothstep(.16,.02,length(fract(st)-sp))*(.55+.45*sin(T*(.5+h*1.3)+h*90.))*fract(h*77.);
    float r=length((s-sun.xy)*vec2(1.,1.03))/sun.z, v=veil(vec2(s.x*.62/top*.5+.2,e*.86)), in_=smoothstep(1.+1.2*px/sun.z,1.-1.2*px/sun.z,r);
    float th=smoothstep(.54,.68,v), glow=exp(-max(r-.7,0.)*1.05);
    vec3 cl=mix(up*.34,up*.9+vec3(.95,.27,.10)*glow,.15+.55*glow)*mix(vec3(1.),vec3(.72,.66,.9),smoothstep(.2,1.,e));
    up=mix(up,disc(min(r,1.),(s.y-sun.y)/sun.z+1.)*mood*1.02,in_); float band=th*mix(.62,.75*smoothstep(1.25,.1,e)+.1,1.-in_); up=mix(up,mix(cl,vec3(.50,.11,.06),in_),band);
    up+=vec3(1.,.40,.12)*.11*lit*exp(-r*r*.55);
  }
  if(seaK>0.){
    float dy=max(-q.y,.35*px), D=H/dy; vec3 V=normalize(vec3(q.x,-dy,1.)); vec2 p=vec2(q.x,1.)*D; float far=smoothstep(22.,48.,D);
    if(low<.5&&far<1.){ float h0=peak*amp, a=max(0.,1.-h0/H), b=1.+h0/H, t=a, last=a, hl=h0; float n=12.; for(float i=1.;i<=12.;i++){ t=mix(a,b,i/n); float yy=H-H*t, hh=textureLod(A,p*t/${LA.toFixed(1)},max(1.,log2(D*px*${(N / LA).toFixed(3)}))).b*amp; if(hh>yy){ float g=hl, k=hh-yy; float hi=t, lo=last; t=mix(lo,hi,clamp(g/(g+k),0.,1.)); for(int z=0;z<2;z++){ float y2=H-H*t, h2=textureLod(A,p*t/${LA.toFixed(1)},max(1.,log2(D*px*${(N / LA).toFixed(3)}))).b*amp, e2=h2-y2; if(e2>0.){ hi=t; k=e2; } else { lo=t; g=-e2; } t=mix(lo,hi,clamp(g/(g+k),0.,1.)); } break; } last=t; hl=yy-hh; } p*=mix(t,1.,far); }
    vec2 gx=vec2(D*px,0.), gy=vec2(q.x,1.)*D*D/H*px; float m=max(D*px,D*D/H*px/12.);
    mat2 M=mat2(.94,.34,-.34,.94); vec2 s=texture(A,p/${LA.toFixed(1)}).xy*0.;
    s=textureGrad(A,p/${LA.toFixed(1)},gx/${LA.toFixed(1)},gy/${LA.toFixed(1)}).xy*.86;
    vec2 u=M*p/227.; s+=(textureGrad(A,u+T*.0009,M*gx/227.,M*gy/227.).xy*M)*.42;
    s+=textureGrad(B,p/${LB.toFixed(1)},gx/${LB.toFixed(1)},gy/${LB.toFixed(1)}).xy*mix(1.,.55,smoothstep(8.,2.,D));
    for(int i=0;i<4;i++){ vec2 d=p-ring[i].xy; float l=length(d)+1e-3, a=ring[i].z; if(a>0.){ float w=l-a*1.15; s+=d/l*sin(w*9.)*exp(-w*w*5.)*ring[i].w*.34; } }
    s*=amp; float v1=.0062*clamp(log2(m*${(N / LA).toFixed(3)}*2.)/5.,0.,1.), v2=.0052*clamp(log2(m*${(N / LB).toFixed(3)}*2.)/4.,0.,1.); float sg=sqrt(v1+v2+.0006)*amp;
    vec3 sum=vec3(0.); float fr=0., gl=0.;
    for(int i=0;i<4;i++){ vec2 j=vec2(i<2?-1.:1.,(i&1)==0?-.62:1.1)*sg*.9; if(i==1||i==2) j=j.yx*vec2(1.,-1.); vec3 n=normalize(vec3(-(s.x+j.x),1.,-(s.y+j.y))); float nv=dot(n,-V); if(nv<.02){ n=normalize(n-V*(.02-nv)*1.02); nv=.02; }
      vec3 r=reflect(V,n); r.y=abs(r.y)+.002; float fz=.02+.98*pow(1.-nv,5.); vec2 e=r.xy/max(r.z,.08); sum+=sky(e,sg,0.)*fz; fr+=fz;
      float d=length(e-sun.xy)/sun.z, w=.10+sg*1.1/sun.z*.35; gl+=smoothstep(1.+w,1.-w,d)*fz/(1.+w*.5)*smoothstep(-.02,.03,e.y); }
    sum*=.25; gl*=.25; fr*=.25; vec3 deep=vec3(.0012,.0040,.0120)+vec3(.0015,.006,.011)*clamp(s.y*3.+.4,0.,1.);
    float path=clamp(pulseAt-log(D/H)/5.5,-1.,1.); vec3 pc=pulse*exp(-path*path*70.);
    wa=sum*.58+deep*(1.-fr)+gl*mood*mix(vec3(1.,.50,.14),vec3(1.,.66,.26),smoothstep(.05,.7,gl))*(1.25+.0*lit)+gl*pc*5.+sum*pc*2.2;
    float fog=exp(-dy*F/R.y*55.); wa=mix(wa,sky(vec2(q.x,.0015),0.,0.)*.62+gl*.25*mood,fog*.38);
    float below=(hz-f.y)/max(hz,1.); float kf=mix(1.,mix(.62,.16,calm),smoothstep(.02,.75,below))*mix(1.,mix(.21,.12,calm),smoothstep(dk+mix(.085,.055,calm)*R.y,dk-.015*R.y,f.y)); wa=wa*kf+G0*G0*(1.-kf);
  }
  c=mix(up,wa,seaK); c*=mix(1.,.62,calm);
  float pk=max(c.r,max(c.g,c.b)); c*=pk>.8?(.8+.2*(1.-exp(-(pk-.8)*3.)))/pk:1.; c=mix(c,vec3(pk*.9),smoothstep(1.4,5.,pk)*.25);
  c=sqrt(max(c,0.)); c=mix(G0,c,smoothstep(gnd,gnd+.30*R.y,f.y));
  o=vec4(c+(hash(f+fract(T)*91.)-.5)/255.,1.); }`;

  let cv, gl, U, texA, texB, texS, half, lost = false, raf = 0, on = true, q = 1, slow = 0, skip = 0, W = 0, HH = 0, last = 0, t0 = 0, clock = 0, drawn = 0, meter = [], simMs = 0;
  const rings = [0, 0, 0, 0].map(() => ({ x: 0, y: 0, t: -9 })); let ringAt = 0, pulse = { t: -9, c: [0, 0, 0] }, dirty = true;
  // where the camera looks: all in points of the screen (hz = the horizon from the top, x, r = the sun, lift = its centre above the horizon in radii)
  const goal = { hz: 420, x: .5, r: 125, lift: 0, calm: 0, gnd: 1, lit: 1, amp: 1, profit: 0, dk: 700 }, now = { ...goal }; let spent = 0, first = true, rise = 0, held = false;
  const mix = (a, b, t) => a + (b - a) * t, hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const STOPS = [[0, "#ec8350"], [.08, "#d8664f"], [.2, "#a8455c"], [.36, "#5f305d"], [.54, "#2b2350"], [.74, "#111740"], [1, "#060a20"]], GROUND = hex("#070a1a").map(v => v / 255);
  function ramp() { const D = new Uint8Array(256 * 4); for (let i = 0; i < 256; i++) { const e = i / 255; let k = 0; while (k < STOPS.length - 2 && e > STOPS[k + 1][0]) k++; const [a, A] = STOPS[k], [b, B] = STOPS[k + 1], t = Math.min(1, (e - a) / (b - a)), s = t * t * (3 - 2 * t) * .5 + t * .5, x = hex(A), y = hex(B); for (let j = 0; j < 3; j++) D[i * 4 + j] = mix(x[j], y[j], s); D[i * 4 + 3] = 255; } return D; }
  function tex(unit, wrap, min) { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return t; }
  function build() {
    gl = cv.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "default" }); if (!gl) return false;
    if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) { gl = null; return false; }
    const sh = (k, s) => { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(x)); return x; }, pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pr)); gl.useProgram(pr);
    U = new Proxy({}, { get: (o, k) => o[k] !== undefined ? o[k] : o[k] = gl.getUniformLocation(pr, k) });
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const l = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    const who = gl.getExtension("WEBGL_debug_renderer_info"); if (who && /swiftshader|llvmpipe|software/i.test(gl.getParameter(who.UNMASKED_RENDERER_WEBGL))) { slow = 2; q = .42; }      // a computer without a graphics chip: a calm picture, renewed now and then
    if (!PA) { PA = patch(LA, 15, 1.15, .088, 3.6, 3); PB = patch(LB, 1.25, .16, .072, 5, 2); }
    const an = gl.getExtension("EXT_texture_filter_anisotropic"), most = an ? Math.min(12, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)) : 1;
    texA = tex(0, gl.REPEAT, gl.LINEAR_MIPMAP_LINEAR); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, most); texB = tex(1, gl.REPEAT, gl.LINEAR_MIPMAP_LINEAR); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, most);
    const v = veils.kept = veils.kept || veils(); tex(2, gl.REPEAT, gl.LINEAR_MIPMAP_LINEAR); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, v.W, v.H, 0, gl.RED, gl.UNSIGNED_BYTE, v.D); gl.generateMipmap(gl.TEXTURE_2D);
    texS = tex(3, gl.CLAMP_TO_EDGE, gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, ramp()); ["A", "B", "C", "S"].forEach((k, i) => gl.uniform1i(U[k], i)); return true;
  }
  function size() {
    const w = innerWidth, h = innerHeight; if (w === W && Math.abs(h - HH) < 110 && !dirty) return; W = w; HH = h; cv.style.height = h + "px"; const d = Math.min(devicePixelRatio || 1, w < 900 ? 2 : 1.5), most = Math.sqrt(2.6e6 / (w * h * d * d)), k = d * Math.min(1, most) * q; cv.width = Math.round(w * k); cv.height = Math.round(h * k); dirty = false;
  }
  function paint(dt) {
    size(); if (first) { Object.assign(now, goal); if (!still.matches && !held) { now.lift = -1.12; now.lit = .45; rise = 1; } first = false; } rise = Math.max(0, rise - dt / 7); const jump = still.matches || slow === 2, z = jump ? 1 : 1 - Math.exp(-dt * 3.1), zs = jump ? 1 : 1 - Math.exp(-dt * (rise ? .55 + 1.1 * (1 - rise) : 2.2)); for (const k in goal) now[k] += (goal[k] - now[k]) * (k === "lift" || k === "lit" ? zs : z);
    const k = cv.width / W, s = performance.now(); waves(clock); simMs = simMs * .9 + (performance.now() - s) * .1;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texA); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, N, N, 0, gl.RGBA, gl.FLOAT, outA); gl.generateMipmap(gl.TEXTURE_2D);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texB); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, N, N, 0, gl.RGBA, gl.FLOAT, outB); gl.generateMipmap(gl.TEXTURE_2D);
    const h = cv.height, F = Math.max(h, 760 * k) * 1.45, hz = h - now.hz * k, e = now.r * k / F, g = Math.max(-1, now.profit);
    gl.viewport(0, 0, cv.width, h); gl.uniform2f(U.R, cv.width, h); gl.uniform1f(U.T, clock % 3600); gl.uniform1f(U.F, F); gl.uniform1f(U.hz, hz); gl.uniform1f(U.top, Math.max(now.hz * k, 200 * k) / F); gl.uniform1f(U.calm, now.calm); gl.uniform1f(U.gnd, h * (1 - now.gnd) - (now.gnd >= 1 ? h * .0 : 0)); gl.uniform1f(U.amp, now.amp); gl.uniform1f(U.lit, now.lit); gl.uniform1f(U.peak, peak); gl.uniform1f(U.dk, h - now.dk * k); gl.uniform1f(U.low, q < .55 ? 1 : 0);
    gl.uniform4f(U.sun, (now.x - .5) * cv.width / F, now.lift * e, e, 0); gl.uniform3f(U.mood, 1, 1 + .06 * g, 1 + .2 * g); gl.uniform3fv(U.G0, GROUND);
    const a = (clock - pulse.t) / 3.4; gl.uniform1f(U.pulseAt, 1.15 - a * 1.35); gl.uniform3fv(U.pulse, a >= 0 && a < 1 ? pulse.c.map(v => v * Math.sin(Math.PI * Math.min(1, a * 1.02)) ** .6) : [0, 0, 0]);
    gl.uniform4fv(U["ring[0]"], rings.flatMap(r => { const a = clock - r.t; return a > 0 && a < 3.2 ? [r.x, r.y, a, Math.min(1, a * 5) * (1 - a / 3.2) ** 2] : [0, 0, 0, 0]; }));
    gl.drawArrays(gl.TRIANGLES, 0, 3); drawn++;
  }
  // finer on a strong device, coarser on a weak one; never by stuttering
  function govern(ms, want) {
    if (slow === 2 || ms > 1500) return; const over = want ? 12 : 0; meter.push(ms); spent += ms; if (meter.length < 45 && (spent < 1200 || meter.length < 4)) return; const n = meter.length; spent = 0; const L = meter.sort((a, b) => a - b), m = L[n >> 1], bad = L[Math.floor(n * .85)]; meter = []; if (m > 110) { q = .42; slow = 2; dirty = true; return; }
    if (bad > 24 + 2 * over || m > 19 + 2 * over) { if (q > .45) { q = Math.max(.42, q * (m > 40 ? .6 : .82)); dirty = true; try { localStorage.setItem("tb_n_sea", q.toFixed(2)); } catch (e) {} } else slow = Math.max(slow, 1); }
  }
  function frame(t) {
    raf = 0; if (!on || lost || document.hidden) return; raf = requestAnimationFrame(frame); const gone = scrollY > HH * 1.02 && !first; if (gone) { last = t; return; }
    const ms = t - last, want = slow === 2 ? Math.abs(goal.hz - now.hz) > 1 || Math.abs(goal.lift - now.lift) > .02 || dirty ? 200 : 4000 : slow === 1 || now.calm > .9 && goal.calm === 1 && Math.abs(goal.hz - now.hz) < 1 ? 30 : 0; if (ms < want) return; const dt = Math.min(.05, ms / 1000); last = t; if (still.matches && !first && Math.abs(goal.hz - now.hz) < .5 && drawn > 2 && !dirty) { if (ms < 1000) return; } else if (!still.matches) clock += slow === 2 ? .05 : dt; govern(ms, want); paint(dt);
  }
  const wake = () => { if (!raf && on && gl && !lost && !document.hidden) { last = performance.now() - 16; raf = requestAnimationFrame(frame); } };
  function start() {
    cv = document.createElement("canvas"); cv.id = "sea"; cv.setAttribute("aria-hidden", "true"); document.body.prepend(cv); clock = 40 + Math.random() * 120;
    try { const k = +localStorage.getItem("tb_n_sea"); q = k ? Math.min(1, k / .93) : innerWidth < 900 ? .85 : 1; } catch (e) {}      // what this device managed last time, and a little more
    try { if (!build()) throw Error("no WebGL2"); } catch (e) { console.warn("The sea stands still: " + e.message); gl = null; document.documentElement.classList.add("nosea"); cv.remove(); return; }
    cv.addEventListener("webglcontextlost", e => { e.preventDefault(); lost = true; }); cv.addEventListener("webglcontextrestored", () => { lost = false; build(); dirty = true; wake(); });
    document.addEventListener("visibilitychange", wake); addEventListener("resize", () => { dirty = dirty || innerWidth !== W; wake(); });
    // a finger on the water leaves a ring
    document.addEventListener("pointerdown", e => { if (slow || still.matches) return; const y = e.pageY - now.hz; if (y < 14 || e.pageY > HH) return; const F = Math.max(HH, 760) * 1.45, D = 2.35 / (y / F); rings[ringAt++ % 4] = { x: (e.clientX - W / 2) / F * D, y: D, t: clock }; }, { passive: true }); wake();
  }
  window.SEA = {
    start, to(o) { Object.assign(goal, o); document.documentElement.style.setProperty("--hz", goal.hz + "px"); document.documentElement.style.setProperty("--sunx", goal.x * 100 + "%"); wake(); },
    // a light runs over the water towards you: green for a sale with profit, red for one with a loss, gold for a purchase
    light(c) { pulse = { t: clock, c: c === "up" ? [.05, 1, .42] : c === "dn" ? [1, .10, .05] : [1, .62, .2] }; },
    show(v) { on = v; if (cv) cv.style.visibility = v ? "" : "hidden"; if (v) wake(); else { cancelAnimationFrame(raf); raf = 0; } },
    get state() { return { q, slow, drawn, simMs, gl: !!gl, w: cv && cv.width, h: cv && cv.height, now: { ...now } }; },
    at(t) { clock = t; first = held = true; if (gl) paint(.016); }
  };
})();
