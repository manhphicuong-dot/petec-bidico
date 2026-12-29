// Nơi đi, nơi đến, đường link và cách đọc câu cho hai trang Tra khách sạn, Tra vé tàu xe.
// Dùng chung cho trang nhập (di-lai/index.html) và khung xem trong Index.html. Cần nạp ve-may-bay/duong-link.js và ve-may-bay/doc-cau.js trước.
(function (g) {
  const node = typeof module === 'object' && module.exports;
  const V = node ? { ...require('../ve-may-bay/duong-link'), ...require('../ve-may-bay/doc-cau') } : g.VeMayBay;
  const boDau = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  const NGAY = /^\d{4}-\d\d-\d\d$/;

  // ---------- TÀU, XE: số là mã tỉnh của Vexere (đã dò tên từng mã 28/12/2026, theo 63 tỉnh cũ). ga: tỉnh có ga tàu khách
  // [tên hiện, tên gọi khác nhận trong câu, ga]
  const TINH = {
    1: ['An Giang (Long Xuyên)', 'an giang|long xuyên|châu đốc'], 2: ['Bà Rịa - Vũng Tàu', 'bà rịa - vũng tàu|bà rịa vũng tàu|vũng tàu|bà rịa'], 3: ['Bắc Giang', 'bắc giang', 1], 4: ['Bắc Kạn', 'bắc kạn'],
    5: ['Bạc Liêu', 'bạc liêu'], 6: ['Bắc Ninh', 'bắc ninh', 1], 7: ['Bến Tre', 'bến tre'], 8: ['Bình Định (Quy Nhơn)', 'bình định|quy nhơn|qui nhơn|diêu trì|bồng sơn|hoài nhơn|an nhơn|phù cát|phù mỹ|tây sơn', 1],
    9: ['Bình Dương', 'bình dương|thủ dầu một|dĩ an', 1], 10: ['Bình Phước (Đồng Xoài)', 'bình phước|đồng xoài'], 11: ['Bình Thuận (Phan Thiết)', 'bình thuận|phan thiết|mũi né', 1], 12: ['Cà Mau', 'cà mau'],
    13: ['Cần Thơ', 'cần thơ'], 14: ['Cao Bằng', 'cao bằng'], 15: ['Đà Nẵng', 'đà nẵng|đn', 1], 16: ['Đắk Lắk (Buôn Ma Thuột)', 'đắk lắk|đắc lắc|buôn ma thuột|buôn mê thuột|ban mê thuột|bmt'],
    17: ['Đắk Nông (Gia Nghĩa)', 'đắk nông|đắc nông|gia nghĩa'], 18: ['Điện Biên', 'điện biên phủ|điện biên'], 19: ['Đồng Nai (Biên Hòa)', 'đồng nai|biên hòa|long khánh', 1], 20: ['Đồng Tháp (Cao Lãnh)', 'đồng tháp|cao lãnh|sa đéc'],
    21: ['Gia Lai (Pleiku)', 'gia lai|pleiku|plei ku|an khê'], 22: ['Hà Giang', 'hà giang'], 23: ['Hà Nam (Phủ Lý)', 'hà nam|phủ lý', 1], 24: ['Hà Nội', 'hà nội|hn', 1], 25: ['Hà Tĩnh', 'hà tĩnh|hương phố', 1],
    26: ['Hải Dương', 'hải dương', 1], 27: ['Hải Phòng', 'hải phòng', 1], 28: ['Hậu Giang (Vị Thanh)', 'hậu giang|vị thanh'], 29: ['TP. Hồ Chí Minh', 'thành phố hồ chí minh|tp hồ chí minh|tp. hồ chí minh|hồ chí minh|tp hcm|tp. hcm|hcm|sài gòn|sg', 1],
    30: ['Hòa Bình', 'hòa bình'], 31: ['Hưng Yên', 'hưng yên', 1], 32: ['Khánh Hòa (Nha Trang)', 'khánh hòa|nha trang|cam ranh|ninh hòa', 1], 33: ['Kiên Giang (Rạch Giá)', 'kiên giang|rạch giá|hà tiên'], 34: ['Kon Tum', 'kon tum'],
    35: ['Lai Châu', 'lai châu'], 36: ['Lâm Đồng (Đà Lạt)', 'lâm đồng|đà lạt|bảo lộc'], 37: ['Lạng Sơn', 'lạng sơn', 1], 38: ['Lào Cai (Sa Pa)', 'lào cai|sa pa|sapa', 1], 39: ['Long An (Tân An)', 'long an|tân an'], 40: ['Nam Định', 'nam định', 1],
    41: ['Nghệ An (Vinh)', 'nghệ an|vinh', 1], 42: ['Ninh Bình', 'ninh bình', 1], 43: ['Ninh Thuận (Phan Rang)', 'ninh thuận|phan rang|tháp chàm', 1], 44: ['Phú Thọ (Việt Trì)', 'phú thọ|việt trì', 1], 45: ['Phú Yên (Tuy Hòa)', 'phú yên|tuy hòa', 1],
    46: ['Quảng Bình (Đồng Hới)', 'quảng bình|đồng hới', 1], 47: ['Quảng Nam (Tam Kỳ, Hội An)', 'quảng nam|tam kỳ|hội an', 1], 48: ['Quảng Ngãi', 'quảng ngãi|đức phổ', 1], 49: ['Quảng Ninh (Hạ Long)', 'quảng ninh|hạ long|móng cái|cẩm phả'],
    50: ['Quảng Trị (Đông Hà)', 'quảng trị|đông hà', 1], 51: ['Sóc Trăng', 'sóc trăng'], 52: ['Sơn La', 'sơn la'], 53: ['Tây Ninh', 'tây ninh'], 54: ['Thái Bình', 'thái bình'], 55: ['Thái Nguyên', 'thái nguyên'],
    56: ['Thanh Hóa', 'thanh hóa', 1], 57: ['Huế', 'thừa thiên huế|huế', 1], 58: ['Tiền Giang (Mỹ Tho)', 'tiền giang|mỹ tho'], 59: ['Trà Vinh', 'trà vinh'], 60: ['Tuyên Quang', 'tuyên quang'], 61: ['Vĩnh Long', 'vĩnh long'],
    62: ['Vĩnh Phúc (Vĩnh Yên)', 'vĩnh phúc|vĩnh yên', 1], 63: ['Yên Bái', 'yên bái', 1]
  };
  const TEN = Object.fromEntries(Object.entries(TINH).map(([m, t]) => [m, t[0]]));
  const coGa = (m) => !!(TINH[m] && TINH[m][2]);

  // Mỗi lượt là một chiều riêng. l = { loai: 'tau' | 'xe', di, den, ngay }
  function linkTauXe(l) {
    if (!l || !Object.hasOwn(TINH, l.di) || !Object.hasOwn(TINH, l.den) || String(l.di) === String(l.den) || !NGAY.test(l.ngay)) return '';
    if (l.loai === 'tau') return coGa(l.di) && coGa(l.den) ? `https://vexere.com/vn/ve-tau-hoa/dat-ve-tau.vi?from=${l.di}_area&to=${l.den}_area&from_station=&to_station=&date%5Bdepart%5D=${l.ngay}&passenger%5Badt%5D=1` : '';
    const chu = (m) => boDau(TEN[m].toLowerCase()).replace(/ \(.*/, '').replace(/[^a-z]+/g, '-');
    return `https://vexere.com/vi-VN/ve-xe-khach-tu-${chu(l.di)}-di-${chu(l.den)}-1${l.di}t1${l.den}1.html?date=${l.ngay.split('-').reverse().join('-')}`;
  }
  const tu = (ds) => new RegExp('(?<!\\p{L})(?:' + ds + ')(?!\\p{L})', 'u');
  const TAU = tu('ve tau|(?<!vung )tau (?:hoa|lua|se\\d*|di|ra|vao|ve|tu|nhanh)|di tau|xe lua|duong sat|ga tau|dsvn');
  const XE = tu('ve xe|xe (?:khach|giuong nam|limousine|di|do|ghe)|limousine|giuong nam|phuong trang|di xe');
  const loaiTauXe = (cau) => { const k = boDau(String(cau || '').normalize('NFC').toLowerCase()); return TAU.test(k) ? 'tau' : XE.test(k) ? 'xe' : ''; };
  const BO_TAU_XE = V.docCau && { noi: V.xepTen(Object.fromEntries(Object.entries(TINH).map(([m, t]) => [m, t[1]]))), ma: {}, khat: new Set(['vinh', 'huế']), boQua: /ve (?:tau|xe)(?: (?:hoa|lua))?|tau (?:hoa|lua)|xe (?:lua|khach|giuong nam|limousine|do)|limousine|giuong nam|ghe (?:ngoi|mem)|(?<![a-z])(?:tau|xe|ga|ben)(?![a-z])/g };
  function docTauXe(cau, homNay) {
    const kq = V.docCau(cau, homNay, BO_TAU_XE);
    return { di: kq.di, den: kq.den, ngayDi: kq.ngayDi, ngayVe: kq.ngayVe, thieu: kq.thieu, chac: kq.chac, loai: loaiTauXe(cau) };
  }

  // ---------- KHÁCH SẠN
  // Google không còn nhận tên một số thành phố đã bỏ khi sáp nhập (Đà Lạt, Vinh, Phan Rang, các quận...), và lặng lẽ hiện khách sạn quanh chỗ người dùng.
  // Các chữ bên phải là cách hỏi đã thử ra đúng nơi ngày 28/12/2026. Nơi để '' là hỏi thẳng tên cũng đúng.
  const THANH_PHO = {
    'Sài Gòn': 'gần chợ Bến Thành', 'Hà Nội': '', 'Đà Nẵng': 'gần cầu Rồng Đà Nẵng', 'Quy Nhơn': '', 'Nha Trang': '', 'Đà Lạt': 'gần chợ Đà Lạt', 'Huế': '', 'Hội An': 'gần chùa Cầu Hội An', 'Vũng Tàu': '', 'Phú Quốc': '', 'Hải Phòng': '', 'Hạ Long': '',
    'Cần Thơ': '', 'Buôn Ma Thuột': '', 'Pleiku': '', 'Kon Tum': '', 'Tuy Hòa': '', 'Quảng Ngãi': '', 'Tam Kỳ': 'gần chợ Tam Kỳ', 'Vinh': 'gần ga Vinh', 'Hà Tĩnh': '', 'Đồng Hới': '', 'Đông Hà': '', 'Thanh Hóa': '', 'Sầm Sơn': 'gần chợ Sầm Sơn', 'Ninh Bình': '',
    'Phan Thiết': '', 'Mũi Né': '', 'Phan Rang': 'gần chợ Phan Rang', 'Cam Ranh': '', 'Biên Hòa': 'gần chợ Biên Hòa', 'Thủ Dầu Một': '', 'Tây Ninh': '', 'Bảo Lộc': 'gần chợ Bảo Lộc', 'Gia Nghĩa': '', 'Hoài Nhơn': '', 'An Nhơn': '', 'An Khê': '',
    'Tân An': '', 'Mỹ Tho': '', 'Bến Tre': '', 'Trà Vinh': '', 'Vĩnh Long': '', 'Cao Lãnh': '', 'Sa Đéc': '', 'Long Xuyên': '', 'Châu Đốc': '', 'Rạch Giá': '', 'Hà Tiên': '', 'Vị Thanh': 'gần chợ Vị Thanh', 'Sóc Trăng': 'gần chợ Sóc Trăng', 'Bạc Liêu': '', 'Cà Mau': '', 'Côn Đảo': '',
    'Nam Định': '', 'Phủ Lý': '', 'Thái Bình': 'gần Vincom Thái Bình', 'Hưng Yên': '', 'Hải Dương': '', 'Bắc Ninh': '', 'Bắc Giang': '', 'Lạng Sơn': '', 'Móng Cái': 'gần chợ Móng Cái', 'Cao Bằng': '', 'Hà Giang': 'gần chợ Hà Giang', 'Tuyên Quang': '', 'Thái Nguyên': '', 'Việt Trì': '', 'Vĩnh Yên': '', 'Yên Bái': '', 'Lào Cai': '', 'Sa Pa': '', 'Điện Biên Phủ': '', 'Sơn La': ''
  };
  const GOI_KHAC = { 'tp hcm': 'Sài Gòn', 'tp. hcm': 'Sài Gòn', hcm: 'Sài Gòn', sg: 'Sài Gòn', 'ho chi minh': 'Sài Gòn', 'tp ho chi minh': 'Sài Gòn', 'tp. ho chi minh': 'Sài Gòn', 'thanh pho ho chi minh': 'Sài Gòn', 'trung tam sai gon': 'Sài Gòn', hn: 'Hà Nội', 'binh dinh': 'Quy Nhơn', 'qui nhon': 'Quy Nhơn', 'thanh pho quy nhon': 'Quy Nhơn', 'nghe an': 'Vinh', 'lam dong': 'Đà Lạt', 'phu yen': 'Tuy Hòa', 'khanh hoa': 'Nha Trang', 'binh thuan': 'Phan Thiết', 'ninh thuan': 'Phan Rang', 'gia lai': 'Pleiku', 'dak lak': 'Buôn Ma Thuột', 'buon me thuot': 'Buôn Ma Thuột', 'dong nai': 'Biên Hòa', 'binh duong': 'Thủ Dầu Một', 'quang binh': 'Đồng Hới', 'quang nam': 'Tam Kỳ', 'quang tri': 'Đông Hà', 'quang ninh': 'Hạ Long', sapa: 'Sa Pa', 'dien bien': 'Điện Biên Phủ' };
  const QUAN = { 1: 'gần chợ Bến Thành', 3: 'gần hồ Con Rùa', 5: 'gần chợ An Đông', 7: 'gần Crescent Mall', 'binh thanh': 'gần chợ Bà Chiểu', 'tan binh': 'gần sân bay Tân Sơn Nhất', 'thu duc': 'gần chợ Thủ Đức', 'go vap': 'gần chợ Gò Vấp' };
  const TRA_TEN = Object.fromEntries(Object.keys(THANH_PHO).map((t) => [boDau(t.toLowerCase()), t]));
  // Tên người dùng gõ thành cách hỏi Google. biet = true khi là nơi đã thử
  function hoiGoogle(noi) {
    const n = String(noi || '').normalize('NFC').replace(/\s+/g, ' ').trim(), k = boDau(n.toLowerCase()), ten = TRA_TEN[k] || GOI_KHAC[k];
    if (ten) return { chu: THANH_PHO[ten] || ten, biet: true };
    const q = /^(?:quan |q\.? ?)?(\d{1,2}|binh thanh|tan binh|thu duc|go vap)(?:,? (?:sai gon|(?:tp\.? |thanh pho )?(?:hcm|ho chi minh)))?$/.exec(k);
    if (q && Object.hasOwn(QUAN, q[1]) && k !== q[1].replace(/\D/g, '')) return { chu: QUAN[q[1]], biet: true };
    return { chu: n, biet: false };
  }
  // Ngày trong link Google Khách sạn nằm trong tham số ts (protobuf, mã base64)
  function maNgay(a, b) {
    const so = (n) => { const o = []; while (n > 127) { o.push((n & 127) | 128); n >>= 7; } o.push(n); return o; };
    const ngay = (s) => { const [y, m, d] = s.split('-').map(Number), r = [8, ...so(y), 16, m, 24, d]; return [r.length, ...r]; };
    const n = [10, ...ngay(a), 18, ...ngay(b), 24, ...so(soDem(a, b))], gd = [18, n.length, ...n, 50, 2, 8, 1];
    return btoa(String.fromCharCode(8, 1, 26, gd.length + 6, 10, 2, 26, 0, 18, gd.length, ...gd)).replace(/=+$/, '');
  }
  const soDem = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
  // l = { noi, sao, ngay, ra }
  function linkKhachSan(l) {
    if (!l || !String(l.noi || '').trim() || !NGAY.test(l.ngay) || !NGAY.test(l.ra) || soDem(l.ngay, l.ra) < 1 || soDem(l.ngay, l.ra) > 30) return '';
    const sao = /^[1-5]$/.test(l.sao) ? l.sao + ' sao ' : '';
    return 'https://www.google.com/travel/search?q=' + encodeURIComponent(`khách sạn ${sao}${hoiGoogle(l.noi).chu}`) + '&hl=vi&gl=VN&curr=VND&ts=' + encodeURIComponent(maNgay(l.ngay, l.ra));
  }
  // So nơi Google đang hiện (tên trang) với nơi đã hỏi. null: tên trang chưa nói gì. '': đúng nơi. Còn lại là câu báo
  function soiKhachSan(tenTrang, l) {
    const m = /^Tìm phòng ở (.+?)\s+[–-]\s+khách sạn/.exec(String(tenTrang || '').normalize('NFC'));
    if (!m) return null;
    const h = hoiGoogle(l.noi), am = (s) => boDau(s.toLowerCase()).split(/[^a-z0-9]+/).filter((x) => x && !/^(gan|cho|ga|cau|thanh|pho|tinh|quan|phuong|xa|duong|khach|san|sao|trung|tam|benh|vien|truong)$/.test(x));
    const noi = am(m[1].split(',')[0]), hoi = new Set([...am(h.chu), ...am(l.noi), ...(/sai gon|hcm/.test(boDau(l.noi.toLowerCase())) ? ['ho', 'chi', 'minh'] : [])]);
    const trung = noi.filter((x) => hoi.has(x)).length;
    if (!noi.length || trung >= Math.min(h.biet ? 1 : 2, noi.length)) return '';
    return `Cẩn thận: Google không nhận ra "${l.noi}" nên đang hiện khách sạn ở ${m[1]}. Bấm X rồi ghi rõ hơn, ví dụ: gần chợ ${l.noi.replace(/^gần (chợ )?/i, '')}.`;
  }
  // Đọc câu: "khách sạn 4 sao Quy Nhơn thứ 3 tuần sau 2 đêm" thành nơi ở, hạng sao, ngày nhận, ngày trả
  const DEM = { mot: 1, hai: 2, ba: 3, bon: 4, nam: 5, sau: 6, bay: 7 };
  const BO_KS = { noi: [], ma: {}, khat: new Set(), boQua: null };
  const RAC_DAU = 'cho (?:tôi|mình|em|anh|chị|sếp)|sếp|cho(?= (?:\\d+|một|hai|ba|bốn) (?:người|khách))|giúp(?: tôi| mình)?|giùm|đặt|tìm|tra|xem|kiếm|check|book|muốn|lấy|cần(?! thơ| giờ| giuộc)|giá|rẻ nhất|rẻ|bao nhiêu(?: tiền)?|nhận phòng|trả phòng|(?:\\d+|một|hai|ba|bốn) (?:phòng|người|khách)|(?<!hải )phòng|khách sạn|ks|hotel|nhà nghỉ|homestay|ở tại|ở|tại|đi công tác|công tác|đi|đến|tới|từ|về|ra|vào|ngày|lúc|hôm|nào|còn|không|nhé|với|khoảng|sáng|trưa|chiều|tối';
  const RAC = 'cho (?:toi|minh|em|anh|chi|sep)|sep|cho(?= (?:\\d+|mot|hai|ba|bon) (?:nguoi|khach))|giup(?: toi| minh)?|dat|tim|tra(?! vinh| bong| my)|xem|kiem|check|book|muon|can(?! tho| gio| giuoc)|gia(?! lai| nghia| lam)|re nhat|re|bao nhieu(?: tien)?|nhan phong|tra phong|(?:\\d+|mot|hai|ba|bon) (?:phong|nguoi|khach)|(?<!hai )phong(?! nha| dien)|khach san|ks|hotel|nha nghi|homestay|o tai|o|tai|di cong tac|cong tac|di(?! an)|den|toi|tu|ve|ra|vao|ngay|luc|hom|nao|con(?! dao)|khong|nhe|voi|khoang|sang|trua|chieu';
  function docKhachSan(cau, homNay = new Date()) {
    let c = String(cau || '').normalize('NFC').replace(/\s+/g, ' ').trim(), dem = 0, sao = '';
    const cat = (r, lam) => { const k = boDau(c.toLowerCase()), m = k.length === c.length && r.exec(k); if (m) { lam(m); c = c.slice(0, m.index) + ' ' + c.slice(m.index + m[0].length); } };
    cat(/(?<![\p{L}\d/])(?:(?:trong )?(?:\d{1,2}|mot|hai|ba|bon|nam) ngay )?(?:(?:o |trong )?)(\d{1,2}|mot|hai|ba|bon|nam|sau|bay) dem(?!\p{L})/u, (m) => { dem = DEM[m[1]] || +m[1]; });
    cat(/(?<![\p{L}\d])([1-5]) ?sao(?!\p{L})/u, (m) => { sao = m[1]; });
    const k = V.docCau(c, homNay, BO_KS), chu = [...k.goc].length === k.goc.length ? k.goc : '';
    let noi = chu.split('').map((x, i) => (k.che[i] === '#' ? '#' : x)).join('').replace(/#+/g, ' , ');
    const thap = noi.toLowerCase(), coDau = thap !== boDau(thap);
    noi = noi.replace(new RegExp('(?<!\\p{L})(?:' + (coDau ? RAC_DAU : RAC) + ')(?!\\p{L})', 'giu'), ' ').replace(/(?:^|[\s,])[-–](?=[\s,]|$)/g, ' ').replace(/[\s,]*,[\s,]*/g, ', ').replace(/\s+/g, ' ').replace(/^[\s,.:-]+|[\s,.:-]+$/g, '');
    let ngay = k.ngayDi, ra = k.ngayVe;
    if (!ngay && ra) { ngay = ra; ra = ''; }
    const cong = (s, n) => { const [y, m, d] = s.split('-').map(Number), x = new Date(y, m - 1, d + n); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
    if (ngay && dem) ra = cong(ngay, dem);
    if (ngay && ra && ra <= ngay) ra = '';
    return { noi, sao, ngay, ra, dem };
  }

  // ---------- Câu gõ ở ô Hỏi trợ lý AI thuộc trang nào. Câu về giấy tờ thì để cho hỏi đáp hồ sơ
  const KHAC_NUA = tu('cong no|khach hang|dai ly|phong chay|pccc|giay phep|chi phi|bao gia|thang nay xai|gui xe|dang ky xe|xe cong ty|xe bon');
  function trangCho(cau) {
    const c = String(cau || '').normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim(), k = boDau(c), coDau = c !== k;
    if (!c || V.VIEC_KHAC.test(k) || KHAC_NUA.test(k)) return '';
    if (coDau ? tu('khách sạn|nhà nghỉ|homestay|resort|hotel').test(c) : tu('khach san|nha nghi|homestay|resort|hotel').test(k)) return 'tra-khach-san';
    // Không dấu thì "ve xe", "ve tau" có thể là "về xe", "về tàu": chỉ nhận khi đi với chữ đặt, mua, giá hoặc chữ chỉ hướng
    if (coDau ? tu('vé (?:tàu|xe)(?! (?:tháng|máy))|tàu (?:hỏa|hoả|lửa)|xe lửa|xe khách|xe giường nằm|đi tàu').test(c) : tu('(?:dat|mua|gia|tra|tim|xem) (?:\\d+ )?ve (?:tau|xe)|ve (?:tau|xe) (?:di|tu|ra|vao|khach|hoa|lua|khu hoi)|tau hoa|tau lua|xe khach|xe giuong nam').test(k)) return 'tra-tau-xe';
    return '';
  }

  // Phần riêng của từng trang, đưa vào ganKhungVe (ve-may-bay/khung-ve.js)
  const KHUNG = {
    'tra-khach-san': { link: linkKhachSan, soiTen: soiKhachSan, phanVung: 'persist:khach-san', hang: { booking: 'https://www.booking.com/index.vi.html', agoda: 'https://www.agoda.com/vi-vn/', traveloka: 'https://www.traveloka.com/vi-vn/hotel' },
      chu: { tai: 'Đang tải khách sạn và giá...', loi: 'Chưa tải được giá phòng. Bạn kiểm tra mạng rồi bấm Xem giá lại nhé.', dau: 'Chọn nơi ở và ngày, hoặc gõ câu lệnh, rồi bấm Xem giá.' } },
    'tra-tau-xe': { link: linkTauXe, phanVung: 'persist:tau-xe', hang: { dsvn: 'https://dsvn.vn', vexere: 'https://vexere.com/vi-VN', futa: 'https://futabus.vn' },
      chu: { tai: 'Đang tải chuyến và giá...', trong: 'Vexere chưa trả về kết quả. Bạn bấm Xem giá để thử lại nhé.' } }
  };
  const ra = { TINH, TEN, coGa, THANH_PHO, hoiGoogle, linkTauXe, linkKhachSan, soiKhachSan, soDem, docTauXe, docKhachSan, trangCho, KHUNG };
  if (node) module.exports = ra; else g.DiLai = ra;
})(typeof window === 'object' ? window : globalThis);
