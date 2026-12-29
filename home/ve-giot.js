// Vẽ giọt nước đang lớn dần bằng WebGL: tính thẳng từng điểm ảnh theo đường viền, mép luôn mịn và nhẹ máy.
// veGiot(tên, cỡ, {r0, r1, r, t, den, mau, toi}) trả về canvas, hoặc null nếu máy không có WebGL (bien-dang.js khi đó tự vẽ cách cũ).
// r0, r1, r: bán kính theo góc của dáng tròn, dáng riêng và dáng hiện tại, mỗi bảng VG_GOC số. Nạp sau nhap-anh.js.
const VG_GOC = 256;
const veGiot = (() => {
  const VS = `#version 300 es
in vec2 a; out vec2 s; void main(){ s = vec2(a.x, -a.y) / .74; gl_Position = vec4(a, 0, 1); }`;
  const FS = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 s; out vec4 ra;
uniform sampler2D T0, T1, L0, L1, ban; uniform vec4 den0, den1; uniform vec3 mau, toi; uniform float t, u;   // u: bán kính 1 bằng bao nhiêu điểm ảnh
const int G = ${VG_GOC};
vec3 lay(int k) { return texelFetch(ban, ivec2((k + G) % G, 0), 0).rgb; }
vec4 trong(vec3 m, float r) { float l = 1. - pow(min(r, 1.), 3.); return vec4(max(vec3(0), mix(vec3(dot(m, vec3(1. / 3.))), m, 1. + .6 * l) - .055 * l), 1. - .38 * l); }   // nước trong mờ, cùng công thức với nhap-giot.js
vec4 than(sampler2D T, sampler2D L, vec4 den, vec2 q, float r) {
  vec2 v = clamp(.5 + .37 * q, .004, .996); vec4 b = textureLod(T, v, 0.); vec4 m = trong(mau * (1. - b.a) + b.rgb, r); m.rgb *= m.a;
  for (int k = 0; k < 4; k++) if (den[k] > .004) { vec4 l = textureLod(L, (v + vec2(k % 2, k / 2)) * .5, 0.) * den[k]; m = m * (1. - l.a) + l; }
  return m;
}
void main() {
  float d = length(s), v = fract(atan(s.y, s.x + 1e-6) / 6.2831853) * float(G); int k = int(v); float w = v - float(k);
  vec3 A = lay(k), B = lay(k + 1), r = mix(A, B, w);
  float dr = mix(B.b - lay(k - 1).b, lay(k + 2).b - A.b, w) * float(G) / 12.5663706;   // độ dốc của viền theo góc
  float f = (d - r.b) * u / sqrt(1. + dr * dr / (r.b * r.b)), phu = clamp(.5 - f, 0., 1.);
  float bong = .34 / (1. + exp(1.7 * f / (.055 * u))) * smoothstep(1.34, 1.2, d);   // bóng sát mép
  vec2 q = s / max(r.b, 1e-3);
  vec4 m = phu > 0. ? mix(than(T0, L0, den0, q * r.r, length(q)), than(T1, L1, den1, q * r.g, length(q)), t) : vec4(0);
  ra = m * phu + vec4(toi, 1.) * bong * (1. - phu);
}`;
  let gl = null, cv = null, P = null, U = null, hong = false; const kho = {}, so = new Float32Array(VG_GOC * 3);
  function tao() {
    cv = document.createElement('canvas'); gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) { hong = true; return; }
    cv.addEventListener('webglcontextlost', () => { hong = true; });
    P = gl.createProgram();
    [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(([l, m]) => { const h = gl.createShader(l); gl.shaderSource(h, m); gl.compileShader(h); gl.attachShader(P, h); });
    gl.linkProgram(P);
  }
  function hoan() {
    if (!gl.getProgramParameter(P, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(P)); hong = true; return; }
    gl.useProgram(P); U = {}; ['T0', 'T1', 'L0', 'L1', 'ban', 'den0', 'den1', 'mau', 'toi', 't', 'u'].forEach((k) => { U[k] = gl.getUniformLocation(P, k); });
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(P, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    ['T0', 'T1', 'L0', 'L1', 'ban'].forEach((k, i) => gl.uniform1i(U[k], i)); tam(4, gl.NEAREST);
  }
  function tam(o, loc, anh) {
    const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + o); gl.bindTexture(gl.TEXTURE_2D, x);
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach((p) => gl.texParameteri(gl.TEXTURE_2D, p, loc)); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((p) => gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE));
    if (anh) { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, anh); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); }
    return x;
  }
  function nap(ten) {   // ảnh của một giọt, null nếu ảnh chưa tải xong
    if (kho[ten]) return kho[ten]; const A = [NHAP_ANH['tron-' + ten], NHAP_ANH[ten]]; if (!A.every((x) => x && x.every((i) => i.complete && i.naturalWidth))) return null;
    return (kho[ten] = [A[0][0], A[1][0], A[0][1], A[1][1]].map((i) => tam(0, gl.LINEAR, i)));
  }
  // chuẩn bị sẵn khi máy rảnh, mỗi lần một ít, để giọt đầu tiên lớn lên không bị khựng
  let lan = 0;
  function am() {
    if (hong || ++lan > 200) return;
    try {
      if (!P) tao(); else if (!U) { const x = gl.getExtension('KHR_parallel_shader_compile'); if (!x || gl.getProgramParameter(P, x.COMPLETION_STATUS_KHR)) hoan(); }
      else { const t = Object.keys(NHAP_ANH).find((k) => !k.startsWith('tron-') && !kho[k]); if (!t) { const m = new Array(VG_GOC).fill(1), k = Object.keys(kho)[0]; if (k) document.createElement('canvas').getContext('2d').drawImage(veLan(k, 300, { r0: m, r1: m, r: m, t: 0, den: [[1, 1, 1, 1], [1, 1, 1, 1]], mau: [0, 0, 0], toi: [0, 0, 0] }), 0, 0); return; } nap(t); }
    } catch (e) { hong = true; return; }
    setTimeout(() => ranh(am), 60);
  }
  setTimeout(() => ranh(am), 1200);
  function veLan(ten, n, o) {
    if (hong) return null;
    try {
      if (!P) tao(); if (!hong && !U) hoan(); if (hong) return null;
      const K = nap(ten); if (!K) return null;
      K.forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); });
      if (cv.width !== n) cv.width = cv.height = n;
      for (let i = 0; i < VG_GOC; i++) { so[i * 3] = o.r0[i]; so[i * 3 + 1] = o.r1[i]; so[i * 3 + 2] = o.r[i]; }
      gl.activeTexture(gl.TEXTURE4); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB32F, VG_GOC, 1, 0, gl.RGB, gl.FLOAT, so);
      gl.uniform4fv(U.den0, o.den[0]); gl.uniform4fv(U.den1, o.den[1]); gl.uniform3fv(U.mau, o.mau); gl.uniform3fv(U.toi, o.toi); gl.uniform1f(U.t, o.t); gl.uniform1f(U.u, 0.37 * n);
      gl.viewport(0, 0, n, n); gl.drawArrays(gl.TRIANGLES, 0, 3); return cv;
    } catch (e) { console.warn('Không dùng được WebGL:', e.message); hong = true; return null; }
  }
  return veLan;
})();
