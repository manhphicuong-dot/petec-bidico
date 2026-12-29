// Khối nước: các giọt nước dáng khối vuông tròn, to nhỏ khác nhau, xếp thành lưới thẳng hàng.
// Cùng chất nước với giọt ở trang chủ (công thức màu, viền, mảng tối sáng lấy từ hinh.py), vẽ đúng theo cỡ từng khối.
// Con chuột là ngọn đèn: vệt sáng chạy về phía chuột, bóng đổ ngược lại. Khối đứng yên.
// Dùng: const dung = initKhoiNuoc(document.querySelector('.luoi-nuoc')); dung() khi rời màn hình.
function initKhoiNuoc(luoi) {
  const MAU = {   // đậm, vừa, sáng: đúng bảng màu các giọt trang chủ
    'hanh-chinh': [[206, 146, 52], [236, 182, 92], [255, 240, 206]], 'cong-van': [[74, 134, 202], [110, 170, 232], [212, 238, 255]],
    'trinh-ky': [[214, 98, 110], [242, 136, 142], [255, 224, 218]], 'thanh-toan': [[58, 146, 156], [92, 184, 190], [212, 248, 244]],
    'cai-dat': [[112, 118, 194], [150, 158, 226], [230, 234, 255]], 'xi-mang': [[96, 114, 140], [140, 158, 184], [230, 238, 246]],
    'khong-mau': [[128, 127, 124], [176, 174, 170], [240, 238, 234]],   // nước trong, như giọt Quay lại
    'giao-viec': [[180, 84, 154], [214, 128, 190], [255, 222, 244]],
    'xang-dau': [[220, 110, 60], [246, 150, 104], [255, 230, 212]], 'ke-toan': [[70, 150, 94], [114, 190, 134], [220, 248, 226]],
    'luat': [[122, 30, 54], [162, 56, 82], [250, 206, 212]],
  };
  const NHA = -126 * Math.PI / 180, LE = 4;   // hướng đèn ban đầu (trên, trái); lề quanh khối trong ảnh (px)
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const quay = (d) => Math.atan2(Math.sin(d), Math.cos(d));
  const lang = matchMedia('(prefers-reduced-motion: reduce)');
  const sel = luoi.classList.contains('stage') ? '.drop' : '.khoi';
  const khoi = [...luoi.querySelectorAll(sel)].map((el, i) => {
    for (const old of el.querySelectorAll(':scope > .bong, :scope > .than, :scope > .den, :scope > .vet')) old.remove();
    if (!el.dataset.mau && el.dataset.hinh) el.dataset.mau = el.dataset.hinh;
    el.insertAdjacentHTML('afterbegin', '<span class="bong"><i></i></span><canvas class="than"></canvas>' + '<canvas class="den"></canvas>'.repeat(4) + '<svg class="vet" aria-hidden="true"><path/><path/><path/></svg>');
    const q = (s) => [...el.querySelectorAll(s)];
    return { el, i, than: q('.than')[0], den: q('.den'), vet: q('.vet path'), svg: q('.vet')[0], bong: q('.bong i')[0], a: NHA, to: NHA, len: 1, lenTo: 1 };
  });

  // khoảng cách tới mép (dương ở trong) và hướng ra mép; mép gợn rất nhẹ, mỗi khối một kiểu
  function mep(o, x, y) {
    const { w, h, r, i } = o, X = x - w / 2, Y = y - h / 2, ex = Math.abs(X) - w / 2 + r, ey = Math.abs(Y) - h / 2 + r;
    const mx = Math.max(ex, 0), my = Math.max(ey, 0), l = Math.hypot(mx, my), g = Math.atan2(Y / h, X / w);
    const gon = 1.5 + 0.9 * Math.sin(2 * g + i * 1.7) + 0.6 * Math.sin(3 * g + i * 2.9);
    const d = r - l - Math.min(Math.max(ex, ey), 0) - gon;
    const n = l > 0 ? [mx / l, my / l] : ex > ey ? [1, 0] : [0, 1];
    return [d, n[0] * Math.sign(X), n[1] * Math.sign(Y)];
  }

  function ve(o) {
    const w = o.el.offsetWidth, h = o.el.offsetHeight, k = 1; if (!w || (o.w === w && o.h === h && o.k === k)) return;
    const CACHE = window.__khoiNuocCache || (window.__khoiNuocCache = new Map());
    const cKey = `${o.el.dataset.mau}|${w}|${h}|${o.i}`;
    if (CACHE.has(cKey)) {
      const c = CACHE.get(cKey);
      Object.assign(o, { w, h, k, r: c.r, P: c.P, dai: c.dai, day: c.day, nua: c.nua });
      const cv = [o.than, ...o.den];
      cv.forEach((el, idx) => { el.width = c.W; el.height = c.H; el.getContext('2d').drawImage(c.cv[idx], 0, 0); });
      o.bong.style.borderRadius = o.el.style.borderRadius = c.r + 'px';
      o.bong.parentNode.style.clipPath = c.clip;
      o.bong.style.background = c.bg;
      o.svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      chieu(o);
      return;
    }
    Object.assign(o, { w, h, k, r: Math.min(Math.min(w, h) * 0.36, 78) });
    const W = Math.round((w + LE * 2) * k), H = Math.round((h + LE * 2) * k), L = Math.min(Math.min(w, h) * 0.46, 120);
    const [dam, vua, sang] = MAU[o.el.dataset.mau].map((m) => m.map((v) => v / 255)), toi = dam.map((v) => 0.68 * v ** 2.1 * 0.92 + 0.32 * v);
    const cv = [o.than, ...o.den]; cv.forEach((c) => { c.width = W; c.height = H; });
    const cx = cv.map((c) => c.getContext('2d')), im = cx.map((c) => c.createImageData(W, H)), D = im.map((m) => m.data);
    for (let y = 0, p = 0; y < H; y++) for (let x = 0; x < W; x++, p += 4) {
      const [d, ux, uy] = mep(o, (x + 0.5) / k - LE, (y + 0.5) / k - LE), aa = Math.min(1, Math.max(0, d * k + 0.5)); if (!aa) continue;
      const q = 1 - Math.min(1, Math.max(0, d / L)), t = ss(0, 1, Math.sqrt(1 - q * q)), m = ss(0, 0.62, t), s = 0.30 * ss(0.55, 1, t);
      const vien = 0.42 * Math.exp(-d / 3.9), vanh = ss(1.1, 2.4, d) * (1 - ss(3.3, 5.7, d)) * 0.55;
      for (let c = 0; c < 3; c++) {
        let v = dam[c] * 0.9 + (vua[c] - dam[c] * 0.9) * m; v += (sang[c] - v) * s; v += (toi[c] - v) * vien; v += (1 - v) * vanh;
        D[0][p + c] = v * 255;
      }
      // giữa giọt trong nên màu phải đậm hơn, để nhìn qua sàn xám vẫn tươi như màu giọt trang chủ
      const loang = 1 - Math.max(q ** 3, Math.exp(-d / 7)), xam = (D[0][p] + D[0][p + 1] + D[0][p + 2]) / 3;
      for (let c = 0; c < 3; c++) D[0][p + c] = xam + (D[0][p + c] - xam) * (1 + 0.6 * loang) - 14 * loang;
      D[0][p + 3] = aa * (1 - (o.el.dataset.mau === 'khong-mau' ? 0.72 : 0.38) * loang) * 255;   // giữa giọt trong bớt, thấy mờ vết xước của sàn
      const nn = q ** 1.5, trong = 1 - ss(0.93, 1, q);
      for (let j = 0; j < 4; j++) {   // đèn bên phải, dưới, trái, trên
        const f = nn * (j % 2 ? uy : ux) * (j < 2 ? 1 : -1);
        const T = 0.80 * ss(0.12, 1, f) * Math.max(0, f) ** 0.6, S = 0.80 * ss(0.18, 0.80, -f) * (1 - 0.55 * ss(0.80, 0.98, nn)), A = T + S; if (A < 0.004) continue;
        for (let c = 0; c < 3; c++) D[j + 1][p + c] = (toi[c] * T + (sang[c] * 0.45 + 0.55) * S) / A * 255;
        D[j + 1][p + 3] = A * trong * aa * 255;
      }
    }
    im.forEach((m, j) => cx[j].putImageData(m, 0, 0));
    o.bong.style.borderRadius = o.el.style.borderRadius = o.r + 'px';
    // bóng chỉ hiện ngoài mép nước, để nền dưới nước không bị tối thêm
    const R = o.r, Y = 93.2, w1 = w + 180 - 93.2, h1 = h + 180 - 93.2;
    o.bong.parentNode.style.clipPath = `path(evenodd, "M0 0H${w + 180}V${h + 180}H0Z M${Y + R} ${Y}H${w1 - R}A${R} ${R} 0 0 1 ${w1} ${Y + R}V${h1 - R}A${R} ${R} 0 0 1 ${w1 - R} ${h1}H${Y + R}A${R} ${R} 0 0 1 ${Y} ${h1 - R}V${Y + R}A${R} ${R} 0 0 1 ${Y + R} ${Y}Z")`;
    o.bong.style.background = `rgb(${toi.map((v) => Math.round(v * 0.72 * 255))})`;
    o.svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    // đường chạy của vệt sáng: song song với mép, có độ dài cộng dồn
    const lui = Math.min(17, Math.min(w, h) * 0.085), a = w / 2 - lui, b = h / 2 - lui, r = Math.max(8, o.r - lui), P = [];
    const cung = (x, y, g0) => { for (let j = 0; j <= 16; j++) { const g = g0 + j * Math.PI / 32; P.push([w / 2 + x + r * Math.cos(g), h / 2 + y + r * Math.sin(g), Math.cos(g), Math.sin(g)]); } };
    cung(a - r, b - r, 0); cung(r - a, b - r, Math.PI / 2); cung(r - a, r - b, Math.PI); cung(a - r, r - b, -Math.PI / 2); P.push(P[0]);
    let s = 0; P.forEach((v, j) => { if (j) s += Math.hypot(v[0] - P[j - 1][0], v[1] - P[j - 1][1]); v.s = v[4] = s; });
    o.P = P.map((v) => [...v]); o.dai = s; o.day = Math.min(6.5, Math.min(w, h) * 0.032); o.nua = Math.min(0.5 * Math.min(w, h), 96);
    const saved = cv.map((src) => { const d = document.createElement('canvas'); d.width = W; d.height = H; d.getContext('2d').drawImage(src, 0, 0); return d; });
    CACHE.set(cKey, { W, H, r: o.r, P: o.P, dai: o.dai, day: o.day, nua: o.nua, clip: o.bong.parentNode.style.clipPath, bg: o.bong.style.background, cv: saved });
    chieu(o);
  }

  const tai = (o, s) => {   // điểm trên đường chạy ở độ dài s
    s = (s % o.dai + o.dai) % o.dai; let j = 1; while (o.P[j][4] < s) j++;
    const A = o.P[j - 1], B = o.P[j], t = (s - A[4]) / (B[4] - A[4] || 1), n = [A[2] + (B[2] - A[2]) * t, A[3] + (B[3] - A[3]) * t];
    return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, n[0], n[1]];
  };
  function chieu(o) {
    if (!o.P) return;
    const c = Math.cos(o.a), s = Math.sin(o.a);
    o.den.forEach((e, j) => { e.style.opacity = Math.max(0, [c, s, -c, -s][j]).toFixed(3); });
    // chỗ mép hướng về đèn: tia từ tâm cắt đường chạy
    let best = 0, gan = 9; for (let j = 0; j < 96; j++) { const g = j / 96 * o.dai, p = tai(o, g), e = Math.abs(quay(Math.atan2((p[1] - o.h / 2) / o.h, (p[0] - o.w / 2) / o.w) - o.a)); if (e < gan) { gan = e; best = g; } }
    o.dich = best; if (o.giua == null) o.giua = best;
    vet(o);
    const l = o.len * 10; o.bong.style.translate = `${(-c * l).toFixed(1)}px ${(-s * l).toFixed(1)}px`;
  }
  function vet(o) {
    const cong = (day) => {
      const ra = [], vao = [];
      for (let j = 0; j <= 28; j++) {
        const u = j / 14 - 1, p = tai(o, o.giua + u * o.nua), d = day * (1 - Math.abs(u) ** 2.4) ** 0.75, x = (e) => (p[0] + p[2] * e).toFixed(1) + ' ' + (p[1] + p[3] * e).toFixed(1);
        ra.push(x(d)); vao.unshift(x(-d));
      }
      return 'M' + ra.concat(vao).join('L') + 'Z';
    };
    const p = tai(o, o.giua + o.nua * 1.22), r = o.day * 0.36;
    o.vet[0].setAttribute('d', cong(o.day)); o.vet[1].setAttribute('d', cong(o.day * 0.8));
    o.vet[2].setAttribute('d', cong(o.day * 0.6) + `M${p[0] - r} ${p[1]}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`);
  }

  let raf = 0, truoc = 0, ngam = false, mx = 0, my = 0;
  function khung(now) {
    const dt = Math.min(0.05, (now - truoc) / 1000), k = 1 - Math.exp(-7 * dt); truoc = now;
    if (ngam) {
      ngam = false;
      khoi.forEach((o) => {
        const g = o.el.getBoundingClientRect(), dx = (mx - g.left - g.width / 2) / g.width, dy = (my - g.top - g.height / 2) / g.height, xa = Math.hypot(dx, dy);
        if (xa > 0.16) o.to = Math.atan2(dy, dx);   // chuột sát tâm thì giữ hướng cũ
        o.lenTo = 0.5 + 0.8 * Math.min(1, xa / 1.6);
      });
    }
    let chay = false;
    khoi.forEach((o) => {
      if (!o.P) return;
      const d = quay(o.to - o.a), e = o.lenTo - o.len; let di = false;
      if (Math.abs(d) > 0.004 || Math.abs(e) > 0.01) { o.a += d * k; o.len += e * k; chieu(o); di = true; }
      const v = ((o.dich - o.giua) % o.dai + o.dai * 1.5) % o.dai - o.dai / 2;   // vệt trượt đều trên mép, không nhảy ở góc
      if (Math.abs(v) > 0.4) { o.giua += v * (1 - Math.exp(-14 * dt)); vet(o); di = true; }
      chay = chay || di;
    });
    raf = chay ? requestAnimationFrame(khung) : 0;
  }
  const di = () => { if (!raf) { truoc = performance.now(); raf = requestAnimationFrame(khung); } };
  const chuot = (e) => { if (lang.matches || e.pointerType === 'touch') return; mx = e.clientX; my = e.clientY; ngam = true; di(); };
  const nghi = () => { khoi.forEach((o) => { o.to = NHA; o.lenTo = 1; }); ngam = false; di(); };
  const nghieng = (e) => {
    if (lang.matches || e.gamma == null || e.beta == null) return;
    const gx = Math.max(-38, Math.min(38, e.gamma)) / 38;
    const gy = Math.max(-38, Math.min(38, (e.beta - 40))) / 38;
    const mag = Math.min(1, Math.hypot(gx, gy));
    if (mag < 0.12) return;
    const g = Math.atan2(-gy, -gx);
    khoi.forEach((o) => { o.to = g; o.lenTo = 0.75 + 0.45 * mag; });
    ngam = false;
    di();
  };
  let daXinNghieng = false;
  const xinNghieng = () => {
    if (daXinNghieng) return;
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      DeviceOrientationEvent.requestPermission().then((st) => {
        if (st === 'granted') {
          daXinNghieng = true;
          addEventListener('deviceorientation', nghieng, { passive: true });
          removeEventListener('touchend', xinNghieng);
          removeEventListener('click', xinNghieng);
        }
      }).catch(() => {});
    }
  };
  if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission !== 'function') {
    addEventListener('deviceorientation', nghieng, { passive: true });
  } else if (typeof DeviceOrientationEvent !== 'undefined') {
    addEventListener('touchend', xinNghieng, { passive: true });
    addEventListener('click', xinNghieng, { passive: true });
  }
  let veRaf = 0;
  const veDan = () => {
    cancelAnimationFrame(veRaf);
    const CACHE = window.__khoiNuocCache;
    const cho = [];
    for (const o of khoi) {
      const w = o.el.offsetWidth, h = o.el.offsetHeight;
      if (CACHE && w && CACHE.has(`${o.el.dataset.mau}|${w}|${h}|${o.i}`)) ve(o);
      else cho.push(o);
    }
    let idx = 0;
    const buoc = () => {
      veRaf = 0;
      const end = Math.min(idx + 3, cho.length);
      for (; idx < end; idx++) ve(cho[idx]);
      if (idx < cho.length) veRaf = requestAnimationFrame(buoc);
    };
    if (cho.length) buoc();
  };
  veDan();
  let hen = 0; const veHet = () => { clearTimeout(hen); hen = setTimeout(veDan, khoi[0].P ? 90 : 0); };
  const ro = new ResizeObserver(veHet); ro.observe(luoi);
  addEventListener('pointermove', chuot, { passive: true }); document.documentElement.addEventListener('pointerleave', nghi);
  return () => { cancelAnimationFrame(raf); cancelAnimationFrame(veRaf); clearTimeout(hen); ro.disconnect(); removeEventListener('pointermove', chuot); removeEventListener('deviceorientation', nghieng); removeEventListener('touchend', xinNghieng); removeEventListener('click', xinNghieng); document.documentElement.removeEventListener('pointerleave', nghi); };
}

