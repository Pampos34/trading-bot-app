// The telescope of the Observatory, drawn by the graphics chip: a light model of it, turned to any angle, with the finished pictures as its surface.
// So every picture of the screen shows a new position (60, 90 or 120 a second, as fast as the screen is). Without a graphics chip obs.js shows the finished pictures.
"use strict";
const SCOPE = (() => {
  const VS = `#version 300 es
  layout(location=0) in vec3 p; layout(location=1) in float b; uniform mat4 P, T[2], A[2], B[2], H[2]; uniform vec3 lo, sz; uniform vec4 box; out vec2 a, c, h;
  vec2 uv(vec4 q) { return (vec2(q.x / q.w + 1., 1. - q.y / q.w) * .5 - box.xy) / (box.zw - box.xy); }
  void main() { int i = int(b + .5); vec4 v = vec4(lo + p * sz, 1.), q = P * (T[i] * v); a = uv(P * (A[i] * v)); c = uv(P * (B[i] * v)); h = uv(P * (H[i] * v)); vec2 u = uv(q); gl_Position = vec4((u.x * 2. - 1.) * q.w, (1. - u.y * 2.) * q.w, q.zw); }`;
  const FS = `#version 300 es
  precision highp float; in vec2 a, c, h; out vec4 o; uniform sampler2D X, Y, Z; uniform float k, f;
  vec3 g(sampler2D s, vec2 u) { vec4 v = texture(s, u); return v.rgb / max(v.a, .02); }
  void main() { vec3 v = mix(g(X, a), g(Y, c), k); if (f > 0.) v = mix(v, g(Z, h), f); o = vec4(v, 1.); }`;
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
  const rot = (c, d, w) => { const l = Math.hypot(...d), [x, y, z] = d.map(v => v / l), C = Math.cos(w), S = Math.sin(w), t = 1 - C, m = [t * x * x + C, t * x * y + S * z, t * x * z - S * y, t * x * y - S * z, t * y * y + C, t * y * z + S * x, t * x * z + S * y, t * y * z - S * x, t * z * z + C], [a, b, e] = c; return new Float32Array([m[0], m[1], m[2], 0, m[3], m[4], m[5], 0, m[6], m[7], m[8], 0, a - m[0] * a - m[3] * b - m[6] * e, b - m[1] * a - m[4] * b - m[7] * e, e - m[2] * a - m[5] * b - m[8] * e, 1]); };
  // files: the model; box: its part of the room's picture; pic(k): the picture of place k (0 to 32, even), sharp(k): the same in full sharpness
  async function make(cv, file, box, pic) {
    const gl = cv.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "high-performance" }); if (!gl) throw new Error("no graphics chip");
    const r = await fetch(file); if (!r.ok) throw new Error(file); const D = await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(), U = new Uint8Array(D), n0 = new DataView(D).getUint32(0, true), M = JSON.parse(new TextDecoder().decode(U.subarray(4, 4 + n0))); let at = 4 + n0;
    const n = M.n, pos = new Uint16Array(n * 3); for (let i = 0; i < 3 * n; i++) pos[(i % n) * 3 + (i / n | 0)] = U[at + i] | U[at + 3 * n + i] << 8; at += 6 * n; const body = U.slice(at, at + n); at += n; const m = M.f * 3, ix = new Uint32Array(m); for (let i = 0, v = 0; i < m; i++) { const z = (U[at + i] | U[at + m + i] << 8 | U[at + 2 * m + i] << 16 | U[at + 3 * m + i] << 24) >>> 0; v += z & 1 ? -(z + 1) / 2 : z / 2; ix[i] = v; }
    const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); gl.useProgram(p);
    const buf = (t, d) => { gl.bindBuffer(t, gl.createBuffer()); gl.bufferData(t, d, gl.STATIC_DRAW); }; buf(gl.ARRAY_BUFFER, pos); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.UNSIGNED_SHORT, true, 0, 0); buf(gl.ARRAY_BUFFER, body); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.UNSIGNED_BYTE, false, 0, 0); buf(gl.ELEMENT_ARRAY_BUFFER, ix);
    const u = k => gl.getUniformLocation(p, k), L = Object.fromEntries(["P", "T", "A", "B", "H", "lo", "sz", "box", "X", "Y", "Z", "k", "f"].map(k => [k, u(k)])); gl.uniformMatrix4fv(L.P, false, M.P); gl.uniform3fv(L.lo, M.lo); gl.uniform3fv(L.sz, M.hi.map((v, i) => v - M.lo[i])); gl.uniform4fv(L.box, box); gl.uniform1i(L.X, 0); gl.uniform1i(L.Y, 1); gl.uniform1i(L.Z, 2); gl.enable(gl.DEPTH_TEST);
    const tex = im => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); return t; };
    // the place t, from -1 to 1: both bodies turn about the long axis, the tube also up and down
    const pose = t => { const h = rot(M.J, M.PA, 34 * Math.PI / 180 * t), q = new Float32Array(32); q.set(mul(h, rot(M.TC, M.DC, 7 * Math.PI / 180 * Math.sin(t * Math.PI))), 0); q.set(h, 16); return q; }, POSE = [...Array(33).keys()].map(k => pose((k - 16) / 16)), K = {}, F = {};
    const near = (x, d) => { let b = -1; for (const k in K) if (d * (k - x) >= 0 && (b < 0 || Math.abs(k - x) < Math.abs(b - x))) b = +k; return b; };
    return {
      add(k, im) { if (!K[k] && !gl.isContextLost()) K[k] = tex(im); }, sharp(k, im) { if (!F[k] && !gl.isContextLost()) { F[k] = tex(im); F[k].t = performance.now(); } }, get lost() { return gl.isContextLost(); }, get ready() { return Object.keys(K).length > 0; },
      // true: a sharp picture is still fading in, draw again
      draw(t) {
        if (gl.isContextLost()) return false; const x = (t + 1) * 16; let a = near(x, -1), b = near(x, 1); if (a < 0) a = b; if (b < 0) b = a; if (a < 0) return false; let s = -1, f = 0, more = false; for (const k in F) { const age = Math.min(1, (performance.now() - F[k].t) / 260), v = Math.max(0, 1 - Math.abs(k - x) / 1.6); if (v * age > f || s < 0) { s = +k; f = v * v * (3 - 2 * v) * age; } if (v > 0 && age < 1) more = true; }
        gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniformMatrix4fv(L.T, false, pose(t)); gl.uniformMatrix4fv(L.A, false, POSE[a]); gl.uniformMatrix4fv(L.B, false, POSE[b]); gl.uniformMatrix4fv(L.H, false, POSE[s < 0 ? a : s]); gl.uniform1f(L.k, a === b ? 0 : (x - a) / (b - a)); gl.uniform1f(L.f, s < 0 ? 0 : f);
        [K[a], K[b], s < 0 ? K[a] : F[s]].forEach((q, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, q); }); gl.drawElements(gl.TRIANGLES, m, gl.UNSIGNED_INT, 0); return more;
      },
      end() { const e = gl.getExtension("WEBGL_lose_context"); if (e) e.loseContext(); }
    };
  }
  return { make };
})();
