// Giọt nước loang ra khi bấm. btn: thẻ .drop; open: hàm mở phân hệ (có thể trả về Promise).
// open được gọi đúng một lần, lúc màu nước đã phủ kín cửa sổ, nên không thấy cảnh chuyển trang giật.
let dangLan = false;
function lanGiot(btn, open, host = document.body) {
  if (dangLan) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { open(); return; }
  dangLan = true;
  const MELT = 0.12, COVER = 0.68, FADE = 0.34, MAX_WAIT = 1.5;   // giây
  const orb = btn.querySelector('.orb'), full = host === document.body;
  const { a, b, c } = btn.dataset;
  const cv = document.createElement('canvas');
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = `position:${full ? 'fixed' : 'absolute'};left:0;top:0;width:100%;height:100%;z-index:9999`;
  host.appendChild(cv);
  const W = cv.offsetWidth, H = cv.offsetHeight, box = cv.getBoundingClientRect(), k = W / box.width || 1;
  const g = cv.getContext('2d');
  const size = (d) => { cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); };
  let nhe = mayYeu(); size(nhe ? 0.6 : Math.min(1.5, devicePixelRatio || 1));
  const r = orb.getBoundingClientRect(), R = r.width * k * DON_VI;
  const X = (r.left + r.width / 2 - box.left) * k, Y = (r.top + r.height / 2 - box.top) * k;
  const far = Math.hypot(Math.max(X, W - X), Math.max(Y, H - Y)) * 1.12;

  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const base = getComputedStyle(btn).getPropertyValue('--base').trim();
  const p = rgb(/^#[0-9a-f]{6}$/i.test(base) ? base : '#e6f2fb'), q = rgb(b);
  const sheet = p.map((v, i) => v * 0.68 + q[i] * 0.32);
  const mix = (h, e) => `rgb(${rgb(h).map((v, i) => Math.round(v + (sheet[i] - v) * e))})`;

  const blob = (rad, amp, t) => {
    g.beginPath();
    for (let i = 0; i <= 96; i++) {
      const w = i / 96 * Math.PI * 2;
      const g0 = banKinhNut(btn, w), m = rad * (g0 + (1 - g0) * tron) * (1 + amp * (0.6 * Math.sin(w * 3 + t * 4) + 0.4 * Math.sin(w * 5 - t * 5 + 1)));
      g.lineTo(X + Math.cos(w) * m, Y + Math.sin(w) * m);
    }
    g.closePath();
  };

  orb.getAnimations().forEach((n) => { if (!(n instanceof CSSTransition)) n.cancel(); });
  const mo = btn.nhom ? btn.nhom() : [orb];   // các giọt đã nhập với nhau thì cùng tan ra
  const goc = +orb.dataset.den || -2.2;   // hướng vệt sáng hiện tại
  let tron = 0;   // 0: đúng dáng giọt nước, 1: đã tròn
  let last = 0, slow = 0, t0 = 0, called = false, ready = false, fadeAt = 0;
  const end = () => { cv.remove(); mo.forEach((q) => { q.style.opacity = ''; }); dangLan = false; };
  function step(now) {
    if (!t0) t0 = now;
    if (last && now - last > 30 && ++slow === 4 && !nhe) { nhe = true; batNhe(); size(0.6); }   // máy chậm: vẽ nhẹ ngay
    last = now;
    const t = (now - t0) / 1000, u = Math.min(1, t / COVER);
    const e = u * u * (3 - 2 * u) * (0.35 + 0.65 * u), rad = R + (far - R) * e;
    tron = Math.min(1, u * 1.6); tron = tron * tron * (3 - 2 * tron);
    g.clearRect(0, 0, W, H);
    if (u < 1) {
      for (let i = 1; i <= (nhe ? 1 : 3); i++) {                    // gợn sóng chạy trước mép nước
        const f = Math.min(1, Math.max(0, (t - 0.05 * i) / 0.5));
        if (f <= 0 || f >= 1) continue;
        const v = Math.sin(Math.PI * f) / Math.sqrt(i);
        blob(rad + R * 0.62 * i * f, 0.02, t);
        g.lineWidth = 9; g.strokeStyle = b; g.globalAlpha = 0.4 * v; g.stroke();
        g.lineWidth = 2; g.strokeStyle = '#fff'; g.globalAlpha = 0.8 * v; g.stroke();
      }
      // giọt nước loang ra, màu nhạt dần thành màu nền
      const m = Math.min(1, t / MELT), k2 = Math.min(1, u * 1.35), lg = g.createLinearGradient(X - rad * 0.5, Y - rad * 0.9, X + rad * 0.5, Y + rad * 0.9);
      lg.addColorStop(0, mix(a, k2)); lg.addColorStop(0.55, mix(b, k2)); lg.addColorStop(1, mix(c, k2));
      mo.forEach((q) => { q.style.opacity = 1 - m; });
      blob(rad, 0.05 * Math.sin(Math.PI * u), t);
      g.globalAlpha = m * Math.min(1, 0.7 + 0.36 * u); g.fillStyle = lg; g.fill();
      g.lineWidth = 10; g.strokeStyle = b; g.globalAlpha = 0.35 * m; g.stroke();
      g.lineWidth = 2.5; g.strokeStyle = '#fff'; g.globalAlpha = 0.8 * m; g.stroke();
      const n = nhe ? 0 : m * Math.max(0, 1 - u * 1.25);          // vệt sáng và mép kính bên trong
      if (n > 0) {
        g.save(); blob(rad, 0.05 * Math.sin(Math.PI * u), t); g.clip();
        const rg = g.createRadialGradient(X, Y, rad * 0.72, X, Y, rad * 1.04);
        rg.addColorStop(0, 'rgba(255,255,255,0)'); rg.addColorStop(1, 'rgba(255,255,255,.55)');
        g.globalAlpha = n; g.fillStyle = rg; g.fillRect(X - rad * 1.2, Y - rad * 1.2, rad * 2.4, rad * 2.4);
        g.translate(X, Y); g.rotate(goc); g.lineCap = 'round'; g.strokeStyle = '#fff';
        for (const [w, o] of [[0.17, 0.16], [0.12, 0.22], [0.07, 0.4]]) {      // vệt sáng cong, giống trên giọt nước
          g.globalAlpha = n * o; g.lineWidth = rad * w; g.beginPath(); g.arc(0, 0, rad * 0.77, -0.5, 0.5); g.stroke();
        }
        g.restore();
      }
      g.globalAlpha = 1;
    } else {
      g.fillStyle = mix(b, 1); g.fillRect(0, 0, W, H);
      if (!called) {
        called = true;
        Promise.resolve().then(open).catch((err) => console.error(err)).finally(() => { ready = true; });
      }
    }
    if (called && !fadeAt && (ready || t > COVER + MAX_WAIT)) { fadeAt = t; cv.style.pointerEvents = 'none'; }
    if (fadeAt) { const o = (t - fadeAt) / FADE; if (o >= 1) { end(); return; } cv.style.opacity = 1 - o; }
    requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}
// Giọt nước tụ lại khi quay về trang chủ.
function tuGiot(btn) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  btn.querySelector('.orb').animate({ transform: ['scale(.2)', 'scale(1.1,1.04)', 'scale(.97,1.01)', 'scale(1)'], opacity: [0, 1, 1, 1] }, { duration: 520, easing: 'ease-out' });
}
