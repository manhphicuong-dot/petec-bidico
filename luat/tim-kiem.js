// Tìm đoạn luật liên quan đến câu hỏi. Chạy được cả trong trang web lẫn Node/Electron.
// Cách chấm điểm: BM25 trên từ và cặp từ, có dấu lẫn không dấu.
(function (goc) {
  const BO_QUA = new Set('la va cua thi co duoc phai khi bao nhieu gi nao cho voi cac nhung mot trong tai o de theo neu hay hoac khong toi muon hoi can bi do nay the ra sao xin'.split(' '));
  // Cách nói thường ngày -> chữ dùng trong quy chuẩn
  const DONG_NGHIA = [
    ['cây xăng|trạm xăng', 'cửa hàng xăng dầu'], ['trụ bơm|trụ xăng|máy bơm xăng', 'cột bơm'],
    ['bồn|téc|bể ngầm', 'bể chứa đặt ngầm'], ['cứu hỏa', 'chữa cháy'], ['bình chữa cháy|bình cứu hỏa', 'bình bột phương tiện dụng cụ chữa cháy ban đầu'],
    ['máy nổ', 'máy phát điện'], ['bình gas|gas', 'khí dầu mỏ hóa lỏng'], ['nhà dân|nhà ở', 'công trình dân dụng bậc chịu lửa'],
    ['trường học|bệnh viện|chợ|siêu thị|nhà ga|bến xe', 'nơi tập trung đông người khoảng cách an toàn'],
    ['trên sông|sà lan|xà lan|tàu', 'cửa hàng xăng dầu trên mặt nước'], ['tường rào', 'tường bao kín'],
    ['tiếp địa|nối đất', 'hệ thống nối đất điện trở'], ['điện thoại', 'biển cấm sử dụng điện thoại di động'],
    ['quét mã|chuyển khoản|qr', 'thiết bị công nghệ để thanh toán'], ['xe bồn', 'xe xitec nhập hàng'],
  ];
  const boDau = s => s.toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const tu = s => s.toLowerCase().normalize('NFC').match(/[\p{L}\p{N}]+(?:[.,:\/-]\p{N}+)*/gu) || [];

  function dacTrung(chu) {
    const co = tu(chu), khong = co.map(boDau), ra = [];
    khong.forEach((t, i) => {
      if (!BO_QUA.has(t)) { ra.push(t); if (co[i] !== t) ra.push('=' + co[i]); }
      if (i && !(BO_QUA.has(t) && BO_QUA.has(khong[i - 1]))) ra.push(khong[i - 1] + '_' + t);
    });
    return ra;
  }

  function moRong(cauHoi) {
    const q = ' ' + tu(cauHoi).map(boDau).join(' ') + ' ';
    return DONG_NGHIA.filter(([k]) => k.split('|').some(x => q.includes(' ' + boDau(x) + ' '))).map(x => x[1]).join(' ');
  }

  function taoBoTim(doan) {
    const so = [], df = new Map();
    let tong = 0;
    for (const d of doan) {
      const dem = new Map();
      const them = (chu, he) => dacTrung(chu).forEach(t => dem.set(t, (dem.get(t) || 0) + he));
      them(d.noi_dung, 1); them(d.ten_dieu, 2); them(d.ngu_canh, 1);
      let dai = 0; dem.forEach(v => dai += v); tong += dai;
      dem.forEach((_, t) => df.set(t, (df.get(t) || 0) + 1));
      so.push({ dem, dai });
    }
    const tb = tong / doan.length;

    function cham(chu, he, diem) {
      for (const t of new Set(dacTrung(chu))) {
        const n = df.get(t); if (!n) continue;
        const idf = Math.log(1 + (doan.length - n + .5) / (n + .5));
        so.forEach((s, i) => { const f = s.dem.get(t); if (f) diem[i] += he * idf * f * 2.2 / (f + 1.2 * (.25 + .75 * s.dai / tb)); });
      }
    }

    // Nơi định nghĩa từng bảng, để đoạn chỉ ghi "theo Bảng 4" kéo theo chính Bảng 4
    const bang = {};
    doan.forEach((d, i) => d.dong.forEach(x => { const m = x.ten_bang && x.ten_bang.match(/^Bảng \d+/); if (m) bang[d.van_ban + m[0]] = i; }));

    return function tim(cauHoi, soDoan = 8) {
      const diem = doan.map(() => 0);
      cham(cauHoi, 1, diem); cham(moRong(cauHoi), .6, diem);
      const dieu = [...cauHoi.matchAll(/điều\s+(\d+)/gi)].map(m => m[1]);
      doan.forEach((d, i) => { if (dieu.includes(d.dieu)) diem[i] += 50; });
      const ds = diem.map((x, i) => [x, i]).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0]).slice(0, soDoan).map(x => x[1]);
      for (const i of ds.slice(0, 4)) for (const m of doan[i].noi_dung.matchAll(/Bảng \d+/g))
      { const b = bang[doan[i].van_ban + m[0]]; if (b !== undefined && !ds.includes(b)) ds.push(b); }
      return ds.map(i => doan[i]);
    };
  }

  // Kiểm câu trả lời: mã trích phải nằm trong các đoạn đã đưa, con số phải có trong dòng được trích
  function kiemTra(traLoi, doanDaDua, choPhep = '') { // choPhep: chữ có số không nằm trong dòng trích, như số hiệu văn bản
    const dong = new Map();
    doanDaDua.forEach(d => d.dong.forEach(x => dong.set(x.ma, (dong.get(x.ma) || '') + '\n' + x.chu)));
    const ma = [...traLoi.matchAll(/\[([^\]]+)\]/g)].flatMap(m => m[1].split(/[,;]\s*/)).map(s => s.trim());
    const dung = [...new Set(ma.filter(m => dong.has(m)))], sai = [...new Set(ma.filter(m => !dong.has(m)))];
    const soTrong = s => (s.match(/\d+(?:[.,]\d+)?/g) || []).map(x => x.replace('.', ','));
    const coSo = new Set(dung.flatMap(m => [...soTrong(dong.get(m)), ...m.split(':').pop().split('.')]).concat(soTrong(choPhep)));
    const chu = traLoi.replace(/\[[^\]]+\]/g, ' ').replace(/^\s*\d+[.)]\s/gm, ' ').replace(/(Điều|khoản|Bảng|Hình)\s+\d+(?:\s*(?:,|và|đến|-)\s*(?:Điều\s+|khoản\s+)?\d+(?=\s*(?:[,;:)-]|\.(?!\d)|và\s|đến\s|$)))*/gimu, ' ');
    return { dung, sai, soLa: [...new Set(soTrong(chu).filter(x => !coSo.has(x)))] };
  }

  // Gộp nhiều văn bản: thêm VB1:, VB2:... trước mã để "9.1.c" của hai văn bản không lẫn nhau.
  // nhom: nội dung nhom.json; docFile(ten) trả về nội dung file văn bản
  async function gop(nhom, docFile) {
    const vb = [], doan = [];
    for (const n of nhom) for (const f of n.van_ban) {
      const j = await docFile(f.file), k = 'VB' + (vb.length + 1);
      vb.push({ ...j.van_ban[0], k, nhom: n.ten, anh: f.anh, luu_y: n.luu_y });
      j.doan.forEach(d => doan.push({ ...d, van_ban: k, nhom: n.ten, dong: d.dong.map(x => ({ ...x, ma: k + ':' + x.ma })) }));
    }
    return { vb, doan };
  }

  // Câu hỏi tiếp ("còn bể chứa thì sao?") thường thiếu chủ đề, nên tìm thêm bằng câu trước ghép câu này
  // và giữ lại các đoạn vừa được trích. truoc: [{cau, trich: [mã]}], cũ trước mới sau.
  function timTiep(doan, cauHoi, truoc) {
    const tim = taoBoTim(doan), t = truoc.at(-1);
    if (!t) return tim(cauHoi);
    const cu = truoc.slice(-2).map(x => x.cau).join(' ');
    return [...new Set([...tim(cauHoi, 6), ...tim(cu + ' ' + cauHoi, 6), ...doan.filter(d => d.dong.some(x => t.trich.includes(x.ma)))])];
  }

  const xuat = { taoBoTim, timTiep, kiemTra, gop };
  if (typeof module !== 'undefined') module.exports = xuat; else goc.TimLuat = xuat;
})(typeof window !== 'undefined' ? window : globalThis);
