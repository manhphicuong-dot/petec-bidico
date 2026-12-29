// Ổ khóa có dây xích cạnh chỗ đậu của bình xăng. Bấm vào thì xích luồn qua tay cầm, khóa sập lại và bình đứng yên;
// bấm lần nữa thì tháo xích ra, bình lại rót như thường. Trạng thái được nhớ cả khi tắt app mở lại, chỉ bấm vào ổ khóa mới mở.
// Đang khóa mà chuột di chuyển thì voi.js cho bình giằng về phía chuột, keo() vẽ dây xích bị kéo căng theo tay cầm của bình.
// khung: phần tử .brand (chứa .logo). dau(): bình đã về chỗ đậu chưa. doi(khoa): báo cho voi.js.
// Nạp trước voi.js, voi.js gọi initKhoa. Mọi tọa độ tính bằng px so với góc trên trái của .logo.
function initKhoa(khung, dau, doi) {
  const TEN = 'khoa-binh-xang', SO = 15, LAU = 0.6, X0 = 40, Y0 = 28;   // số mắt xích, thời gian luồn xích, lề của khung vẽ
  const NEO = [101, 37], TAY = [62, 8], DAI = 62;   // chỗ xích mắc vào ổ khóa, tay cầm lúc bình đậu, tầm với của xích
  if (!khung) return { dong: () => false, chac: () => false, dung() {} };
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), nho = () => { try { return localStorage.getItem(TEN) === '1'; } catch { return false; } };
  let khoa = nho(), t = khoa ? 1 : 0, raf = 0, last = 0, kx = 0, ky = 0, lac = 0;   // kx, ky: tay cầm bình đang rời chỗ đậu bao xa; lac: góc lắc của ổ khóa
  const svg = (lop, trong) => `<svg class="${lop}" viewBox="${-X0} ${-Y0} 200 120" aria-hidden="true">${trong}</svg>`;
  const mat = (i) => i % 2
    ? '<g><path d="M-4.300 0H4.300" stroke="#3c4249" stroke-width="3.800"/><path d="M-4.100-.2H4.100" stroke="#a9b1b9" stroke-width="2.300"/><path d="M-3.600-.7H3.400" stroke="#fff" stroke-width=".8"/></g>'
    : '<g><rect x="-5" y="-3.100" width="10" height="6.200" rx="3.100" stroke="#3c4249" stroke-width="2.900"/><rect x="-5" y="-3.100" width="10" height="6.200" rx="3.100" stroke="#b9c1c8" stroke-width="1.700"/><path d="M-2.200-3.400H2.400M-1.500 2.800H2" stroke="#fff" stroke-width=".8"/></g>';
  const mats = (a, b) => { let s = ''; for (let i = a; i < b; i += 2) s += mat(i); for (let i = a + 1; i < b; i += 2) s += mat(i); return `<g fill="none" stroke-linecap="round">${s}</g>`; };
  const NUA = 8;   // các mắt đầu chạy phía trước bình, các mắt sau luồn phía sau tay cầm
  const hop = document.createElement('div'); hop.className = 'khoa-binh';
  hop.innerHTML = svg('sau', mats(NUA, SO)) + svg('truoc', `<defs><linearGradient id="kb-than" x1="0" x2="1"><stop offset="0" stop-color="#7d858d"/><stop offset=".16" stop-color="#f4f6f8"/><stop offset=".45" stop-color="#c3cad0"/><stop offset=".8" stop-color="#8e969e"/><stop offset="1" stop-color="#5d656d"/></linearGradient></defs>
    <g class="o-khoa"><g class="cang" fill="none"><path d="M93 50V41a8 8 0 0 1 16 0V50" stroke="#3c4249" stroke-width="5"/><path d="M93 50V41a8 8 0 0 1 16 0V50" stroke="#b4bcc4" stroke-width="3.400"/><path d="M92.300 48V41a8.700 8.700 0 0 1 6-8.200" stroke="#fff" stroke-width="1"/></g>
    <rect x="86" y="47" width="30" height="24" rx="4" fill="url(#kb-than)" stroke="#3c4249" stroke-width=".9"/><path d="M89 48.300H113" stroke="#fff" stroke-opacity=".9" stroke-width="1" stroke-linecap="round"/><path d="M87 66.500H115" stroke="#3c4249" stroke-opacity=".35" stroke-width=".8"/>
    <circle cx="101" cy="56.500" r="2.700" fill="#23272b"/><path d="M101 57V63" stroke="#23272b" stroke-width="2.200" stroke-linecap="round"/></g>${mats(0, NUA)}`)
    + '<button type="button"></button>';
  khung.append(hop);
  const nut = hop.querySelector('button'), cang = hop.querySelector('.cang'), oKhoa = hop.querySelector('.o-khoa');
  // trả các mắt xích về đúng thứ tự 0..SO-1 (lúc vẽ thì mắt nằm và mắt đứng xếp thành hai lượt để đan vào nhau)
  const xep = (o, a, b) => { const g = [...o.querySelectorAll('g[fill=none][stroke-linecap] > g')], ra = []; let k = 0; for (let i = a; i < b; i += 2) ra[i - a] = g[k++]; for (let i = a + 1; i < b; i += 2) ra[i - a] = g[k++]; return ra; };
  const ds = [...xep(hop.querySelector('.truoc'), 0, NUA), ...xep(hop.querySelector('.sau'), NUA, SO)];
  const rai = (d) => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); const L = p.getTotalLength(); return ds.map((_, i) => { const s = L * i / (SO - 1), a = p.getPointAtLength(Math.max(0, s - 2)), b = p.getPointAtLength(Math.min(L, s + 2)), c = p.getPointAtLength(s); return [c.x, c.y, Math.atan2(b.y - a.y, b.x - a.x)]; }); };
  const MO = rai('M101 36C99 20 130 20 131 4C132-13 105-17 95-4'), DONG = rai('M100 36C92 32 84 22 77 14C70 6 61 3 60 7C60 11 74 3 86 0C104-3 110 14 102 35');
  const em = (x) => x * x * (3 - 2 * x);
  // Dây xích lúc bình rời chỗ đậu: hai nhánh từ càng khóa tới tay cầm, còn chùng thì phình ra, căng thì thẳng
  function cang2(i) {
    const hx = TAY[0] + kx - NEO[0], hy = TAY[1] + ky - NEO[1], d = Math.hypot(hx, hy) || 1, x = hx / d, y = hy / d, u = i / (SO - 1) * 2, w = u <= 1 ? u : 2 - u, b = (2.5 + Math.sqrt(Math.max(0, 0.375 * d * (DAI + 3 - d)))) * (u <= 1 ? 1 : -1);
    const o = b * Math.sin(Math.PI * w), g = b * Math.PI * Math.cos(Math.PI * w) / d; return [NEO[0] + hx * w - y * o, NEO[1] + hy * w + x * o, Math.atan2(y + x * g, x - y * g) + (u > 1 ? Math.PI : 0)];
  }
  function ve() {
    const u = em(Math.min(1, t / 0.75)), v = em(Math.max(0, (t - 0.72) / 0.28));   // xích luồn xong thì càng khóa mới sập
    const c = Math.min(1, Math.hypot(kx, ky) / 24);
    ds.forEach((o, i) => { const a = MO[i]; let b = DONG[i]; if (c) { const q = cang2(i); let h = q[2] - b[2]; h -= 2 * Math.PI * Math.round(h / (2 * Math.PI)); b = [b[0] + (q[0] - b[0]) * c, b[1] + (q[1] - b[1]) * c, b[2] + h * c]; } let g = b[2] - a[2]; g -= 2 * Math.PI * Math.round(g / (2 * Math.PI)); o.setAttribute('transform', `translate(${(a[0] + (b[0] - a[0]) * u).toFixed(2)} ${(a[1] + (b[1] - a[1]) * u - 9 * Math.sin(Math.PI * u) * Math.sin(Math.PI * i / (SO - 1))).toFixed(2)}) rotate(${((a[2] + g * u) * 180 / Math.PI).toFixed(1)})`); });
    cang.setAttribute('transform', `translate(0 ${(-5 * (1 - v)).toFixed(2)}) rotate(${(22 * (1 - v)).toFixed(2)} 109 50)`);
    oKhoa.setAttribute('transform', `rotate(${lac.toFixed(2)} ${NEO[0]} ${NEO[1]})`);
  }
  function chay(now) {
    const dt = Math.min(0.04, (now - last) / 1000); last = now;
    if (!khoa || dau()) t = khoa ? Math.min(1, t + dt / LAU) : Math.max(0, t - dt / LAU);   // bình còn đang bay về thì xích chờ
    ve(); raf = t === (khoa ? 1 : 0) ? 0 : requestAnimationFrame(chay);
  }
  const ten = () => { const c = khoa ? 'Mở khóa bình xăng' : 'Khóa bình xăng'; nut.title = c; nut.setAttribute('aria-label', c); };
  nut.addEventListener('click', () => {
    khoa = !khoa; try { localStorage.setItem(TEN, khoa ? '1' : '0'); } catch { /* không nhớ được thì thôi */ }
    ten(); doi(khoa);
    if (calm.matches) { t = khoa ? 1 : 0; ve(); } else if (!raf) { last = performance.now(); raf = requestAnimationFrame(chay); }
  });
  ten(); ve();
  return {
    dong: () => khoa, chac: () => khoa && t === 1, nut, neo: NEO, tay: TAY, dai: DAI,
    keo(x, y, g) { if (x === kx && y === ky && g === lac) return; kx = x; ky = y; lac = g; if (!raf) ve(); },
    dung() { cancelAnimationFrame(raf); hop.remove(); },
  };
}
