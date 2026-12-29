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

  /* ===== Thẻ trong Cài đặt (chỉ giữ hạn gửi phiếu VPP; luồng duyệt đã gộp vào khung Luồng Phê Duyệt chung) ===== */
  async function caiDat(cho) {
    cho.innerHTML = `
      <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-3">
        <div><h3 class="font-bold text-slate-800 text-sm">Hạn gửi phiếu văn phòng phẩm hàng tháng</h3>
        <p class="text-xs text-slate-500 mt-0.5">Quy định ngày cuối các phòng gửi phiếu của tháng trước kỳ (luồng duyệt VPP chỉnh ở khung Luồng Phê Duyệt phía trên).</p></div>
        <div class="flex flex-wrap items-center gap-3">
          <input data-v="han" type="number" min="1" max="31" class="h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm" style="width:100px">
          <button type="button" data-v="luu" disabled class="h-10 px-4 rounded-lg text-sm font-bold cursor-pointer disabled:opacity-50 bg-sky-600 hover:bg-sky-700 text-white">Lưu hạn gửi</button>
          <span data-v="ket" class="text-sm" role="status"></span>
        </div>
      </div>`;
    const o = (k) => cho.querySelector(`[data-v=${k}]`), ket = (chu, hong) => { o('ket').textContent = chu; o('ket').style.color = hong ? '#b3261e' : '#15703c'; };
    let r;
    try { r = await goi('layVppCaiDat'); } catch (e) { ket(loi(e), true); return; }
    o('han').value = r.han;
    const luong = Array.isArray(r.luong) && r.luong.length ? [...r.luong] : (Array.isArray(r.quyen) && r.quyen.length ? [...r.quyen] : [r.nguoi[0] ? r.nguoi[0].id : ''].filter(Boolean));
    o('luu').disabled = !r.duoc;
    if (!r.duoc) ket('Chỉ quản trị viên hoặc người có quyền Cài đặt đổi được phần này.', true);
    o('luu').addEventListener('click', async () => {
      o('luu').disabled = true;
      try {
        await goi('vppLam', { viec: 'caiDat', luong, quyen: luong, han: o('han').value });
        ket('Đã lưu hạn gửi phiếu VPP.');
      } catch (e) { ket(loi(e), true); }
      o('luu').disabled = false;
    });
  }
  window.vppApp = { caiDat, hoi };
})();
