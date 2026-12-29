// Thông báo có bản mới (mọi người) và phần đăng bản cập nhật (quản trị, trong Cài đặt). Phần xử lý ở src/capNhat.js
(() => {
  const cau = window.vggDesktopBridge;
  if (!cau || !cau.taiCapNhat) return;
  const HOI_LAI = 15 * 60 * 1000;
  const goi = (ten, ...a) => cau.callRpc(ten, a);
  const loi = (e) => String((e && e.message) || e).replace(/^Error invoking remote method '[^']*': (Error: )?/, '');
  const mb = (n) => (n / 1048576).toFixed(0) + ' MB';
  const the = (ten, lop, chu) => { const n = document.createElement(ten); if (lop) n.className = lop; if (chu) n.textContent = chu; return n; };
  const nut = (chu, lop, bam) => { const n = the('button', lop, chu); n.type = 'button'; n.addEventListener('click', bam); return n; };

  const kieu = the('style');
  kieu.textContent = `
    .cn-bao{position:fixed;z-index:9000;right:22px;bottom:22px;width:360px;max-width:calc(100vw - 44px);box-sizing:border-box;padding:20px 22px;border-radius:26px;font:500 14px/1.5 Inter,"Segoe UI",sans-serif;color:#1d1f24;background:rgba(250,250,251,.94);border:1px solid rgba(255,255,255,.9);box-shadow:0 14px 38px rgba(25,27,34,.28),inset 0 1px 0 #fff}
    .cn-bao h3{margin:0;font-size:17px;font-weight:700;line-height:1.35}
    .cn-bao p{margin:4px 0 0;color:#555a64}
    .cn-bao .cn-moi{margin:12px 0 0;max-height:132px;overflow:auto;white-space:pre-line;color:#1d1f24}
    .cn-bao .cn-loi{color:#b3261e}
    .cn-hang{display:flex;gap:10px;margin-top:16px;flex-wrap:wrap}
    .cn-bao button,.cn-vien{font:600 14px Inter,"Segoe UI",sans-serif;height:40px;padding:0 18px;border-radius:20px;border:0;cursor:pointer;color:#1d1f24;background:#e6e8ec}
    .cn-bao button.cn-chinh{background:#1f6fd6;color:#fff}
    .cn-bao button:hover{filter:brightness(.95)}
    .cn-bao button:focus-visible,.cn-vien:focus-visible{outline:3px solid #f2a900;outline-offset:2px}
    .cn-vach{height:10px;margin-top:16px;border-radius:5px;background:#dfe2e7;overflow:hidden}
    .cn-vach i{display:block;height:100%;width:0;border-radius:5px;background:#1f6fd6;transition:width .2s}
    .cn-vien{position:fixed;z-index:9000;right:22px;bottom:22px;background:rgba(250,250,251,.94);box-shadow:0 6px 18px rgba(25,27,34,.25)}
    :root[data-theme=dark] .cn-bao,:root[data-theme=dark] .cn-vien{color:#f1efed;background:rgba(52,51,54,.95);border-color:rgba(255,255,255,.14);box-shadow:0 14px 38px rgba(0,0,0,.5)}
    :root[data-theme=dark] .cn-bao :is(p,.cn-moi){color:#cfccc8}
    :root[data-theme=dark] .cn-bao .cn-moi{color:#f1efed}
    :root[data-theme=dark] .cn-bao .cn-loi{color:#ffb4ab}
    :root[data-theme=dark] .cn-bao button:not(.cn-chinh){background:#504e53;color:#f1efed}
    :root[data-theme=dark] .cn-vach{background:#504e53}
  `;
  document.head.append(kieu);

  /* ===== Thông báo cho mọi người ===== */
  let hop = null, tin = null, deSau = '', dangTai = false;
  const bo = () => { if (hop) hop.remove(); hop = null; };
  const dat = (n) => { bo(); hop = n; document.body.append(n); };

  function khung(tieuDe) {
    const n = the('section', 'cn-bao');
    n.setAttribute('role', 'status');
    n.append(the('h3', '', tieuDe));
    return n;
  }
  function hienBao(baoLoi) {
    const n = khung(`Có bản mới ${tin.phienBan}`);
    n.append(the('p', '', `${tin.nguoi} đăng ngày ${new Date(tin.luc).toLocaleDateString('vi-VN')}${tin.size ? ', ' + mb(tin.size) : ''}`));
    if (tin.noiDung) n.append(the('div', 'cn-moi', tin.noiDung));
    n.append(baoLoi ? the('p', 'cn-loi', baoLoi) : the('p', '', 'Hãy lưu việc đang làm trước. App sẽ tự đóng khi bộ cài mở ra.'));
    const h = the('div', 'cn-hang');
    h.append(nut(baoLoi ? 'Thử lại' : 'Tải và cài đặt', 'cn-chinh', tai));
    h.append(nut('Để sau', '', () => { deSau = tin.luc; hienVien(); }));
    n.append(h);
    dat(n);
  }
  function hienVien() { dat(nut(`Có bản mới ${tin.phienBan}`, 'cn-vien', () => hienBao())); }

  async function tai() {
    dangTai = true;
    const n = khung(`Đang tải bản ${tin.phienBan}`), chu = the('p', '', 'Đang kết nối Google Drive'), vach = the('div', 'cn-vach'), i = the('i');
    vach.append(i);
    n.append(chu, vach);
    dat(n);
    const thoi = cau.onUpdateProgress((p) => {
      i.style.width = p.percent + '%';
      chu.textContent = p.percent >= 100 ? 'Đã tải xong, đang mở bộ cài. App sẽ tự đóng.' : `${mb(p.received)}${p.total ? ' trên ' + mb(p.total) : ''}`;
    });
    try { await cau.taiCapNhat(); } catch (e) { hienBao(loi(e)); }
    thoi();
    dangTai = false;
  }

  async function hoi() {
    if (dangTai) return;
    let r;
    try { r = await goi('layCapNhat'); } catch (_e) { return; }   // chưa đăng nhập hay mất mạng thì lần sau hỏi lại
    if (dangTai) return;
    if (!r.coMoi) { tin = null; bo(); return; }
    if (tin && tin.luc === r.tin.luc && hop) return;
    tin = r.tin;
    if (deSau === tin.luc) hienVien(); else hienBao();
  }
  setTimeout(hoi, 6000);
  setTimeout(hoi, 60000);
  setInterval(hoi, HOI_LAI);

  /* ===== Phần của quản trị trong Cài đặt ===== */
  const O = 'w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm outline-none focus:border-sky-500';
  const NUT = 'h-10 px-4 rounded-lg text-sm font-bold cursor-pointer disabled:opacity-50 ';
  function quanTri(cho) {
    cho.innerHTML = `
      <div class="bg-sky-50/50 p-5 rounded-xl border border-sky-200/80 shadow-xs space-y-4">
        <h3 class="font-bold text-slate-800 text-sm">Thông báo bản cập nhật</h3>
        <p class="text-sm text-slate-600" data-cn="hien">Đang xem bản đã đăng</p>
        <button type="button" data-cn="go" hidden class="${NUT}bg-rose-50 hover:bg-rose-100 text-rose-700">Gỡ thông báo này</button>
      </div>
      <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4 mt-5">
        <h3 class="font-bold text-slate-800 text-sm">Đăng bản mới</h3>
        <label class="block"><span class="block text-sm font-semibold text-slate-700 mb-1">Link Google Drive của file Setup</span>
          <input data-cn="link" type="url" class="${O}" placeholder="https://drive.google.com/file/d/..."></label>
        <div data-cn="file" class="text-sm text-slate-600 space-y-1"></div>
        <label class="block"><span class="block text-sm font-semibold text-slate-700 mb-1">Số phiên bản</span>
          <input data-cn="so" class="${O}" style="max-width:180px" placeholder="3.7.36"></label>
        <label class="block"><span class="block text-sm font-semibold text-slate-700 mb-1">Có gì mới</span>
          <textarea data-cn="moi" rows="4" maxlength="2000" class="${O}" style="height:auto;padding-top:8px;padding-bottom:8px"></textarea></label>
        <button type="button" data-cn="dang" disabled class="${NUT}bg-sky-600 hover:bg-sky-700 text-white">Thông báo cập nhật</button>
        <p data-cn="ket" class="text-sm" role="status"></p>
      </div>`;
    const o = (k) => cho.querySelector(`[data-cn=${k}]`);
    let luot = 0, hen = 0;
    const ket = (chu, hong) => { o('ket').textContent = chu; o('ket').style.color = hong ? '#b3261e' : '#15703c'; };
    const xem = async () => {
      try {
        const { tin: t, dangDung } = await goi('layCapNhat');
        o('hien').textContent = t ? `Đang thông báo bản ${t.phienBan}, ${t.nguoi} đăng lúc ${new Date(t.luc).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })}. Máy này đang dùng ${dangDung}.` : `Chưa có thông báo nào. Máy này đang dùng ${dangDung}.`;
        o('go').hidden = !t;
      } catch (e) { o('hien').textContent = loi(e); }
    };
    const xemFile = async () => {
      const l = ++luot, noi = o('file'), link = o('link').value.trim();
      noi.replaceChildren(); o('dang').disabled = true; ket('');
      if (!link) return;
      noi.append(the('p', '', 'Đang xem file trên Google Drive'));
      try {
        const f = await goi('kiemTraCapNhat', link);
        if (l !== luot) return;
        noi.replaceChildren(the('p', 'font-semibold', `${f.tenFile}, ${mb(f.size)}`));
        const canhBao = (chu) => { const p = the('p', '', chu); p.style.color = '#9a4a00'; noi.append(p); };
        if (f.congKhai) canhBao('File này ai có link cũng tải được. Bộ cài có khóa của công ty, nên chỉ chia sẻ cho người trong công ty.');
        if (f.chuaCo.length) canhBao(`${f.chuaCo.length} người chưa được chia sẻ file nên chưa tải được: ${f.chuaCo.slice(0, 8).join(', ')}${f.chuaCo.length > 8 ? '...' : ''}`);
        if (f.phienBan) o('so').value = f.phienBan;
        o('dang').disabled = false;
      } catch (e) {
        if (l !== luot) return;
        const p = the('p', '', loi(e)); p.style.color = '#b3261e';
        noi.replaceChildren(p);
      }
    };
    o('link').addEventListener('input', () => { clearTimeout(hen); hen = setTimeout(xemFile, 500); });
    o('dang').addEventListener('click', async () => {
      o('dang').disabled = true; ket('Đang đăng');
      try {
        const v = await goi('dangCapNhat', { link: o('link').value.trim(), phienBan: o('so').value.trim(), noiDung: o('moi').value });
        ket(`Đã thông báo bản ${v.phienBan}. Máy đang mở app sẽ thấy trong khoảng 15 phút, máy khác thấy khi mở app.`);
        await xem(); hoi();
      } catch (e) { ket(loi(e), true); }
      o('dang').disabled = false;
    });
    o('go').addEventListener('click', async () => {
      o('go').disabled = true;
      try { await goi('goCapNhat'); ket(''); await xem(); hoi(); } catch (e) { ket(loi(e), true); }
      o('go').disabled = false;
    });
    xem();
  }
  window.capNhatApp = { quanTri, hoi };
})();
