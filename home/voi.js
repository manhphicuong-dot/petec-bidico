// Chế độ nhẹ cho máy yếu: tự bật khi máy có ít nhân hoặc khi đo thấy chạy chậm (thẻ html có data-nhe).
const mayYeu = () => 'nhe' in document.documentElement.dataset;
const batNhe = () => { document.documentElement.dataset.nhe = ''; };
if ((navigator.hardwareConcurrency || 4) <= 2) batNhe();

// Bình xăng kính đậu ở chỗ logo. Rê chuột vào nút nào thì bay tới nghiêng rót vào nút đó, rời chuột thì bay về.
// Bình đầy rót được SO_BINH giọt, xăng vơi dần theo từng giọt. Bình càng cạn càng chổng lên để rót hết,
// hết sạch thì ngừng chảy, về chỗ đậu mới đầy lại.
const SO_BINH = 17;
// Mặt xăng theo lượng còn lại và độ nghiêng của bình: thể tích giữ nguyên nên nghiêng bình thì mực xăng dồn về phía vòi.
// Trả về hàm (góc mặt xăng so với bình, phần còn lại 0..1) => độ dời của mặt xăng so với điểm (176, 190) trong khung 300 x 330.
function mucXang() {
  const P = [], DAY = 128;   // mực xăng lúc đầy khi bình đứng thẳng
  for (let y = 63; y < 312; y += 5) for (let x = 72; x < 282; x += 5) if ((x - 78) * 60 + (y - 131) * 54 > 0 && !(x > 156 && x < 254 && y > 88 && y < 116)) P.push([x, y]);
  const cao = (g) => { const s = Math.sin(g), c = Math.cos(g); return P.map(([x, y]) => (y - 190) * c - (x - 176) * s).sort((a, b) => b - a); };
  const RAD = Math.PI / 180, B = Array.from({ length: 81 }, (_, i) => cao((i * 3 - 90) * RAD)), n = P.length;
  const nhieu = P.filter((q) => q[1] > DAY).length;
  const o = (i, k) => { const f = Math.floor(k), a = B[i][f], b = B[i][Math.min(n - 1, f + 1)]; return a + (b - a) * (k - f); };
  return (goc, con) => { const v = Math.max(0, Math.min(79.999, (goc + 90) / 3)), i = Math.floor(v), k = nhieu * Math.max(0, con); return o(i, k) + (o(i + 1, k) - o(i, k)) * (v - i) + 16 * Math.max(0, 1 - con * 16); };   // hết sạch thì mặt xăng khuất hẳn
}
// root: phần tử .stage, nha: chỗ đậu (phần tử .logo)
function initNozzle(root, nha = (root.closest('.water-home') || document).querySelector('.logo')) {
  const $ = (q) => root.querySelector(q), all = (q) => [...root.querySelectorAll(q)];
  const binh = $('.binh'), xang = $('.binh .xang'), beads = all('.bead'), btns = all('.drop');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const TIP = [0.034, 0.222];   // miệng vòi theo tỉ lệ khung bình, trùng transform-origin trong CSS
  const NGHIENG = -56, CHONG = -104, CAO_DAU = 82;   // độ nghiêng khi rót bình đầy và khi sắp cạn, chiều cao thân bình lúc đậu (px)
  const st = beads.map(() => ({ on: false }));
  const lo = (v) => ({ v, d: 0 }), px = lo(0), py = lo(0), goc = lo(0), co = lo(1), song = lo(0);   // các lò xo: vị trí, góc, cỡ, mặt xăng
  let cur = 0, hot = false, dat = false, wait = 0, roi = 9, last = 0, raf = 0, ngu = false, sum = 0, cnt = 0, tat = false;
  const mat = mucXang(); let giot = SO_BINH, muc = 1;   // số giọt còn trong bình, mực xăng đang vẽ (1 là đầy)

  const chu = initChu((root.closest('.water-home') || document).querySelector('.chu-nuoc'));   // vũng nước gom thành chữ khi bình đi khỏi chỗ đậu
  const oKhoa = nha.closest('.brand'); let dauRoi = true;   // khóa lại thì bình bay về rồi đứng yên
  const khoa = initKhoa(oKhoa, () => dauRoi, (k) => { if (k) tha(); else { const i = btns.findIndex((b) => b.matches(':hover')); if (i >= 0) pick(i); } });
  // Bình đã khóa vẫn muốn chạy về phía chuột: lùi lấy đà, lao tới, hết tầm xích thì bị giật lại. Chuột đứng yên 4 giây hoặc nằm trên ổ khóa thì thôi
  const nhaTo = root.closest('.water-home') || root; let chuot = null, lucChuot = 0, nhip = 0, lac = 0, dLac = 0;
  const reChuot = (e) => { if (e.pointerType === 'touch') return; chuot = [e.clientX, e.clientY]; lucChuot = performance.now(); if (khoa.dong() && !calm.matches) wake(); };
  const boChuot = () => { chuot = null; };
  nhaTo.addEventListener('pointermove', reChuot); nhaTo.addEventListener('pointerleave', boChuot);
  const giang = () => khoa.chac() && !hot && chuot && !calm.matches && performance.now() - lucChuot < 4000 && !khoa.nut.matches(':hover');
  const tayCam = (x, y, g, c) => { const a = g * Math.PI / 180, u = (205 / 300 - TIP[0]) * binh.offsetWidth * c, v = (78 / 330 - TIP[1]) * binh.offsetHeight * c; return [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)]; };
  const bien = initBien(btns);   // giọt lớn dần và đổi dáng khi được rót

  // đỉnh giọt, nơi xăng rơi vào
  const dinhGiot = (b) => { const o = b.querySelector('.orb'); return o.offsetTop + b.lech[1] + o.offsetHeight * (0.5 - DON_VI * banKinhNut(b, -Math.PI / 2) * b.co); };
  const doc = () => NGHIENG + (CHONG - NGHIENG) * Math.pow(1 - Math.max(0, Math.min(1, muc)), 1.15);   // đủ dốc để xăng còn lại luôn ngập miệng vòi
  const dich = () => {   // miệng vòi cần tới đâu
    const w = binh.offsetWidth, h = binh.offsetHeight;
    if (hot || roi < 0.3) {   // rời chuột 0,3 giây mới bay về, để lướt giữa các giọt không bị giật
      const o = btns[cur].querySelector('.orb'), hit = dinhGiot(btns[cur]);
      const x = o.offsetLeft + btns[cur].lech[0] + o.offsetWidth / 2, y = Math.min(o.offsetTop - 22, hit - 38), xa = Math.hypot(x - px.v, y - py.v);
      // bình chổng lên cao hơn mép trên hay lấn qua mép phải cửa sổ thì thu nhỏ vừa đủ để vẫn thấy cả bình
      const G = doc() * Math.PI / 180, S = Math.sin(G), C = Math.cos(G), r = root.getBoundingClientRect(), goc4 = [[155, 61], [282, 61], [282, 312], [96, 312]].map(([a, b]) => [(a / 300 - TIP[0]) * w, (b / 330 - TIP[1]) * h]);
      const cao = Math.max(...goc4.map(([a, b]) => -(a * S + b * C))), rong = Math.max(...goc4.map(([a, b]) => a * C - b * S));
      const c = Math.max(0.55, Math.min(1, (y + r.top - 4) / cao, (document.documentElement.clientWidth - r.left - x - 4) / rong));
      return { x, y, hit, c, g: doc() * Math.max(0, 1 - xa / 220) };   // gần tới nơi mới nghiêng bình
    }
    const a = root.getBoundingClientRect(), b = nha.getBoundingClientRect(), c = CAO_DAU / (h * 0.77);
    // thân bình (tâm ở 0,49 và 0,56 khung) nằm giữa chỗ đậu
    return { x: b.left - a.left + b.width / 2 - (0.49 - TIP[0]) * w * c, y: b.top - a.top + b.height / 2 + 10 - (0.56 - TIP[1]) * h * c, c, g: 0, hit: 0 };
  };
  const wake = () => { if (ngu && !tat) { ngu = false; last = performance.now(); raf = requestAnimationFrame(frame); } };
  const pick = (i) => { if (tat || khoa.dong()) return; if (i !== cur || !hot) wait = 0.1; cur = i; hot = true; wake(); if (calm.matches) frame(performance.now(), true); };
  const tha = () => { if (tat || !hot) return; hot = false; roi = 0; if (calm.matches) { roi = 9; frame(performance.now(), true); } };
  const bead = (i, x, y, sc, op) => { beads[i].style.transform = `translate(${x}px,${y}px) scale(${sc})`; beads[i].style.opacity = op; };
  const keo = (s, den, k, c, dt) => { s.d += ((den - s.v) * k - s.d * c) * dt; s.v += s.d * dt; };

  function frame(now, once) {
    const raw = (now - last) / 1000 || 0.016, dt = Math.min(0.033, raw); last = now;
    if (raw < 0.3 && !mayYeu()) { sum += raw; if (++cnt === 60) { if (sum / cnt > 0.03) batNhe(); sum = cnt = 0; } }
    if (!hot) roi += dt;
    chu.hien(hot || roi < 0.3);
    const w = binh.offsetWidth, h = binh.offsetHeight;
    if (w) {
      const g = dich();
      if (!dat || calm.matches) { dat = true; [[px, g.x], [py, g.y], [co, g.c], [goc, calm.matches && hot ? doc() : g.g], [song, 0]].forEach(([s, v]) => { s.v = v; s.d = 0; }); }
      else {
        const nghi = tayCam(g.x, g.y, 0, g.c), gg = giang(); let nga = 0;
        if (gg) {
          const a = root.getBoundingClientRect(), ax = khoa.neo[0] - khoa.tay[0] + nghi[0], ay = khoa.neo[1] - khoa.tay[1] + nghi[1], mx = chuot[0] - a.left - ax, my = chuot[1] - a.top - ay, m = Math.hypot(mx, my) || 1;
          nhip = (nhip + dt / 1.35) % 1; const xa = khoa.dai * (nhip < 0.32 ? 0.62 : 1.5) * Math.min(1, m / 60), run = nhip > 0.45 ? Math.sin(now * 0.055) * 1.6 : 0;   // đang ghì thì run lên
          g.x = ax + mx / m * xa - nghi[0] + g.x - my / m * run; g.y = ay + my / m * xa - nghi[1] + g.y + mx / m * run; nga = 13 * mx / m * (nhip < 0.32 ? 0.2 : 1) + run * 0.7;
          keo(px, g.x, 120, 13, dt); keo(py, g.y, 120, 13, dt);
          const h = tayCam(px.v, py.v, goc.v, co.v), hx = h[0] - ax, hy = h[1] - ay, d = Math.hypot(hx, hy);
          if (d > khoa.dai) {   // hết tầm xích
            const nx = hx / d, ny = hy / d, v = px.d * nx + py.d * ny; px.v -= nx * (d - khoa.dai); py.v -= ny * (d - khoa.dai);
            if (v > 0) { px.d -= 1.35 * v * nx; py.d -= 1.35 * v * ny; if (v > 90) { dLac += Math.min(260, v * 0.6) * (nx < 0 ? 1 : -1); goc.d -= Math.min(90, v * 0.2) * Math.sign(nx || 1); } }
          }
        } else { nhip = 0.3; keo(px, g.x, 62, 14.5, dt); keo(py, g.y, 62, 15.5, dt); }
        keo(co, g.c, 60, 15, dt); dLac += (-lac * 220 - dLac * 9) * dt; lac += dLac * dt; if (Math.abs(lac) + Math.abs(dLac) < 0.1) lac = dLac = 0;
        if (khoa.keo && !hot && (khoa.chac() || lac)) { const h = tayCam(px.v, py.v, goc.v, co.v), x = h[0] - nghi[0], y = h[1] - nghi[1]; khoa.keo(...(Math.hypot(x, y) < 0.5 ? [0, 0] : [x, y]), lac); }
        keo(goc, g.g + nga + Math.max(-14, Math.min(14, px.d * 0.012)), 80, 15, dt);
        keo(song, Math.max(-16, Math.min(16, -px.d * 0.016 - goc.d * 0.05)), 90, 5, dt);   // mặt xăng sóng sánh
      }
      binh.style.transform = `translate(${px.v - TIP[0] * w}px,${py.v - TIP[1] * h}px) rotate(${goc.v}deg) scale(${co.v})`;
      const dau = !hot && roi >= 0.3 && Math.abs(px.v - g.x) + Math.abs(py.v - g.y) < 6; dauRoi = dau;   // đã về chỗ đậu
      if (calm.matches) { giot = SO_BINH; muc = 1; }
      else if (dau || khoa.chac()) { muc = Math.min(1, muc + dt / 1.1); giot = Math.floor(muc * SO_BINH + 1e-6); }   // đầy dần trở lại
      else muc += (giot / SO_BINH - muc) * (1 - Math.exp(-6 * dt));
      const ng = song.v - goc.v;
      xang.setAttribute('transform', `rotate(${ng.toFixed(2)} 176 190) translate(0 ${mat(ng, muc).toFixed(2)})`);   // mặt xăng luôn nằm ngang

      if (calm.matches) { if (hot) { tint(0, btns[cur].dataset); bead(0, px.v, py.v + 6, 1, 1); bien.rot(btns[cur]); } else bead(0, 0, 0, 0, 0); }
      else {
        wait -= dt;
        const i = st.findIndex((s) => !s.on);
        if (hot && giot > 0 && wait <= 0 && i >= 0 && !st.some((s) => s.on && !s.fall) && Math.abs(g.x - px.v) < 8 && Math.abs(g.y - py.v) < 8 && goc.v < g.g * 0.82) {
          st[i] = { on: true, t: 0, fall: false, btn: cur }; giot--; tint(i, btns[cur].dataset); wait = btns[cur].no ? 1.6 : 0.65;   // to hết cỡ rồi thì nhỏ thưa hơn
        }
        st.forEach((s, k) => {
          if (!s.on) return;
          s.t += dt;
          if (!s.fall) {
            const q = Math.min(1, s.t / 0.32); s.x = px.v; s.y = py.v + 4 + 4 * q; bead(k, s.x, s.y, q, 1);
            if (q === 1 || !hot) { s.fall = true; s.v = 30; s.hit = dinhGiot(btns[s.btn]); }
          } else {
            s.v += 620 * dt; s.y += s.v * dt; bead(k, s.x, s.y, 1, 1);
            if (s.y >= s.hit - 8) { s.on = false; bead(k, s.x, s.y, 0, 0); splash(btns[s.btn]); bien.rot(btns[s.btn]); }
          }
        });
      }
      // về tới chỗ đậu và đứng yên thì dừng hẳn, không tốn máy
      if (!once && !hot && !giang() && !lac && roi > 0.6 && muc === 1 && !st.some((s) => s.on) && Math.abs(px.v - g.x) + Math.abs(py.v - g.y) < 0.4 && [px, py, goc, song].every((s) => Math.abs(s.d) < 0.6) && Math.abs(song.v) < 0.2) { ngu = true; return; }
    }
    if (!once && !calm.matches) raf = requestAnimationFrame(frame);
  }
  function tint(i, d) { const s = beads[i].style; s.setProperty('--a', d.a); s.setProperty('--b', d.b); s.setProperty('--c', d.c); }
  function splash(b) {
    if (b.querySelector('.orb').dataset.dang !== 'chung') b.querySelector('.orb').animate({ transform: ['scale(1)', 'scale(1.016,.982)', 'scale(.996,1.005)', 'scale(1)'] }, { duration: 420, easing: 'ease-out', composite: 'add' });
  }
  const lau = () => beads.forEach((b, i) => { st[i].on = false; bead(i, 0, 0, 0, 0); });
  // Giọt to lên thì bóng của nó tràn qua mép dưới. Vừa màn hình thì khóa cuộn, không vừa thì luôn có thanh cuộn,
  // để thanh cuộn không hiện rồi ẩn làm cả trang rung ngang.
  const nen = root.closest('.water-home') || document.documentElement, hangCuoi = btns.length ? btns[btns.length - 1].parentElement : root;
  const khoaCuon = () => { nen.style.overflow = 'hidden'; const day = nen === document.documentElement ? innerHeight : nen.getBoundingClientRect().top + nen.clientHeight; nen.style.overflow = hangCuoi.getBoundingClientRect().bottom + nen.scrollTop + 4 <= day ? 'hidden' : 'hidden scroll'; };
  const start = () => { cancelAnimationFrame(raf); ngu = false; dat = false; hot = false; roi = 9; giot = SO_BINH; muc = 1; lau(); chu.xoa(); last = performance.now(); frame(last, calm.matches); };
  const onSize = () => { if (tat) return; if (ngu) dat = false; bien.doiCo(); wake(); if (calm.matches) frame(performance.now(), true); };
  btns.forEach((b, i) => {
    b.addEventListener('pointerenter', () => pick(i)); b.addEventListener('pointerleave', tha);
    b.addEventListener('focus', () => { if (b.matches(':focus-visible')) pick(i); }); b.addEventListener('blur', tha);
  });
  calm.addEventListener('change', start); addEventListener('resize', khoaCuon); addEventListener('resize', onSize); khoaCuon();
  start();
  const doi = new ResizeObserver(onSize); doi.observe(root); doi.observe(root.parentElement);   // chữ hoặc số liệu tải xong làm bố cục xê dịch thì bình đậu lại cho đúng
  const dung = () => { tat = true; doi.disconnect(); cancelAnimationFrame(raf); bien.dung(); chu.dung(); khoa.dung(); nhaTo.removeEventListener('pointermove', reChuot); nhaTo.removeEventListener('pointerleave', boChuot); calm.removeEventListener('change', start); removeEventListener('resize', onSize); removeEventListener('resize', khoaCuon); nen.style.overflow = ''; };
  dung.lamLai = () => { start(); bien.lamLai(); };   // bình về chỗ đậu, mọi giọt nhỏ và tròn lại từ đầu
  return dung;
}