function prewarmKhoiNuoc(dsPhong) {
  if (!Array.isArray(dsPhong) || !dsPhong.length) return;
  if (window.__khoiPrewarmTimer) { clearTimeout(window.__khoiPrewarmTimer); window.__khoiPrewarmTimer = 0; }
  const CACHE = window.__khoiNuocCache || (window.__khoiNuocCache = new Map());
  const MAU = {
    'hanh-chinh': [[206, 146, 52], [236, 182, 92], [255, 240, 206]], 'cong-van': [[74, 134, 202], [110, 170, 232], [212, 238, 255]],
    'trinh-ky': [[214, 98, 110], [242, 136, 142], [255, 224, 218]], 'thanh-toan': [[58, 146, 156], [92, 184, 190], [212, 248, 244]],
    'cai-dat': [[112, 118, 194], [150, 158, 226], [230, 234, 255]], 'xi-mang': [[96, 114, 140], [140, 158, 184], [230, 238, 246]],
    'khong-mau': [[128, 127, 124], [176, 174, 170], [240, 238, 234]], 'giao-viec': [[180, 84, 154], [214, 128, 190], [255, 222, 244]],
    'xang-dau': [[220, 110, 60], [246, 150, 104], [255, 230, 212]], 'ke-toan': [[70, 150, 94], [114, 190, 134], [220, 248, 226]],
  };
  const LE = 4, ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const mep = (w, h, r, i, x, y) => {
    const X = x - w / 2, Y = y - h / 2, ex = Math.abs(X) - w / 2 + r, ey = Math.abs(Y) - h / 2 + r;
    const mx = Math.max(ex, 0), my = Math.max(ey, 0), l = Math.hypot(mx, my), g = Math.atan2(Y / h, X / w);
    const gon = 1.5 + 0.9 * Math.sin(2 * g + i * 1.7) + 0.6 * Math.sin(3 * g + i * 2.9);
    const d = r - l - Math.min(Math.max(ex, ey), 0) - gon;
    const n = l > 0 ? [mx / l, my / l] : ex > ey ? [1, 0] : [0, 1];
    return [d, n[0] * Math.sign(X), n[1] * Math.sign(Y)];
  };
  let pIdx = 0, bIdx = 0, wrap = null, items = [];
  const don = () => { if (wrap) { wrap.remove(); wrap = null; } items = []; };
  const napPhong = () => {
    don();
    while (pIdx < dsPhong.length && !dsPhong[pIdx]) pIdx++;
    if (pIdx >= dsPhong.length) return false;
    const p = dsPhong[pIdx++];
    wrap = document.createElement('div');
    wrap.className = 'water-home trong';
    wrap.style.cssText = 'position:fixed;left:-9999px;top:0;width:100vw;height:100vh;visibility:hidden;pointer-events:none;';
    wrap.innerHTML = `<div class="phong-nuoc"><h1>${p.ten}</h1><div class="luoi-nuoc ${p.kieu}" style="grid-template:${p.luoi}">${p.nut.map((n) => `<button type="button" class="khoi ${n.lop}" data-mau="${n.mau}" style="grid-area:${n.o}"></button>`).join('')}</div></div>`;
    document.body.appendChild(wrap);
    items = [...wrap.querySelectorAll('.khoi')].map((el, i) => ({ el, i }));
    bIdx = 0;
    return true;
  };
  const chayMot = () => {
    window.__khoiPrewarmTimer = 0;
    if (window.__khoiPrewarmPause) { don(); return; }
    if (window.__homeMouseBusyUntil && window.__homeMouseBusyUntil > Date.now()) {
      window.__khoiPrewarmTimer = setTimeout(chayMot, 600);
      return;
    }
    if (bIdx >= items.length && !napPhong()) return;
    const { el, i } = items[bIdx++];
    const w = el.offsetWidth, h = el.offsetHeight, mau = el.dataset.mau, cKey = `${mau}|${w}|${h}|${i}`;
    if (w && h && !CACHE.has(cKey) && MAU[mau]) {
      const r = Math.min(Math.min(w, h) * 0.36, 78), W = Math.round(w + LE * 2), H = Math.round(h + LE * 2), L = Math.min(Math.min(w, h) * 0.46, 120);
      const [dam, vua, sang] = MAU[mau].map((m) => m.map((v) => v / 255)), toi = dam.map((v) => 0.68 * v ** 2.1 * 0.92 + 0.32 * v);
      const cv = Array.from({ length: 5 }, () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; });
      const cx = cv.map((c) => c.getContext('2d')), im = cx.map((c) => c.createImageData(W, H)), D = im.map((m) => m.data);
      for (let y = 0, p = 0; y < H; y++) for (let x = 0; x < W; x++, p += 4) {
        const [d, ux, uy] = mep(w, h, r, i, x + 0.5 - LE, y + 0.5 - LE), aa = Math.min(1, Math.max(0, d + 0.5)); if (!aa) continue;
        const q = 1 - Math.min(1, Math.max(0, d / L)), t = ss(0, 1, Math.sqrt(1 - q * q)), m = ss(0, 0.62, t), s = 0.30 * ss(0.55, 1, t);
        const vien = 0.42 * Math.exp(-d / 3.9), vanh = ss(1.1, 2.4, d) * (1 - ss(3.3, 5.7, d)) * 0.55;
        for (let c = 0; c < 3; c++) { let v = dam[c] * 0.9 + (vua[c] - dam[c] * 0.9) * m; v += (sang[c] - v) * s; v += (toi[c] - v) * vien; v += (1 - v) * vanh; D[0][p + c] = v * 255; }
        const loang = 1 - Math.max(q ** 3, Math.exp(-d / 7)), xam = (D[0][p] + D[0][p + 1] + D[0][p + 2]) / 3;
        for (let c = 0; c < 3; c++) D[0][p + c] = xam + (D[0][p + c] - xam) * (1 + 0.6 * loang) - 14 * loang;
        D[0][p + 3] = aa * (1 - (mau === 'khong-mau' ? 0.72 : 0.38) * loang) * 255;
        const nn = q ** 1.5, trong = 1 - ss(0.93, 1, q);
        for (let j = 0; j < 4; j++) {
          const f = nn * (j % 2 ? uy : ux) * (j < 2 ? 1 : -1);
          const T = 0.80 * ss(0.12, 1, f) * Math.max(0, f) ** 0.6, S = 0.80 * ss(0.18, 0.80, -f) * (1 - 0.55 * ss(0.80, 0.98, nn)), A = T + S; if (A < 0.004) continue;
          for (let c = 0; c < 3; c++) D[j + 1][p + c] = (toi[c] * T + (sang[c] * 0.45 + 0.55) * S) / A * 255;
          D[j + 1][p + 3] = A * trong * aa * 255;
        }
      }
      im.forEach((m, j) => cx[j].putImageData(m, 0, 0));
      const Y = 93.2, w1 = w + 180 - 93.2, h1 = h + 180 - 93.2;
      const clip = `path(evenodd, "M0 0H${w + 180}V${h + 180}H0Z M${Y + r} ${Y}H${w1 - r}A${r} ${r} 0 0 1 ${w1} ${Y + r}V${h1 - r}A${r} ${r} 0 0 1 ${w1 - r} ${h1}H${Y + r}A${r} ${r} 0 0 1 ${Y} ${h1 - r}V${Y + r}A${r} ${r} 0 0 1 ${Y + r} ${Y}Z")`;
      const lui = Math.min(17, Math.min(w, h) * 0.085), a = w / 2 - lui, b = h / 2 - lui, cr = Math.max(8, r - lui), P = [];
      const cung = (x, y, g0) => { for (let j = 0; j <= 16; j++) { const g = g0 + j * Math.PI / 32; P.push([w / 2 + x + cr * Math.cos(g), h / 2 + y + cr * Math.sin(g), Math.cos(g), Math.sin(g)]); } };
      cung(a - cr, b - cr, 0); cung(cr - a, b - cr, Math.PI / 2); cung(cr - a, cr - b, Math.PI); cung(a - cr, cr - b, -Math.PI / 2); P.push(P[0]);
      let s = 0; P.forEach((v, j) => { if (j) s += Math.hypot(v[0] - P[j - 1][0], v[1] - P[j - 1][1]); v.s = v[4] = s; });
      CACHE.set(cKey, { W, H, r, P: P.map((v) => [...v]), dai: s, day: Math.min(6.5, Math.min(w, h) * 0.032), nua: Math.min(0.5 * Math.min(w, h), 96), clip, bg: `rgb(${toi.map((v) => Math.round(v * 0.72 * 255))})`, cv });
    }
    const henSau = () => {
      if (typeof requestIdleCallback === 'function') window.__khoiPrewarmTimer = requestIdleCallback(chayMot, { timeout: 1500 });
      else window.__khoiPrewarmTimer = setTimeout(chayMot, 120);
    };
    henSau();
  };
  window.__khoiPrewarmTimer = setTimeout(chayMot, 2800);
}
