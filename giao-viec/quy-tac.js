/* Quy tắc Giao việc, dùng chung cho giao diện (trình duyệt) và src/giaoViecManager.js (Node).
   Người: { id: email, ten, p: mã phòng, tenP: tên phòng, c: cấp (0 cao nhất), chuc, ql: quản trị chưa gán cấp } */
(function (goc, tao) {
  if (typeof module === 'object' && module.exports) module.exports = tao();
  else goc.QuyTac = tao();
})(typeof self !== 'undefined' ? self : this, function () {
  const LANH_DAO = 2; // cấp 0 đến 2 (Chủ tịch, Phó chủ tịch, Giám đốc) giao được cho mọi phòng
  const COT = [
    ['moi', 'Mới giao', 'Chờ người nhận bắt đầu'],
    ['lam', 'Đang làm', 'Người nhận đang xử lý'],
    ['duyet', 'Chờ duyệt', 'Đã nộp, chờ người giao xem'],
    ['xong', 'Hoàn thành', 'Đã duyệt, hoặc việc tự giao']
  ];
  const TEN = Object.fromEntries(COT.map(c => [c[0], c[1]]));

  // Cùng phòng: cấp trên giao cấp dưới. Khác phòng: chỉ lãnh đạo.
  const giaoDuoc = (a, b) => a.id !== b.id && a.c < b.c && (a.c <= LANH_DAO || (!!a.p && a.p === b.p));

  // Việc được giao miệng: nhân viên tự ghi (tuTao) và chọn người duyệt. Người duyệt đứng ở vị trí người giao,
  // là người vốn có quyền giao việc cho nhân viên đó
  const chonDuyet = (u, n) => giaoDuoc(n, u);

  // Phối hợp: người thứ hai cùng chịu trách nhiệm. phoiTT: 'cho' là đang mời, 'nhan' là đã vào việc
  const chung = v => !!v.phoi && v.phoiTT === 'nhan';
  const duocMoi = (u, v) => v.phoi === u.id && v.phoiTT === 'cho';
  const lamViec = (u, v) => v.nhan === u.id || (chung(v) && v.phoi === u.id);
  const nguoiLam = v => (chung(v) ? [v.nguoiNhan, v.nguoiPhoi] : [v.nguoiNhan]);

  const thay = (u, v) => v.giao === u.id || v.phoi === u.id || v.nhan === u.id || nguoiLam(v).some(n => giaoDuoc(u, n));
  // Tự giao cho mình: không qua Chờ duyệt, chỉ chính người đó sửa, hủy, trả về. Cấp trên vẫn xem được
  const tuGiao = v => v.giao === v.nhan;
  const duyetDuoc = (u, v) => (tuGiao(v) ? v.giao === u.id : !lamViec(u, v) && (v.giao === u.id || giaoDuoc(u, v.nguoiGiao)));

  // Sửa: người giao, người duyệt, hoặc người tự ghi khi chưa nộp. Hủy việc tự ghi: chỉ người ghi, để người duyệt phải duyệt hoặc trả lại có lý do
  const nguoiGhi = (u, v) => v.tuTao === u.id && (v.tt === 'moi' || v.tt === 'lam');
  const suaDuoc = (u, v) => duyetDuoc(u, v) || nguoiGhi(u, v);
  const huyDuoc = (u, v) => (v.tuTao ? nguoiGhi(u, v) : duyetDuoc(u, v));

  // Ai được thêm người phối hợp: người nhận chính, hoặc người giao và cấp trên của người giao
  const themPhoiDuoc = (u, v) => !v.phoi && (v.tt === 'moi' || v.tt === 'lam') && (v.nhan === u.id || duyetDuoc(u, v));
  // Đang mời thì hai bên đều rút được; đã vào việc thì chỉ người giao cho thôi
  const boPhoiDuoc = (u, v) => !!v.phoi && v.tt !== 'xong' && (duyetDuoc(u, v) || (v.phoiTT === 'cho' && (v.nhan === u.id || v.phoi === u.id)));

  // Trả về null nếu được chuyển, chuỗi là lý do không được
  function buoc(u, v, den) {
    const k = v.tt + '>' + den, toi = lamViec(u, v), d = duyetDuoc(u, v), ai = v.tuTao ? 'người duyệt' : 'người giao';
    if (tuGiao(v)) {
      if (k === 'lam>xong') return toi ? null : 'Chỉ người làm việc này mới chuyển được bước này.';
      if (den === 'duyet') return 'Việc tự giao không cần duyệt, làm xong thì chuyển thẳng sang Hoàn thành.';
      if (k === 'moi>xong') return 'Hãy bắt đầu làm trước, rồi mới hoàn thành.';
      if (k === 'xong>lam') return d ? null : 'Chỉ người tự giao việc này được trả về Đang làm.';
    }
    if (k === 'moi>lam' || k === 'lam>duyet') return toi ? null : 'Chỉ người nhận việc mới chuyển được bước này.';
    if (k === 'duyet>lam') return toi || d ? null : `Chỉ người nhận hoặc ${ai} chuyển được bước này.`;
    if (k === 'duyet>xong') return d ? null : `Chỉ ${ai} (hoặc cấp trên của ${ai}) được duyệt.`;
    if (k === 'xong>lam') return d ? null : `Chỉ ${ai} (hoặc cấp trên của ${ai}) được trả việc về Đang làm.`;
    if (v.tt === den) return 'Việc đang ở cột ' + TEN[den] + ' rồi.';
    if (den === 'xong') return 'Việc phải nộp kết quả ở cột Chờ duyệt trước khi hoàn thành.';
    if (k === 'moi>duyet') return 'Hãy nhận việc trước, rồi mới nộp kết quả.';
    return 'Không chuyển thẳng được từ ' + (TEN[v.tt] || v.tt) + ' sang ' + (TEN[den] || den) + '.';
  }
  return { LANH_DAO, COT, TEN, giaoDuoc, chonDuyet, chung, duocMoi, lamViec, nguoiLam, thay, tuGiao, duyetDuoc, suaDuoc, huyDuoc, themPhoiDuoc, boPhoiDuoc, buoc };
});
