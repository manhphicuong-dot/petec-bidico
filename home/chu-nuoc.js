// Chữ nước: khi bình xăng bay đi, 5 giọt nước cạnh đó lăn lại thành vũng rồi thành chữ nước, giữ màu đậm của giọt (biến p),
// sau đó bột xi măng rắc xuống từ trái sang phải, bám vào nước, ngấm rồi đông thành chữ bê tông (biến q).
// Bình bay về thì chạy ngược lại, nhanh hơn: bột xi măng bay sang trái, chữ nước hiện lại, giãn thành vũng, vũng tách thành 5 giọt lăn về chỗ cũ.
// Chữ và vũng nước đều được đổi thành bản đồ khoảng cách tới mép, trộn hai bản đồ thì nước chảy từ dáng này sang dáng kia.
// 5 giọt lúc nghỉ là ảnh giot-lan-*.png tách từ ảnh nền (tach-giot.py), đường dẫn ở data-giot.
// Canvas .chu-nuoc có data-chu. Nạp trước voi.js, voi.js gọi initChu.
function initChu(cv) {
  if (!cv) return { hien() {}, xoa() {}, dung() {} };
  const RONG = 430, CAO = 176, TAM = 87, GIUA = 134, CO = 26, DONG = 28, LAU_HIEN = 2, LAU_DONG = 2.2, LAU_RUA = 0.75, LAU_TAN = 1.2;   // cỡ khung, tâm chữ (ngay dưới thân bình lúc đậu), cỡ chữ và khoảng cách dòng (px), thời gian (giây)
  // giọt: chỗ nghỉ x, y, bán kính, rồi chỗ tụ lại so với giữa chữ, lúc bắt đầu lăn
  const GIOT = [[99, 118, 12, -36, 6, 0.05], [168, 111, 11, 2, -12, 0], [310, 31, 9.5, 24, -8, 0.04], [354, 20, 10.5, 44, 4, 0.1], [343, 117, 15, 10, 10, 0.13]];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const g = cv.getContext('2d'), hinh = {};
  for (const m of ['sang', 'toi']) { hinh[m] = new Image(); hinh[m].onload = () => { if (!raf && !p && !tat) ve(); }; hinh[m].src = cv.dataset.giot + m + '.png'; }
  let k = 0, W = 0, H = 0, chu = null, vung = null, san = null, nguong = null, hatBot = null, anh = null, giua = 0, p = 0, q = 0, bui = 0, gioQ = 0, tuQ = 0, den = 0, raf = 0, last = 0, gio = 0, tat = false;
  const muot = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

  // khoảng cách bình phương tới điểm gần nhất, chạy theo hàng rồi theo cột
  function edt(f, w, h) {
    const n = Math.max(w, h), a = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
    const mot = (o, buoc, len) => {
      for (let q = 0; q < len; q++) a[q] = f[o + q * buoc];
      let j = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20;
      for (let q = 1; q < len; q++) {
        let s; do { const r = v[j]; s = (a[q] - a[r] + q * q - r * r) / (q - r) / 2; } while (s <= z[j] && --j > -1);
        j++; v[j] = q; z[j] = s; z[j + 1] = 1e20;
      }
      for (let q = 0, i = 0; q < len; q++) { while (z[i + 1] < q) i++; const r = v[i]; f[o + q * buoc] = a[r] + (q - r) * (q - r); }
    };
    for (let x = 0; x < w; x++) mot(x, w, h);
    for (let y = 0; y < h; y++) mot(y * w, 1, w);
  }
  function dung1() {   // dựng hai bản đồ, chỉ làm một lần cho mỗi độ nét màn hình
    const nk = mayYeu() ? 1 : Math.min(2, Math.max(1, devicePixelRatio || 1)); if (nk === k && chu) return;
    k = nk; W = Math.round(RONG * k); H = Math.round(CAO * k); cv.width = W; cv.height = H; anh = g.createImageData(W, H);
    const c = document.createElement('canvas'); c.width = W; c.height = H; const t = c.getContext('2d', { willReadFrequently: true });
    t.font = `800 ${CO * k}px "Inter Chu Nuoc", Inter, "Segoe UI", sans-serif`; t.textBaseline = 'middle';
    // mỗi từ một dòng, dòng ngắn giãn chữ ra cho hai mép bằng nhau, cả khối nằm giữa dưới bình
    const dong2 = cv.dataset.chu.split(' '), be = dong2.map((c) => t.measureText(c).width), rong = Math.max(...be.map((b, i) => b + 0.6 * k * (dong2[i].length - 1))), x0 = TAM * k - rong / 2;
    dong2.forEach((c, i) => { if ('letterSpacing' in t) t.letterSpacing = (rong - be[i]) / (c.length - 1) + 'px'; t.fillText(c, x0, (GIUA + 1 + (i - (dong2.length - 1) / 2) * DONG) * k); });
    const d = t.getImageData(0, 0, W, H).data, n = W * H, ra = new Float64Array(n), vo = new Float64Array(n);
    for (let i = 0; i < n; i++) { const a = d[i * 4 + 3] / 255; ra[i] = a >= 1 ? 0 : a <= 0 ? 1e20 : Math.max(0, 0.5 - a) ** 2; vo[i] = a >= 1 ? 1e20 : a <= 0 ? 0 : Math.max(0, a - 0.5) ** 2; }
    edt(ra, W, H); edt(vo, W, H); chu = new Float32Array(n); vung = new Float32Array(n);
    // mặt sần của chữ bê tông: hạt mịn, mảng loang và lỗ rỗ
    let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; san = new Float32Array(n);
    const o2 = Math.max(2, Math.round(7 * k)), lw = Math.ceil(W / o2) + 2, luoi = Float32Array.from({ length: lw * (Math.ceil(H / o2) + 2) }, () => r() - 0.5);
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
      const u = x / o2, v = y / o2, a = u | 0, b = v | 0, fu = u - a, fv = v - b, j = b * lw + a;
      san[i] = (r() - 0.5) * 22 + ((luoi[j] * (1 - fu) + luoi[j + 1] * fu) * (1 - fv) + (luoi[j + lw] * (1 - fu) + luoi[j + lw + 1] * fu) * fv) * 34;
    }
    for (let q = 0; q < 95; q++) {
      const x = x0 + r() * rong, y = (GIUA + (r() - 0.5) * 60) * k, R = (0.45 + r() * 0.75) * k, m = Math.ceil(R + 1);
      for (let b = -m; b <= m; b++) for (let a = -m; a <= m; a++) { const X = (x + a) | 0, Y = (y + b) | 0; if (X >= 0 && Y >= 0 && X < W && Y < H) { const t = Math.max(0, Math.min(1, R - Math.hypot(a, b) + 0.5)); san[Y * W + X] -= t * 34; if (Y + 1 < H) san[(Y + 1) * W + X] += t * 12; } }
    }
    // lúc mỗi điểm trên chữ được bột phủ (theo q), và các hạt bột đang rơi: đích x, y, lúc chạm, thời gian rơi, cỡ, độ sáng, trúng chữ hay không
    nguong = new Float32Array(n); const den1 = (x) => 0.1 + 0.34 * Math.min(1, Math.max(0, (x - x0) / rong));
    for (let i = 0; i < n; i++) nguong[i] = den1(i % W) + 0.15 * r() + san[i] * 0.0022;
    hatBot = [];
    for (let h = 0; h < 5200 && hatBot.length < 1100; h++) {
      const x = x0 - 5 * k + r() * (rong + 10 * k), y = (GIUA + (r() - 0.5) * 56) * k, trung = d[(((y | 0) * W + (x | 0)) * 4) + 3] > 120;
      if (trung || r() < 0.05) hatBot.push([x, y, den1(x) + r() * 0.17, 0.1 + r() * 0.06, (0.45 + r() * r() * 0.8) * k, (r() - 0.5) * 50, trung, (r() - 0.5) * 9 * k]);
    }
    // vũng nước: vài bầu dẹt dính nhau
    const cx = x0 + rong / 2; giua = cx / k; const cy = GIUA * k, B = [[-0.27, 0.03, 0.25, 21], [0.02, -0.06, 0.3, 25], [0.3, 0.08, 0.21, 18], [0.53, -0.05, 0.045, 8]];
    for (let i = 0; i < n; i++) {
      chu[i] = (Math.sqrt(ra[i]) - Math.sqrt(vo[i])) / k;
      const x = i % W, y = (i / W) | 0; let s = 0;
      for (const [bx, by, rx, ry] of B) { const u = (x - cx - bx * 140 * k) / (rx * 140 * k), w2 = (y - cy - by * 60 * k) / (ry * 1.3 * k), l = Math.hypot(u, w2); s += Math.exp(-(l - 1) * ry * 0.32); }
      vung[i] = Math.max(-26, Math.min(60, -Math.log(s + 1e-9) / 0.32));
    }
  }
  function ve() {
    dung1();
    const toi = document.documentElement.dataset.theme === 'dark', anhGiot = hinh[toi ? 'toi' : 'sang'];
    const tan = muot(0.09, 0.2, p), tu = muot(0.3, 0.46, p), m = muot(0.5, 1, p), dong = muot(0.62, 1, q);   // dong: bột đã ngấm nước và đông cứng
    const lac = Math.sin(Math.PI * muot(0.3, 1, p)) * 1.7, F = new Float32Array(W * H).fill(60), cho = [];
    for (const [x, y, r, dx, dy, tre] of GIOT) {   // giọt lăn: chậm lúc đầu, nhanh dần, chậm lại khi chạm vũng
      const t = Math.min(1, Math.max(0, (p - tre) / 0.3)), e = t * t * (3 - 2 * t), v = 4 * t * (1 - t);
      cho.push([x + (giua + dx - x) * e, y + (GIUA + dy - y) * e + Math.sin(e * Math.PI) * (y < 60 ? 7 : -5), r, v, Math.atan2(GIUA + dy - y, giua + dx - x)]);
    }
    if (tan > 0 && tu < 1) for (const [x, y, r, v, h] of cho) {
      const c = Math.cos(h), n = Math.sin(h), dai = 1 + 0.16 * v, le = r * 1.2 + 14, x1 = Math.min(W, Math.ceil((x + le) * k)), y1 = Math.min(H, Math.ceil((y + le) * k));
      for (let yy = Math.max(0, ((y - le) * k) | 0); yy < y1; yy++) for (let xx = Math.max(0, ((x - le) * k) | 0); xx < x1; xx++) {
        const X = xx / k - x, Y = yy / k - y, d = Math.hypot((X * c + Y * n) / dai, (Y * c - X * n) * (1 + 0.08 * v)) - r, i = yy * W + xx, f = F[i], q = Math.max(0, 12 - Math.abs(d - f)) / 12;
        F[i] = Math.min(d, f) - q * q * 3;   // hai giọt chạm nhau thì dính lại
      }
    }
    if (p === 1) F.set(chu); else if (tu > 0) for (let y = 0, i = 0; y < H; y++) {
      const wy = Math.sin(y / k * 0.19 + gio * 5.2);
      for (let x = 0; x < W; x++, i++) { const n = vung[i] * (1 - m) + chu[i] * m + lac * wy * Math.sin(x / k * 0.085 - gio * 4.1) - 5.2 * m * (1 - m); F[i] = tu < 1 ? F[i] * (1 - tu) + n * tu : n; }   // số hạng cuối: nước còn dính giữa các chữ
    }
    const o = anh.data, NEN = toi ? 0.24 : 0.31;   // nước giữ đúng màu đậm của giọt lúc nghỉ: lớp đen mỏng, mép trên sậm hơn, đáy hắt sáng nhẹ
    const BD = toi ? [128, 126, 124] : [44, 44, 46], BS = toi ? [186, 184, 181] : [104, 103, 101], BOT = toi ? 172 : 98;   // bê tông đã đông (đáy, đỉnh) và bột xi măng khô
    const day = 9 - 6.2 * m;   // bề dày mép cong: vũng dày, chữ mỏng
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
      const f = F[i], j = i * 4; if (f > 14) { o[j + 3] = 0; continue; }
      const a = Math.min(1, Math.max(0, 0.5 - f * k));
      const bx = x - ((2 * k) | 0), by = y - ((3 * k) | 0), bg = bx >= 0 && by >= 0 ? Math.max(0, Math.min(1, 0.5 - F[by * W + bx] / 5)) * (0.3 - 0.04 * dong) * tan : 0;   // bóng đổ
      if (a <= 0) { o[j] = o[j + 1] = toi ? 0 : 34; o[j + 2] = toi ? 2 : 38; o[j + 3] = 255 * bg; continue; }
      const e = Math.min(1, Math.max(0, -f / day)), doc = (1 - e) * (1 - e);
      const gx = ((x + 1 < W ? F[i + 1] : f) - (x ? F[i - 1] : f)) * k / 2, gy = ((y + 1 < H ? F[i + W] : f) - (y ? F[i - W] : f)) * k / 2;
      const sang = -(gx * 0.55 + gy * 0.83) * doc;   // mép hứng sáng phía trên bên trái
      const cao = Math.min(1, Math.max(0, (y / k - GIUA + 30) / 60));
      const lo = Math.max(0, sang), bong = lo > 0.3 ? muot(0.24, 0.5, lo) * (1 - muot(0.7, 0.92, doc)) * 0.95 : 0;
      const phu = q > 0 ? muot(nguong[i], nguong[i] + 0.05, q) : 0, hat2 = 0.5 * Math.max(0, -sang) * (1 - muot(0.6, 0.95, doc)), an = a * tan * Math.min(1, NEN + 0.36 * doc * (0.55 + 0.45 * Math.min(1, lo * 1.6)) + 0.45 * bong);
      const trb = Math.min(1, Math.max(0, 0.18 + 0.5 * cao + 0.42 * Math.max(0, -sang) - 0.32 * lo)), hat = san[i] * (toi ? 0.7 : 1);
      for (let c = 0; c < 3; c++) {
        let v = 6 + 249 * Math.max(bong, hat2);
        if (phu) { const kho = BOT + san[i] * 1.5 - 16 * Math.max(0, -sang), be = BD[c] + (BS[c] - BD[c]) * trb + hat + (toi ? 50 : 62) * lo; v += (kho + (be - kho) * dong - v) * phu; }
        o[j + c] = v;
      }
      o[j + 3] = 255 * Math.max(bg, an + (a * 0.98 - an) * phu);
    }
    g.putImageData(anh, 0, 0);
    if (q > 0 && q < 1 && bui > 0) for (const [x, y, luc, roi, co, mau, trung, lech] of hatBot) {   // bột đang rơi, hạt rơi ra ngoài chữ nằm lại rồi mờ đi
      const t = (q - luc + roi) / roi; if (t <= 0 || (t >= 1 && trung)) continue;
      const u = Math.min(1, t), c = (BOT + mau) | 0; g.globalAlpha = bui * (t >= 1 ? 0.7 * (1 - muot(0.6, 0.95, q)) : Math.min(1, t * 5) * 0.9); g.fillStyle = `rgb(${c},${c},${c - 3})`;
      const yy = -4 * k + (y + 4 * k) * u * u, dai = co * (1 + 1.6 * u * (t < 1)); g.fillRect(x + lech * (1 - u) - co / 2, yy - dai, co, dai);
    }
    if (!den && tuQ > 0) for (const [x, y, luc, roi, co, mau, trung, lech] of hatBot) {   // bột bị gió thổi sang trái, bốc nhẹ lên rồi tan
      const t = (luc - gioQ) / (0.42 + roi); if (!trung || luc > tuQ || t <= 0 || t >= 1) continue;
      const c = (BOT + mau) | 0, bay = t * (0.35 + 0.65 * t), dai = co * (1.2 + 3 * t); g.globalAlpha = 0.95 * (1 - t) ** 0.8; g.fillStyle = `rgb(${c},${c},${c - 3})`;
      g.fillRect(x - (150 + lech / k * 9) * k * bay, y - co / 2 + lech * 1.5 * t - 9 * k * t * t + Math.sin(t * 7 + x) * 2 * k * t, dai, co);
    }
    g.globalAlpha = 1;
    if (tan < 1 && anhGiot.naturalWidth) { g.globalAlpha = 1 - tan; cho.forEach(([x, y], i) => g.drawImage(anhGiot, 132 * i, 0, 132, 132, (x - 39.6) * k, (y - 39.6) * k, 79.2 * k, 79.2 * k)); g.globalAlpha = 1; }
  }
  function khung(now) {
    const dt = Math.min(0.04, (now - last) / 1000); last = now; gio += dt;
    bui = Math.min(1, Math.max(0, bui + (den ? dt : -dt) * 8));
    if (den) { if (p < 1) p = Math.min(1, p + dt / LAU_HIEN); else q = Math.min(1, q + dt / LAU_DONG); }
    else if (gioQ -= dt / LAU_RUA, q > 0) q = Math.max(0, q - dt / LAU_RUA); else p = Math.max(0, p - dt / LAU_TAN);
    ve(); raf = p === den && q === den ? 0 : requestAnimationFrame(khung);
  }
  const chay = () => { if (tat) return; if (calm.matches) { p = q = den; ve(); return; } if (!raf && (p !== den || q !== den)) { last = performance.now(); raf = requestAnimationFrame(khung); } };
  const lai = () => { if (!raf) { chu = null; ve(); } };   // đổi sáng tối, đổi độ nét
  const xem = new MutationObserver(lai); xem.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  if (document.fonts) document.fonts.load(`800 ${CO}px "Inter Chu Nuoc", Inter`).then(() => { chu = null; if (!tat && !raf) ve(); }, () => {});
  ve();
  return {
    hien(co) { const n = co ? 1 : 0; if (n === den) return; den = n; if (!n) gioQ = tuQ = q; chay(); },
    xoa() { cancelAnimationFrame(raf); raf = 0; den = p = q = bui = tuQ = 0; ve(); },
    dung() { tat = true; cancelAnimationFrame(raf); xem.disconnect(); },
  };
}
