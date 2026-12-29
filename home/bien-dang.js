// Giọt nước lớn dần: lúc đầu nhỏ và gần tròn, mỗi giọt xăng rơi vào thì lớn thêm và chảy dần sang dáng riêng.
// Đủ SO_GIOT giọt thì giữ hẳn dáng đó. Rời chuột giữa chừng thì giữ nguyên, rót tiếp thì lớn tiếp.
// Tưới thêm SO_TO giọt nữa thì to hết cỡ. Hai giọt cạnh nhau cùng to hết cỡ thì tự nhập vào nhau (nhap-giot.js), nhập được cả hai bên.
// Ngừng tưới thì giữ nguyên hiện trạng.
// Làm lại từ đầu khi trang chủ được dựng lại (initNozzle) hoặc khi gọi lamLai().
// Khi giọt ở dáng dở dang thì vẽ bằng canvas, còn lại dùng ảnh có sẵn. Nạp hinh.js, ve-giot.js và nhap-giot.js trước, voi.js gọi initBien.
const SO_GIOT = 6, CO_NHO = 0.7, SO_TO = 3, CO_TO = 1.3, KHE = 0.3, KHE_BEN = 0.17;   // số giọt để thành hình, cỡ lúc đầu, số giọt tưới thêm để to, cỡ to nhất so với cỡ đầy đủ, khe hở phải chừa giữa hai giọt to hết cỡ (phần bề ngang ô), khe hở quanh hai giọt ở hai bên
function initBien(nuts) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const NHANH = 2.6;   // độ nhanh khi chảy sang nấc tiếp theo, số nhỏ là chậm
  const giot = nuts.map((nut) => {
    const orb = nut.querySelector('.orb');
    const bo = ['tron', 'rieng'].map((l) => {
      const than = orb.querySelector(`img.${l}:not(.bong)`), huong = orb.querySelector(`.huong.${l}`), lop = new Image();
      lop.src = getComputedStyle(huong.firstElementChild).backgroundImage.slice(5, -2);
      return { than, lop, den: [...huong.children], bong: orb.querySelector(`.bong.${l}`), tam: null };
    });
    // màu bóng sát mép giọt, tối hơn màu chính
    const toi = [1, 3, 5].map((i) => { const v = parseInt(nut.dataset.a.slice(i, i + 2), 16) / 255; return Math.round(204 * (0.6256 * v ** 2.1 + 0.32 * v)); });
    // sàn bê tông sạch ngay dưới giọt nước trong, cắt theo dáng giọt: che bóng đổ và mạch ron thật
    let lot = orb.querySelector('.lot'); if (!lot) { lot = document.createElement('span'); lot.className = 'lot'; lot.append(document.createElement('i')); orb.querySelector('img:not(.bong)').before(lot); }
    const o = { lot, nut, orb, bo, toi, cv: null, phu: null, san: null, so: 0, v: 0, song: 9, chay: false, du: 0, no: 0, vn: 0, dy: 0, cao: 1, ha: 0, ngang: CO_TO, nen: 1 };
    orb.veLai = () => { if (o.hang && o.hang.trong(o)) o.hang.hen(); else if (!o.chay && orb.dataset.dang === 'dang-doi') veNghi(o); };   // đèn đổi hướng khi giọt đang dở dang
    return o;
  });
  giot.forEach((o) => {
    const ten = o.nut.dataset.hinh;
    o.coGoc = () => { const s = o.nen * (CO_NHO + (1 - CO_NHO) * o.nut.bien); return [s * (1 + (o.ngang - 1) * o.no), s * (1 + (o.cao - 1) * o.no)]; };   // cỡ ngang, cỡ dọc
    o.bk0 = (a) => banKinh(ten, a);
    o.bk = (a) => { const q = o.song, t = o.nut.bien, r = banKinh(ten, a), k = t < 1 ? banKinhTron(ten, a) * (1 - t) + r * t : r, bd = 0.034 * Math.min(1, q * 8) * Math.exp(-3.4 * q); return k * (1 + (bd > 0.0008 ? bd * Math.sin(Math.abs(Math.atan2(Math.sin(a + Math.PI / 2), Math.cos(a + Math.PI / 2))) * 3.2 - q * 12) : 0)); };
    o.datLai = () => dat(o, o.nut.bien, 'rieng'); o.veDau = () => {   // về đúng hình lúc chưa tưới
      o.so = o.du = o.no = o.vn = 0; o.nut.no = false; o.v = 0; o.song = 9; o.chay = false; o.san = null; dat(o, 0, 'tron');
      o.bo.forEach((b) => { b.bong.style.opacity = ''; }); if (o.orb.veDen) o.orb.veDen();
    };
    o.veRieng = () => dat(o, o.nut.bien, 'rieng');
    o.nut.nhom = () => (o.hang && o.hang.trong(o) ? [...o.hang.lop(), ...o.hang.ds.filter((q) => o.hang.trong(q)).map((q) => q.orb)] : [o.orb]);   // những gì tan ra cùng lúc khi bấm
  });
  // chia hàng theo bố cục hiện tại, và tính mỗi giọt được phép cao tới đâu để không đè lên tên và ô tìm kiếm
  // Cả trang là một vòng: giọt bên trái, hàng trên, giọt bên phải, hàng dưới. Màn hình hẹp thì chỉ nhập trong từng hàng.
  let hang = [];
  function xep() {
    let moi = []; giot.forEach((o) => { const c = moi.at(-1); if (c && c[0].nut.parentElement === o.nut.parentElement && Math.abs(c[0].nut.offsetTop - o.nut.offsetTop) < 4) c.push(o); else moi.push([o]); });
    const ben = moi.length === 3 && moi[1].length === 2 && moi[1][0].nut.closest('.ben') && moi[1][0].orb.offsetLeft + 10 < moi[0][0].orb.offsetLeft ? moi[1] : null, kieu = moi.map((c) => c.length).join() + !!ben;
    if (kieu !== hang.kieu) {
      const vong = ben ? [[ben[0]], moi[0], [ben[1]], [...moi[2]].reverse()] : moi, ds = vong.flat(), so = vong.flatMap((c, i) => c.map(() => i));
      hang.forEach((h) => h.dung()); ds.forEach((o) => { o.ben = !!ben && ben.includes(o); }); hang = [hangGiot(ds, so, so.map((v, i) => v === so[i + 1] || !!ben))]; hang.kieu = kieu; ds.forEach((o) => { o.hang = hang[0]; });
    }
    // cỡ to nhất của cả hàng: hai giọt cạnh nhau không được chạm hay đè lên nhau, để còn khe hở rồi mới hút nhau nhập lại
    const dang = (o) => { const W = o.orb.offsetWidth, u = DON_VI * W; return { x: o.orb.offsetLeft + W / 2, y: o.orb.offsetTop + W / 2, v: Array.from({ length: 60 }, (_, i) => { const a = i / 30 * Math.PI, k = u * banKinh(o.nut.dataset.hinh, a); return [Math.cos(a) * k, Math.sin(a) * k]; }) }; };
    const cachNhau = (a, c, b, d) => { let m = 1e9; for (const p of a.v) for (const q of b.v) m = Math.min(m, Math.hypot(b.x + q[0] * d - a.x - p[0] * c, b.y + q[1] * d - a.y - p[1] * c)); return m; };
    moi.forEach((ds) => {
      if (ds === ben) return; const W = ds[0].orb.offsetWidth, D = ds.map(dang); let co = CO_TO;
      const ho = (c) => { let m = 1e9; for (let i = 1; i < D.length; i++) m = Math.min(m, cachNhau(D[i - 1], c, D[i], c)); return m; };
      while (co > 0.92 && ho(co) < KHE * W) co -= 0.02;
      const nen = Math.min(1, co / 1.18); ds.forEach((o) => { o.nen = nen; o.ngang = co / nen; });   // ô chật thì cỡ đầu nhỏ lại, để vẫn thấy giọt to dần
    });
    if (ben) { let co = CO_TO; ben.forEach((o, i) => {   // giọt hai bên chừa khe với giọt trên và giọt dưới
      const W = o.orb.offsetWidth, L = dang(o), ke = [moi[0], moi[2]].map((h) => h[i ? h.length - 1 : 0]), K = ke.map(dang);
      while (co > 0.8 && K.some((k, e) => cachNhau(L, co, k, ke[e].ngang * ke[e].nen) < KHE_BEN * W)) co -= 0.02;
    }); ben.forEach((o) => { o.nen = Math.min(1, Math.max(0.9, co / 1.18)); o.ngang = co / o.nen; }); }   // hai bên to bằng nhau
    giot.forEach((o) => {
      const W = o.orb.offsetWidth, u = DON_VI * W, y = o.orb.offsetTop + W / 2, tim = o.nut.closest('.phong') && o.nut.closest('.stage').querySelector('.search'); let tr = 0, d = 0;
      for (let i = 0; i < 60; i++) { const a = i / 30 * Math.PI, v = banKinh(o.nut.dataset.hinh, a) * Math.sin(a); tr = Math.max(tr, -v); d = Math.max(d, v); }
      const D = o.nut.querySelector('strong').offsetTop - 8, tren = !o.ben && o.nut.closest('.ben') && o.nut.closest('.stage').querySelector('.phan-he'), T = tim ? tim.offsetTop + tim.offsetHeight + 10 : tren ? tren.offsetTop + tren.offsetHeight + 36 : -1e4;
      o.cao = o.ben ? o.ngang : Math.max(1, Math.min(CO_TO, o.ngang * 1.12, (D - T) / ((tr + d) * u * o.nen))); o.ha = Math.min(0, D - y - d * u * o.cao * o.nen);
    });
  }
  // đặt lớp sàn dưới giọt: cắt theo viền, và dời ảnh nền cho khớp với nền trang
  function veLot(o) {
    const W = o.orb.offsetWidth, i = o.lot.firstElementChild, n = nenSan(o.nut); if (!W || !n) return; if (o.hang && o.hang.trong(o)) return;
    const { r, mui } = vien(o, 120), u = DON_VI * W - 0.6, [sx, sy] = o.coGoc(), s = o.nut.closest('.stage').getBoundingClientRect(), x = s.left + o.orb.offsetLeft, y = s.top + o.orb.offsetTop + o.dy;
    o.lot.style.clipPath = `path("M${r.map((k, j) => { const a = j / mui * Math.PI * 2; return `${(W / 2 + Math.cos(a) * k * u).toFixed(1)} ${(W / 2 + Math.sin(a) * k * u).toFixed(1)}`; }).join('L')}Z")`;
    const nen = `${n.sang ? `linear-gradient(rgba(255,255,255,${n.sang}),rgba(255,255,255,${n.sang})),` : ''}url("${n.src}")`; if (o.nen0 !== nen) i.style.backgroundImage = o.nen0 = nen;
    const L = 0.35 * W; i.style.cssText += `;inset:${-L}px;transform:scale(${1 / sx},${1 / sy});background-size:${n.w}px ${n.h}px;background-position:${(n.x - x + L).toFixed(1)}px ${(n.y - y + L).toFixed(1)}px`;
  }
  const veRon = (o) => { veLot(o); veRonGiot(o); }, veRonGiot = (o) => { if (!(o.hang && o.hang.trong(o))) ronGiot(o, o.coGoc(), o.dy, vien(o, 96).r); };   // mạch cắt ron nằm dưới giọt (ron-nuoc.js)
  const dat = (o, t, dang) => {
    o.nut.bien = t; const [x, y] = o.coGoc(), chung = o.hang && o.hang.trong(o); o.dy = o.ha * o.no; o.nut.co = y;
    o.orb.style.scale = `${x.toFixed(4)} ${y.toFixed(4)}`; o.orb.querySelector('.icon').style.scale = o.no ? `1 ${(x / y).toFixed(4)}` : ''; o.orb.toggleAttribute('data-to', o.no > 0);
    if (chung) return; o.orb.dataset.dang = dang; o.nut.lech = [0, o.dy]; o.orb.style.translate = o.no ? `0 ${o.dy.toFixed(2)}px` : ''; veRon(o);
  };
  const lamLai = () => { hang.forEach((h) => h.xoa()); xep(); giot.forEach((o) => o.veDau()); };
  let raf = 0, last = 0;

  const tam = (n) => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
  // ghép thân giọt với 4 lớp sáng tối theo hướng đèn hiện tại
  const doMo = (b) => b.den.map((i) => +i.style.opacity || 0);
  const lopDen = (g, b, k, n) => { const h = b.lop.naturalWidth / 2; g.drawImage(b.lop, h * (k % 2), h * (k >> 1), h, h, 0, 0, n, n); };
  function ghep(b, n) {
    if (!b.tam || b.tam.width !== n) b.tam = tam(n);
    const g = b.tam.getContext('2d'); g.clearRect(0, 0, n, n); g.globalAlpha = 1; g.drawImage(b.than, 0, 0, n, n);
    doMo(b).forEach((o, k) => { if (o > 0.004) { g.globalAlpha = o; lopDen(g, b, k, n); } });
    return b.tam;
  }
  // bẻ ảnh: mỗi múi tam giác từ tâm ra viền là một phép biến đổi thẳng
  function be(g, anh, n, tu, den, mui, trong) {   // trong: lớp trong suốt, xóa chỗ chồng nhau trước khi vẽ để không lộ vệt tia
    const c = n / 2, u = 0.74 * c, b = Math.PI * 2 / mui;
    for (let i = 0; i < mui; i++) {
      const a0 = i * b, a1 = a0 + b, k0 = u * tu[i], k1 = u * tu[(i + 1) % mui], d0 = u * den[i], d1 = u * den[(i + 1) % mui];
      const sx0 = Math.cos(a0) * k0, sy0 = Math.sin(a0) * k0, sx1 = Math.cos(a1) * k1, sy1 = Math.sin(a1) * k1;
      const dx0 = Math.cos(a0) * d0, dy0 = Math.sin(a0) * d0, dx1 = Math.cos(a1) * d1, dy1 = Math.sin(a1) * d1, D = sx0 * sy1 - sx1 * sy0;
      g.save(); g.beginPath();   // múi vẽ rộng hơn một chút để không hở đường ghép
      g.moveTo(c - (dx0 + dx1) * 0.006, c - (dy0 + dy1) * 0.006); g.lineTo(c + dx0 + (dx0 - dx1) * 0.05, c + dy0 + (dy0 - dy1) * 0.05); g.lineTo(c + dx1 + (dx1 - dx0) * 0.05, c + dy1 + (dy1 - dy0) * 0.05);
      g.clip(); if (trong) g.clearRect(0, 0, n, n);
      g.transform((dx0 * sy1 - dx1 * sy0) / D, (dy0 * sy1 - dy1 * sy0) / D, (dx1 * sx0 - dx0 * sx1) / D, (dy1 * sx0 - dy0 * sx1) / D, c, c);
      g.drawImage(anh, -c, -c); g.restore();
    }
  }
  // đường viền hiện tại, kèm sóng chạy từ đỉnh giọt (nơi nước rót vào) xuống hai bên rồi tắt
  function vien(o, mui = 72) {
    const ten = o.nut.dataset.hinh, t = o.nut.bien, q = o.song, bd = 0.034 * Math.min(1, q * 8) * Math.exp(-3.4 * q), v = { mui, r0: [], r1: [], r: [] };
    for (let i = 0; i < mui; i++) {
      const a = i / mui * Math.PI * 2, xa = Math.abs(Math.atan2(Math.sin(a + Math.PI / 2), Math.cos(a + Math.PI / 2)));
      const p = banKinhTron(ten, a), k = banKinh(ten, a); v.r0.push(p); v.r1.push(k);
      v.r.push((p + (k - p) * t) * (1 + (bd > 0.0008 ? bd * Math.sin(xa * 3.2 - q * 12) : 0)));
    }
    return v;
  }
  function san(o, n) {   // canvas trong giọt
    if (!o.cv) { o.cv = tam(n); o.cv.setAttribute('aria-hidden', 'true'); o.orb.insertBefore(o.cv, o.orb.querySelector('.vet')); }
    if (o.cv.width !== n) o.cv.width = o.cv.height = n;
    return o.cv.getContext('2d');
  }
  // vẽ bằng ve-giot.js, mép mịn. Lớn hơn cỡ hiện trên màn hình một chút để khi thu nhỏ vẫn mịn
  function veMin(o) {
    const n = Math.round(Math.min(640, o.orb.offsetWidth * 1.16 * Math.min(2, 1.35 * (devicePixelRatio || 1)))) || 200, v = vien(o, VG_GOC), so = (i) => parseInt(o.nut.dataset.a.slice(i, i + 2), 16) / 255;
    const anh = veGiot(o.nut.dataset.hinh, n, { r0: v.r0, r1: v.r1, r: v.r, t: Math.min(1, Math.max(0, o.nut.bien)), den: o.bo.map(doMo), mau: [so(1), so(3), so(5)], toi: o.toi.map((x) => x / 255) });
    if (!anh) return false;
    const g = san(o, n); g.clearRect(0, 0, n, n); g.drawImage(anh, 0, 0); return true;
  }
  // từ đây tới hết veNghi là cách vẽ dự phòng cho máy không có WebGL: ghép giọt từ các múi
  function khung(o, v) {   // chuẩn bị canvas, vẽ nền và bóng sát mép
    const n = Math.round(Math.min(mayYeu() ? 220 : 420, o.orb.offsetWidth * 1.16 * Math.min(2, devicePixelRatio || 1))) || 200; san(o, n);
    if (!o.phu || o.phu.width !== n) o.phu = tam(n);
    const g = o.cv.getContext('2d'), c = n / 2, u = 0.74 * c; g.clearRect(0, 0, n, n);
    g.save(); g.beginPath(); v.r.forEach((k, i) => { const a = i / v.mui * Math.PI * 2; g.lineTo(c + Math.cos(a) * k * u, c + Math.sin(a) * k * u); }); g.closePath();
    g.shadowColor = `rgba(${o.toi},.34)`; g.shadowBlur = 0.11 * u; g.fillStyle = o.nut.dataset.a; g.fill(); g.shadowColor = 'transparent'; g.globalCompositeOperation = 'destination-out'; g.fill(); g.restore();
    return { g, n };
  }
  const hoa = (o, g, n, ve2) => {   // dáng riêng vẽ ra tấm phụ rồi mới hòa vào, để không lộ đường ghép
    const h = o.phu.getContext('2d'); h.globalAlpha = 1; h.clearRect(0, 0, n, n); ve2(h); g.globalAlpha = Math.min(1, Math.max(0, o.nut.bien)); g.drawImage(o.phu, 0, 0); g.globalAlpha = 1;
  };
  function ve(o) {
    const m = Math.min(1, o.nut.bien); o.san = null; veLot(o);
    if (!veMin(o)) { const v = vien(o), { g, n } = khung(o, v); be(g, ghep(o.bo[0], n), n, v.r0, v.r, v.mui, true); hoa(o, g, n, (h) => be(h, ghep(o.bo[1], n), n, v.r1, v.r, v.mui, true)); }
    o.bo[0].bong.style.opacity = 1 - m; o.bo[1].bong.style.opacity = m;
    if (o.orb.veDen) o.orb.veDen();
  }
  // giọt dở dang đứng yên: bẻ sẵn từng lớp một lần, đèn đổi hướng thì chỉ chồng lại
  function veNghi(o) {
    if (veMin(o)) return;
    const v = vien(o), { g, n } = khung(o, v);
    if (!o.san || o.san.n !== n) {
      const t = tam(n), h = t.getContext('2d');
      const nang = (b, r, veLop) => { h.clearRect(0, 0, n, n); veLop(); const c = tam(n); be(c.getContext('2d'), t, n, r, v.r, v.mui, true); return c; };
      o.san = { n, bo: o.bo.map((b, i) => { const r = i ? v.r1 : v.r0; return { than: nang(b, r, () => h.drawImage(b.than, 0, 0, n, n)), den: [0, 1, 2, 3].map((k) => nang(b, r, () => lopDen(h, b, k, n))) }; }) };
    }
    const chong = (x, i) => { const s = o.san.bo[i]; x.globalAlpha = 1; x.drawImage(s.than, 0, 0); doMo(o.bo[i]).forEach((a, k) => { if (a > 0.004) { x.globalAlpha = a; x.drawImage(s.den[k], 0, 0); } }); x.globalAlpha = 1; };
    chong(g, 0); hoa(o, g, n, (h) => chong(h, 1));
  }
  function xong(o) {
    o.chay = false; o.v = 0; o.song = 9; dat(o, o.so / SO_GIOT, o.so >= SO_GIOT ? 'rieng' : 'dang-doi');
    if (o.so >= SO_GIOT) { o.no = o.du / SO_TO; o.vn = 0; o.nut.no = o.du >= SO_TO; dat(o, 1, 'rieng'); }
    if (o.so >= SO_GIOT) o.bo.forEach((b) => { b.bong.style.opacity = ''; }); else veNghi(o);
    if (o.orb.veDen) o.orb.veDen();
  }
  function frame(now) {
    const dt = Math.min(0.04, (now - last) / 1000); last = now; let chay = false; const vh = new Set();
    giot.forEach((o) => {
      if (!o.chay) return; if (o.hang.dangRut()) { o.chay = false; o.v = o.vn = 0; o.song = 9; return; }   // nước đang chảy vào ô hỏi thì giọt không lớn thêm
      const dich = o.so / SO_GIOT, t = o.nut.bien; o.song += dt;
      o.v += ((dich - t) * NHANH * NHANH - 2 * NHANH * o.v) * dt;   // chảy êm tới nấc mới, không giật, không quá đà
      const to = o.du / SO_TO; o.vn += ((to - o.no) * NHANH * NHANH * 1.5 - 2.45 * NHANH * o.vn) * dt; o.no = Math.min(to, o.no + o.vn * dt); if (to - o.no < 0.004) o.no = to;
      const chung = o.hang.trong(o); if (chung) vh.add(o.hang);
      if (dich - t < 0.004 && to === o.no && (o.song > 1.7 || (t >= 1 && !chung))) { xong(o); return; }
      const moi = Math.min(dich, t + o.v * dt);
      if (t >= 1 || (dich >= 1 && dich - moi < 0.004 && o.song > 1.7)) dat(o, 1, 'rieng'); else { dat(o, moi, 'dang-doi'); ve(o); }
      chay = true;
    });
    hang.forEach((h) => { if (h.buoc(dt)) { vh.add(h); chay = true; } else if (h.noi.some((n) => n.to && !n.xong)) vh.add(h); h.noi.forEach((n) => { n.xong = n.v >= 1; }); });
    vh.forEach((h) => h.ve());
    raf = chay ? requestAnimationFrame(frame) : 0;
  }
  const nha = nuts[0].closest('.water-home'), ronMoi = () => { giot.forEach(veRon); hang.forEach((h) => h.hen()); }, doiNen = new MutationObserver(() => ronDoi(nha));
  nha.addEventListener('ron', ronMoi); nha.addEventListener('scroll', ronMoi, { passive: true }); doiNen.observe(document.documentElement, { attributeFilter: ['data-theme'] });
  lamLai();
  return {
    lamLai,
    rot(nut) {   // một giọt xăng vừa rơi vào
      const o = giot[nuts.indexOf(nut)]; if (o.hang.dangRut()) return; const day = o.so >= SO_GIOT, chung = o.hang.trong(o);
      if (day && (calm.matches || (o.du >= SO_TO && !chung))) return;
      if (day) { if (!o.du) o.vn = o.v; o.du = Math.min(SO_TO, o.du + 1); }   // nối tiếp đà đang lớn, không dừng rồi mới lớn
      else o.so = calm.matches ? SO_GIOT : o.so + 1;
      if (calm.matches || !o.bo.every((b) => b.than.naturalWidth && b.lop.naturalWidth)) { if (calm.matches) xong(o); return; }
      o.song = 0; o.chay = true;
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    },
    doiCo() { xep(); giot.forEach((o) => { if (o.no || (o.so >= SO_GIOT && !o.chay)) dat(o, 1, 'rieng'); else { dat(o, o.nut.bien, o.so ? 'dang-doi' : 'tron'); if (o.so && !o.chay) veNghi(o); } }); if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } hang.forEach((h) => h.hen()); },   // cửa sổ đổi cỡ
    dung() { nha.removeEventListener('ron', ronMoi); nha.removeEventListener('scroll', ronMoi); doiNen.disconnect(); hang.forEach((h) => h.dung()); cancelAnimationFrame(raf); raf = 0; giot.forEach((o) => { if (o.cv) o.cv.remove(); if (o.ron) o.ron.remove(); o.cv = o.ron = null; delete o.orb.veLai; }); },
  };
}
