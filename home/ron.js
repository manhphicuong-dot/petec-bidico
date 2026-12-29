// Mạch cắt ron của sàn bê tông. Vẽ bằng lớp riêng (không nằm trong ảnh nền) để luôn chạy vào khoảng trống:
// hai mạch dọc giữa cột 1-2 và cột 3-4, mạch ngang dưới ô tìm kiếm, giữa chữ dưới bình xăng và hàng giọt đầu và dưới hàng chữ cuối.
// Ô tìm kiếm lấy bề rộng theo hai mạch dọc (--o-ron) nên luôn nằm gọn trong một ô.
function initRon(home) {
  const lop = document.createElement('div'); lop.className = 'ron'; lop.setAttribute('aria-hidden', 'true'); home.prepend(lop);
  const q = (s) => home.querySelector(s), tim = q('.search'), tren = [...home.querySelectorAll('.phan-he .drop')], duoi = [...home.querySelectorAll('.phong .drop')];
  let cu = '';
  function dat() {
    const g = home.getBoundingClientRect(); if (!g.width) return;            // trang chủ đang ẩn
    const o = (e) => { const r = e.getBoundingClientRect(); return { x: (r.left + r.right) / 2 - g.left, t: r.top - g.top, b: r.bottom - g.top }; };
    const T = tren.map(o), D = duoi.map(o), mot = Math.abs(T[0].t - T[3].t) < 2;   // bốn giọt cùng một hàng
    const X = mot ? [(T[0].x + T[1].x) / 2, (T[2].x + T[3].x) / 2] : [];
    if (mot) home.style.setProperty('--o-ron', X[1] - X[0] + 'px'); else home.style.removeProperty('--o-ron');
    const s = o(tim), ben = [...home.querySelectorAll('.ben strong')].map((e) => o(e).t).filter((t) => t > s.b);
    const chu = q('.chu-nuoc'), c = chu && o(chu), duoiChu = c && c.b > c.t ? Math.min(c.t + 171, o(tren[0].querySelector('.orb')).t - 4) : 0;   // chữ PETEC BIDICO nằm trọn trong ô có bình xăng
    const Y = [Math.max((o(q('header')).b + T[0].t) / 2, duoiChu), (s.b + Math.min(D[0].t, ...ben)) / 2, Math.max(...D.map((d) => d.b)) + 22].filter((y) => y < g.height - 6);
    const moi = X.map((x) => `<i class="doc" style="left:${Math.round(x)}px"></i>`).join('') + Y.map((y) => `<i class="ngang" style="top:${Math.round(y)}px"></i>`).join('');
    if (moi !== cu) lop.innerHTML = cu = moi;
    ronDoi(home);   // mạch nhìn qua nước vẽ lại theo (ron-nuoc.js)
  }
  new ResizeObserver(dat).observe(home); new ResizeObserver(dat).observe(q('.stage'));
  if (document.fonts) document.fonts.ready.then(dat);
  dat();
}
