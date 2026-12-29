// Các giọt to hết cỡ đứng cạnh nhau thì nhập thành một khối nước. Cả trang là một vòng giọt: giọt bên trái, hàng trên, giọt bên phải, hàng dưới rồi trở lại giọt bên trái.
// Khối nước vẽ bằng WebGL: đường viền chung, sáng tối chạy liền suốt khối, màu hai bên hòa vào nhau.
// Bóng đổ và vệt sáng cũng tính lại cho cả khối. Máy không có WebGL thì các giọt chỉ to lên, không nhập.
// Nạp hinh.js và nhap-anh.js trước. bien-dang.js gọi hangGiot(các giọt theo thứ tự chuỗi, số hàng của từng giọt, cặp nào được nhập).
const ranh = (f) => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 400 }) : setTimeout(f, 30));   // làm khi máy rảnh
const EM = (u, v, x) => { const t = Math.min(1, Math.max(0, (x - u) / (v - u))); return t * t * (3 - 2 * t); };
const NHAP_VS = `#version 300 es
in vec2 a; uniform vec4 o; out vec2 p; void main(){ p = o.xy + (a * .5 + .5) * o.zw; gl_Position = vec4(a.x, -a.y, 0, 1); }`;
const NHAP_FS = `#version 300 es
precision highp float; precision highp sampler2D; precision highp sampler2DArray;
in vec2 p; out vec4 ra;
uniform sampler2D ban, mep; uniform sampler2DArray T, L;   // bán kính, hai mép của từng đoạn nối, thân giọt, 4 hướng sáng
const int M = 10;
uniform vec4 c[M], den[M], khuc[M]; uniform vec2 gian[M], chanh[M], goc[M]; uniform vec3 mau[M]; uniform float hut[M], mo[M], day[M]; uniform int hang[M], tu, so, vong, N, soHop; uniform vec4 hop[2]; uniform vec3 eo[M]; uniform float net, tan[M]; uniform vec4 oTim, tr;   // khuc: hướng đoạn nối, độ dài; chanh: mép trên dưới của hàng; goc: đầu đoạn nằm ở chỗ chuỗi rẽ; hop: chữ cần chừa ra; oTim: ô tìm kiếm; tan: giọt thật đã hiện lên thay giọt vẽ chung bao nhiêu; tr: x nhỏ hơn 1000 là đang có dòng chảy, y bề rộng vành nước quanh miệng vực, z thời gian, w vành lan xa miệng dòng bao nhiêu; eo: giữa chỗ nối chéo và tầm hút
uniform vec4 dA[M], dB[M], dC[M]; uniform vec2 rut;   // dòng nước từ mỗi giọt vào ô: đường cong 3 điểm, nửa bề rộng, chiều dài, đoạn đang có nước (đuôi, đầu), nhịp, độ phồng ở đầu; rut: ô mở thành vực tới đâu, hướng đèn
const float TAU = 6.2831853;
vec2 bk(int i, vec2 q) { float v = fract(atan(q.y, q.x) / TAU) * 128.; int k = int(v); return mix(texelFetch(ban, ivec2(k % 128, i), 0).rg, texelFetch(ban, ivec2((k + 1) % 128, i), 0).rg, fract(v)); }
float chan(float f, float e, float n) { float j = max(0., n - abs(f - e)); return max(f, e) + j * j / (4. * n); }
float hoa(float a, float b, float k) { float h = max(0., k - abs(a - b)); return min(a, b) - (k > 1. ? h * h / (4. * k) : 0.); }
// nước trong mờ: giữa giọt nhìn thấy sàn, ra mép đặc dần; màu đậm lên để nhìn qua sàn xám vẫn tươi. Cùng công thức trong ve-giot.js và lam-trong.py (ảnh than-*.png)
vec4 trong(vec3 m, float r) { float l = 1. - pow(min(r, 1.), 3.); return vec4(max(vec3(0), mix(vec3(dot(m, vec3(1. / 3.))), m, 1. + .6 * l) - .055 * l), 1. - .38 * l); }
vec4 giot(int i, vec2 s) {
  float r = bk(i, s + vec2(1e-5)).g; vec2 t = clamp(.5 + .37 * min(r, 1.25) * s, .004, .996);
  vec4 b = textureLod(T, vec3(t, i), 0.); vec4 m = trong(mau[i] * (1. - b.a) + b.rgb, length(s)); m.rgb *= m.a;
  for (int k = 0; k < 4; k++) { float w = den[i][k]; if (w > .004) m = m * (1. - (textureLod(L, vec3((t + vec2(k % 2, k / 2)) * .5, i), 0.) * w).a) + textureLod(L, vec3((t + vec2(k % 2, k / 2)) * .5, i), 0.) * w; }
  return vec4(m.rgb / m.a, m.a);
}
vec3 lab(vec3 v) { v = pow(max(v, 0.), vec3(2.2)); vec3 l = pow(mat3(.4122, .2119, .0883, .5363, .6807, .2817, .0515, .1074, .6300) * v, vec3(1. / 3.)); return mat3(.2105, 1.978, .0259, .7936, -2.4286, .7828, -.0041, .4506, -.8087) * l; }
vec3 rgb(vec3 v) { vec3 l = mat3(1., 1., 1., .3963, -.1056, -.0895, .2158, -.0639, -1.2915) * v; l = l * l * l; return pow(max(mat3(4.0767, -1.2684, -.0042, -3.3077, 2.6098, -.7034, .2310, -.3413, 1.7076) * l, 0.), vec3(1. / 2.2)); }
vec3 pha(vec3 a, vec3 b, float t) {   // hòa màu giữ độ tươi, không bị xám ở giữa
  vec3 x = lab(a), y = lab(b), z = mix(x, y, t); float c0 = mix(length(x.yz), length(y.yz), t), c1 = length(z.yz);
  z.yz *= mix(1., min(c0 / max(c1, 1e-3), 1.9), .7); return rgb(z);
}
float cat(float f, int i) { return chan(chan(f, p.y - chanh[i].y, 22.), chanh[i].x - p.y, 40.); }
int sau(int i) { return (i + 1) % N; }
vec2 re(int i, int k) { int j = (i + N - 1) % N; bool dau = k == 0 && vong == 0, het = k == so - 1 && vong == 0; return dau ? khuc[i].xy : het ? khuc[j].xy : normalize(khuc[i].xy + khuc[j].xy); }   // đường phân chia giữa hai đoạn nối ở giọt i, giọt thứ k của khối
float h0, f, pb, b1 = -1., g1 = 1e4;   // b1, g1: độ phồng và khối nước ở chỗ nối đầu tiên, để khép vòng cho mượt
float hopTron(vec2 q, vec2 n, float r) { vec2 e = abs(q) - n + r; return length(max(e, 0.)) + min(max(e.x, e.y), 0.) - r; }
float nhieu(vec2 q) { vec2 i = floor(q), e = q - i; e = e * e * (3. - 2. * e); vec4 h = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1, 0), vec2(127.1, 311.7)), dot(i + vec2(0, 1), vec2(127.1, 311.7)), dot(i + 1., vec2(127.1, 311.7)))) * 43758.5453); return mix(mix(h.x, h.y, e.x), mix(h.z, h.w, e.x), e.y); }
// lòng vực dưới ô tìm kiếm. nuoc: màu nước tràn qua mép ở chỗ này; co: có nước hay đã cạn. Nhìn chếch từ trên xuống nên thấy vách phía trên nhiều hơn vách phía dưới.
vec3 vuc(vec2 l, float sb, vec3 nuoc, float co) {
  float w = oTim.w, a = .62 * w; vec2 g = vec2(clamp(l.x, w - oTim.z, oTim.z - w), a), n = (l - g) / max(length(l - g), 1e-3), mep = vec2(g.x, 0.) + n * w;   // mep: chỗ nước rời miệng vực
  float day = hopTron(l - vec2(0., a), vec2(oTim.z - .85 * w, .12 * w), .12 * w), u = clamp(-sb / (max(-sb, 0.) + max(day, 0.) + 1e-3), 0., 1.), roi = sqrt(u);
  float soi = nhieu(mep * .42 + 7.) * .35 + nhieu(mep * .16) * .65, troi = nhieu(vec2(dot(mep, vec2(.17, .23)), roi * 2.2 - tr.z * 2.8)), tia = smoothstep(.4, .75, .5 * soi + .5 * troi);   // sợi nước mảnh, sáng tối trôi xuống nhanh dần
  vec3 vach = mix(vec3(.34, .33, .33), vec3(.1), smoothstep(0., .8, u)), sam = nuoc * mix(vec3(dot(nuoc, vec3(.33))), nuoc, 1.5) * .66;
  vec3 man = mix(nuoc * 1.03, sam, smoothstep(.04, .8, u) * (1. - .8 * smoothstep(-.2, .8, n.y))); man += (vec3(.55) + .45 * nuoc) * tia * .13 * smoothstep(.02, .3, u);
  man = mix(man, vec3(1), .5 * exp(-pow((sb + 2.6) / 2., 2.)) * (.6 - .4 * n.y));   // nước cong qua mép, bắt sáng
  float bot = smoothstep(.5, 1., u + .26 * (nhieu(vec2(mep.x * .075, tr.z * 1.7)) - .5)) * (.72 + .28 * nhieu(l * vec2(.12, .16) + vec2(0., -tr.z * 2.6)));   // bọt trắng tung dưới đáy
  man = mix(man, mix(vec3(.97, .99, 1.), nuoc * 1.2, .25), .86 * bot);
  return mix(vach, man, co);
}
// dòng nước: khoảng cách tới mép (x), vị trí dọc dòng 0..1 (y), lệch ngang so với giữa dòng -1..1 (z)
vec3 dong(int i, vec2 q) {
  vec2 A = dA[i].xy, a = dA[i].zw - A, C = dB[i].xy, b = C - A - 2. * a, d = A - q; float s0 = dC[i].x, s1 = dC[i].y;
  if (s1 <= s0) return vec3(1e4, 0., 0.);
  float kk = 1. / dot(b, b), kx = kk * dot(a, b), ky = kk * (2. * dot(a, a) + dot(d, b)) / 3., kz = kk * dot(d, a), P = ky - kx * kx, Q = kx * (2. * kx * kx - 3. * ky) + kz, h = Q * Q + 4. * P * P * P, t;
  if (h >= 0.) { h = sqrt(h); vec2 x = (vec2(h, -h) - Q) / 2., v = sign(x) * pow(abs(x), vec2(1. / 3.)); t = clamp(v.x + v.y - kx, s0, s1); }
  else { float z = sqrt(-P), v = acos(clamp(Q / (P * z * 2.), -1., 1.)) / 3., m = cos(v), n = sin(v) * 1.7320508; vec2 x = clamp(vec2(m + m, -n - m) * z - kx, s0, s1), e0 = d + (2. * a + b * x.x) * x.x, e1 = d + (2. * a + b * x.y) * x.y; t = dot(e0, e0) < dot(e1, e1) ? x.x : x.y; }
  vec2 e = d + (2. * a + b * t) * t, T = normalize(a + b * t + 1e-4); float dau = (t - s1) * dB[i].w / (dB[i].z * 1.5);
  float w = dB[i].z * (1.3 - .45 * smoothstep(0., .7, t)) * (1. + .15 * sin(t * dB[i].w * .055 - tr.z * 6.5 + dC[i].z)) + dC[i].w * dB[i].z * exp(-dau * dau);
  w *= 1. + .55 * smoothstep(.15, .5, s0) * exp(-pow((t - s0) * dB[i].w / (dB[i].z * 2.6), 2.));   // chỗ to chỗ nhỏ trôi theo dòng
  return vec3(length(e) - w, t, (e.x * T.y - e.y * T.x) / w);
}
float bo(float a, float b) { return 70. * (1. - exp(-10. * a * b / (a + b + .5) / 70.)); }
void noiHang(float h1, float cho) { float g = hoa(h0, h1, cho), b = min(h0, h1) - g; f = hoa(f, g, bo(pb, b)); if (h0 < 9e3 && b1 < 0.) { b1 = b; g1 = g; } pb = b; h0 = h1; }   // hai hàng chỉ dính nhau qua giọt ở giữa, không hút thẳng nhau
void main() {
  float d[M]; vec2 q[M]; float R[M]; float h1 = 1e4, hd = 1e4, cho = 0.; f = h0 = 1e4; pb = 0.; bool dauHang = true;
  for (int k = 0; k < so; k++) {
    int i = (tu + k) % N, j = (i + N - 1) % N;
    q[i] = (p - c[i].xy) / gian[i]; R[i] = c[i].z * bk(i, q[i]).r; d[i] = (length(q[i]) - R[i]) * c[i].w;
    if (k > 0 && hang[i] != hang[j]) { h1 = cat(h1, j); if (dauHang) { hd = h1; dauHang = false; } noiHang(h1, cho); cho = hut[j] * smoothstep(1.3, .45, distance(p, eo[j].xy) / eo[j].z); h1 = d[i]; } else h1 = hoa(h1, d[i], k > 0 ? hut[j] : 0.);
  }
  int cuoi = (tu + so - 1) % N; noiHang(cat(h1, cuoi), cho);
  if (vong == 1) { float g = hoa(h0, hd, hut[cuoi] * smoothstep(1.3, .45, distance(p, eo[cuoi].xy) / eo[cuoi].z)); f = min(f, hoa(g1, g, bo(b1, min(h0, hd) - g))); }
  for (int i = 0; i < soHop; i++) { vec2 e = abs(p - hop[i].xy) - hop[i].zw + 24.; f = chan(f, 24. - length(max(e, 0.)) - min(max(e.x, e.y), 0.), 90.); }
  vec3 D[M]; float sb = 1e4, co = 0., fv = f;   // riêng vòng nước, chưa kể phần tràn vào giữa
  if (tr.x < 1e3) {
    float g = 1e4; for (int i = 0; i < N; i++) { D[i] = dong(i, p); g = hoa(g, D[i].x, 22.); }
    sb = hopTron(p - oTim.xy, oTim.zw, oTim.w); co = tr.w > 0. ? 1. - smoothstep(.35 * tr.w, tr.w, g) : 0.;   // nước tới đâu thì vành nước quanh miệng vực và màn nước lan tới đó
    float vanh = tr.y * co * (1. + .13 * sin(p.x * .045 - tr.z * 2.6) + .08 * sin(p.x * .08 + tr.z * 3.3)); g = hoa(g, sb - vanh + (1. - co) * 70., 34.);
    f = hoa(f, g, 40.);
  }
  vec2 doc = vec2(dFdx(f), -dFdy(f));   // tính trước khi bỏ qua điểm ngoài nước, không thì sát mép bị lấm tấm
  float phu = clamp(.5 - f / max(length(doc), .45 / net), 0., 1.) * (rut.x > 0. ? smoothstep(-5., 1., sb) : 1.), lo = rut.x * clamp(.5 - sb * net, 0., 1.); if (max(phu, lo) <= 0.) { ra = vec4(0); return; }
  int A = -1, B = -1, kA = 0, noi = vong == 1 ? so : so - 1; float gan = 1e5;
  for (int k = 0; k < noi; k++) { int i = (tu + k) % N, j = sau(i); if (dot(p - c[i].xy, re(i, k)) >= 0. && dot(p - c[j].xy, re(j, (k + 1) % so)) < 0.) { float g = min(d[i], d[j]); if (g < gan) { gan = g; A = i; B = j; kA = k; } } }
  if (vong == 0) {   // nửa ngoài của giọt đầu và giọt cuối: lấy màu của chính nó, không lấy của đoạn nối ở hàng khác nằm thẳng cột
    if (d[tu] < gan && dot(p - c[tu].xy, re(tu, 0)) < 0.) { gan = d[tu]; A = B = tu; kA = 0; }
    if (d[cuoi] < gan && dot(p - c[cuoi].xy, re(cuoi, so - 1)) >= 0.) { gan = d[cuoi]; A = B = cuoi; kA = so - 1; }
  }
  if (A < 0) for (int k = 0; k < so; k++) { int i = (tu + k) % N; if (d[i] < gan) { gan = d[i]; A = B = i; kA = k; } }
  bool dau = kA == 0 && vong == 0, het = kA == so - 1 && vong == 0; int J = A == B && het ? (A + N - 1) % N : A;   // đoạn nối đang xét
  vec2 ex = khuc[J].xy, nx = vec2(ex.y, -ex.x); if (nx.y < 0.) nx = -nx;
  float dai = khuc[J].z, u0 = dot(p - c[J].xy, ex) / dai, u = 0., m = A == B ? 0. : mo[J], V = 0., bia = 0.;
  if (A == B && (dau || het)) { float x = dot(p - c[A].xy, ex) / (c[A].z * .55); bia = mo[J] * (1. - (dau ? goc[J].x : goc[J].y)) * exp(-x * x); }   // đầu khối: nối êm với phần giữa
  float t = 0.;
  if (A != B) { float a = max(0., dot(p - c[A].xy, re(A, kA))), b = max(0., dot(c[B].xy - p, re(B, (kA + 1) % so))); u = a / max(a + b, 1e-3); }
  if (A != B) {   // quanh cổ nối: màu và sáng tối hòa dần theo bề dày của cổ, không có vệt gãy
    float g = (d[A] - d[B]) * .5, day1 = day[J];
    t = mix(smoothstep(-1., 1., g / (day1 * .8 + 6.)), smoothstep(.1, .9, u), m); m = max(m, (1. - smoothstep(.1, 1.5, abs(g) / (day1 * 1.1 + 14.))) * smoothstep(0., 44., day1));   // chưa chạm thì hai đầu mép giữ nguyên sáng tối riêng
    m *= mix(1., smoothstep(0., .42, u), goc[J].x) * mix(1., smoothstep(0., .42, 1. - u), goc[J].y);   // chỗ chuỗi rẽ hướng: về sáng tối tròn của giọt
  }
  if (m + bia > 0.) { float x = clamp(u0, 0., 1.) * 47.; int k = int(min(x, 46.)); vec2 e = mix(texelFetch(mep, ivec2(k, J), 0).rg, texelFetch(mep, ivec2(k + 1, J), 0).rg, clamp(x - float(k), 0., 1.)); V = clamp((2. * dot(p - c[J].xy, nx) - e.x - e.y) / max(2., e.y - e.x), -1., 1.); }
  vec4 k[2];
  for (int j = 0; j < 2; j++) {
    int i = j == 0 ? A : B; if (j == 1 && A == B) { k[1] = k[0]; break; }
    float e = clamp(1. + f / (R[i] * c[i].w), 0., 1.); vec2 h = q[i] / max(length(q[i]), 1e-4), s = h * mix(min(length(q[i]) / R[i], e), e, smoothstep(.72, 1., e));
    s = mix(s, nx * V, m); s += nx * (V - dot(s, nx)) * bia; float l = length(s); s = s / max(l, 1e-4) * mix(min(l, e), e, smoothstep(.72, 1., e) * mix(1., smoothstep(.2, .75, abs(V)), m));
    k[j] = giot(i, s);
  }
  if (A != B) t = clamp(t + .035 * sin(V * 2.6 + float(A) * 2.) * 4. * t * (1. - t) * mo[J], 0., 1.);
  vec3 z = t <= 0. ? k[0].rgb : t >= 1. ? k[1].rgb : pha(k[0].rgb, k[1].rgb, t); float duc = mix(k[0].a, k[1].a, t);
  if (tr.x < 1e3) {   // phần tràn vào giữa: màu mọi giọt quanh đó hòa vào nhau, sáng tối theo mép nước quanh ô tìm kiếm
    float w = smoothstep(-16., 8., fv);
    if (w > 0.) {
      float trongO = 1. - smoothstep(-6., 26., sb), be = mix(dB[0].z * 1.15, oTim.w, trongO);
      vec2 n = doc * net; n /= max(length(n), 1.); float e = clamp(1. + f / be, 0., 1.) * mix(1., .8, smoothstep(9., 6., dB[0].z)), tong = 0., tuoi = 0., dg = 0., loe = 0.; vec3 g = vec3(0);
      for (int i = 0; i < N; i++) {
        float x = 1. / pow(max(min(D[i].x, max(d[i], 0.) + 4.), 0.) + mix(5., 58., trongO), 3.); vec4 v = giot(i, n * e * e); vec3 l = lab(v.rgb); g += l * x; dg += v.a * x; tuoi += length(l.yz) * x; tong += x;
        float c = D[i].y * dB[i].w * .05 - tr.z * 7. + dC[i].z + D[i].z * 1.2; loe += x * pow(.5 + .5 * sin(c), 5.) * (1. - smoothstep(.1, .75, abs(D[i].z + .2 * sin(c * .5)))) * step(D[i].x, 0.);   // ánh nước trôi theo dòng
      }
      g /= tong; g.yz *= mix(1., min(tuoi / tong / max(length(g.yz), 1e-3), 1.9), .55); vec3 m = rgb(g);
      float bat = pow(max(dot(n, vec2(cos(rut.y), sin(rut.y))), 0.), 2.5) * smoothstep(.35, .6, e) * (1. - smoothstep(.66, .86, e));   // vệt sáng dọc sườn dòng nước hướng về đèn
      m = mix(m, vec3(1), clamp(.62 * bat * (1. - trongO) + .5 * loe / tong, 0., .8)); z = mix(z, m, w); duc = mix(duc, mix(dg / tong, 1., .75 * bat * (1. - trongO)), w);
    }
  }
  if (tr.x < 1e3) z *= 1. - .16 * rut.x * smoothstep(9., 0., sb) * smoothstep(-16., 8., fv);   // sát miệng vực mặt nước bắt đầu dốc xuống
  { float t0 = 0., gn = 1e5; for (int i = 0; i < N; i++) if (d[i] < gn) { gn = d[i]; t0 = tan[i]; } phu *= 1. - t0 * smoothstep(1.5, -1., gn); }   // chỗ giọt thật đã hiện thì lớp chung tan đi
  ra = vec4(clamp(z, 0., 1.), 1.) * duc * phu;
  if (lo > 0.) ra = mix(ra, vec4(clamp(vuc(p - oTim.xy, sb, z, co), 0., 1.), 1.), lo);
}`;
const LAU_SONG = 3;   // số giây chữ dưới nước còn gợn từ lúc nước chạm chữ, sau đó đứng yên
const LAU_NUNG = 3, LAU_TRAN = 1.9, LAU_RUT = 5.6, HET = LAU_NUNG + LAU_TRAN + LAU_RUT;   // đủ vòng thì núng nính, rồi từ mỗi giọt một dòng nước chảy tới ô Hỏi trợ lý AI, chảy cho tới khi các giọt nhỏ lại như lúc đầu (giây)
const GIAO = 0.72;   // nước rút tới phần này thì giọt thật thay dần giọt vẽ chung
const LAU_NHAP = 1.7, CHAM = 0.4;   // số giây để nhập xong, phần tiến trình mà hai mép chạm nhau
function hangGiot(ds, so, duoc) {
  const N = ds.length, stage = ds[0].nut.closest('.stage'), nav = stage.querySelector('nav');
  const noi = ds.map((o, i) => ({ v: 0, d: 0, to: 0, duoc: duoc[i], re: so[i] !== so[(i + 1) % N] }));   // độ nhập của từng cặp cạnh nhau; re: cặp nối chéo giữa hai hàng
  const sau = (i) => (i + 1) % N, truoc = (i) => (i + N - 1) % N;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let tran = 0, lucTran = 0, nhip = false;   // số giây từ lúc cả vòng đã liền nhau
  let lot = null, P = null, song = true, doi = 0, cv = null, gl = null, g2 = null, g3 = null, bong = null, ron = null, vet = null, U = null, raf = 0, hong = false, O = null, nhoHinh = null;
  // mép trên, mép dưới mà mỗi hàng không được lấn qua: ô tìm kiếm và tên các giọt
  const mepHang = () => { const tim = stage.querySelector('.search'), T = tim.offsetTop + tim.offsetHeight + 8, m = {}; ds.forEach((o, i) => { const k = m[so[i]] = m[so[i]] || [o.nut.closest('.phong') ? T : -1e4, 1e4]; if (!o.ben) k[1] = Math.min(k[1], o.nut.querySelector('strong').offsetTop - 6); }); return ds.map((o, i) => m[so[i]]); };
  // chữ nằm sát đường nối chéo: nước chảy vòng qua, không phủ lên
  const oChu = () => { const g = stage.getBoundingClientRect(); return ds.filter((o, i) => o.nut.closest('.phan-he') && [truoc(i), i].some((k) => noi[k].re && noi[k].duoc)).slice(0, 2).map((o) => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; o.nut.querySelectorAll('strong, small').forEach((e) => { const k = document.createRange(); k.selectNodeContents(e); const h = k.getBoundingClientRect(); a = Math.min(a, h.left); b = Math.max(b, h.right); c = Math.min(c, h.top); d = Math.max(d, h.bottom); }); return [(a + b) / 2 - g.left, (c + d) / 2 - g.top, (b - a) / 2 + 9, (d - c) / 2 + 4]; }); };

  // Chuẩn bị sẵn từ lúc trang chủ vừa hiện, chia nhỏ khi máy rảnh, để lúc nhập giọt không bị khựng.
  function tao() {
    const mk = (t, c) => { const e = document.createElement(t); e.className = c; e.setAttribute('aria-hidden', 'true'); stage.insertBefore(e, nav); return e; };
    cv = document.createElement('canvas'); gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) { hong = true; return; }
    bong = mk('canvas', 'nhap'); g2 = bong.getContext('2d'); lot = mk('canvas', 'nhap');   // lot: sàn bê tông sạch nằm dưới nước, che bóng đổ và mạch ron thật
    cv.className = 'nhap than'; cv.setAttribute('aria-hidden', 'true'); stage.insertBefore(cv, nav);
    ron = ronKhoi(stage); stage.insertBefore(ron.cv, nav);   // mạch cắt ron của sàn nhìn qua nước
    vet = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); vet.setAttribute('class', 'nhap vet'); vet.setAttribute('aria-hidden', 'true'); stage.insertBefore(vet, nav);
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); hong = true; xoa(); ds.forEach((o) => o.veRieng()); });
    P = gl.createProgram();
    [[gl.VERTEX_SHADER, NHAP_VS], [gl.FRAGMENT_SHADER, NHAP_FS]].forEach(([t, s]) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(P, h); });
    gl.linkProgram(P);
  }
  function hoan() {   // dịch xong chương trình vẽ thì nạp ảnh
    if (!gl.getProgramParameter(P, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(P), ...gl.getAttachedShaders(P).map((x) => gl.getShaderInfoLog(x))); hong = true; [bong, lot, cv, ron.cv, vet].forEach((e) => e.remove()); return; }
    gl.useProgram(P); U = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (o[k] = gl.getUniformLocation(P, k))) });
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(P, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const moi = (i, loc, kieu, f) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(kieu, gl.createTexture()); gl.texParameteri(kieu, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(kieu, gl.TEXTURE_MAG_FILTER, f); gl.texParameteri(kieu, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(kieu, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.uniform1i(U[loc], i); };
    const nho = (im, n) => { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, n, n); return c; };
    [['T', 440], ['L', 512]].forEach(([loc, n], k) => {
      moi(k, loc, gl.TEXTURE_2D_ARRAY, gl.LINEAR); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, n, n, N); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      ds.forEach((o, i) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, n, n, 1, gl.RGBA, gl.UNSIGNED_BYTE, nho(NHAP_ANH[o.nut.dataset.hinh][k], n))); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    });
    moi(2, 'ban', gl.TEXTURE_2D, gl.NEAREST); moi(3, 'mep', gl.TEXTURE_2D, gl.NEAREST); O = { ban: new Float32Array(128 * N * 2), mep: new Float32Array(48 * N * 2), vt: {} };
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.viewport(0, 0, 1, 1); gl.drawArrays(gl.TRIANGLES, 0, 3);   // vẽ thử một điểm để card màn hình nạp sẵn
  }
  const thu = (f) => { try { f(); } catch (e) { console.warn('Không dùng được WebGL:', e.message); hong = true; [bong, lot, cv, ron && ron.cv, vet].forEach((q) => q && q.remove()); } };
  function am() {
    doi = 0; if (!song || hong || O) return;
    if (!P) thu(tao); else { const x = gl.getExtension('KHR_parallel_shader_compile'); if (!x || gl.getProgramParameter(P, x.COMPLETION_STATUS_KHR)) thu(hoan); }
    if (!O && !hong) doi = setTimeout(() => ranh(am), 150);
  }

  const nung = () => EM(0, 0.6, tran) * (1 - EM(LAU_NUNG + 0.6 * LAU_TRAN, LAU_NUNG + LAU_TRAN + 0.6 * LAU_RUT, tran));
  const rut = () => Math.min(1, Math.max(0, (tran - LAU_NUNG - LAU_TRAN) / LAU_RUT));   // nước đã chảy vào ô bao nhiêu phần   // độ núng nính lúc này
  // Mỗi giọt một dòng nước cong chảy vào ô tìm kiếm, luồn giữa các tên. Hàng trên vòng qua bên cạnh tên, hai giọt bên vào thẳng hai đầu ô.
  function giuaVong(W) {
    if (tran <= LAU_NUNG) return null;
    const tim = stage.querySelector('.search'), o = [tim.offsetLeft + tim.offsetWidth / 2, tim.offsetTop + tim.offsetHeight / 2, tim.offsetWidth / 2, tim.offsetHeight / 2], q = rut(), t0 = tran - LAU_NUNG, s = stage.getBoundingClientRect();
    const D = ds.map((d, i) => {
      const x = d.orb.offsetLeft + W / 2, y = d.orb.offsetTop + W / 2 + d.dy, b = Math.sign(x - o[0]) || 1, trong = Math.abs(x - o[0]) < o[2], tren = y < o[1]; let p1, p2;
      if (d.ben) { p2 = [o[0] + b * (o[2] - 34), o[1]]; p1 = [(x + p2[0]) / 2 + b * 10, o[1] + 0.2 * W]; }
      else if (tren) {
        let nua = 0; d.nut.querySelectorAll('strong, small').forEach((e) => { const k = document.createRange(); k.selectNodeContents(e); const h = k.getBoundingClientRect(); nua = Math.max(nua, Math.abs((b > 0 ? h.left : h.right) - s.left - x)); });
        const ne = x - b * (nua + 0.2 * W); p2 = [trong ? ne + b * 0.05 * W : o[0] + b * o[2] * 0.8, o[1]]; p1 = [trong ? ne - b * 0.1 * W : ne - b * 0.22 * W, y + (o[1] - y) * (trong ? 0.45 : 0.36)];
      } else { p2 = [trong ? x - b * 0.12 * W : o[0] + b * o[2] * 0.76, o[1]]; p1 = [trong ? x + b * 0.06 * W : x - b * 0.42 * W, trong ? (y + o[1]) / 2 : o[1] + (y - o[1]) * 0.42]; }
      const du = 0.1 * W * EM(0, 1.5, t0) * Math.sin(tran * 1.7 + i * 2.1), lx = p2[0] - x, ly = p2[1] - y, ll = Math.hypot(lx, ly) || 1; p1 = [p1[0] - ly / ll * du * (trong ? 0.5 : 1), p1[1] + lx / ll * du * (d.ben ? 0.5 : 1)];   // dòng nước uốn nhẹ qua lại
      const L = Math.hypot(p1[0] - x, p1[1] - y) + Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), tre = 0.45 * (0.5 + 0.5 * Math.sin(i * 2.4 + 1)), toi = EM(tre, tre + LAU_TRAN * 0.95, t0), het = Math.pow(Math.min(1, Math.max(0, (q - tre * 0.1 - 0.74) / 0.15)), 1.5);
      return { a: [x, y, ...p1], b: [...p2, 0.085 * W * (1 - 0.36 * EM(0.45, 0.85, q)), L], c: [het, toi * 1.001, i * 1.9, 0.45 * (1 - EM(0.85, 1, toi))] };
    });
    const mo = EM(LAU_TRAN * 0.25, LAU_TRAN * 0.75, t0) * (1 - EM(0.92, 1, q)), lan = EM(LAU_TRAN * 0.55, LAU_TRAN + 0.9, t0) * (1 - EM(0.86, 0.95, q)), c = stage.chuot, k = [s.left + o[0], s.top + o[1]];   // mo: ô mở thành vực; lan: nước lan quanh miệng vực, cuối cùng cạn
    return { o, D, den: c && Math.hypot(c[0] - k[0], c[1] - k[1]) > 20 ? Math.atan2(c[1] - k[1], c[0] - k[0]) : -2.2, rut: mo, tr: [0, 0.1 * W * lan, tran, 170 * lan] };
  }
  // hình học của cả chuỗi lúc này, tọa độ theo .stage
  function hinh() {
    const W = ds[0].orb.offsetWidth, mh = mepHang(), re = noi.some((n) => n.re && n.v > 0), hop = re ? oChu() : [];
    const rung = 0.085 * nung(), R = giuaVong(W);
    const G = ds.map((o, i) => {
      const [sx, sy] = o.coGoc(), u = DON_VI * W; let dx = 0;   // hai giọt cùng hàng xích lại gần nhau một chút
      [truoc(i), i].forEach((k) => { const n = noi[k]; if (n.v > 0 && !n.re) dx += W * 0.07 * EM(0, 1, n.v) * Math.sign(ds[k === i ? sau(i) : k].orb.offsetLeft - o.orb.offsetLeft); });
      const co = noi[truoc(i)].v > 0 || noi[i].v > 0;
      return { o, sx, sy, u, dx, x: o.orb.offsetLeft + W / 2 + dx, y: o.orb.offsetTop + W / 2 + o.dy, k: Math.sqrt(sx * sy), co, r: Array.from({ length: 128 }, (_, j) => { const a = j / 128 * Math.PI * 2; return o.bk(a) * (rung ? 1 + rung * (0.6 * Math.sin(2 * a + tran * 7.5 + i * 1.7) + 0.5 * Math.sin(3 * a - tran * 5.6 + i * 2.6)) : 1); }), T: mh[i][0] - 300 * EM(0.2, 0.68, rut()), D: mh[i][1] + 300 * EM(0.2, 0.68, rut()), mo: 0, day: 0 };
    });
    // nước đứng yên, chỉ đèn đổi hướng: dùng lại hình đã tính
    const dau = [W, ...G.flatMap((d) => [d.x, d.y, d.sx, d.sy, d.T, d.D, d.r[0], d.r[17], d.r[64], d.r[96]]), ...noi.map((n) => n.v), R ? [R.tr, R.den] : ''].join(); if (nhoHinh && nhoHinh.dau === dau) return nhoHinh;
    const xa = (d, x, y) => { const X = (x - d.x) / d.sx, Y = (y - d.y) / d.sy, v = ((Math.atan2(Y, X) / (Math.PI * 2)) % 1 + 1) % 1 * 128, i = v | 0; return (Math.hypot(X, Y) - d.u * (d.r[i % 128] + (d.r[(i + 1) % 128] - d.r[i % 128]) * (v - i))) * d.k; };
    const chan = (f, e, n) => { const j = Math.max(0, n - Math.abs(f - e)); return Math.max(f, e) + j * j / (4 * n); };
    const hoa = (a, b, k) => { const h = Math.max(0, k - Math.abs(a - b)); return Math.min(a, b) - (k > 1 ? h * h / (4 * k) : 0); };
    const hut = noi.map((n, i) => {   // sức hút giữa hai giọt, tính theo khe hở giữa chúng
      if (n.v <= 0) return 0;
      const a = G[i], b = G[sau(i)]; let t0 = 0, t1 = 1; const y = (t) => a.y + (b.y - a.y) * t, x = (t) => a.x + (b.x - a.x) * t;
      for (let e = 0; e < 12; e++) { const t = (t0 + t1) / 2; if (xa(a, x(t), y(t)) < xa(b, x(t), y(t))) t0 = t; else t1 = t; }
      const h = Math.max(0.04 * W, xa(a, x(t0), y(t0))); a.mx = x(t0); a.my = y(t0);   // h: nửa khe hở
      // Tính ngược từ hình muốn có ra sức hút, để hai mép vươn tới nhau rồi cổ nối nở ra với tốc độ đều, không bật dính trong một hai khung hình.
      if (n.v < CHAM) { const c = 1 - n.v / CHAM; return 2 * h * (1 + Math.sqrt(1 - c * c)); }
      const w = (n.v - CHAM) / (1 - CHAM); return n.re ? 4 * h + (2 * h + 0.14 * W) * w * w : 4 * h + (3 * h + 0.16 * W) * w * w;
    });
    const hopTron = (x, y, a, b, r) => { const p = Math.abs(x) - a + r, q = Math.abs(y) - b + r; return Math.hypot(Math.max(p, 0), Math.max(q, 0)) + Math.min(Math.max(p, q), 0) - r; };
    const xaNhat = 2.2 * W;   // giọt ở xa hơn thế này không ảnh hưởng tới điểm đang xét
    const cat = (f, d, y) => chan(chan(f, y - d.D, 22), d.T - y, 40);
    const F = (x, y, K) => {   // khoảng cách tới mép khối nước, âm là ở trong; giống hệt phép tính trong NHAP_FS
      let f = 1e4, h1 = 1e4, h0 = 1e4, hd = null, cho = 0, pb = 0, b1 = -1, g1 = 1e4; const bo = (a, b) => 70 * (1 - Math.exp(-10 * a * b / (a + b + 0.5) / 70)), suc = (j) => hut[j] * (1 - EM(0.45, 1.3, Math.hypot(x - G[j].mx, y - G[j].my) / W));
      const noiHang = (h) => { const g = hoa(h0, h, cho), b = Math.min(h0, h) - g; f = hoa(f, g, bo(pb, b)); if (h0 < 9e3 && b1 < 0) { b1 = b; g1 = g; } pb = b; h0 = h; };
      for (let k = 0; k < K.ds.length; k++) {
        const i = K.ds[k], j = truoc(i), d = G[i], b = Math.abs(x - d.x) > xaNhat || Math.abs(y - d.y) > xaNhat ? 1e4 : xa(d, x, y);
        if (k && noi[j].re) { h1 = cat(h1, G[j], y); if (hd === null) hd = h1; noiHang(h1); cho = suc(j); h1 = b; } else h1 = hoa(h1, b, k ? hut[j] : 0);
      }
      noiHang(cat(h1, G[K.den], y)); if (K.vong) { const g = hoa(h0, hd, suc(K.den)); f = Math.min(f, hoa(g1, g, bo(b1, Math.min(h0, hd) - g))); }
      for (const [cx, cy, a, b] of hop) { const p = Math.abs(x - cx) - a + 24, q = Math.abs(y - cy) - b + 24; f = chan(f, 24 - Math.hypot(Math.max(p, 0), Math.max(q, 0)) - Math.min(Math.max(p, q), 0), 90); }
      return f;
    };
    const di = (x, y, cx, cy, K, het = 1e4) => { let q = 0, f = F(x, y, K); if (f >= 0) return 0; for (let e = 0; e < 90 && q < het; e++) { const b = Math.max(1.5, Math.min(9, -f * 0.7)), f2 = F(x + cx * (q + b), y + cy * (q + b), K); if (f2 >= 0) return q + b * f / (f - f2); q += b; f = f2; } return q; };
    // lần theo mép nước từ một điểm trên mép cho tới khi khép kín
    const lan = (x, y, K) => {
      const doc = (a, b) => { const f = F(a, b, K), gx = (F(a + 0.5, b, K) - f) * 2, gy = (F(a, b + 0.5, K) - f) * 2, l = Math.hypot(gx, gy) || 1; return [f / l, gx / l, gy / l]; };
      const ve = (a, b) => { let g = doc(a, b); for (let e = 0; e < 2; e++) { const k = Math.max(-6, Math.min(6, g[0])); a -= g[1] * k; b -= g[2] * k; if (Math.abs(k) < 0.15) break; g = doc(a, b); } return [a, b, g[1], g[2]]; };
      let p = ve(x, y), h = 7; const V = [[p[0], p[1]]], p0 = p;
      for (let e = 0; e < 2400; e++) {
        const q = ve(p[0] - p[3] * h, p[1] + p[2] * h); if (h > 1 && q[2] * p[2] + q[3] * p[3] < 0.72) { h /= 2; continue; }   // khúc cong gắt hoặc cổ nối mỏng: bước ngắn lại
        const c = p; p = q; if (V.length > 8) {   // khép kín khi đoạn vừa đi qua sát điểm đầu
          const ux = p[0] - c[0], uy = p[1] - c[1], t = Math.min(1, Math.max(0, ((p0[0] - c[0]) * ux + (p0[1] - c[1]) * uy) / (ux * ux + uy * uy || 1))); if (Math.hypot(c[0] + ux * t - p0[0], c[1] + uy * t - p0[1]) < 3) break;
        } V.push([p[0], p[1]]); h = Math.min(7, h * 1.5);
      }
      return V;
    };
    const trongVien = (V, x, y) => { let c = false; for (let i = 0, j = V.length - 1; i < V.length; j = i++) if ((V[i][1] > y) !== (V[j][1] > y) && x < (V[j][0] - V[i][0]) * (y - V[i][1]) / (V[j][1] - V[i][1]) + V[i][0]) c = !c; return c; };
    // từng khối liền nhau: hai mép dọc theo mỗi đoạn nối, rồi các đường viền khép kín
    const khoi = [];
    const kin = noi.every((n) => n.v > 0);   // cả vòng đã liền nhau, ở giữa là khoảng trống
    for (let i = 0; i < N; i++) if (kin ? i === 0 : G[i].co && noi[truoc(i)].v <= 0) {
      const K = { tu: i, den: i, vong: kin, ds: [i], vien: [] }; khoi.push(K); while (noi[K.den].v > 0 && sau(K.den) !== i) { K.den = sau(K.den); K.ds.push(K.den); } K.F = (x, y) => F(x, y, K);
      for (const e of kin ? K.ds : K.ds.slice(0, -1)) {
        const a = G[e], b = G[sau(e)], cheo = noi[e].re, l = Math.hypot(b.x - a.x, b.y - a.y), ex = cheo ? [(b.x - a.x) / l, (b.y - a.y) / l] : [Math.sign(b.x - a.x), 0]; let nx = [ex[1], -ex[0]]; if (nx[1] < 0) nx = [-nx[0], -nx[1]]; if (!cheo) nx = [0, 1];
        a.ex = ex; a.nx = nx; a.dai = cheo ? l : Math.abs(b.x - a.x); a.goc = [cheo ? 1 : (kin || e !== i) && noi[truoc(e)].re ? EM(0, 1, noi[truoc(e)].v) : 0, cheo ? 1 : (kin || sau(e) !== K.den) && noi[sau(e)].re ? EM(0, 1, noi[sau(e)].v) : 0];
        const M = []; let day = 1e4, giua = null;
        for (let z = 0; z < 48; z++) {
          const t = z / 47, lech = cheo ? 0 : (b.y - a.y) * t, x = a.x + ex[0] * a.dai * t, y = a.y + ex[1] * a.dai * t; let o = lech, f = F(x + nx[0] * o, y + nx[1] * o, K);
          if (f >= -3) for (const h of [-0.08, 0.08, -0.16, 0.16, -0.24, 0.24, -0.32, 0.32]) { const o2 = lech + h * W, f2 = F(x + nx[0] * o2, y + nx[1] * o2, K); if (f2 < f) { f = f2; o = o2; } }
          M.push([o - di(x + nx[0] * o, y + nx[1] * o, -nx[0], -nx[1], K, 0.8 * W), o + di(x + nx[0] * o, y + nx[1] * o, nx[0], nx[1], K, 0.8 * W)]);
        }
        a.mep = M.map((m, z) => (z && z < 47 ? [0, 1].map((h) => (M[z - 1][h] + 2 * m[h] + M[z + 1][h]) / 4) : m));
        a.mep.forEach((m, z) => { if (z && z < 47) day = Math.min(day, m[1] - m[0]); }); giua = a.mep[Math.min(47, Math.max(0, Math.round(((a.mx - a.x) * ex[0] + (a.my - a.y) * ex[1]) / a.dai * 47)))];
        a.day = Math.max(0, Math.min(day, giua[1] - giua[0])); a.mo = EM(0, 0.42 * W, a.day);
      }
      if (R && rut() > 0) for (const e of K.ds) {   // nước đang rút, cổ hai bên một giọt dày mỏng khác nhau: đưa sáng tối về cùng mức ở giữa giọt cho khỏi thành đường gãy
        const a = G[truoc(e)], b = G[e], m = Math.min(a.mo, b.mo), g = (d) => (d.mo > 0 ? 1 - m / d.mo : 0); a.goc[1] = Math.max(a.goc[1], g(a)); b.goc[0] = Math.max(b.goc[0], g(b));
      }
      for (const e of K.ds) { const d = G[e], c = K.vien.find((v) => trongVien(v.V, d.x, d.y)); if (c) c.giot.push(e); else K.vien.push({ giot: [e], V: lan(d.x, d.y - di(d.x, d.y, 0, -1, K), K) }); }
      if (kin) { const d = G.find((g) => g.o.nut.closest('.phan-he')), y = d.y + di(d.x, d.y, 0, 1, K); if (!R || !K.vien.some(({ V }) => V.some((p) => Math.hypot(p[0] - d.x, p[1] - y) < 9))) K.vien.push({ giot: [], V: lan(d.x, y, K) }); }   // mép trong của vòng nước, khi vòng còn liền
    }
    return (nhoHinh = { dau, G, W, hut, khoi, hop, R });
  }

  function veBong(H, S) {   // bóng đổ của cả khối, màu chuyển theo từng giọt
    const q = 0.4, w = Math.ceil(S.w * q), h = Math.ceil(S.h * q); if (bong.width !== w || bong.height !== h) { bong.width = w; bong.height = h; }
    g3 = g3 || document.createElement('canvas').getContext('2d'); if (g3.canvas.width !== w || g3.canvas.height !== h) { g3.canvas.width = w; g3.canvas.height = h; }
    g2.setTransform(1, 0, 0, 1, 0, 0); g2.clearRect(0, 0, w, h);
    H.khoi.forEach((K) => {
      const D = K.ds.map((i) => H.G[i]), n = D.length; let bx = 0, by = 0;
      D.forEach((d) => { const t = d.o.bo[1].bong.style.translate.split(' ').map(parseFloat); bx += (t[0] || 0) / n; by += (t[1] || 0) / n; });
      // tô màu bóng: mỗi giọt một quầng màu, chỉ trong phần có nước
      g3.setTransform(1, 0, 0, 1, 0, 0); g3.globalCompositeOperation = 'source-over'; g3.clearRect(0, 0, w, h); g3.setTransform(q, 0, 0, q, -S.x * q, -S.y * q);
      const p = new Path2D(); K.vien.forEach(({ V }) => { V.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); }); g3.fillStyle = `rgb(${D[0].o.toi})`;
      if (H.R) { for (let i = 0; i < 3; i++) g3.drawImage(cv, S.x, S.y, S.w, S.h); g3.globalCompositeOperation = 'source-in'; g3.fillRect(S.x, S.y, S.w, S.h); } else g3.fill(p, 'evenodd');   // lúc nước rút, vũng ở giữa tách rời: lấy hình từ chính lớp nước
      g3.globalCompositeOperation = 'source-atop';
      D.forEach((d) => { const r = H.W * 0.95, m = g3.createRadialGradient(d.x, d.y, r * 0.3, d.x, d.y, r); m.addColorStop(0, `rgba(${d.o.toi},1)`); m.addColorStop(1, `rgba(${d.o.toi},0)`); g3.fillStyle = m; g3.fillRect(d.x - r, d.y - r, 2 * r, 2 * r); });
      // giọt vừa bắt đầu nhập: bóng riêng của nó nhường dần cho bóng chung, không đổi đột ngột
      const moi = K.ds.map((i) => [H.G[i], (1 - EM(0, 0.45, Math.max(noi[truoc(i)].v, noi[i].v))) * (1 - (ds[i].tan || 0))]).filter((m) => m[1] > 0);
      g3.globalCompositeOperation = 'destination-out'; moi.forEach(([d, a]) => { const r = H.W * 0.9, m = g3.createRadialGradient(d.x, d.y, r * 0.72, d.x, d.y, r); m.addColorStop(0, `rgba(0,0,0,${a})`); m.addColorStop(1, 'rgba(0,0,0,0)'); g3.fillStyle = m; g3.fillRect(d.x - r, d.y - r, 2 * r, 2 * r); });
      moi.forEach(([d, a]) => [0, 1].forEach((l) => { const t = Math.min(1, d.o.nut.bien), m = l ? t : 1 - t; if (m < 0.01) return; const im = d.o.bo[l].bong, [tx, ty] = im.style.translate.split(' ').map(parseFloat), w = 1.717 * H.W * d.sx, h = 1.717 * H.W * d.sy; g2.globalAlpha = a * m; g2.drawImage(im, (d.x + (tx || 0) / 100 * H.W * d.sx - w / 2 - S.x) * q, (d.y + (ty || 0) / 100 * H.W * d.sy - h / 2 - S.y) * q, w * q, h * q); }));
      const lop = (dx, dy, mo, nhoe) => { g2.globalAlpha = mo; g2.filter = `blur(${(nhoe * q).toFixed(1)}px)`; g2.drawImage(g3.canvas, dx * q, dy * q); };
      const s = H.W * 1.25 / 100; lop(bx * s * 1.35, by * s * 1.35, 0.34, H.W * 0.085); lop(bx * s * 0.55, by * s * 0.55, 0.3, H.W * 0.035);
    });
    g2.filter = 'none'; g2.globalAlpha = 1;
  }
  // sàn bê tông sạch nằm dưới nước, đúng bằng hình lớp nước vừa vẽ
  function veLot(S, H) {
    const g = lot.getContext('2d'), q = cv.width / S.w, n = nenSan(stage), k = stage.getBoundingClientRect(); if (lot.width !== cv.width || lot.height !== cv.height) { lot.width = cv.width; lot.height = cv.height; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, lot.width, lot.height); if (!n) return;
    g.drawImage(cv, 0, 0); g.drawImage(cv, 0, 0); g.globalCompositeOperation = 'source-in'; g.setTransform(q, 0, 0, q, (-k.left - S.x) * q, (-k.top - S.y) * q); g.drawImage(n.im, n.x, n.y, n.w, n.h);
    if (n.sang) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(255,255,255,${n.sang})`; g.fillRect(n.x, n.y, n.w, n.h); }
    if (H.R) {   // mạch ron nằm dưới các dòng nước; phần dưới khối nước lớn do ron.ve vẽ
      const v = new Path2D(); v.rect(S.x, S.y, S.w, S.h); H.khoi.forEach((K) => K.vien.forEach(({ V }) => { V.forEach(([x, y], i) => (i ? v.lineTo(x, y) : v.moveTo(x, y))); v.closePath(); }));
      g.save(); g.setTransform(q, 0, 0, q, -S.x * q, -S.y * q); g.clip(v, 'evenodd'); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.7;
      machRon(stage).forEach((m) => { if (!m.im) return; const L = 1800, dai = m.im[m.doc ? 'naturalHeight' : 'naturalWidth'] / L, B = m.im[m.doc ? 'naturalWidth' : 'naturalHeight'];
        for (let u = m.a + (((m.lech % L) + L) % L) - L; u < m.b; u += L) { const a = Math.max(u, m.a), c = Math.min(u + L, m.b) - a; if (c <= 0) continue; if (m.doc) g.drawImage(m.im, 0, (a - u) * dai, B, c * dai, m.o - 18, a, 36, c); else g.drawImage(m.im, (a - u) * dai, 0, c * dai, B, a, m.o - 18, c, 36); } });
      g.restore();
    }
  }
  // Vệt sáng cong của cả khối, trượt liền một vòng theo mép về phía chuột. Khối ôm thành vòng có hai nhánh nước nên có thêm vệt thứ hai
  // ở mép trong, phía đối diện: đó là sườn hướng về đèn của nhánh kia. Đường trượt nằm hẳn trong khối nên qua cổ nối không chồm ra ngoài.
  function veVet(H, S) {
    let s = '', con = false; const luc = performance.now(), dt = Math.min(0.05, (luc - (O.luc || 0)) / 1000), khung = stage.chuot && stage.getBoundingClientRect(); O.luc = luc;
    const M = 200, u = H.W * DON_VI * 1.2, dai = u * 0.72, vao = 0.2 * u, vong = (i) => ((i % M) + M) % M;
    const deu = (P) => {   // chia lại đường khép kín thành M điểm cách đều
      const n = P.length, L = [0]; for (let i = 1; i <= n; i++) L.push(L[i - 1] + Math.hypot(P[i % n][0] - P[i - 1][0], P[i % n][1] - P[i - 1][1]));
      let e = 0; const R = Array.from({ length: M }, (_, i) => { const m = i / M * L[n]; while (e < n - 1 && L[e + 1] < m) e++; const w = (m - L[e]) / Math.max(1e-3, L[e + 1] - L[e]), q = P[(e + 1) % n]; return [P[e][0] + (q[0] - P[e][0]) * w, P[e][1] + (q[1] - P[e][1]) * w]; });
      return [R, L[n]];
    };
    const em = (P, b) => P.map((_, i) => { let x = 0, y = 0, w = 0; for (let e = -b; e <= b; e++) { const k = b + 1 - Math.abs(e), q = P[vong(i + e)]; x += q[0] * k; y += q[1] * k; w += k; } return [x / w, y / w]; });
    const phap = (P, i, b) => { const r = P[vong(i - b)], z = P[vong(i + b)], tx = z[0] - r[0], ty = z[1] - r[1], l = Math.hypot(tx, ty) || 1; return [-ty / l, tx / l]; };
    const duong = (K, v) => {   // đường trượt của vệt, nằm lùi vào trong nước; hình chưa đổi thì dùng lại
      if (v.duong) return v.duong; const vien = v.V;
      let V = em(deu(vien)[0], 2); { let ra = 0; for (let i = 0; i < M; i += 8) { const [x, y] = phap(V, i, 3); if (K.F(V[i][0] + x * 6, V[i][1] + y * 6) > K.F(V[i][0] - x * 6, V[i][1] - y * 6)) ra++; } if (ra > M / 16) V = V.reverse(); }
      const day = (x, y, nx, ny) => { let q = 10; while (q < vao * 3.4 && K.F(x + nx * q, y + ny * q) < 0) q += 6; return q; };   // bề dày của nước nhìn từ mép vào
      const beDay = [], [Q, C] = deu(em(V.map((p, i) => { const [x, y] = phap(V, i, 3), d = Math.min(vao, 0.3 * day(p[0], p[1], x, y)); beDay[i] = d; return [p[0] + x * d, p[1] + y * d]; }), 7));
      return (v.duong = { Q, C, beDay });
    };
    const tim = (Q, T, g, cx, cy, A, B, duoc) => {   // điểm trên đường trượt nằm về hướng g, và điểm gần chỗ vệt đang đứng nhất
      let dich = 0, best = 9, gan = 0, xa = 1e9; Q.forEach(([x, y], i) => { if (duoc && !duoc[i]) return; const a = Math.atan2((y - cy) / B, (x - cx) / A) - g, h = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); if (h < best) { best = h; dich = i; } if (T.x !== undefined) { const r = Math.hypot(x - T.x, y - T.y); if (r < xa) { xa = r; gan = i; } } });
      return [dich, gan];
    };
    const keo = ({ Q, C, beDay }, T, [dich, gan], mo) => {
      if (T.x === undefined) T.m = dich; else T.m = gan + (T.le || 0);
      let di = ((dich - T.m) % M + M * 1.5) % M - M / 2; if (Math.abs(di) > 0.42 * M && T.ben && Math.sign(di) !== T.ben) di += T.ben * M;   // gần nửa vòng thì giữ chiều đang chạy
      if (Math.abs(di) > 0.6 && !calm.matches) { const nhanh = 1500 / C * M * dt, d = di * (1 - Math.exp(-8 * dt)); T.m += Math.max(-nhanh, Math.min(nhanh, d)); T.ben = Math.sign(di); con = true; } else { T.m += di; T.ben = 0; }
      const tai = (m) => { const f = Math.floor(m), w = m - f, p = Q[vong(f)], q = Q[vong(f + 1)], [nx, ny] = phap(Q, f, 3), [kx, ky] = phap(Q, f + 1, 3); return [p[0] + (q[0] - p[0]) * w, p[1] + (q[1] - p[1]) * w, nx + (kx - nx) * w, ny + (ky - ny) * w]; };
      const gin = vong(Math.round(T.m)); [T.x, T.y] = Q[gin]; T.le = T.m - Math.round(T.m); 
      const b1 = dai / C * M, be = Math.min(1, [-4, -3, -2, -1, 0, 1, 2, 3, 4].reduce((t, e) => t + beDay[vong(gin + e)], 0) / 9 / vao), cung = (d) => { const a = [], b = []; for (let e = 0; e <= 26; e++) { const s2 = e / 13 - 1, [x, y, nx, ny] = tai(T.m + s2 * b1), h = d * be * u * Math.pow(1 - Math.pow(Math.abs(s2), 2.4), 0.75), q = (k) => `${(x + nx * k - S.x).toFixed(1)} ${(y + ny * k - S.y).toFixed(1)}`; a.push(q(-h)); b.unshift(q(h)); } return 'M' + a.concat(b).join('L') + 'Z'; };
      const [px, py] = tai(T.m + b1 * 1.28), X = px - S.x, Y = py - S.y, r = u * 0.034;
      s += `<g opacity="${(mo * T.mo).toFixed(3)}"><path d="${cung(0.088)}"/><path d="${cung(0.072)}"/><path d="${cung(0.055)}M${(X - r).toFixed(1)} ${Y.toFixed(1)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z"/></g>`;
    };
    H.khoi.forEach((K) => K.vien.forEach((v) => { const { giot } = v;
      let mo = 0; giot.forEach((i) => { if (giot.includes(sau(i))) mo = Math.max(mo, H.G[i].mo); }); if (giot.length < 2) return;
      const D = duong(K, v), Q = D.Q;
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; Q.forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
      // hướng chuột nhìn từ tâm khối, đổi theo hình bầu dục dài của khối; chuột sát tâm thì giữ hướng cũ
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, A = Math.max(1, (x1 - x0) / 2), B = Math.max(1, (y1 - y0) / 2);
      const lay = (them, dau) => { let T = null; giot.forEach((i, k) => { T = T || O.vt[them + i]; if (k) delete O.vt[them + i]; }); return (O.vt[them + giot[0]] = T || dau); };
      const T = lay(0, { g: -2.2, mo: 1 });
      if (!stage.chuot) T.g = -2.2; else { const x = (stage.chuot[0] - khung.left - cx) / A, y = (stage.chuot[1] - khung.top - cy) / B; if (Math.hypot(x, y) > 0.15) T.g = Math.atan2(y, x); }
      keo(D, T, tim(Q, T, T.g, cx, cy, A, B), mo);
      // nhánh đối diện: chỉ khi khối ôm cả hàng trên lẫn hàng dưới và ở giữa là khoảng trống
      const trong = K.vong && K.vien.find((v) => !v.giot.length), hai = trong || (['.phan-he', '.phong'].every((h) => giot.some((i) => H.G[i].o.nut.closest(h))) && K.F(cx, cy) > 0);
      const T2 = lay(100, { mo: 0 }); let D2 = null, duoc = null, muon = 0;
      if (trong) { D2 = duong(K, trong); muon = H.R ? 0 : 1; }   // các dòng nước chảy ra từ mép trong nên vệt ở đó tắt
      else if (hai) { D2 = D; duoc = Q.map(([x, y], i) => { const [nx, ny] = phap(Q, i, 3); return nx * (x - cx) / A + ny * (y - cy) / B > 0.12; }); if (!duoc.some(Boolean)) D2 = null; }
      if (!D2) { delete O.vt[100 + giot[0]]; return; }
      const cho = tim(D2.Q, T2, T.g + Math.PI, cx, cy, A, B, duoc);
      if (!trong) { const i = T2.x === undefined ? cho[0] : cho[1], [nx, ny] = phap(D2.Q, i, 5); muon = EM(0.05, 0.45, -nx * Math.cos(T.g) - ny * Math.sin(T.g)) * EM(0, 0.2 * H.W, K.F(cx, cy)); }   // mép không hướng về đèn thì không bắt sáng
      const lech = muon - T2.mo; if (Math.abs(lech) > 0.01 && !calm.matches) { T2.mo += lech * (1 - Math.exp(-7 * dt)); con = true; } else T2.mo = muon;
      keo(D2, T2, cho, mo);
    }));
    H.khoi.forEach((K) => K.ds.forEach((i) => { H.G[i].o.orb.querySelector('.vet').style.opacity = 1 - Math.max(H.G[truoc(i)].mo, H.G[i].mo); }));
    vet.setAttribute('viewBox', `0 0 ${S.w} ${S.h}`); vet.innerHTML = s; return con;
  }

  let lucVe = 0, cham = 0, min2 = 2;
  const day2 = () => { const t = performance.now(), d = t - lucVe; lucVe = t; if (d < 3000) cham = cham * 0.85 + Math.min(d, 200) * 0.15; if (cham > 27 && min2 > 1) { min2 = min2 > 1.5 ? 1.5 : 1; cham = 16; } return min2; };   // số điểm vẽ trên mỗi điểm màn hình lúc nước chảy
  function ve() {
    cancelAnimationFrame(raf); raf = 0; if (hong || !noi.some((n) => n.v > 0)) return;
    if (!O) { if (!P) thu(tao); if (!hong) thu(hoan); if (hong) { noi.forEach((n) => { n.v = n.d = 0; }); return; } }
    const H = hinh(), W = H.W, G = H.G, le = 0.55 * W, dung = new Set(ds.map((o, i) => (G[i].co ? so[i] : -1))), S = { x: 1e9, y: 1e9 }; let x1 = -1e9, y1 = -1e9;   // khung vẽ chỉ vừa những hàng đang có nước nhập
    G.forEach((d, i) => { if (!dung.has(so[i])) return; const o = d.o.orb; S.x = Math.min(S.x, o.offsetLeft - le); S.y = Math.min(S.y, o.offsetTop - 0.6 * W); x1 = Math.max(x1, o.offsetLeft + W + le); y1 = Math.max(y1, Math.min(d.D, o.offsetTop + W) + 0.28 * W); }); S.w = x1 - S.x; S.h = y1 - S.y;
    const q0 = Math.min(mayYeu() ? 1 : 2, devicePixelRatio || 1), q = H.R && !mayYeu() ? Math.max(q0, day2()) : q0, w = Math.round(S.w * q), h = Math.round(S.h * q); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    [bong, lot, cv, ron.cv, vet].forEach((e) => { e.style.cssText = `left:${S.x}px;top:${S.y}px;width:${S.w}px;height:${S.h}px`; });
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    G.forEach((d, i) => { for (let j = 0; j < 128; j++) { O.ban[(i * 128 + j) * 2] = d.r[j]; O.ban[(i * 128 + j) * 2 + 1] = d.o.bk0(j / 128 * Math.PI * 2); } });
    G.forEach((d, i) => { if (d.mep) d.mep.forEach((m, z) => { O.mep[(i * 48 + z) * 2] = m[0]; O.mep[(i * 48 + z) * 2 + 1] = m[1]; }); });
    gl.activeTexture(gl.TEXTURE2); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG32F, 128, N, 0, gl.RG, gl.FLOAT, O.ban);
    gl.activeTexture(gl.TEXTURE3); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG32F, 48, N, 0, gl.RG, gl.FLOAT, O.mep);
    const moi = (f) => G.flatMap(f), chu = H.hop.flat();
    gl.uniform1f(U.net, q); gl.uniform1fv(U.tan, ds.map((o) => o.tan || 0)); gl.uniform4f(U.o, S.x, S.y, S.w, S.h); gl.uniform1iv(U.hang, so); gl.uniform1i(U.soHop, H.hop.length); if (chu.length) gl.uniform4fv(U.hop, chu);
    gl.uniform4fv(U.c, moi((d) => [d.x, d.y, d.u, d.k])); gl.uniform2fv(U.gian, moi((d) => [d.sx, d.sy])); gl.uniform2fv(U.chanh, moi((d) => [d.T, d.D]));
    gl.uniform3fv(U.mau, moi((d) => [1, 3, 5].map((i) => parseInt(d.o.nut.dataset.a.slice(i, i + 2), 16) / 255)));
    gl.uniform4fv(U.den, moi((d) => d.o.bo[1].den.map((i) => +i.style.opacity || 0)));
    gl.uniform4fv(U.khuc, moi((d) => (d.ex ? [...d.ex, d.dai, 0] : [1, 0, 1, 0]))); gl.uniform2fv(U.goc, moi((d) => d.goc || [0, 0]));
    gl.uniform4fv(U.oTim, H.R ? H.R.o : [0, 0, 1, 1]); gl.uniform4fv(U.tr, H.R ? H.R.tr : [1e4, 0, 0, 0]); if (H.R) { ['a', 'b', 'c'].forEach((k) => gl.uniform4fv(U['d' + k.toUpperCase()], H.R.D.flatMap((d) => d[k]))); gl.uniform2f(U.rut, H.R.rut, H.R.den); }
    gl.uniform3fv(U.eo, moi((d) => [d.mx || 0, d.my || 0, W])); gl.uniform1fv(U.hut, moi((d, i) => H.hut[i] || 0)); gl.uniform1fv(U.mo, moi((d) => d.mo)); gl.uniform1fv(U.day, moi((d) => d.day));
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.SCISSOR_TEST);
    H.khoi.forEach((K) => {   // mỗi khối chỉ vẽ trong khung của nó
      let a = 1e9, b = 1e9, c = -1e9, d = -1e9; K.ds.forEach((i) => { const g = G[i]; a = Math.min(a, g.x - 0.5 * W * g.sx); c = Math.max(c, g.x + 0.5 * W * g.sx); b = Math.min(b, g.y - 0.5 * W * g.sy); d = Math.max(d, g.y + 0.5 * W * g.sy); }); K.vien.forEach(({ V }) => V.forEach(([x, y]) => { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }));
      gl.scissor(Math.floor((a - S.x - 4) * q), Math.floor(h - (d - S.y + 4) * q), Math.ceil((c - a + 8) * q), Math.ceil((d - b + 8) * q)); gl.uniform1i(U.tu, K.tu); gl.uniform1i(U.so, K.ds.length); gl.uniform1i(U.vong, K.vong ? 1 : 0); gl.uniform1i(U.N, N); gl.drawArrays(gl.TRIANGLES, 0, 3);
    });
    gl.disable(gl.SCISSOR_TEST);
    { const o = stage.querySelector('.search'), v = H.R && H.R.rut > 0.02 && rut() < 0.92; if (v) o.dataset.vuc = ''; else delete o.dataset.vuc; }
    veLot(S, H);
    if (!(tran > 0 && tran < HET) || (nhip = !nhip)) ron.ve(H, S, q0);   // đang tràn thì mạch ron vẽ cách khung cho nhẹ máy
    veBong(H, S); const con = veVet(H, S);
    G.forEach((d, i) => {
      if (!d.co || d.o.tan !== undefined) return; const o = d.o; o.orb.dataset.dang = 'chung'; o.orb.style.translate = `${d.dx.toFixed(2)}px ${o.dy.toFixed(2)}px`; o.nut.lech = [d.dx, o.dy];
      let nt = W / 2, np = W / 2; [truoc(i), i].forEach((k) => { const n = noi[k]; if (n.re || !(G[k].mo > 0.2)) return; const x = (G[k].mx - d.x) / d.sx; if (x > 0) np = x; else nt = -x; });
      o.orb.style.setProperty('--nt', nt + 'px'); o.orb.style.setProperty('--np', np + 'px');
    });
    tenChim(H); tenNoi(H); if (con && !raf) raf = requestAnimationFrame(ve);   // vệt sáng còn đang chạy tới chỗ chuột
  }
  // Tên các giọt hàng trên chìm dưới nước khi nước tràn tới: đổi màu chữ và gợn theo mặt nước
  function tenChim(H) {
    ds.forEach((o) => {
      if (o.ben) return; const e = o.nut.querySelector('strong'), K = H && H.R && H.khoi.find((k) => k.vong); let chim = 0;
      if (K) { const x = o.orb.offsetLeft + H.W / 2, f = (e) => e && K.F(x, e.offsetTop + e.offsetHeight / 2) < -4; chim = f(e) ? (f(o.nut.querySelector('small')) ? 2 : 1) : 0; }
      if ((o.chim || 0) === chim) return; o.chim = chim; if (chim) o.nut.dataset.chim = chim; else delete o.nut.dataset.chim;
      if (chim && !stage.querySelector('#duoi-nuoc')) stage.insertAdjacentHTML('beforeend', '<svg class="loc-nuoc" width="0" height="0" aria-hidden="true"><filter id="duoi-nuoc" x="-10%" y="-20%" width="120%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".018 .045" numOctaves="1" seed="7"/><feDisplacementMap in="SourceGraphic" scale="6" xChannelSelector="R" yChannelSelector="G"/></filter></svg>');
    });
  }
  // Tên của giọt hai bên nằm vắt qua mép nước. Chữ ngoài nước giữ nguyên. Chữ dưới nước nhìn qua mặt nước cong nên khúc xạ:
  // nâng lên và to ra một chút, sát mép (mặt nước dốc) thì lệch hẳn đi nên nét chữ gãy khúc ở đường mép nước.
  let rl = 0; const LE = 14;   // phần vẽ thừa quanh chữ, px
  function tenNoi(H) {
    cancelAnimationFrame(rl); rl = 0; let con = false; const luc = performance.now();
    ds.forEach((o, i) => {
      if (!o.ben) return; const n = [truoc(i), i].find((k) => noi[k].re && ds[k === i ? sau(i) : k].nut.closest('.phong')), e = o.nut.querySelector('strong'), v = n !== undefined && H ? noi[n].v : 0;
      const kho = e.querySelector('.kho'), uot = e.querySelector('.uot'), cv = uot.firstElementChild;
      if (!v) { o.cham = 0; if (o.cat) { kho.style.clipPath = uot.style.display = uot.style.clipPath = uot.style.opacity = ''; o.cat = o.luoi = null; } return; }
      const kieu = getComputedStyle(e), muc = kieu.getPropertyValue('--chu-uot').trim() || kieu.color, khac = kieu.getPropertyValue('--khac-uot').trim() || kieu.textShadow, mau = [muc, khac, kieu.font].join();   // chữ ướt có màu riêng để đọc được trên nền nước
      if (o.cat !== H.dau || o.mau !== mau) {
        o.cat = H.dau; const g = stage.getBoundingClientRect(), b = kho.getBoundingClientRect(), u = e.getBoundingClientRect(), K = H.khoi.find((k) => k.ds.includes(i));
        const x0 = b.left - g.left - LE, y0 = b.top - g.top - LE, w = Math.ceil(b.width) + 2 * LE, h = Math.ceil(b.height) + 2 * LE;
        const vien = (x, y) => K.vien.map(({ V }) => 'M' + V.map((p) => `${(p[0] - x).toFixed(1)} ${(p[1] - y).toFixed(1)}`).join('L') + 'Z').join('');
        if (!o.cham) for (let t = 0; t <= 12; t++) if (K.F(x0 + LE + b.width * t / 12, y0 + LE + b.height * 0.55) < -2) { o.cham = luc; break; }
        uot.style.cssText = `display:block;left:${b.left - u.left - LE}px;top:${b.top - u.top - LE}px;width:${w}px;height:${h}px;clip-path:path(evenodd,"${vien(x0, y0)}")`; kho.style.clipPath = `path(evenodd,"M-3000 -3000H3000V3000H-3000Z${vien(x0 + LE, y0 + LE)}")`;
        // độ sâu dưới mép nước, đo trên lưới 4px
        const cot = Math.ceil(w / 4) + 2, hang = Math.ceil(h / 4) + 2, F = new Float32Array(cot * hang); for (let y = 0; y < hang; y++) for (let x = 0; x < cot; x++) F[y * cot + x] = -K.F(x0 + x * 4, y0 + y * 4);
        o.luoi = { F, cot, w, h };
        if (o.mau !== mau || o.net !== w) {   // chữ gốc, vẽ một lần
          o.mau = mau; o.net = w; const q = Math.min(2, Math.max(1, devicePixelRatio || 1)), c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); c.width = cv.width = Math.round(w * q); c.height = cv.height = Math.round(h * q);
          x.scale(q, q); x.font = kieu.font; x.letterSpacing = kieu.letterSpacing; const m = x.measureText(kho.textContent), day = LE + (b.height - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent;
          const bong = /^(rgba?\([^)]+\)) (-?[\d.]+)px (-?[\d.]+)px (-?[\d.]+)px/.exec(khac); if (bong) { x.shadowColor = bong[1]; x.shadowOffsetX = bong[2] * q; x.shadowOffsetY = bong[3] * q; x.shadowBlur = bong[4] * q; }
          x.fillStyle = muc; x.fillText(kho.textContent, LE, day); o.goc = { q, d: x.getImageData(0, 0, c.width, c.height), ra: x.createImageData(c.width, c.height) };
        }
      }
      const q = rut(); if (q > 0) { kho.style.clipPath = ''; uot.style.opacity = 1 - EM(0, 0.16, q); }   // nước rút: chữ khô dần
      if (!o.cham) return;
      const L = calm.matches ? 1 : Math.min(1, (luc - o.cham) / 1000 / LAU_SONG); if (L < 1) con = true;
      khucXa(o, cv, luc / 1000, Math.pow(1 - L, 1.5));
    });
    if (con) rl = requestAnimationFrame(() => tenNoi(nhoHinh));
  }
  function khucXa(o, cv, t, song) {
    const { F, cot, w, h } = o.luoi, { q, d, ra } = o.goc, W = d.width, Hc = d.height, A = d.data, B = ra.data, giua = h / 2; B.fill(0);
    const sau4 = (x, y) => { const a = Math.min(cot - 2, x >> 2), b = y >> 2, u = x / 4 - a, v = y / 4 - b, k = b * cot + a; return (F[k] * (1 - u) + F[k + 1] * u) * (1 - v) + (F[k + cot] * (1 - u) + F[k + cot + 1] * u) * v; };
    for (let j = 0; j < Hc; j++) for (let i = 0; i < W; i++) {
      const x = i / q, y = j / q, s = sau4(x, y); if (s < -1.5) continue;
      const gx = sau4(Math.min(w, x + 2), y) - sau4(Math.max(0, x - 2), y), gy = sau4(x, Math.min(h, y + 2)) - sau4(x, Math.max(0, y - 2)), gl = Math.hypot(gx, gy) || 1, m = Math.max(0, s), doc = 5.5 * Math.exp(-m / 8), nang = 1 - Math.exp(-m / 5);
      const sx = (x + gx / gl * doc + Math.sin(y * 0.42 + t * 5) * (0.35 + 1.5 * song) * nang) * q, sy = (giua + (y - giua + 2.2 * nang) / (1 + 0.14 * nang) + gy / gl * doc * 0.6 + Math.sin(x * 0.17 - t * 6) * (0.3 + 1.5 * song) * nang) * q;
      const a = Math.floor(sx), b = Math.floor(sy); if (a < 0 || b < 0 || a > W - 2 || b > Hc - 2) continue;
      const u = sx - a, v = sy - b, k = (b * W + a) * 4, T = [k, k + 4, k + W * 4, k + W * 4 + 4], P = [(1 - u) * (1 - v), u * (1 - v), (1 - u) * v, u * v]; let r = 0, g = 0, l = 0, z = 0;
      for (let c = 0; c < 4; c++) { const p = A[T[c] + 3] * P[c]; r += A[T[c]] * p; g += A[T[c] + 1] * p; l += A[T[c] + 2] * p; z += p; }
      if (z) { const n = (j * W + i) * 4; B[n] = r / z; B[n + 1] = g / z; B[n + 2] = l / z; B[n + 3] = z; }
    }
    cv.getContext('2d').putImageData(ra, 0, 0);
  }
  function chayTiep(dt) { const luc = performance.now(); tran += Math.min(calm.matches ? 9 : 0.06, tran ? (luc - lucTran) / 1000 : dt); lucTran = luc; if (calm.matches && tran > 1.5) tran = HET; }   // máy khựng thì chậm lại chứ không nhảy cóc
  // Nước chảy vào ô hỏi: chỗ nối tách ra, từng giọt nhỏ lại và tròn lại như lúc chưa tưới. Hết nước thì mọi thứ làm lại từ đầu.
  function rutNuoc() {
    chayTiep(0.016); const q = rut();
    if (q >= 1) { const con = ds.filter((o) => o.tan === undefined); xoa(); con.forEach((o) => o.veDau()); return; }   // lúc này lớp chung không còn gì, trên màn hình đã là các giọt thật
    if (q < GIAO) {
      const v = 1 - EM(0.02, 0.6, q); noi.forEach((n) => { if (n.v > 0) n.v = n.d = Math.max(0.001, v); });
      ds.forEach((o, i) => { const tre = 0.05 * (0.5 + 0.5 * Math.sin(i * 2.4)); o.no = 1 - EM(0.04 + tre, 0.65 + tre, q); o.nut.bien = 1 - EM(0.24 + tre, 0.65 + tre, q); o.datLai(); });
      return;
    }
    // giọt đã nhỏ và tròn như lúc đầu: mỗi khung hình chuẩn bị một giọt thật rồi cho hiện dần lên, giọt vẽ chung tan đi cùng nhịp
    const o = ds.find((x) => x.tan === undefined); if (o) { o.tan = 0; o.lucTan = tran; o.veDau(); o.orb.dataset.hien = ''; }
    ds.forEach((x) => { if (x.tan !== undefined) { const t = tran - x.lucTan; x.tan = EM(0.28, 0.85, t); x.orb.style.setProperty('--hien', EM(0, 0.55, t).toFixed(3)); } });
  }
  function xoa() { tran = 0; delete stage.querySelector('.search').dataset.vuc; tenChim(null); tenNoi(null); cancelAnimationFrame(raf); raf = 0; noi.forEach((n) => { n.v = n.d = n.to = 0; }); if (O) { O.vt = {}; gl.clear(gl.COLOR_BUFFER_BIT); g2.setTransform(1, 0, 0, 1, 0, 0); g2.clearRect(0, 0, bong.width, bong.height); vet.innerHTML = ''; ron.xoa(); lot.getContext('2d').setTransform(1, 0, 0, 1, 0, 0); lot.getContext('2d').clearRect(0, 0, lot.width, lot.height); } ds.forEach((o) => { o.orb.querySelector('.vet').style.opacity = ''; o.tan = o.lucTan = undefined; delete o.orb.dataset.hien; o.orb.style.removeProperty('--hien'); }); }
  if (N > 1) doi = setTimeout(() => ranh(am), 500);
  return {
    ds, ve, xoa, noi, dangRut: () => rut() > 0,
    buoc(dt) {   // hai giọt cạnh nhau cùng to hết cỡ thì nhập dần; trả về true khi còn đang chảy
      let chay = false; if (hong) return false;
      if (rut() > 0) { rutNuoc(); return true; }
      noi.forEach((n, i) => {
        n.to = n.v > 0 || (n.duoc && ds[i].no >= 0.97 && ds[sau(i)].no >= 0.97) ? 1 : 0; if (!n.to || n.v >= 1) return;
        n.d = Math.min(1, n.d + dt / LAU_NHAP); n.v = n.d >= 1 ? 1 : 0.35 * Math.sin(n.d * Math.PI / 2) + 0.65 * n.d * n.d * (3 - 2 * n.d); if (n.v < 1) chay = true;
      });
      if (ds.some((o) => o.ben) && noi.every((n) => n.v >= 1) ) { chayTiep(dt); chay = true; }   // đủ vòng: núng nính, tràn vào giữa rồi chảy vào ô hỏi
      return chay;
    },
    trong: (o) => { const i = ds.indexOf(o); return !hong && o.tan === undefined && (noi[truoc(i)].v > 0 || noi[i].v > 0); },
    hen() { if (!raf) raf = requestAnimationFrame(ve); },   // đèn đổi hướng thì vẽ lại một lần trong khung hình tới
    lop: () => [bong, lot, cv, ron && ron.cv, vet].filter(Boolean),
    dung() { song = false; clearTimeout(doi); xoa(); ds.forEach((o) => { if (o.loc) { o.loc.remove(); o.loc = null; } }); [bong, lot, cv, ron && ron.cv, vet].forEach((e) => e && e.remove()); if (gl) { const x = gl.getExtension('WEBGL_lose_context'); hong = true; if (x) x.loseContext(); } },
  };
}
