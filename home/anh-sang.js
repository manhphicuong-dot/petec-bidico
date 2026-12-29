// Con chuột là ngọn đèn: vệt sáng chạy theo mép giọt về phía chuột, mảng tối sáng và bóng đổ ngược lại.
// Hình dạng giọt nước đứng yên. root: phần tử .stage. Nạp hinh.js trước.
function initLight(root) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const HOME = -126 * Math.PI / 180, FAR = 9;   // hướng đèn ban đầu (trên, trái) và độ dài bóng (% cỡ giọt)
  const turn = (d) => Math.atan2(Math.sin(d), Math.cos(d));   // đường quay ngắn nhất
  const drops = [...root.querySelectorAll('.orb')].map((el) => {
    const nut = el.closest('.drop'), ten = nut.dataset.hinh, em = [];
    // đường mép đã làm êm, để vệt sáng không gãy ở chóp giọt
    for (let i = 0; i < 120; i++) {
      let s = 0, w = 0;
      for (let j = -9; j <= 9; j++) { const q = Math.exp(-j * j / 32); s += q * banKinh(ten, (i + j) * Math.PI / 60); w += q; }
      em.push(s / w);
    }
    const o = { el, nut, em, side: [...el.querySelectorAll('.huong i')], vet: [...el.querySelectorAll('.vet path')], shade: [...el.querySelectorAll('.bong')], a: HOME, to: HOME, len: FAR, lenTo: FAR };
    el.veDen = () => ve(o);   // bien-dang.js gọi khi giọt đang đổi dáng
    return o;
  });
  let raf = 0, last = 0, mx = 0, my = 0, aim = false;

  const mep = (o, g) => { const v = ((g / Math.PI * 60) % 120 + 120) % 120, i = Math.floor(v) % 120; const r = banKinhTron(o.nut.dataset.hinh, g); return r + (o.em[i] + (o.em[(i + 1) % 120] - o.em[i]) * (v - Math.floor(v)) - r) * (o.nut.bien || 0); };
  // vệt cong ôm theo mép giọt, thon hai đầu
  const cong = (o, day) => {
    const ra = [], vao = [];
    for (let i = 0; i <= 24; i++) {
      const s = i / 12 - 1, g = o.a - 0.07 + s * 0.66, r = mep(o, g), h = day * Math.pow(1 - Math.pow(Math.abs(s), 2.4), 0.75);
      const p = (k) => (r * k * Math.cos(g)).toFixed(3) + ' ' + (r * k * Math.sin(g)).toFixed(3);
      ra.push(p(0.79 + h)); vao.unshift(p(0.79 - h));
    }
    return 'M' + ra.concat(vao).join('L') + 'Z';
  };
  function ve(o) {
    const c = Math.cos(o.a), s = Math.sin(o.a);
    o.side.forEach((i, k) => { i.style.opacity = Math.max(0, [c, s, -c, -s][k % 4]).toFixed(3); });   // 4 lớp của dáng tròn, 4 lớp của dáng riêng
    const g = o.a + 0.86, r = mep(o, g) * 0.79, x = r * Math.cos(g), y = r * Math.sin(g);   // chấm sáng nhỏ cuối vệt
    o.vet[0].setAttribute('d', cong(o, 0.092)); o.vet[1].setAttribute('d', cong(o, 0.074));
    o.vet[2].setAttribute('d', cong(o, 0.056) + `M${(x - 0.032).toFixed(3)} ${y.toFixed(3)}a.032 .032 0 1 0 .064 0a.032 .032 0 1 0-.064 0Z`);
    o.shade.forEach((b) => { b.style.translate = `${(-c * o.len).toFixed(2)}% ${(-s * o.len).toFixed(2)}%`; });
    o.el.dataset.den = o.a.toFixed(3);
    if (o.el.veLai) o.el.veLai();
  }
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000), k = 1 - Math.exp(-7 * dt); last = now;
    if (aim) {
      aim = false;
      drops.map((o) => o.el.getBoundingClientRect()).forEach((r, i) => {
        const dx = mx - r.left - r.width / 2, dy = my - r.top - r.height / 2, far = Math.hypot(dx, dy) / r.width;
        // chuột ở sát tâm giọt thì giữ hướng cũ để ánh sáng không xoay loạn
        if (far > 0.16) drops[i].to = Math.atan2(dy, dx);
        drops[i].lenTo = 3.5 + 9 * Math.min(1, far / 1.6);   // đèn càng xa, bóng càng dài
      });
    }
    let run = false;
    drops.forEach((o) => {
      const d = turn(o.to - o.a), e = o.lenTo - o.len;
      if (Math.abs(d) < 0.004 && Math.abs(e) < 0.03) return;
      o.a += d * k; o.len += e * k; run = true; ve(o);
    });
    raf = run ? requestAnimationFrame(frame) : 0;   // sáng đứng yên thì dừng hẳn
  }
  const go = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  const move = (e) => { if (calm.matches) return; mx = e.clientX; my = e.clientY; aim = true; root.chuot = [mx, my]; go(); };
  const rest = () => { drops.forEach((o) => { o.to = HOME; o.lenTo = FAR; }); aim = false; root.chuot = null; go(); };
  drops.forEach(ve);
  addEventListener('pointermove', move, { passive: true });
  document.documentElement.addEventListener('pointerleave', rest);
  return () => { cancelAnimationFrame(raf); removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', rest); };
}
