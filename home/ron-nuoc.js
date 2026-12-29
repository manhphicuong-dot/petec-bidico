// Mạch cắt ron của sàn bê tông nhìn qua nước: mờ đi, cong theo mặt nước như vật nằm dưới nước.
// ron.js đặt các mạch và gọi ronDoi; bien-dang.js vẽ cho từng giọt, nhap-giot.js vẽ cho khối nước đã nhập. Nạp trước hai tệp đó.
const RON_BUOC = 6, RON_MO = 0.55, RON_ANH = {};   // bước chia mạch (điểm ảnh), độ đậm của mạch dưới nước
const ronDoi = (home) => { home.machRon = null; home.dispatchEvent(new Event('ron')); };   // vị trí hoặc màu mạch vừa đổi
function anhRon(src, home) {
  let i = RON_ANH[src]; if (!i) { i = RON_ANH[src] = new Image(); i.onload = () => ronDoi(home); i.src = src; }
  return i.complete && i.naturalWidth ? i : null;
}
function machRon(stage) {   // vị trí các mạch theo .stage, nhớ lại tới khi có thay đổi
  const home = stage.closest('.water-home'); if (home.machRon) return home.machRon;
  const s = stage.getBoundingClientRect(), M = [...home.querySelectorAll('.ron i')].map((e) => {
    const r = e.getBoundingClientRect(), k = getComputedStyle(e), doc = e.classList.contains('doc');
    return { doc, im: anhRon(k.backgroundImage.slice(5, -2), home), o: doc ? (r.left + r.right) / 2 - s.left : (r.top + r.bottom) / 2 - s.top, a: doc ? r.top - s.top : r.left - s.left, b: doc ? r.bottom - s.top : r.right - s.left, lech: parseFloat(k.backgroundPosition.split(' ')[doc ? 1 : 0]) || 0 };
  });
  return s.width && M.length ? (home.machRon = M) : [];
}
// Vẽ các mạch nằm dưới một khối nước. F(x, y): khoảng cách tới mép nước, âm là ở trong; [x0, y0, x1, y1]: khung của khối; W: bề ngang một ô giọt.
// Nơi gọi đặt sẵn hệ tọa độ .stage và vùng cắt theo viền nước.
function veRonDuoiNuoc(g, M, F0, [x0, y0, x1, y1], W, giuaX) {
  const R = 0.42 * W;
  M.forEach((m) => {
    const [u0, u1, v0, v1] = m.doc ? [y0, y1, x0, x1] : [x0, x1, y0, y1]; if (!m.im || m.o < v0 - 2 || m.o > v1 + 2) return;
    const F = m.doc ? (u, v) => F0(v, u) : F0, D = [], nghieng = m.doc ? Math.sign(m.o - giuaX) || 1 : -1;   // nước dày thì hình dưới đáy dời đi, hai mạch dọc dời đối xứng
    for (let u = Math.max(m.a, u0 - 30), v = m.o; u <= Math.min(m.b, u1 + 30); u += RON_BUOC) {
      let day = 0, doc = 0;
      for (let e = 0; e < 3; e++) {   // tìm chỗ nhìn thấy mạch: điểm đó cộng độ lệch của mặt nước phải rơi đúng vào mạch
        const f = F(u, v); if (f > 0) { day = doc = 0; v = m.o; if (e) break; continue; }
        let a = F(u, v + 2) - f, b = F(u + 2, v) - f; const l = Math.hypot(a, b); if (l > 0.1) { a /= l; b /= l; } else a = b = 0;
        const r = 1 - Math.min(1, -f / R), nay = r * (1 - r * r);   // sát mép và giữa vũng ít lệch, sườn nước lệch nhiều nhất
        day = 1 - r * r; doc = b * nay * 0.2 * W; v = (v + m.o + a * nay * 0.3 * W + nghieng * day * 0.075 * W) / 2;
      }
      D.push({ v, s: -doc, day });
    }
    // mặt nước luôn trơn nên đường nhìn thấy cũng phải trơn
    let P = D; for (let lan = 0; lan < 3; lan++) P = P.map((_, i) => { const t = { v: 0, s: 0, day: 0 }; for (let k = -3; k <= 3; k++) { const p = P[Math.min(P.length - 1, Math.max(0, i + k))]; t.v += p.v / 7; t.s += p.s / 7; t.day += p.day / 7; } return t; });
    const L = 1800, k = m.im[m.doc ? 'naturalHeight' : 'naturalWidth'] / L, B = m.im[m.doc ? 'naturalWidth' : 'naturalHeight'], dau = Math.max(m.a, u0 - 30);
    g.globalAlpha = RON_MO;
    for (let i = 0; i + 1 < P.length; i++) {   // từng khúc ngắn của ảnh mạch, xiên theo đường cong
      const a = P[i], b = P[i + 1], u = dau + i * RON_BUOC, s = (((u + a.s - m.a - m.lech) % L) + L) % L, dai = Math.min(L - s, Math.max(1, RON_BUOC + b.s - a.s)), xien = (b.v - a.v) / RON_BUOC, r = 18 * (1 + 0.45 * a.day);
      g.save();
      if (m.doc) { g.transform(1, 0, xien, 1, a.v, u); g.drawImage(m.im, 0, s * k, B, dai * k, -r, 0, 2 * r, RON_BUOC + 0.25); }
      else { g.transform(1, xien, 0, 1, u, a.v); g.drawImage(m.im, s * k, 0, dai * k, B, 0, -r, RON_BUOC + 0.25, 2 * r); }
      g.restore();
    }
    g.globalAlpha = 1;
  });
}
// lớp mạch của khối nước chung
function ronKhoi(stage) {
  const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.className = 'nhap'; cv.setAttribute('aria-hidden', 'true'); let cu = null, dau = '';
  return {
    cv,
    ve(H, S, q) {
      const M = machRon(stage), moi = [H.dau, S.x, S.y, S.w, S.h, q].join(); if (M === cu && moi === dau) return; cu = M; dau = moi;
      const w = Math.round(S.w * q), h = Math.round(S.h * q); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h);
      H.khoi.forEach((K) => {
        const k = [1e9, 1e9, -1e9, -1e9], vien = new Path2D();
        K.vien.forEach(({ V }) => { V.forEach(([x, y], i) => { if (i) vien.lineTo(x, y); else vien.moveTo(x, y); k[0] = Math.min(k[0], x); k[1] = Math.min(k[1], y); k[2] = Math.max(k[2], x); k[3] = Math.max(k[3], y); }); vien.closePath(); });
        g.save(); g.setTransform(q, 0, 0, q, -S.x * q, -S.y * q); g.clip(vien, 'evenodd'); veRonDuoiNuoc(g, M, K.F, k, H.W, stage.offsetWidth / 2); g.restore();
      });
    },
    xoa() { cu = null; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); },
  };
}
// lớp mạch của một giọt đứng riêng. co: cỡ ngang, dọc; dy: độ dời; r: bán kính viền chia đều quanh giọt (theo DON_VI)
function ronGiot(o, [sx, sy], dy, r) {
  const stage = o.nut.closest('.stage'), W = o.orb.offsetWidth, M = machRon(stage), n = r.length, u = DON_VI * W, cx = o.orb.offsetLeft + W / 2, cy = o.orb.offsetTop + W / 2 + dy, k = [1e9, 1e9, -1e9, -1e9], vien = new Path2D();
  r.forEach((v, i) => { const a = i / n * Math.PI * 2, x = cx + Math.cos(a) * v * u * sx, y = cy + Math.sin(a) * v * u * sy; vien.lineTo(x, y); k[0] = Math.min(k[0], x); k[1] = Math.min(k[1], y); k[2] = Math.max(k[2], x); k[3] = Math.max(k[3], y); }); vien.closePath();
  const co = M.some((m) => m.im && (m.doc ? m.o > k[0] - 2 && m.o < k[2] + 2 : m.o > k[1] - 2 && m.o < k[3] + 2)); if (!co && !o.ron) return;
  if (!o.ron) { o.ron = document.createElement('canvas'); o.ron.className = 'qua-ron'; o.ron.setAttribute('aria-hidden', 'true'); o.orb.insertBefore(o.ron, o.orb.querySelector('.vet')); }
  const q = Math.min(2, devicePixelRatio || 1) * 1.3, d = Math.round(W * 1.16 * q), g = o.ron.getContext('2d'); if (o.ron.width !== d) o.ron.width = o.ron.height = d;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, d, d); if (!co) return;
  const F = (x, y) => { const a = (x - cx) / sx, b = (y - cy) / sy, t = (Math.atan2(b, a) / Math.PI / 2 + 1) % 1 * n, i = Math.floor(t), v = r[i % n], w = r[(i + 1) % n], doc = (w - v) * n / Math.PI / 2 / v; return (Math.hypot(a, b) - (v + (w - v) * (t - i)) * u) * Math.min(sx, sy) / Math.hypot(1, doc); };
  g.save(); g.setTransform(q / sx, 0, 0, q / sy, d / 2 - cx * q / sx, d / 2 - cy * q / sy); g.clip(vien); veRonDuoiNuoc(g, M, F, k, W, stage.offsetWidth / 2); g.restore();
}
