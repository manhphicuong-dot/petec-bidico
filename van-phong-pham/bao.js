// Văn phòng phẩm: báo tin mới ở góc trái màn hình, và thẻ "Văn Phòng Phẩm" trong Cài đặt. Phần xử lý ở src/vanPhongPhamManager.js
(() => {
  const cau = window.vggDesktopBridge;
  if (!cau) return;
  const goi = (ten, ...a) => cau.callRpc(ten, a);
  const loi = (e) => String((e && e.message) || e).replace(/^Error invoking remote method '[^']*': (Error: )?/, '');
  const the = (ten, lop, chu) => { const n = document.createElement(ten); if (lop) n.className = lop; if (chu) n.textContent = chu; return n; };
  const nut = (chu, lop, bam) => { const n = the('button', lop, chu); n.type = 'button'; n.addEventListener('click', bam); return n; };

  const kieu = the('style');
  kieu.textContent = `
    .vpp-bao{position:fixed;z-index:8900;left:22px;bottom:22px;width:360px;max-width:calc(100vw - 44px);box-sizing:border-box;padding:18px 20px;border-radius:22px;font:500 14px/1.5 Inter,"Segoe UI",sans-serif;color:#1d1f24;background:rgba(250,250,251,.95);border:1px solid rgba(255,255,255,.9);box-shadow:0 14px 38px rgba(25,27,34,.28)}
    .vpp-bao h3{margin:0;font-size:16px;font-weight:700}
    .vpp-bao p{margin:6px 0 0}
    .vpp-bao div{display:flex;gap:10px;margin-top:14px}
    .vpp-bao button{font:600 14px Inter,"Segoe UI",sans-serif;height:40px;padding:0 18px;border-radius:20px;border:0;cursor:pointer;color:#1d1f24;background:#e6e8ec}
    .vpp-bao .vpp-chinh{background:#a53340;color:#fff}
    .vpp-bao button:focus-visible{outline:3px solid #f2a900;outline-offset:2px}
    :root[data-theme=dark] .vpp-bao{color:#f1efed;background:rgba(52,51,54,.96);border-color:rgba(255,255,255,.14)}
    :root[data-theme=dark] .vpp-bao button:not(.vpp-chinh){background:#504e53;color:#f1efed}
  `;
  document.head.append(kieu);

  /* ===== Tin mới ===== */
  let hop = null, dau = '';
  const bo = () => { if (hop) hop.remove(); hop = null; dau = ''; };
  const khoa = (id) => 'vpp-doc-' + id;   // trang Văn phòng phẩm dùng chung mốc đã đọc này
  async function hoi() {
    let r;
    try { r = await goi('layVppBao'); } catch (_e) { return; }   // chưa đăng nhập hay mất mạng thì lần sau hỏi lại
    const tuan = new Date(Date.now() - 7 * 864e5).toISOString(), doc = localStorage.getItem(khoa(r.id)) || '';
    const moi = r.ds.filter((x) => x.luc > doc && x.luc > tuan);
    if (!moi.length) { bo(); return; }
    if (dau === moi[0].luc) return;
    bo();
    dau = moi[0].luc;
    hop = the('section', 'vpp-bao');
    hop.setAttribute('role', 'status');
    hop.append(the('h3', '', 'Văn phòng phẩm'), ...moi.slice(0, 3).map((x) => the('p', '', x.chu)));
    if (moi.length > 3) hop.append(the('p', '', `Và ${moi.length - 3} tin khác.`));
    const xong = () => { localStorage.setItem(khoa(r.id), moi[0].luc); bo(); }, h = the('div');
    h.append(nut('Mở', 'vpp-chinh', () => { xong(); if (window.moVanPhongPham) window.moVanPhongPham(); }), nut('Đã biết', '', xong));
    hop.append(h);
    document.body.append(hop);
  }
  setTimeout(hoi, 9000);
  setInterval(hoi, 5 * 60 * 1000);

  /* ===== Thẻ trong Cài đặt ===== */
  async function caiDat(cho) {
    cho.innerHTML = `
      <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
        <div><h3 class="font-bold text-slate-800 text-sm">Luồng phê duyệt bảng tổng hợp văn phòng phẩm</h3>
        <p class="text-sm text-slate-600 mt-1">HCNS trình bảng tổng hợp thì hệ thống gửi duyệt tuần tự từ Bước 1 đến bước cuối cùng. Người trình không tự duyệt bước của mình.</p></div>
        <div data-v="ds" class="space-y-2 text-sm text-slate-700">Đang tải danh sách</div>
        <button type="button" data-v="them" hidden class="h-9 px-3 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer">+ Thêm bước duyệt</button>
        <label class="block"><span class="block text-sm font-semibold text-slate-700 mb-1">Ngày cuối các phòng gửi phiếu, của tháng trước kỳ</span>
          <input data-v="han" type="number" min="1" max="31" class="h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm" style="width:100px"></label>
        <button type="button" data-v="luu" disabled class="h-10 px-4 rounded-lg text-sm font-bold cursor-pointer disabled:opacity-50 bg-sky-600 hover:bg-sky-700 text-white">Lưu</button>
        <p data-v="ket" class="text-sm" role="status"></p>
      </div>`;
    const o = (k) => cho.querySelector(`[data-v=${k}]`), ket = (chu, hong) => { o('ket').textContent = chu; o('ket').style.color = hong ? '#b3261e' : '#15703c'; };
    let r;
    try { r = await goi('layVppCaiDat'); } catch (e) { o('ds').textContent = loi(e); return; }
    o('han').value = r.han;
    let luong = Array.isArray(r.luong) && r.luong.length ? [...r.luong] : (Array.isArray(r.quyen) && r.quyen.length ? [...r.quyen] : [r.nguoi[0] ? r.nguoi[0].id : ''].filter(Boolean));
    const veLuong = () => {
      o('ds').replaceChildren(...luong.map((id, idx) => {
        const row = the('div', 'flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50');
        const lbl = the('span', 'text-xs font-bold text-slate-600 shrink-0', `Bước ${idx + 1}`);
        lbl.style.minWidth = '54px';
        const sel = the('select', 'flex-1 h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-sm');
        sel.disabled = !r.duoc;
        r.nguoi.forEach((n) => {
          const opt = the('option', '', `${n.ten}, ${n.chuc}`);
          opt.value = n.id;
          if (n.id === id) opt.selected = true;
          sel.append(opt);
        });
        sel.addEventListener('change', () => { luong[idx] = sel.value; });
        row.append(lbl, sel);
        if (r.duoc) {
          const len = nut('↑', 'h-8 px-2.5 rounded border border-slate-300 bg-white text-xs font-bold hover:bg-slate-100', () => {
            if (idx > 0) { [luong[idx - 1], luong[idx]] = [luong[idx], luong[idx - 1]]; veLuong(); }
          });
          len.disabled = idx === 0;
          const xuong = nut('↓', 'h-8 px-2.5 rounded border border-slate-300 bg-white text-xs font-bold hover:bg-slate-100', () => {
            if (idx < luong.length - 1) { [luong[idx + 1], luong[idx]] = [luong[idx], luong[idx + 1]]; veLuong(); }
          });
          xuong.disabled = idx === luong.length - 1;
          const xoa = nut('Xóa', 'h-8 px-2.5 rounded border border-rose-200 bg-white text-xs font-semibold text-rose-600 hover:bg-rose-50', () => {
            if (luong.length > 1) { luong.splice(idx, 1); veLuong(); }
          });
          xoa.disabled = luong.length <= 1;
          row.append(len, xuong, xoa);
        }
        return row;
      }));
    };
    veLuong();
    o('them').hidden = !r.duoc;
    o('them').addEventListener('click', () => {
      const con = r.nguoi.find((n) => !luong.includes(n.id)) || r.nguoi[0];
      if (con) { luong.push(con.id); veLuong(); }
    });
    o('luu').disabled = !r.duoc;
    if (!r.duoc) ket('Chỉ quản trị viên hoặc người có quyền Cài đặt đổi được phần này.', true);
    o('luu').addEventListener('click', async () => {
      o('luu').disabled = true;
      try {
        const clean = [...new Set(luong.filter(Boolean))];
        if (!clean.length) throw new Error('Hãy chọn ít nhất một bước duyệt.');
        await goi('vppLam', { viec: 'caiDat', luong: clean, quyen: clean, han: o('han').value });
        luong = clean; veLuong();
        ket('Đã lưu luồng phê duyệt.');
      } catch (e) { ket(loi(e), true); }
      o('luu').disabled = false;
    });
  }
  window.vppApp = { caiDat, hoi };
})();
