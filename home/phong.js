// Các phòng: mỗi phòng là một lưới khối nước, ai vào cũng thấy cùng một giao diện.
// Nút dùng chung (chung: 1) thì phòng khác dùng được và không có dấu gì. Nút nội bộ có ổ khóa; người không được mở (moDuocPhong)
// chỉ thấy một ô nước không màu với ổ khóa, không có tên và hình.
// Muốn đổi một nút sang dùng chung hay nội bộ thì chỉ cần đổi "chung".
// Nút có "mo" là đã có tính năng, còn lại là nút để chờ. Tính năng thật về sau phải tự kiểm tra quyền lần nữa ở src/, không chỉ dựa vào ổ khóa này.
(() => {
  // tên hình: nét vẽ trong khung 24 x 24
  const H = {
    ve: '<path d="M3.200 11.600l2-.6 2.700 1.700 4-1.200L7.300 5.700l2.200-.7 6.700 5.200 3.300-1c1.100-.3 2.100.1 2.300.9s-.4 1.600-1.500 1.900L7.400 15.900c-.9.3-1.700 0-2.200-.7z"/><path d="M4 20h16"/>',
    check_ve: '<path d="M1.8 6.8l1.3-.4 1.7 1 2.3-.7L4.5 3.1l1.3-.4 3.8 3 1.9-.6c.6-.2 1.1.1 1.2.5s-.2.9-.8 1.1L6.6 8.3c-.5.2-1 0-1.3-.4z"/><path d="M15 2.5h5a1.4 1.4 0 011.4 1.4v4.6a1.4 1.4 0 01-1.4 1.4h-5a1.4 1.4 0 01-1.4-1.4V3.9A1.4 1.4 0 0115 2.5zM13.6 6.8h7.8M15.8 9.9l-1 1.6M19.2 9.9l1 1.6"/><path d="M3.5 21.5v-6.5M3.5 19.5h17M20.5 21.5v-3.2a1.8 1.8 0 00-1.8-1.8H10.5v3M6.6 15.6a1.3 1.3 0 100 2.6 1.3 1.3 0 000-2.6z"/>',
    ks: '<path d="M3.500 19V6M3.500 16h17M20.500 19v-5.500a3 3 0 00-3-3H11V16M7.300 9.800a1.700 1.700 0 100 3.400 1.700 1.700 0 000-3.400z"/>',
    tau: '<path d="M8 4h8a2.500 2.500 0 012.500 2.500v8A2.500 2.500 0 0116 17H8a2.500 2.500 0 01-2.500-2.500v-8A2.500 2.500 0 018 4zM5.500 11h13M12 4v7M8.700 14h.1M15.200 14h.1M8.500 17l-2 3M15.500 17l2 3"/>',
    lct: '<path d="M5.500 8h13A1.500 1.500 0 0120 9.500V18a1.500 1.500 0 01-1.500 1.500h-13A1.500 1.500 0 014 18V9.500A1.500 1.500 0 015.500 8zM9 8V6a1.500 1.500 0 011.500-1.500h3A1.500 1.500 0 0115 6v2M4 13h16M12 12v2.200"/>',
    ctp: '<path d="M4.500 7.500h13A1.500 1.500 0 0119 9v9a1.500 1.500 0 01-1.500 1.500H6A2 2 0 014 17.500V6.500a2 2 0 012-2h10v3M19 11.500h-3.500a2 2 0 000 4H19"/>',
    lich: '<path d="M5.500 5.500h13A1.500 1.500 0 0120 7v11.500a1.500 1.500 0 01-1.500 1.500h-13A1.500 1.500 0 014 18.500V7a1.500 1.500 0 011.500-1.500zM4 10h16M8.500 3.500v4M15.500 3.500v4M8 13.500h2M14 13.500h2M8 16.700h2"/>',
    sn: '<path d="M4 19h16M5 19v-5a2 2 0 012-2h10a2 2 0 012 2v5M7 12V9M12 12V9M17 12V9"/><path d="M7 6.5c0 .9-.7 1.5-.7 1.5s-.7-.6-.7-1.5c0-.6.7-1.3.7-1.3s.7.7.7 1.3zM12.7 6.5c0 .9-.7 1.5-.7 1.5s-.7-.6-.7-1.5c0-.6.7-1.3.7-1.3s.7.7.7 1.3zM17.7 6.5c0 .9-.7 1.5-.7 1.5s-.7-.6-.7-1.5c0-.6.7-1.3.7-1.3s.7.7.7 1.3z"/>',
    xe: '<path d="M3.500 16.500v-4l2-5A1.800 1.800 0 017.200 6.300h9.600a1.800 1.800 0 011.700 1.200l2 5v4zM4 12.300h16M7 14.500h1.500M15.500 14.500H17M5.500 16.500v2M18.500 16.500v2"/>',
    phep: '<circle cx="12" cy="12" r="4"/><path d="M12 3.500v1.700M12 18.800v1.700M3.500 12h1.700M18.800 12h1.700M6 6l1.200 1.200M16.800 16.800L18 18M18 6l-1.200 1.200M7.200 16.800L6 18"/>',
    su: '<circle cx="9" cy="8.300" r="3.300"/><path d="M3 19c0-3.500 2.600-5.800 6-5.800s6 2.300 6 5.800M15.500 5.300a3.200 3.200 0 010 6M17.500 13.800c2.100.7 3.500 2.600 3.500 5.200"/>',
    vpp: '<path d="M12 3.500l7.500 4v9L12 20.500l-7.500-4v-9zM4.500 7.500l7.500 4 7.500-4M12 11.500v9M8.200 5.500l7.500 4"/>',
    cd: '<path d="M10.43 5.59L10.66 3.10L13.34 3.10L13.57 5.59L15.42 6.36L17.34 4.76L19.24 6.66L17.64 8.58L18.41 10.43L20.90 10.66L20.90 13.34L18.41 13.57L17.64 15.42L19.24 17.34L17.34 19.24L15.42 17.64L13.57 18.41L13.34 20.90L10.66 20.90L10.43 18.41L8.58 17.64L6.66 19.24L4.76 17.34L6.36 15.42L5.59 13.57L3.10 13.34L3.10 10.66L5.59 10.43L6.36 8.58L4.76 6.66L6.66 4.76L8.58 6.36z"/><circle cx="12" cy="12" r="2.8"/>',
    cong: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.300 2"/>',
    sua: '<path d="M14.500 6.500a4 4 0 015-1.500l-2.700 2.700.4 2.100 2.100.4L22 7.500a4.500 4.500 0 01-6 5.500l-7.300 7.300a2 2 0 01-2.900 0l-.6-.6a2 2 0 010-2.900L12.500 9.500a4.500 4.500 0 012-3z"/>',
    bh: '<path d="M12 3.500l7 2.500v5.500c0 4.300-2.900 7.400-7 9-4.100-1.600-7-4.700-7-9V6zM12 8.500v6M9 11.500h6"/>',
    tb: '<path d="M4 10v4h3l8 4.500v-13L7 10zM7 14l1.300 5h2.200l-1-3.600M18 9.500a3.600 3.600 0 010 5"/>',
    td: '<circle cx="9.500" cy="8.300" r="3.300"/><path d="M3.500 19c0-3.500 2.600-5.800 6-5.800 1.700 0 3.200.6 4.300 1.600M18 13.500v6M15 16.500h6"/>',
  };
  const nut = (o, ten, mau, hinh, chung, mo) => ({ o, ten, mau, hinh: H[hinh] || '', chung: !!chung, mo, ...(mo === 'check-ve' ? { hinhDs: [H.ve, H.tau, H.ks] } : {}) });

  // Kiểu xếp. Cột 1, 2 bên trái mạch bê tông, cột 3, 4 bên phải. Chữ đứng trước dấu hai chấm là cỡ khối: to, rong, vua, nho (cao bằng nửa), dung1 và dung2 (hai nửa chẻ dọc của cột 1, 3), dung3 và dung4 (của cột 2, 4); sau là cột bắt đầu
  const N = 'var(--nua)', K = 'var(--khe)', R = 'var(--khe-ron)', O = 'var(--o)', COT = ' / 1fr 1fr var(--khe-ron) 1fr 1fr',
    COT8 = ' / minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr) var(--khe-ron) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr)';   // mỗi cột chẻ dọc được làm hai; ở đây không dùng được repeat()
  const PHONG = {
    'trong-hanh-chinh': {
      ten: 'Phòng Tổ chức - Hành chính - Tổng hợp', nhan: /hanh chinh|tong hop|tchc/,
      nut: [
        nut('lct', '', 'xi-mang', '', 1, 'htb'), nut('ks', '', 'khong-mau', '', 1), nut('tau', '', 'khong-mau', '', 1),
        nut('ve', 'Check giá vé', 'hanh-chinh', 've', 1, 'check-ve'), nut('ctp', 'Công tác phí', 'xi-mang', 'ctp'), nut('lich', 'Sinh nhật trong tháng', 'cong-van', 'sn', 0, 'sn'),
        nut('xe', 'Đăng ký xe', 'thanh-toan', 'xe', 1), nut('phep', 'Nghỉ phép', 'trinh-ky', 'phep', 1, 'phep'), nut('su', 'Hồ sơ nhân sự', 'giao-viec', 'su'), nut('cong', 'Chấm công', 'thanh-toan', 'cong', 1, 'cong'),
        nut('t1', '', 'khong-mau', ''), nut('t2', '', 'khong-mau', ''),   // t1 đến t5 là nút trống, đặt tên sau
        nut('vpp', 'Văn phòng phẩm', 'ke-toan', 'vpp', 1, 'vpp'), nut('sua', 'Báo sửa chữa', 'xang-dau', 'sua', 1), nut('cd', 'Cài đặt', 'cai-dat', 'cd', 0, 'cd'),
        nut('t3', '', 'khong-mau', ''), nut('bh', 'Bảo hiểm', 'ke-toan', 'bh'), nut('t4', '', 'khong-mau', ''), nut('tb', 'Thông báo chung', 'cong-van', 'tb', 0, 'tb'), nut('t5', '', 'khong-mau', ''), nut('td', 'Tuyển dụng', 'thanh-toan', 'td'),
      ],
      du: { kieu: 'bon', luoi: `"lct lct ks ks . lich lich lich lich" ${N} "lct lct . . . lich lich lich lich" ${K} "lct lct tau tau . lich lich lich lich" ${N} "lct lct . . . . . . ." ${K} "lct lct ve ve . xe xe t1 t2" ${N} "lct lct . . . xe xe t1 t2" ${K} "lct lct ctp ctp . xe xe t1 t2" ${N} ". . . . . . . . ." ${R} "su cong phep phep . vpp sua cd cd" ${O} ". . . . . . . . ." ${K} "t3 t3 bh t4 . tb tb t5 td" ${O}${COT8}`,
        co: { lct: 'to:1', ks: 'nho:2', tau: 'nho:2', ve: 'nho:2', ctp: 'nho:2', lich: 'rong', xe: 'vua:3', t1: 'dung3', t2: 'dung4', su: 'dung1', cong: 'dung2', phep: 'vua:2', vpp: 'dung1', sua: 'dung2', cd: 'vua:4', t3: 'vua:1', bh: 'dung3', t4: 'dung4', tb: 'vua:3', t5: 'dung3', td: 'dung4' } },
    },
    'trong-xi-mang': { ten: 'Phòng Kinh doanh Xi măng', nhan: /xi mang/ },
    'trong-xang-dau': { ten: 'Phòng Kinh doanh Xăng dầu', nhan: /xang dau/ },
    'trong-ke-toan': { ten: 'Phòng Tài chính - Kế toán', nhan: /ke toan|tai chinh/ },
  };
  // Phòng chưa có tính năng riêng: các nút dùng chung nằm đúng chỗ như ở phòng Hành chính, ô còn lại là nước trong. Phòng nào có tính năng thì khai nut và du riêng
  const HC = PHONG['trong-hanh-chinh'], DUNG_CHUNG = ['lct', 'xe', 'phep', 'vpp', 'sua', 'cong'];
  Object.values(PHONG).forEach((p) => { if (!p.nut) Object.assign(p, { du: HC.du, nut: HC.nut.map((n) => (DUNG_CHUNG.includes(n.o) ? { ...n } : nut(n.o, '', 'khong-mau', '', n.o === 'tb' ? 0 : 1))) }); });

  const boDau = (s) => String(s || '').toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');
  // Ai mở được nút nội bộ của một phòng: người của phòng đó (theo tên phòng ban trong Cài đặt), quản trị,
  // quản lý trên cấp phòng (cấp 0 đến 2, dù có ghi phòng nào), và trưởng phó phòng chưa được xếp phòng
  window.moDuocPhong = (ma, nguoi, tenPhong) => {
    const p = PHONG[ma]; if (!p || !nguoi || nguoi.active === false) return false;
    if (nguoi.role === 'admin') return true;
    const ten = boDau(tenPhong).trim(); if (p.nhan.test(ten)) return true;
    const cap = nguoi.level === '' || nguoi.level == null ? 99 : Number(nguoi.level);
    return cap <= 2 || (cap <= 4 && !ten);
  };
  // Những gì cần để vẽ phòng, nút nào moDuoc(nút) trả về sai thì giấu tên, hình, màu; null nếu mã không phải phòng
  window.xemPhong = (ma, moDuoc) => {
    const p = PHONG[ma]; if (!p) return null;
    const nut = p.nut.map((n) => { const [co, cot] = p.du.co[n.o].split(':'); return { ...n, ...(moDuoc(n) ? null : { ten: '', hinh: '', mau: 'khong-mau', kin: true }), lop: co + (cot ? (cot % 2 ? ' trai' : ' phai') : '') }; });
    return { ten: p.ten, luoi: p.du.luoi, kieu: p.du.kieu || '', nut, khoa: ma + nut.map((n) => (n.kin ? 1 : 0)).join('') };   // khoa đổi thì vẽ lại cả lưới
  };
  window.xemCheckGiaVe = () => ({
    ten: 'Check giá vé',
    kieu: 'ba',
    luoi: '"ve tau ks" var(--o) / 1fr 1fr 1fr',
    khoa: 'check-gia-ve-3',
    nut: [
      { ...nut('ve', 'Tra vé máy bay', 'hanh-chinh', 've', 1, 've'), lop: 'vua' },
      { ...nut('tau', 'Tra vé tàu - xe', 'ke-toan', 'tau', 1, 'tau'), lop: 'vua' },
      { ...nut('ks', 'Tra khách sạn', 'giao-viec', 'ks', 1, 'ks'), lop: 'vua' },
    ],
  });
  window.xemDuAn = () => ({
    ten: 'Dự Án',
    kieu: 'duan',
    luoi: '"tao thamgia" var(--o) ". ." var(--khe-ron) "duyet setup" var(--o) / 1fr 1fr',
    khoa: 'du-an-4',
    nut: [
      { ...nut('tao', 'Tạo dự án', 'hanh-chinh', 'td', 1, 'da-tao'), lop: 'vua' },
      { ...nut('thamgia', 'Nhận tự tham gia', 'cong-van', 'su', 1, 'da-thamgia'), lop: 'vua' },
      { ...nut('duyet', 'Người duyệt & Dự án', 'trinh-ky', 'bh', 1, 'da-duyet'), lop: 'vua' },
      { ...nut('setup', 'Setup dự án', 'cai-dat', 'cd', 1, 'da-setup'), lop: 'vua' },
    ],
  });
})();
