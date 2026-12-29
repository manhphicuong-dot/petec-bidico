// Cắt văn bản luật đã chép thành các đoạn JSON để tìm kiếm. Bản JavaScript của tach_luat.py, chạy được trong trang lẫn Node.
// Đầu vào: mỗi đoạn văn một dòng, thêm các dấu mốc bắt đầu bằng @
//   @trang 9 | @chuong tên | @phan tên văn bản kèm theo | @muc MÃ tên | @thuoc 9.2 | @bang tên ... @het | @tiep (dòng sau nối vào dòng trước)
// Không dùng AI ở bước này: lời luật giữ nguyên từng chữ.
(function (goc) {
  const DIEU_NGAN = 1200, KHOAN_NGAN = 1500;
  const LA_MA = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV'];

  function doc(chu) {
    const cacDieu = [], daCo = new Set();
    let chuong = '', trang = 1, bang = null, tenBang = '', phan = 0, tenPhan = '', noi = false, chuThich = false, vt = null, dieuCuoi = 0; // vt: đang ở điều, khoản, điểm nào; dieuCuoi: số Điều vừa gặp trong phần này

    const ma = () => (phan ? `K${phan}-` : '') + [vt.goc, vt.khoan, vt.diem].filter(Boolean).join('.');
    const trichDan = () => {
      const kem = phan ? ` (${tenPhan})` : '';
      if (vt.loai === 'dieu') return (vt.diem ? `điểm ${vt.diem} ` : '') + (vt.khoan ? `khoản ${vt.khoan} ` : '') + `Điều ${vt.goc}` + kem;
      const pl = vt.goc.match(/^PL(\d+)$/), sau = vt.goc.match(/^sau_trang_(\d+)$/), ten = sau ? `phần sau trang ${sau[1]}, chưa rõ Điều` : pl ? 'Phụ lục ' + (LA_MA[pl[1]] || pl[1]) : vt.goc === 'loi_noi_dau' ? vt.ten : 'mục ' + vt.goc;
      return (vt.khoan ? `mục ${vt.khoan} ` : '') + ten + kem;
    };
    const mo = (loai, so, ten) => {
      daCo.add(loai + so); vt = { loai, goc: so, ten, khoan: '', diem: '' };
      cacDieu.push({ chuong, phan, dieu: so, loai, ten_dieu: ten, trang, dong: [] }); if (loai === 'dieu') dieuCuoi = parseInt(so);
    };
    const them = (x, khac) => {
      if (!vt) mo('muc', 'loi_noi_dau', 'Phần mở đầu');
      cacDieu.at(-1).dong.push({ ma: ma(), trich_dan: trichDan(), trang, chu: x, ...khac });
    };
    const moPhan = ten => { phan++; tenPhan = ten || 'phần kèm theo'; daCo.clear(); vt = null; dieuCuoi = 0; };
    const dongBang = () => {
      let [dau, ...hang] = bang; bang = null;
      if (!dau) return;
      // Tên cột nằm trên hai hàng (ô đầu lặp lại): ghép làm một
      while (hang.length && hang[0][0] === dau[0] && hang[0].length >= dau.length) {
        const h = hang.shift(); dau = h.map((o, i) => { const tren = dau[Math.min(i, dau.length - 1)]; return !tren || tren === o ? o : !o ? tren : tren + ' ' + o; });
      }
      // Hàng dài hơn tên cột là do cột tên bị chia nhỏ: ghép các ô đầu, giữ con số đúng cột
      hang.forEach(h => { while (h.length < dau.length) h.push(''); if (h.length > dau.length) { const du = h.length - dau.length + 1; h.splice(0, du, h.slice(0, du).filter(Boolean).join(', ')); } });
      them(tenBang + '\n' + hang.map(h => dau.map((t, i) => `${t}: ${h[i]}`).join('; ')).join('\n'), { ten_bang: tenBang, bang: [dau, ...hang] });
    };

    // AI đôi khi ghi tiêu đề lệch mẫu (thiếu dấu chấm, viết hoa, in đậm, số bị tách). Chỉ sửa khi đúng là số Điều kế tiếp, để không nhầm với câu dẫn chiếu.
    const chuanDieu = x => {
      if (x.startsWith('@')) return x;
      const m = x.replace(/[\s*#_•–-]+/g, (k, i) => (i ? k.replace(/[*_\u00a0]/g, ' ') : ' ')).trim().match(/^điều\s+(\d(?:\s?\d)*)\s*([.:)–-]?)\s*(.*)$/iu);
      if (!m || !dieuCuoi || +m[1].replace(/\s/g, '') !== dieuCuoi + 1) return x;
      if (!m[2] && m[3] && (!/^\p{Lu}/u.test(m[3]) || /^(luật|bộ luật|nghị|thông tư|hiến pháp|quyết định|pháp lệnh)/iu.test(m[3]))) return x;
      return `Điều ${dieuCuoi + 1}. ${m[3].trim()}`.trim();
    };
    // Tiêu đề bị dính vào cuối đoạn trước: tách ra dòng riêng
    const dong = function* () {
      for (const tho of chu.split(/\r?\n/)) {
        let x = tho.trim(), m; if (moc(x)) viTri++;
        if (!bang && !x.startsWith('@') && dieuCuoi && (m = x.match(new RegExp(`^(.*[.;:])\\s+(Điều ${dieuCuoi + 1}\\. \\p{Lu}.*)$`, 'u')))) { yield m[1]; x = m[2]; }
        yield bang ? x : chuanDieu(x);
      }
    };
    // Các số Điều còn ở phía sau, tính tới chỗ đếm lại từ đầu. Nhìn trước như vậy mới biết một dòng là Điều thật,
    // là lời trích luật khác, hay là dấu @phan, @muc bị ghi nhầm giữa văn bản
    const moc = x => x.trim().match(/^(?:Điều (\d+)[a-zđ]?[.:]|@phan)/), soSau = chu.split(/\r?\n/).map(moc).filter(Boolean).map(m => +(m[1] || 0)); let viTri = 0;
    const sauDo = () => { const s = soSau.slice(viTri), het = s.findIndex(n => n <= 1); return het < 0 ? s : s.slice(0, het); };
    const noiTiep = () => { const n = soSau.slice(viTri).find(n => n > 0); return dieuCuoi > 0 && n > 1 && n > dieuCuoi && n <= dieuCuoi + 3; };   // Điều kế tiếp vẫn đếm nối theo phần đang đọc
    const laTrich = n => {   // dòng "Điều n" không theo thứ tự: chỉ là chữ trong Điều đang đọc?
      if (!dieuCuoi || n === 1 || n === dieuCuoi + 1) return false;
      if (n === dieuCuoi) return true;   // tiêu đề bị chép lặp ở đầu trang sau
      const s = sauDo(), k = s.indexOf(dieuCuoi + 1);
      if (n > dieuCuoi) return k >= 0;
      if (k < 0) return false;
      return !(k === dieuCuoi - n && s.slice(0, k).every((v, i) => v === n + 1 + i));   // đếm liền mạch từ n trở đi là phần mới bị mất Điều 1
    };
    for (const x of dong()) {
      let m;
      if (!x) continue;
      if (bang) {
        if (x === '@het') { dongBang(); continue; }
        if (!x.startsWith('@')) { bang.push(x.replace(/^\||\|$/g, '').split('|').map(o => o.trim())); continue; }
        dongBang(); // thiếu dấu @het
      }
      if ((m = x.match(/^@trang (\d+)/))) trang = +m[1];
      else if (x === '@tiep') noi = true;
      else if (x === '@het') continue;
      else if (x.startsWith('@chuong ')) chuong = x.slice(8);
      else if (x.startsWith('@phan')) { if (noiTiep()) chuong = x.slice(6).trim() || chuong; else moPhan(x.slice(6).trim()); }
      else if ((m = x.match(/^@muc (\S+)\s*(.*)$/))) { if (noiTiep() && /^(\d+|[IVX]+)[.:]?$/.test(m[1])) { chuong = `Mục ${m[1]} ${m[2]}`.trim(); continue; } if (daCo.has('muc' + m[1]) && !noiTiep()) moPhan(''); mo('muc', m[1], m[2] || m[1]); }
      else if ((m = x.match(/^@thuoc (\S+)/))) { const p = m[1].split('.'); if (vt) { vt.khoan = p[1] || ''; vt.diem = p[2] || ''; } }
      else if (x.startsWith('@bang')) {
        tenBang = x.slice(6).split(/\s*\|?\s*@bang\s+/)[0].trim(); bang = [];
        if (tenBang.split('|').length > 2) { bang.push(tenBang.split('|').map(o => o.trim())); tenBang = ''; } // quên ghi tên bảng
        tenBang = tenBang || 'Bảng'; chuThich = false;
      }
      else if (x.startsWith('@')) continue;
      else if ((m = x.match(/^Điều (\d+[a-zđ]?)[.:]\s*(.*)$/)) && !laTrich(parseInt(m[1]))) { noi = chuThich = false; if (daCo.has('dieu' + m[1])) moPhan(''); mo('dieu', m[1], m[2] || 'Điều ' + m[1]); }
      else {
        const truoc = cacDieu.at(-1)?.dong.at(-1);
        if (noi && truoc && !truoc.bang) { truoc.chu += ' ' + x; noi = false; continue; }
        noi = false;
        if (vt && (m = x.match(/^(\d+[a-zđ]?)([.)]) /))) {
          // "1)" trong chú thích của bảng không phải là khoản mới
          if (chuThich === true) chuThich = 'so';
          if (m[2] === '.') chuThich = false;
          if (!(m[2] === ')' && (chuThich === 'so' || parseInt(m[1]) <= (parseInt(vt.khoan) || 0)))) { vt.khoan = m[1]; vt.diem = ''; }
        } else if (vt && (m = x.match(/^([a-zđ])\) /))) { if (chuThich === true) chuThich = 'chu'; if (chuThich !== 'chu') { chuThich = false; vt.diem = m[1]; } } // chú thích đánh a) b) c) không phải là điểm
        if (/^(chú thích|ghi chú)\s*:?/i.test(x)) chuThich = true;
        them(x);
      }
    }
    if (bang) dongBang();
    return cacDieu;
  }

  const dai = dong => dong.reduce((t, d) => t + d.chu.length, 0);
  function nhom(dong, cap, dieu) { // gom các dòng liền nhau có cùng khoản (2) hoặc cùng điểm (3)
    const ra = [], bo = (dieu.phan ? `K${dieu.phan}-` : '').length + dieu.dieu.length;
    for (const d of dong) {
      const khoa = d.ma.slice(bo).split('.').slice(0, cap).join('.');
      if (!ra.length || ra.at(-1)[0] !== khoa) ra.push([khoa, []]);
      ra.at(-1)[1].push(d);
    }
    return ra.map(x => x[1]);
  }
  function cat(dieu) {
    const { dong } = dieu;
    if (dai(dong) <= DIEU_NGAN) return [['', dong]];
    const doan = [];
    for (const khoan of nhom(dong, 2, dieu)) {
      const diem = nhom(khoan, 3, dieu);
      if (dai(khoan) <= KHOAN_NGAN || diem.length < 3) { doan.push(['', khoan]); continue; }
      let dan = diem[0].map(d => d.chu).join(' ');
      if (diem[0].some(d => d.bang)) { doan.push(['', diem[0]]); dan = diem[0][0].chu; }
      diem.slice(1).forEach(d => doan.push([dan, d]));
    }
    return doan;
  }

  // Trả về { json, soDieu, thieuDieu, choThieu: [số Điều, từ trang, đến trang] }
  function tach(chu, thongTin) {
    const cacDieu = doc(chu).filter(d => d.dong.length || d.loai === 'dieu'), kq = [], id = new Map();
    for (const dieu of cacDieu) {
      if (!dieu.dong.length) continue;
      const cac = cat(dieu);
      for (const [dan, dong] of cac) {
        let ten = `${thongTin.ma}_${cac.length > 1 ? dong[0].ma : (dieu.phan ? `K${dieu.phan}-` : '') + dieu.dieu}`;
        const lan = (id.get(ten) || 0) + 1; id.set(ten, lan); if (lan > 1) ten += '~' + lan;
        kq.push({ id: ten, van_ban: thongTin.ma, chuong: dieu.chuong, dieu: dieu.dieu, ten_dieu: dieu.ten_dieu, ngu_canh: dan, noi_dung: dong.map(d => d.chu).join('\n'), dong });
      }
    }
    // Số Điều phải liền nhau trong từng phần, thiếu số nào là có thể AI đọc sót: nó nằm giữa hai Điều kề bên
    const thieuDieu = [], choThieu = [], phan = new Map();
    cacDieu.filter(d => d.loai === 'dieu').forEach(d => { if (!phan.has(d.phan)) phan.set(d.phan, new Map()); const co = phan.get(d.phan), n = parseInt(d.dieu); if (!co.has(n)) co.set(n, d.trang); });
    for (const co of phan.values()) {
      const so = [...co.keys()].sort((a, b) => a - b);
      for (let i = 1; i < so.at(-1); i++) if (!co.has(i)) { thieuDieu.push(i); const sau = co.get(so.find(n => n > i)), truoc = co.get(so.findLast(n => n < i)) || 1; choThieu.push([i, Math.min(truoc, sau), Math.max(truoc, sau)]); }
    }
    return { json: { van_ban: [thongTin], doan: kq }, soDieu: cacDieu.filter(d => d.loai === 'dieu').length, thieuDieu, choThieu };
  }

  const xuat = { doc, tach };
  if (typeof module !== 'undefined') module.exports = xuat; else goc.TachLuat = xuat;
})(typeof window !== 'undefined' ? window : globalThis);
