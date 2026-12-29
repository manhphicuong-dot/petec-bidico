// Hiểu câu hỏi trước khi tìm: người dùng đang nhắc văn bản nào ("luật 135", "nđ 214/2025", "luật xây dựng", "văn bản đó")
// và có đang nhờ tóm tắt cả văn bản hay không. Không dùng AI. Chạy được trong trang lẫn Node.
(function (goc) {
  // Bỏ dấu mà giữ nguyên độ dài, để vị trí tìm được trên chữ không dấu dùng được cho chữ gốc
  const boDau = s => [...s].map(c => { const k = c.toLowerCase().replace('đ', 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, ''); return k.length === c.length ? k : c; }).join('');
  const LOAI = { 'bo luat': 'luat', luat: 'luat', 'nghi dinh': 'nghi dinh', nd: 'nghi dinh', 'thong tu': 'thong tu', tt: 'thong tu', 'nghi quyet': 'nghi quyet', nq: 'nghi quyet', 'quyet dinh': 'quyet dinh', qd: 'quyet dinh', 'chi thi': 'chi thi',
    'quy chuan': 'quy chuan', qcvn: 'quy chuan', 'tieu chuan': 'tieu chuan', tcvn: 'tieu chuan', 'van ban': '', vb: '' };
  const TU_LOAI = Object.keys(LOAI).join('|');
  const DU = new RegExp(`(?:\\b(${TU_LOAI})\\s*)?(?:\\bso\\s*)?(?<![\\d.,/:-])(\\d{1,4})\\s*[/:-]\\s*((?:19|20)\\d{2})(?!\\d)(?:\\s*[/-]\\s*([a-z]+\\d*(?:\\s?-\\s?[a-z]+)*))?`, 'g');
  const NGAN = new RegExp(`\\b(${TU_LOAI})\\s*(?:so\\s*)?(\\d{1,4})(?![\\d.,]*\\d|\\s*[/:-]\\s*\\d|[a-z])(?:\\s*(?:nam\\s*)?((?:19|20)\\d{2})\\b)?`, 'g');
  const TOM_TAT = /\btom (tat|luoc|gon)\b|\btong quan\b|\bkhai quat\b|\bnoi dung (chinh|co ban|chu yeu)\b|\b(noi|quy dinh) (ve )?(nhung )?(dieu |cai |van de )?gi\b|\bgom (nhung )?gi\b|\bco (nhung )?(noi dung )?gi\b/;
  // Chữ đệm: bỏ hết mà không còn gì thì người dùng hỏi về cả văn bản, không hỏi một việc cụ thể
  const DEM = new Set(('tom tat luoc gon tong quan khai quat noi dung chinh co ban chu yeu quan trong diem y luat bo xem doc noi ve dieu gi cai van de ban nghi dinh thong tu quyet quy chuan so nam vb nay do ay kia day nhe nha a ah oi di voi giup ho cho toi minh em anh chi ' +
    'biet hieu hay la thi ma cua nhung cac toan ca trong gom bao nao the sao vay con dang duoc khong muon can hoi lai dum lam on hoac va may ong bac ngan chi tiet day du file tai lieu cu the ra ro noi rang thu').split(' '));
  const TRO = /\b(luat|van ban|nghi dinh|thong tu|quyet dinh|quy chuan|tai lieu|cai|no)\s+(nay|do|ay|kia|tren)\b|^\s*(tom tat|noi) (no|lai|di)\b/;

  const gon = s => boDau(String(s || '').normalize('NFC')).replace(/[^a-z0-9]/g, '');
  const loaiChuan = s => LOAI[boDau(String(s || '').normalize('NFC')).trim()] || '';
  const loaiTheoDuoi = d => /^qh/.test(d) ? 'luat' : /^ndcp/.test(d) ? 'nghi dinh' : /^tt/.test(d) ? 'thong tu' : /^nq/.test(d) ? 'nghi quyet' : /^qd/.test(d) ? 'quyet dinh' : '';
  function soHieu(v) {
    const m = boDau(String(v.so_hieu || '').normalize('NFC')).match(/(\d+)\s*[/:-]\s*(\d{4})(?:\s*[/-]\s*(.+))?/);
    return m ? { so: +m[1], nam: m[2], duoi: gon(m[3]) } : null;
  }
  const tenVb = v => v.so_hieu ? `${v.loai || 'Thông tư'} ${v.so_hieu}` : v.ten;

  // Một lần nhắc số hiệu -> { kieu: 'dung' | 'lech' | 'khong', ds }
  function khop(n, vb) {
    const cung = (loai, ds) => ds.filter(v => loaiChuan(v.loai) === loai);
    const coSo = vb.filter(v => { const s = soHieu(v); return s && s.so === n.so; }), dungNam = n.nam ? coSo.filter(v => soHieu(v).nam === n.nam) : coSo;
    const loai = n.loai || loaiTheoDuoi(n.duoi);
    if (n.duoi) { const d = dungNam.filter(v => soHieu(v).duoi === n.duoi); if (d.length) return { kieu: 'dung', ds: d }; }
    if (dungNam.length) {
      const c = loai ? cung(loai, dungNam) : dungNam;
      return c.length ? { kieu: n.duoi ? 'lech' : 'dung', ds: c } : { kieu: 'lech', ds: dungNam };
    }
    const c = loai ? cung(loai, coSo) : [];   // cùng số, cùng loại, chỉ sai năm
    return c.length ? { kieu: 'lech', ds: c } : { kieu: 'khong', ds: [] };
  }

  // Bản đang dùng đứng trước bản đã bị thay thế, một văn bản nằm ở hai nhóm chỉ tính một lần
  const loc = ds => { const dung = ds.filter(v => !v.da_thay_the), c = dung.length ? dung : ds; return c.filter((v, i) => c.findIndex(w => w.ma === v.ma) === i); };

  // cuoi: { vb: [mã văn bản], con, tomTat } của câu ngay trước, để hiểu "văn bản đó", "135/2025 ấy"
  // Trả về { vb, tomTat, tim, luuY: [câu nói cho người dùng], hoi: { loi, ds } | null, chuaCo: [tên], con, mem }
  function hieu(cau, vb, cuoi) {
    cau = cau.normalize('NFC');
    const k = boDau(cau), nhac = [], che = [...k].map(() => false);
    const nhan = (m, x) => { if (che.slice(m.index, m.index + m[0].length).some(Boolean)) return; for (let i = m.index; i < m.index + m[0].length; i++) che[i] = true; nhac.push({ ...x, chu: cau.slice(m.index, m.index + m[0].length).trim() }); };
    for (const m of k.matchAll(DU)) {
      if (!m[1] && /\b(thang|ngay|quy|nam)\s*$/.test(k.slice(0, m.index))) continue;   // "tháng 7/2026"
      const n = { loai: LOAI[m[1]] || '', so: +m[2], nam: m[3], duoi: gon(m[4]) }, r = khop(n, vb);
      if (r.kieu === 'khong' && !m[1] && !n.duoi) continue;
      nhan(m, r);
    }
    for (const m of k.matchAll(NGAN)) {
      if (/^(19|20)\d{2}$/.test(m[2])) continue;   // "luật 2025": là năm
      const r = khop({ loai: LOAI[m[1]] || '', so: +m[2], nam: m[3], duoi: '' }, vb);
      if (r.kieu === 'khong' && !['luat', 'nghi dinh', 'thong tu', 'nghi quyet'].includes(LOAI[m[1]])) continue;   // "quyết định 2 việc"
      nhan(m, r);
    }
    // Gọi bằng tên: "luật xây dựng", chỉ nhận tên ngắn và phải có chữ luật, nghị định... đứng trước
    const ten = vb.map(v => { const l = boDau(String(v.loai || '').normalize('NFC')).trim(), t = boDau(String(v.ten || '').normalize('NFC')).trim(); return { v, t: l && t.startsWith(l + ' ') ? t : `${l} ${t}`, l }; })
      .filter(x => x.l && x.t.split(/\s+/).length <= 8).sort((a, b) => b.t.length - a.t.length);
    for (const { t } of ten) {
      const m = k.match(new RegExp(`(?<![a-z0-9])${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')}(?![a-z0-9])(?:\\s+(?:nam\\s+)?((?:19|20)\\d{2})\\b)?`)); if (!m) continue;
      let ds = ten.filter(x => x.t === t).map(x => x.v); const nam = m[1] && ds.filter(v => soHieu(v)?.nam === m[1]);
      nhan(m, m[1] && !nam.length ? { kieu: 'lech', ds, ten: true } : { kieu: 'dung', ds: nam || ds, ten: true });
    }

    const con = [...cau].map((c, i) => che[i] ? ' ' : c).join('').replace(/\s+/g, ' ').trim(), conK = boDau(con);
    const dem = conK.match(/[a-z0-9]+/g) || [], rieng = dem.filter(t => !DEM.has(t));
    const coDieu = /\bdieu\s+\d/.test(conK), caVb = !rieng.length && !coDieu, muonTom = TOM_TAT.test(conK);
    if (!nhac.length && rieng.length === 1 && /^\d{1,4}$/.test(rieng[0]) && !coDieu) {   // "135 ấy"
      const r = khop({ loai: '', so: +rieng[0], nam: '', duoi: '' }, vb); if (r.ds.length) return hieu(`văn bản ${rieng[0]} ${con.replace(rieng[0], '')}`, vb, cuoi);
    }

    const kq = { vb: [], tomTat: false, tim: con, con, luuY: [], hoi: null, chuaCo: [], mem: false };
    const hieuLa = [];
    for (const n of nhac) {
      const ds = loc(n.ds);
      if (!ds.length) { kq.chuaCo.push(n.chu); continue; }
      if (ds.length > 1) { kq.hoi ||= { loi: `App có ${ds.length} văn bản khớp với "${n.chu}". Bạn muốn hỏi văn bản nào?`, ds }; continue; }
      if (!kq.vb.includes(ds[0])) kq.vb.push(ds[0]);
      const goi = `${tenVb(ds[0])}${ds[0].ten && !n.ten ? ` (${ds[0].ten})` : ''}`;
      if (n.kieu === 'lech') kq.luuY.push(`App chưa có "${n.chu}", đang trả lời theo ${goi}.`);
      else if (gon(tenVb(ds[0])) !== gon(n.chu)) hieuLa.push(goi);
    }
    if (hieuLa.length) kq.luuY.push(`App hiểu bạn hỏi về ${hieuLa.join(' và ')}.`);
    if (kq.hoi) kq.hoi.ds = kq.hoi.ds.filter(v => !kq.vb.includes(v));
    const vbCuoi = (cuoi?.vb || []).map(ma => loc(vb.filter(v => v.ma === ma))[0]).filter(Boolean);
    if (!nhac.length && vbCuoi.length && (TRO.test(k) || (caVb && muonTom))) {
      kq.vb = vbCuoi; kq.luuY.push(`App hiểu bạn hỏi về ${vbCuoi.map(tenVb).join(' và ')}.`);
    } else if (!nhac.length && vbCuoi.length) { kq.vb = vbCuoi; kq.mem = true; }   // hỏi tiếp: ưu tiên văn bản vừa hỏi nhưng không bó hẹp
    kq.goiTen = nhac.length > 0 && nhac.every(n => n.ten);

    if (caVb && (muonTom || nhac.length || (kq.vb.length && !kq.mem))) {
      // Chỉ nhắc lại tên văn bản ("135/2025 ấy") sau một câu hỏi cụ thể: hỏi lại câu đó cho văn bản này
      if (!muonTom && cuoi && !cuoi.tomTat && cuoi.con) { kq.tim = kq.con = cuoi.con; kq.nhacLai = true; }
      else {
        kq.tomTat = true; kq.mem = false;
        if (!kq.vb.length && !kq.hoi && !kq.chuaCo.length) {
          const ds = loc(vb.filter(v => !v.da_thay_the));
          if (ds.length === 1) kq.vb = ds; else if (ds.length) kq.hoi = { loi: 'Bạn muốn tóm tắt văn bản nào?', ds };
        }
      }
    }
    return kq;
  }

  // Chia văn bản dài thành các phần vừa một lần gửi AI, cắt ở ranh giới Điều
  function chiaPhan(ds, toiDa) {
    const dai = d => d.dong.reduce((t, x) => t + x.chu.length + x.ma.length + 4, 0), nhom = [];
    for (const d of ds) { const c = nhom.at(-1); if (c && c.khoa === d.dieu) { c.ds.push(d); c.dai += dai(d); } else nhom.push({ khoa: d.dieu, ds: [d], dai: dai(d) }); }
    const tong = nhom.reduce((t, n) => t + n.dai, 0), moi = tong / Math.ceil(tong / toiDa || 1), ra = [];
    let cong = 0;
    for (const n of nhom) { if (!ra.length || (cong + n.dai / 2 > moi && ra.length < Math.ceil(tong / toiDa))) { ra.push([]); cong = 0; } ra.at(-1).push(...n.ds); cong += n.dai; }
    return ra;
  }

  // Các đoạn cho câu hỏi về văn bản đã biết: tìm trong đúng văn bản đó, Điều được gọi tên thì lấy trọn
  function timTrong(taoBoTim, doan, dsVb, cau, soDoan = 14) {
    const dieu = [...cau.matchAll(/điều\s+(\d+)/giu)].map(m => m[1]), moi = Math.max(5, Math.ceil(soDoan / dsVb.length)), ra = new Set();
    for (const v of dsVb) {
      const c = doan.filter(d => d.van_ban === v.k); let dai = 0;
      c.filter(d => dieu.includes(d.dieu)).forEach(d => { if ((dai += d.noi_dung.length) < 40000) ra.add(d); });
      if (c.length) taoBoTim(c)(cau, moi).forEach(d => ra.add(d));
    }
    return [...ra];
  }

  const xuat = { hieu, chiaPhan, timTrong, tenVb };
  if (typeof module !== 'undefined') module.exports = xuat; else goc.HieuCau = xuat;
})(typeof window !== 'undefined' ? window : globalThis);
