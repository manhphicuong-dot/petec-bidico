// Phần chạy trong Index.html: nhận lượt bay từ trang nhập, mở Google Flights trong webview tách riêng.
// Dùng: const thoi = ganKhungVe(theSection, url => bridge.openExternalUrl(url), cau => bridge.callRpc('docCauTraVe', [cau])); gọi thoi() khi rời màn hình.
// Trang Tra khách sạn và Tra vé tàu xe dùng chung file này, đưa phần khác nhau vào tham số thứ năm (xem DiLai.KHUNG trong di-lai/noi.js).
// Tham số thứ tư (không bắt buộc): hàm trả câu đã gõ ở ô Hỏi trợ lý AI, để trang nhập tra luôn câu đó.
window.ganKhungVe = function (khung, moNgoai, hoiAi, layCau, rieng = {}) {
  const trang = khung.querySelector('iframe'), cho = khung.querySelector('.cho-ve'), bao = khung.querySelector('.bao-ve');
  const HANG = rieng.hang || { vna: 'https://www.vietnamairlines.com/vn/vi/home', vietjet: 'https://www.vietjetair.com/vi', sun: 'https://www.sunphuquocairways.com/vn/vi', vpa: 'https://www.vietravelairlines.com' };
  const CHU = { tai: 'Đang tải chuyến bay và giá...', trong: 'Google chưa trả về kết quả. Bạn bấm Xem giá để thử lại nhé.', loi: 'Chưa tải được giá vé. Bạn kiểm tra mạng rồi bấm Xem giá lại nhé.', dau: 'Chọn nơi đi, nơi đến và ngày, hoặc gõ câu lệnh, rồi bấm Xem giá.', ...rieng.chu };
  let w = null;
  const noi = (chu) => { bao.textContent = chu; bao.hidden = !chu; };
  const mo = (luot) => {
    const url = (rieng.link || window.VeMayBay.linkVe)(luot);
    if (!url) return;
    if (w) w.remove();
    if (window.vggDesktopBridge && window.vggDesktopBridge.isWeb) {
      noi('');
      const box = w = document.createElement('div');
      box.style.cssText = 'padding:20px;text-align:center;display:grid;gap:12px;place-items:center';
      const a = document.createElement('a');
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = 'Mở trang tra giá ↗';
      a.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 22px;border-radius:12px;background:#7c1c47;color:#fff;font-weight:700;text-decoration:none';
      const p = document.createElement('p');
      p.textContent = 'Bấm nút bên dưới để mở trang tra cứu giá trực tiếp:';
      p.style.cssText = 'margin:0;color:#334155;font-size:14px';
      box.append(p, a);
      cho.append(box);
      try { moNgoai(url); } catch (_e) {}
      return;
    }
    const nay = w = document.createElement('webview');
    let loi = false, coTrang = false, daSoi = !rieng.soiTen, canhBao = '';
    const luc = Date.now();
    nay.addEventListener('did-navigate', () => { coTrang = true; });
    nay.setAttribute('partition', rieng.phanVung || 'persist:ve-may-bay');
    nay.addEventListener('did-start-loading', () => { if (nay === w) { loi = false; noi(CHU.tai); } });
    nay.addEventListener('did-stop-loading', () => { if (nay === w && !loi) noi(coTrang ? canhBao : CHU.trong); });
    // Soi tên trang một lần cho mỗi lượt tra: trang có đang hiện đúng nơi người dùng hỏi không
    nay.addEventListener('page-title-updated', (e) => { if (nay !== w || daSoi) return; const c = rieng.soiTen(e.title, luot); if (c === null) return; daSoi = true; canhBao = c; if (c) noi(c); });
    // Người dùng tự tìm tiếp trong trang thì câu báo cũ không còn đúng
    nay.addEventListener('did-navigate-in-page', () => { if (nay === w && daSoi && canhBao && Date.now() - luc > 8000) { canhBao = ''; noi(''); } });
    // -3 là trang tự chuyển địa chỉ, không phải lỗi
    nay.addEventListener('did-fail-load', (e) => { if (nay === w && e.isMainFrame && e.errorCode !== -3) { loi = true; noi(CHU.loi); } });
    nay.src = url;
    cho.append(nay);
  };
  const nghe = (e) => {
    const d = e.data;
    if (e.source !== trang.contentWindow || !d) return;
    if (d.ve === 'cao') trang.style.height = Math.min(600, Math.max(80, Number(d.px) || 0)) + 'px';
    if (d.ve === 'mo') mo(d.luot);
    // Trang nhập vừa mở xong: đưa câu người dùng đã gõ ở trang chủ, không có thì để trống
    if (d.ve === 'san') trang.contentWindow.postMessage({ ve: 'cau', cau: layCau ? layCau() : '' }, '*');
    // Câu lệnh mới thì bỏ kết quả cũ, để không nhầm giá của chặng trước
    if (d.ve === 'xoa') { if (w) w.remove(); w = null; noi(CHU.dau); }
    if (d.ve === 'hoi') {
      noi('AI đang đọc câu của bạn...');
      Promise.resolve().then(() => hoiAi(String(d.cau || ''))).then(
        (kq) => ({ ve: 'tra', so: d.so, kq }), (err) => ({ ve: 'tra', so: d.so, loi: String((err && err.message) || err).replace(/^Error invoking remote method '[^']*': (Error: )?/, '') })
      ).then((tra) => { if (trang.contentWindow) trang.contentWindow.postMessage(tra, '*'); });
    }
    if (d.ve === 'hang' && Object.hasOwn(HANG, d.ten)) moNgoai(HANG[d.ten]);
  };
  window.addEventListener('message', nghe);
  return () => { window.removeEventListener('message', nghe); if (w) w.remove(); w = null; };
};
