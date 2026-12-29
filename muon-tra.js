/* Sổ mượn trả, dùng chung cho giao diện (trình duyệt) và phần xử lý (Node).
   Ba nơi lưu từng ghi phiếu mượn theo ba kiểu tên cột khác nhau, ở đây đưa về đúng tên cột mà màn hình đọc. */
(function (goc, tao) {
  if (typeof module === 'object' && module.exports) module.exports = tao();
  else goc.MuonTra = tao();
})(typeof self !== 'undefined' ? self : this, function () {
  const so = (...a) => { for (const x of a) if (x !== undefined && x !== null && x !== '') return Number(x) || 0; return 0; };
  const chu = (...a) => String(a.find(x => x !== undefined && x !== null && x !== '') ?? '');
  // Google Sheet không có cột bản photo, số này nằm trong ghi chú
  const photo = l => so(l.soBanPhoto, l.slMuonPhoto, l.photo, (/Photo: (\d+)/.exec(l.ghiChu || '') || [])[1]);
  function chuan(l) {
    const tt = chu(l.trangThai, l.status), xong = /^đã/i.test(tt.trim());
    const mDT = so(l.soBanDTMuon, l.soBanDT, l.slMuonDT, l.dt), mGoc = so(l.soBanGocMuon, l.soBanGoc, l.slMuonGoc, l.goc), mCC = so(l.soBanCCMuon, l.soBanCC, l.slMuonCC, l.cc);
    const con = (a, b, muon, tra) => (xong ? 0 : so(a, b, Math.max(0, muon - so(tra))));
    const c = { dt: con(l.soBanDTCon, l.conDT, mDT, l.slDaTraDT), goc: con(l.soBanGocCon, l.conGoc, mGoc, l.slDaTraGoc), cc: con(l.soBanCCCon, l.conCC, mCC, l.slDaTraCC) };
    return {
      ...l, sku: chu(l.sku, l.skuGoc), skuGoc: chu(l.skuGoc, l.sku), tenTaiLieu: chu(l.tenTaiLieu, l.tenCongVan), tenCongVan: chu(l.tenCongVan, l.tenTaiLieu),
      nguoiMuon: chu(l.nguoiMuon, l.borrower), ngayMuon: chu(l.ngayMuon, l.borrowDate), ghiChu: chu(l.ghiChu, l.note), ngayTra: chu(l.ngayTra, l.actualReturnDate),
      soBanDTMuon: mDT, soBanGocMuon: mGoc, soBanCCMuon: mCC, soBanDTCon: c.dt, soBanGocCon: c.goc, soBanCCCon: c.cc,
      trangThai: xong ? tt : (c.dt < mDT || c.goc < mGoc || c.cc < mCC ? 'Trả một phần' : 'Đang mượn'), xong
    };
  }
  const dangMuon = ds => (Array.isArray(ds) ? ds : []).map(chuan).filter(l => !l.xong);

  // Phiếu mới cho Firebase và chế độ lưu trên máy, cùng tên cột với Google Sheet
  function phieu(td, it, i, luc) {
    const muon = td.phuongThuc === 'Mượn - Trả', n = { dt: so(it.soBanDT), goc: so(it.soBanGoc), cc: so(it.soBanCC), photo: so(it.soBanPhoto) };
    const ghiChu = [td.ghiChu, it.ghiChu, muon && n.photo ? 'Photo: ' + n.photo : ''].filter(Boolean).join(' | ');
    const chung = { sku: it.sku, soCongVan: it.soCongVan || '', tenCongVan: it.tenCongVan || '', soBanDT: n.dt, soBanGoc: n.goc, soBanCC: n.cc, soBanPhoto: n.photo, ghiChu, timestamp: new Date(luc).toISOString() };
    return muon
      ? { id: `BL-${luc}-${i + 1}`, ...chung, nguoiMuon: td.nguoiNhan || '', ngayMuon: td.ngayGiao || '', conDT: n.dt, conGoc: n.goc, conCC: n.cc, trangThai: 'Đang mượn', ngayTra: '' }
      : { id: `CG-${luc}-${i + 1}`, ...chung, nguoiNhan: td.nguoiNhan || '', nguoiGiao: it.nguoiGiao || '', ngayGiao: td.ngayGiao || '', loai: 'Chuyển Giao', offlineLoc: it.offlineLoc || '' };
  }
  function kiemPhieu(td) {
    if (!td || !td.phuongThuc) throw new Error('Vui lòng chọn Phương thức chuyển giao!');
    if (!Array.isArray(td.items) || !td.items.length) throw new Error('Không có công văn nào được chọn!');
  }
  // Trừ hoặc cộng bản giấy trong kho. Bản điện tử không đổi, giống cách làm trên Google Sheet
  function doiKho(doc, n, dau, hetThiBoViTri) {
    const o = (k, v) => { doc[k] = Math.max(0, so(doc[k]) + dau * so(v)); };
    o('soBanGiayGoc', n.goc); o('soBanCongChung', n.cc); o('soBanPhoto', n.photo);
    if (hetThiBoViTri && !doc.soBanGiayGoc && !doc.soBanCongChung && !doc.soBanPhoto) doc.offlineLoc = '';
    return doc;
  }
  // Ghi nhận trả: sửa phiếu l, trả về số bản cộng lại vào kho
  function tra(l, dt, goc, cc, ngay) {
    const c = chuan(l);
    if (c.xong) throw new Error('Phiếu mượn này đã trả xong.');
    const it = (a, b) => Math.min(so(a), b), n = { dt: it(dt, c.soBanDTCon), goc: it(goc, c.soBanGocCon), cc: it(cc, c.soBanCCCon), photo: 0 };
    const con = { dt: c.soBanDTCon - n.dt, goc: c.soBanGocCon - n.goc, cc: c.soBanCCCon - n.cc }, het = !con.dt && !con.goc && !con.cc;
    if (het) n.photo = photo(l);
    Object.assign(l, { soBanDTCon: con.dt, soBanGocCon: con.goc, soBanCCCon: con.cc, conDT: con.dt, conGoc: con.goc, conCC: con.cc, trangThai: het ? 'Đã trả đủ' : 'Trả một phần', ngayTra: String(ngay || '') });
    if (l.status !== undefined) l.status = l.trangThai;
    return n;
  }
  function sangBanGiao(l, luc) {
    const c = chuan(l);
    if (c.xong) throw new Error('Phiếu mượn này đã đóng.');
    const h = { id: `CG-${luc}-1`, sku: c.sku, soCongVan: l.soCongVan || '', tenCongVan: c.tenCongVan, nguoiNhan: c.nguoiMuon, nguoiGiao: '', ngayGiao: c.ngayMuon, soBanDT: c.soBanDTCon, soBanGoc: c.soBanGocCon, soBanCC: c.soBanCCCon, soBanPhoto: photo(l), ghiChu: c.ghiChu, timestamp: new Date(luc).toISOString(), loai: 'Chuyển Giao', offlineLoc: '' };
    Object.assign(l, { soBanDTCon: 0, soBanGocCon: 0, soBanCCCon: 0, conDT: 0, conGoc: 0, conCC: 0, trangThai: 'Đã chuyển bàn giao' });
    if (l.status !== undefined) l.status = l.trangThai;
    return h;
  }
  return { chuan, dangMuon, phieu, kiemPhieu, doiKho, tra, sangBanGiao };
});
