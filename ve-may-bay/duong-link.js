// Sân bay và đường link Google Flights. Dùng chung cho trang nhập và khung xem.
(function (g) {
  const SAN_BAY = {
    'Trong nước': { SGN: 'TP. Hồ Chí Minh', HAN: 'Hà Nội', DAD: 'Đà Nẵng', UIH: 'Quy Nhơn', CXR: 'Nha Trang (Cam Ranh)', PQC: 'Phú Quốc', HPH: 'Hải Phòng', VCA: 'Cần Thơ', HUI: 'Huế', VII: 'Vinh', DLI: 'Đà Lạt', BMV: 'Buôn Ma Thuột', PXU: 'Pleiku', VCL: 'Chu Lai', TBB: 'Tuy Hòa', VDH: 'Đồng Hới', THD: 'Thanh Hóa', VDO: 'Vân Đồn', DIN: 'Điện Biên', VCS: 'Côn Đảo', CAH: 'Cà Mau', VKG: 'Rạch Giá' },
    'Quốc tế': { BKK: 'Bangkok', SIN: 'Singapore', KUL: 'Kuala Lumpur', CGK: 'Jakarta', MNL: 'Manila', PNH: 'Phnom Penh', VTE: 'Viêng Chăn', HKG: 'Hồng Kông', TPE: 'Đài Bắc', CAN: 'Quảng Châu', PVG: 'Thượng Hải', PEK: 'Bắc Kinh', ICN: 'Seoul', TYO: 'Tokyo', KIX: 'Osaka', DEL: 'Delhi', DXB: 'Dubai', SYD: 'Sydney', PAR: 'Paris', FRA: 'Frankfurt', LON: 'London' }
  };
  const TEN = Object.assign({}, ...Object.values(SAN_BAY));
  // Mỗi lượt là một chiều riêng: tra khứ hồi thì Google bỏ trống giá của nhiều chuyến Vietjet
  // Nonstop: người dùng muốn luôn lọc sẵn chuyến bay thẳng
  function linkVe(l) {
    if (!l || !Object.hasOwn(TEN, l.di) || !Object.hasOwn(TEN, l.den) || l.di === l.den || !/^\d{4}-\d\d-\d\d$/.test(l.ngay)) return '';
    return 'https://www.google.com/travel/flights?q=' + encodeURIComponent(`Nonstop flights from ${l.di} to ${l.den} on ${l.ngay} one way`) + '&hl=vi&gl=VN&curr=VND';
  }
  // Câu gõ ở ô Hỏi trợ lý AI có phải hỏi vé máy bay không. Câu về giấy tờ (hóa đơn vé, công tác phí...) thì để cho hỏi đáp hồ sơ
  // Câu có dấu thì phân biệt "vé" với "về", "bay" với "bày"; câu gõ không dấu thì so theo chữ không dấu
  const boDau = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  const tu = (ds) => new RegExp('(?<!\\p{L})(' + ds + ')(?!\\p{L})', 'u');
  const NOI = Object.values(TEN).map((t) => boDau(t.toLowerCase()).replace(/ \(.*/, '').replace('tp. ', '')).join('|') + '|sai gon|binh dinh|cam ranh|nhat|han quoc|thai';
  const CO_DAU = tu('vé|đặt ve|máy bay|chuyến bay|(?<!sân )bay|flights?');
  // Không dấu thì "ve" có thể là "về", "bay" có thể là "bây giờ": chỉ nhận khi đi với chữ đặt, mua, giá hoặc tên nơi đến
  const KHONG_DAU = tu('(dat|mua|gia|san|book|check) (gia |cho toi |giup toi |cho minh |giup minh )?(\\d+ )?ve|ve (may bay|khu hoi|mot chieu|1 chieu)|may bay|chuyen bay|(?<!san )bay (di|tu|ra|vao|den|toi|sang|thang|khu hoi|' + NOI + ')|flights?');
  const VIEC_KHAC = tu('hop dong|cong van|hoa don|quyet dinh|to trinh|ho so|thanh toan|quyet toan|tam ung|chung tu|van ban|quy dinh|quy che|luat|nghi dinh|thong tu|dinh muc|cong tac phi|chinh sach|phieu|bao cao|tom tat|trinh bay'), VE_KHAC = tu('vé (tàu|xe|số|phạt)'), VE_KHAC_KD = tu('ve (tau|xe|so|phat)');
  function laCauVe(cau) {
    const c = String(cau || '').normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim(), k = boDau(c);
    if (VIEC_KHAC.test(k) || (c === k ? VE_KHAC_KD : VE_KHAC).test(c)) return false;
    return c === k ? KHONG_DAU.test(k) : CO_DAU.test(c);
  }
  const ra = { SAN_BAY, TEN, linkVe, laCauVe, VIEC_KHAC };
  if (typeof module === 'object' && module.exports) module.exports = ra; else g.VeMayBay = ra;
})(typeof window === 'object' ? window : globalThis);
