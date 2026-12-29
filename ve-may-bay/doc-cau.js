// Tự đọc câu tra vé, không cần AI: "thứ 3 tuần sau bay Quy Nhơn đi Sài Gòn" thành nơi đi, nơi đến, ngày.
// chac = true khi hiểu hết mọi chữ trong câu, lúc đó tra luôn khỏi chờ AI. Còn lại AI đọc trước, phần này dùng khi AI không trả lời.
(function (g) {
  const V = typeof module === 'object' && module.exports ? require('./duong-link') : g.VeMayBay;
  const NOI = {
    SGN: 'thành phố hồ chí minh|tp hồ chí minh|tp. hồ chí minh|hồ chí minh|tp hcm|tp. hcm|hcm|sài gòn|sg|tân sơn nhất', HAN: 'hà nội|hn|nội bài', DAD: 'đà nẵng|đn', UIH: 'quy nhơn|qui nhơn|bình định|phù cát',
    CXR: 'nha trang|cam ranh|khánh hòa', PQC: 'phú quốc', HPH: 'hải phòng|cát bi', VCA: 'cần thơ', HUI: 'huế|phú bài', VII: 'vinh|nghệ an', DLI: 'đà lạt|lâm đồng|liên khương',
    BMV: 'buôn ma thuột|buôn mê thuột|ban mê thuột|bmt|đắk lắk|đắc lắc', PXU: 'pleiku|plei ku|pleicu|gia lai', VCL: 'chu lai|quảng nam|tam kỳ|quảng ngãi', TBB: 'tuy hòa|phú yên', VDH: 'đồng hới|quảng bình',
    THD: 'thanh hóa|thọ xuân', VDO: 'vân đồn|quảng ninh|hạ long', DIN: 'điện biên', VCS: 'côn đảo', CAH: 'cà mau', VKG: 'rạch giá|kiên giang',
    BKK: 'bangkok|băng cốc|thái lan', SIN: 'singapore|sing', KUL: 'kuala lumpur|malaysia', CGK: 'jakarta|indonesia', MNL: 'manila|philippines', PNH: 'phnom penh|nam vang|campuchia', VTE: 'viêng chăn|vientiane|lào',
    HKG: 'hồng kông|hong kong', TPE: 'đài bắc|đài loan|taipei', CAN: 'quảng châu', PVG: 'thượng hải', PEK: 'bắc kinh', ICN: 'seoul|hàn quốc|incheon', TYO: 'tokyo|nhật bản|nhật', KIX: 'osaka', DEL: 'new delhi|delhi|ấn độ',
    DXB: 'dubai', SYD: 'sydney', PAR: 'paris', FRA: 'frankfurt', LON: 'london|luân đôn'
  };
  // Bỏ dấu dễ thành chữ khác (rẻ nhất, lao động, vịnh), nên câu có dấu thì phải viết đúng dấu
  const KHAT = new Set(['nhật', 'lào', 'vinh', 'huế', 'sing']);
  const boDau = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  const xepTen = (noi) => Object.entries(noi).flatMap(([ma, ds]) => ds.split('|').map((t) => ({ ma, t }))).sort((a, b) => b.t.length - a.t.length);
  // Bộ tên nơi của trang Tra vé máy bay. Trang Tra vé tàu xe và Tra khách sạn (di-lai/noi.js) đưa bộ khác vào: noi là danh sách từ xepTen, ma là mã viết hoa nhận trong câu, boQua là các chữ hiểu được nhưng không cần
  const MAY_BAY = { noi: xepTen(NOI), ma: V.TEN, khat: KHAT, boQua: null };
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const THU = { hai: 2, ba: 3, tu: 4, nam: 5, sau: 6, bay: 7 };
  const DEM = 'sang|trua|chieu|toi|dem|khuya';

  function docCau(cauVao, homNay = new Date(), bo = MAY_BAY) {
    const goc = String(cauVao || '').normalize('NFC').replace(/[;,]/g, ' , ').replace(/[\s!?]+/g, ' ').trim();
    const c = goc.toLowerCase(), k0 = boDau(c), coDau = c !== k0;
    const N = (n) => new Date(homNay.getFullYear(), homNay.getMonth(), homNay.getDate() + n), nay = iso(N(0));
    const kq = { di: '', den: '', ngayDi: '', ngayVe: '' };
    if (k0.length !== c.length) return { ...kq, thieu: ['nơi đi', 'nơi đến', 'ngày đi'], chac: false, goc, che: k0 };
    let k = k0, chac = true;
    const xoa = (i, n, chu) => { k = k.slice(0, i) + chu.repeat(n) + k.slice(i + n); };

    // Ngày: tìm từ cách viết đầy đủ tới cách viết gọn, chỗ nào đọc rồi thì che đi
    const ngay = [], dauTuan = -((homNay.getDay() + 6) % 7);
    const tim = (mau, lam) => {
      const r = new RegExp('(?<![\\p{L}\\d/])(?:' + mau + ')(?![\\p{L}\\d/])', 'gu');
      for (const m of [...k.matchAll(r)]) {
        const d = lam(m, c.slice(m.index, m.index + m[0].length));
        if (d === undefined) continue;
        for (const x of [].concat(d)) if (x) ngay.push({ i: m.index, het: m.index + m[0].length, ...x }); else chac = false;
        xoa(m.index, m[0].length, '#');
      }
    };
    const that = (y, m, d) => { const x = new Date(y, m - 1, d); return x.getMonth() === m - 1 && x.getDate() === d ? x : null; };
    const theoNgay = (d, m, y) => {
      if (y) { const x = that(y < 100 ? 2000 + y : y, m, d); return x && iso(x) >= nay ? { n: iso(x) } : null; }
      for (const nam of [homNay.getFullYear(), homNay.getFullYear() + 1]) { const x = that(nam, m, d); if (x && iso(x) >= nay) return { n: iso(x), xoay: 'nam' }; }
      return null;
    };
    const thangSau = () => { const x = new Date(homNay.getFullYear(), homNay.getMonth() + 1, 1); return [x.getFullYear(), x.getMonth() + 1]; };
    tim('(?:tu )?(?:ngay )?(\\d{1,2}) ?(?:-|den|toi) ?(?:ngay )?(\\d{1,2}) ?(?:/|thang ?) ?(\\d{1,2})', (m) => +m[1] < +m[2] ? [theoNgay(+m[1], +m[3]), theoNgay(+m[2], +m[3])] : undefined);
    tim('(?:ngay |hom )?(\\d{1,2}) ?[/.-] ?(\\d{1,2})(?: ?[/.-] ?(\\d{4}|\\d{2}))?', (m) => +m[2] < 13 && +m[1] < 32 ? theoNgay(+m[1], +m[2], +m[3]) : undefined);
    tim('(?:ngay |hom |mung )?(\\d{1,2}) ?thang ?(\\d{1,2})(?: ?nam ?(\\d{4}))?', (m) => theoNgay(+m[1], +m[2], +m[3]));
    tim('(?:ngay |hom )?(\\d{1,2}) thang (sau|toi|nay)', (m) => { const [y, t] = m[2] === 'nay' ? [homNay.getFullYear(), homNay.getMonth() + 1] : thangSau(), x = that(y, t, +m[1]); return x && iso(x) >= nay ? { n: iso(x) } : null; });
    tim('(dau|giua) thang (\\d{1,2}|sau|toi)', (m) => { const d = m[1] === 'dau' ? 1 : 15; if (/\d/.test(m[2])) return theoNgay(d, +m[2]); const [y, t] = thangSau(); return { n: iso(new Date(y, t - 1, d)) }; });
    // Thứ trong tuần: không nói tuần nào thì lấy lần tới gần nhất
    const thu = (so, tuan) => {
      const o = so === 'cn' || so === 'chu nhat' ? 8 : THU[so] || +so, lech = dauTuan + o - 2;
      if (/sau|toi/.test(tuan || '')) return { n: iso(N(lech + 7)) };
      if (/nay/.test(tuan || '')) return lech >= 0 ? { n: iso(N(lech)) } : null;
      if (!lech) chac = false;
      return { n: iso(N(lech < 0 ? lech + 7 : lech)), xoay: 'tuan' };
    };
    const SO = '(?:thu ?(hai|ba|tu|nam|sau|bay|[2-7])|t([2-7])|(cn|chu nhat))';
    tim('(?:' + DEM + ')? ?(tuan (?:sau|toi|nay)) (?:vao )?(?:ngay )?' + SO, (m) => new RegExp(SO + ' $').test(k.slice(0, m.index)) ? undefined : thu(m[2] || m[3] || m[4], m[1]));
    tim('(?:ngay )?' + SO + '(?: (tuan (?:sau|toi|nay)|nay))?', (m) => thu(m[1] || m[2] || m[3], m[4]));
    tim('cuoi tuan(?: (nay|sau|toi))?', (m) => ({ n: iso(N(Math.max(0, dauTuan + 5) + (/sau|toi/.test(m[1] || '') ? 7 : 0))) }));
    tim('(\\d{1,2}|hai|ba|bon|nam) (ngay|tuan) nua', (m) => ({ n: iso(N((+m[1] || { hai: 2, ba: 3, bon: 4, nam: 5 }[m[1]]) * (m[2] === 'tuan' ? 7 : 1))) }));
    tim('(?:ngay |hom )(?:kia|mot|mốt)|mot|kia', (m, that0) => /ngay|hom|kia/.test(m[0]) || that0 === 'mốt' ? { n: iso(N(2)) } : undefined);
    tim('(?:ngay |hom |(?:' + DEM + ') )?mai', () => ({ n: iso(N(1)) }));
    tim('hom nay|(?:' + DEM + ') nay|bay gio|ngay bay gio', () => ({ n: nay }));
    tim('(?:trong )?tuan (?:sau|toi)', () => { chac = false; return { n: iso(N(dauTuan + 7)) }; });
    tim('(?:trong )?thang (sau|toi|\\d{1,2})', (m) => { chac = false; if (/\d/.test(m[1])) return theoNgay(1, +m[1]); const [y, t] = thangSau(); return { n: iso(new Date(y, t - 1, 1)) }; });
    tim('(?:ngay |mung )(\\d{1,2})', (m) => { for (let i = 0; i < 62; i++) if (N(i).getDate() === +m[1]) return { n: iso(N(i)), xoay: 'thang' }; return null; });

    // Nơi: mã sân bay viết hoa, hoặc tên có dấu, không dấu, viết liền
    const noi = [];
    for (const m of goc.matchAll(/(?<!\p{L})[A-Z]{3}(?!\p{L})/gu)) if (Object.hasOwn(bo.ma, m[0])) { noi.push({ i: m.index, het: m.index + 3, ma: m[0] }); xoa(m.index, 3, '@'); }
    for (const { ma, t } of bo.noi) {
      const r = new RegExp('(?<!\\p{L})' + boDau(t).replace(/[.]/g, '\\.').replace(/ /g, ' ?') + '(?!\\p{L})', 'gu');
      for (const m of [...k.matchAll(r)]) {
        const chu = c.slice(m.index, m.index + m[0].length);
        if (bo.khat.has(t) && chu !== t && (coDau || t === 'nhật' || t === 'lào')) continue;
        noi.push({ i: m.index, het: m.index + m[0].length, ma }); xoa(m.index, m[0].length, '@');
      }
    }
    noi.sort((a, b) => a.i - b.i); ngay.sort((a, b) => a.i - b.i || (a.n < b.n ? -1 : 1));

    const truoc = (i) => k.slice(0, i), sau = (i) => k.slice(i);
    const tuNoi = (p) => /(?<!\p{L})(tu|xuat phat|khoi hanh|o)( o| tai| tu)?( san bay)? ?$/u.test(truoc(p.i));
    const denNoi = (p) => /(?<!\p{L})(di|den|toi|ra|vao|sang|qua|ve|len|xuong|ghe)( san bay)? ?$/u.test(truoc(p.i));
    const khac = noi.filter((p, i) => !noi.slice(0, i).some((q) => q.ma === p.ma));
    if (khac.length > 2 || /(?<!\p{L})roi(?!\p{L})/u.test(k)) chac = false;
    if (khac.length > 1) {
      const [a, b] = khac, dao = tuNoi(b) && !tuNoi(a);
      kq.di = (dao ? b : a).ma; kq.den = (dao ? a : b).ma;
    } else if (khac.length) {
      const p = khac[0];
      kq[tuNoi(p) || (!denNoi(p) && /^ ?(bay )?di(?!\p{L})/u.test(sau(p.het))) ? 'di' : 'den'] = p.ma;
    }

    // Ngày về: đi liền chữ "về" (không phải "về Quy Nhơn"), hoặc là ngày thứ hai trong câu
    // Câu không dấu thì "ve" có thể là "vé", nên chỉ coi là "về" khi câu có hai ngày
    const laVe = (i, n) => (coDau ? c.slice(i, i + n).includes('về') || /quay lai/.test(k.slice(i, i + n)) : ngay.length > 1);
    const GIUA = '(?: (?:vao|ngay|luc|hom|la|lai|' + DEM + '))*';
    const ngayVe = ngay.find((d) => {
      const m = new RegExp('(?<!\\p{L})(?:ve|quay lai)' + GIUA + ' ?$', 'u').exec(truoc(d.i));
      if (m && laVe(m.index, m[0].length)) return true;
      const s = /^ ?(?:(?:thi|se|lai|quay|tro|bay|sang|trua|chieu|toi|dem) )*(?:ve|quay lai)(?!\p{L})(?! ?[@#])(?! ?(?:vao |ngay |hom )?#)/u.exec(sau(d.het));
      return !!s && laVe(d.het, s[0].length);
    }) || (ngay.length === 2 ? ngay[1] : null);
    const ngayDi = ngay.find((d) => d !== ngayVe);
    if (ngay.length > 2) chac = false;
    if (ngayDi) kq.ngayDi = ngayDi.n;
    if (ngayVe) {
      let v = ngayVe.n;
      if (ngayDi && v < ngayDi.n && ngayVe.xoay) {
        const [y, m, d] = v.split('-').map(Number);
        if (ngayVe.xoay === 'nam') v = iso(new Date(y + 1, m - 1, d));
        if (ngayVe.xoay === 'tuan') { let x = new Date(y, m - 1, d); while (iso(x) < ngayDi.n) x = new Date(x.getFullYear(), x.getMonth(), x.getDate() + 7); v = iso(x); }
        if (ngayVe.xoay === 'thang') v = iso(new Date(y, m, d));
      }
      if (!ngayDi || v >= ngayDi.n) kq.ngayVe = v;
    }
    const khuHoi = /khu hoi|hai chieu|2 chieu/.test(k);
    if (khuHoi && !kq.ngayVe) chac = false;

    const thua = (bo.boQua ? k.replace(bo.boQua, ' ') : k).replace(/khu hoi|(mot|1|hai|2) chieu|may bay|cho (toi|minh|em|anh|chi)|bao nhieu( tien)?|re nhat|\d{1,2} ?(h|gio)( ?\d{1,2})?/g, ' ').replace(/[#@.,:()-]/g, ' ').split(/ +/)
      .filter((t) => t && !/^(dat|mua|gia|ve|xem|check|tra|tim|kiem|book|san|lay|can|toi|minh|em|giup|gium|voi|nhe|nha|a|di|bay|chuyen|tu|den|ra|vao|sang|qua|ngay|luc|hom|trua|chieu|dem|khuya|va|roi|thang|thi|quay|lai|tro|luot|muon|co|khong|nao|o|la|len|xuong|cong|tac|hang)$/.test(t));
    const thieu = [];
    if (!kq.di) thieu.push('nơi đi');
    if (!kq.den) thieu.push('nơi đến');
    if (!kq.ngayDi) thieu.push('ngày đi');
    if ((khuHoi || ngayVe) && !kq.ngayVe) thieu.push('ngày về');
    return { ...kq, thieu, chac: chac && !!kq.den && ngay.length > 0 && !!kq.ngayDi && !thua.length, goc, che: k };   // che: câu không dấu, ngày đã đọc thay bằng #, nơi đã đọc thay bằng @
  }
  if (typeof module === 'object' && module.exports) module.exports = { docCau, xepTen }; else Object.assign(V, { docCau, xepTen });
})(typeof window === 'object' ? window : globalThis);
