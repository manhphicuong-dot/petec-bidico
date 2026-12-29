// Thêm văn bản luật: chọn file PDF hoặc ảnh, AI chép lại, tự cắt theo Điều khoản, xem lại rồi lưu lên Drive.
(function () {
  const TRANG_MOI_LAN = 2, DOC_LAI_TOI_DA = 12, CUNG_LUC = 8, CHO_TOI_DA = 6, NANG_NHAT = 12e6, FILE_TOI_DA = 60e6;
  const el = (the, chu, lop) => { const e = document.createElement(the); if (chu != null) e.textContent = chu; if (lop) e.className = lop; return e; };
  const cho = ms => new Promise(r => setTimeout(r, ms));
  const base64 = buf => new Promise((duoc, hong) => { const r = new FileReader(); r.onload = () => duoc(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = hong; r.readAsDataURL(new Blob([buf])); });
  const taoMa = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);

  // Danh sách trang: mỗi phần tử tạo ra một file nhỏ cho AI đọc
  async function moFile(files) {
    if (files.length === 1 && /pdf$/i.test(files[0].type || files[0].name)) {
      let pdf;
      try { pdf = await PDFLib.PDFDocument.load(await files[0].arrayBuffer(), { updateMetadata: false }); }
      catch (e) { throw new Error(/encrypt/i.test(e.message) ? 'File PDF này có khóa bảo vệ. Bạn lưu lại thành PDF không khóa rồi thử lại.' : 'Không mở được file PDF này.'); }
      return { soTrang: pdf.getPageCount(), async lay(tu, so) {
        const m = await PDFLib.PDFDocument.create();
        (await m.copyPages(pdf, Array.from({ length: so }, (_, i) => tu + i))).forEach(t => m.addPage(t));
        return { mimeType: 'application/pdf', du: await m.save() };
      } };
    }
    if (files.some(f => !/^image\/(png|jpeg|webp)$/.test(f.type))) throw new Error('App đọc được một file PDF, hoặc nhiều ảnh JPG, PNG. File Word thì bạn lưu thành PDF trước nhé.');
    return { soTrang: files.length, anh: true, async lay(tu) { return { mimeType: files[tu].type, du: await files[tu].arrayBuffer() }; } };
  }

  // goi: hàm nhờ app; bao(xong, tong, loiNhan); dung: AbortSignal. Trả về { trang: [chữ], thieu: [số trang] }
  // san: các trang đã đọc từ lần trước thì bỏ qua; luu: gọi sau mỗi lần đọc được thêm trang
  async function docFile(nguon, goi, bao, dung, chi, cach = 0, { san, luu } = {}) {
    const trang = [], thieu = [], viec = [];
    if (chi) chi.forEach(t => viec.push([t - 1, 1]));
    else for (let i = 0, b = nguon.anh ? 1 : TRANG_MOI_LAN; i < nguon.soTrang;) {
      if (san?.[i]) { i++; continue; }
      let so = 1; while (so < b && i + so < nguon.soTrang && !san?.[i + so]) so++;
      viec.push([i, so]); i += so;
    }
    const tong = viec.reduce((t, v) => t + v[1], 0); let xong = 0;
    const chiaNho = (tu, so) => { for (let i = so - 1; i >= 0; i--) viec.unshift([tu + i, 1]); };
    // Gặp API hết lượt thì giảm nửa số lượt chạy cùng lúc, đọc trôi chảy một hồi thì tăng dần lại
    let muc = CUNG_LUC, dangChay = 0, troi = 0, lanGiam = -1e9, dangNghi = null, soLanCho = 0;
    const giamToc = () => { troi = 0; if (performance.now() - lanGiam > 10000) { lanGiam = performance.now(); muc = Math.max(2, muc >> 1); } };
    const tangToc = () => { soLanCho = 0; if (muc < CUNG_LUC && ++troi >= 2 * muc) { troi = 0; muc++; } };
    const nghi = () => dangNghi ||= (soLanCho++, cho(docFile.nghi).then(() => { dangNghi = null; }));
    const doc = async v => {
        const [tu, so] = v, { mimeType, du } = await nguon.lay(tu, so);
        if (so > 1 && du.byteLength > NANG_NHAT) return chiaNho(tu, so);
        const b = await base64(du); let r, hong = v[2] ?? cach;
        for (let lan = 0; ; lan++) { // trang lẻ đọc dở thì đổi cách ghi và mô hình rồi đọc lại
          if (dung.aborted) return;
          r = await goi('docTrangLuat', { base64: b, mimeType, soTrang: so, lan: hong });
          if (r.nghen || r.code === 429) giamToc(); else if (r.success) tangToc();
          if (r.success) soLanCho = 0;
          if (r.code === 'cat' && so === 1 && hong < 3) { hong++; continue; }
          // Mọi API đều hết lượt: trả trang về cuối hàng rồi cùng nghỉ. Nghỉ mấy lần liền vẫn không đọc thêm được trang nào thì mới thôi
          if (r.code === 429 && (dangNghi || soLanCho < CHO_TOI_DA)) { viec.push([tu, so, hong]); nghi(); bao(xong, tong, 'Các API đang hết lượt, đợi một chút rồi đọc tiếp...'); return; }
          if (r.success || r.code === 'cat' || r.code === 401 || r.code === 403 || r.code === 429 || lan >= 3) break;
          bao(xong, tong, 'AI đang bận, đợi một chút rồi đọc tiếp...'); await cho(docFile.nghi);
        }
        if (dung.aborted) return;
        if (r.code === 401 || r.code === 403) throw new Error('API Key của AI chưa có hoặc không dùng được. Bạn kiểm tra trong Cài Đặt Kết Nối.');
        const phan = r.success ? tachTrang(r.text, so) : null;
        if (phan) { phan.forEach((x, i) => { trang[tu + i] = x; }); luu?.(trang); }
        else if (so > 1 && r.code !== 429) return chiaNho(tu, so);
        else for (let i = 0; i < so; i++) thieu.push([tu + 1 + i, r.lyDo || r.code || '']);
        xong += so; bao(xong, tong);
    };
    const tho = async () => {
      while (viec.length && !dung.aborted) {
        if (dangNghi) { await dangNghi; continue; }
        if (dangChay >= muc) { await cho(150); continue; }
        const v = viec.shift(); dangChay++;
        try { await doc(v); } finally { dangChay--; }
      }
    };
    await Promise.all(Array.from({ length: CUNG_LUC }, tho));
    return { trang, thieu: thieu.sort((a, b) => a[0] - b[0]) };
  }
  docFile.nghi = 32000; // app cho mỗi khóa nghỉ 30 giây sau khi hết lượt

  // Bản đọc dở lưu trên máy theo dấu của file, để dừng hay tắt app thì lần sau đọc tiếp. Quá 14 ngày thì xóa
  const khoTam = () => new Promise((duoc, hong) => { const m = indexedDB.open('luat-doc-do', 1); m.onupgradeneeded = () => m.result.createObjectStore('ban'); m.onsuccess = () => duoc(m.result); m.onerror = () => hong(m.error); });
  const voiKho = async (kieu, f) => { let d; try { d = await khoTam(); return await new Promise((duoc, hong) => { const g = d.transaction('ban', kieu), kq = f(g.objectStore('ban')); g.oncomplete = () => duoc(kq?.result); g.onerror = g.onabort = () => hong(g.error); }); } catch { return null; } finally { d?.close(); } };
  const luuTam = {
    async lay(khoa) { voiKho('readwrite', o => { o.openCursor().onsuccess = e => { const c = e.target.result; if (!c) return; if (Date.now() - c.value.luc > 14 * 864e5) c.delete(); c.continue(); }; }); return (await voiKho('readonly', o => o.get(khoa)))?.trang; },
    ghi: (khoa, trang) => khoa && voiKho('readwrite', o => { o.put({ trang: Array.from(trang, x => x || ''), luc: Date.now() }, khoa); }),
    xoa: khoa => khoa && voiKho('readwrite', o => { o.delete(khoa); }),
  };

  // Đủ dấu @trang 1..so thì tách ra từng trang, thiếu thì trả null để đọc lại từng trang
  function tachTrang(chu, so) {
    if (so === 1) return [chu.replace(/^\s*@trang \d+.*\n?/gm, '').trim()];
    const p = chu.split(/^\s*@trang (\d+).*$/m), ra = [];
    if (p[0].trim()) return null;
    for (let i = 1; i < p.length; i += 2) { if (+p[i] !== ra.length + 1) return null; ra.push(p[i + 1].trim()); }
    return ra.length === so ? ra : null;
  }
  // Bỏ số trang và dòng đầu, chân trang lặp lại ở nhiều trang
  function lamSach(trang) {
    const mau = x => x.replace(/[\d\s]+/g, '').toLowerCase(), laLuat = x => /^(@|Điều \d|\d+[.)] |[a-zđ]\) )/.test(x), dem = new Map();
    const cac = trang.map(x => (x || '').split('\n').map(d => d.trim()).filter(Boolean));
    const ria = d => [...new Set([0, 1, d.length - 2, d.length - 1])].filter(i => i >= 0 && i < d.length && d[i].length < 90 && !laLuat(d[i]));
    cac.forEach(d => new Set(ria(d).map(i => mau(d[i]))).forEach(m => dem.set(m, (dem.get(m) || 0) + 1)));
    return cac.map(d => { const bo = new Set(ria(d).filter(i => /^[-–\s]*\d{1,4}[-–\s]*$/.test(d[i]) || (mau(d[i]) && dem.get(mau(d[i])) >= 3))); return d.filter((_, i) => !bo.has(i)).join('\n'); });
  }
  // Sau trang chưa đọc được thì không biết đang ở Điều nào, nên không gán vào Điều đứng trước
  const gopTrang = (trang, thieu) => lamSach(trang).map((x, i) => `@trang ${i + 1}\n${x}` + (thieu.some(t => t[0] === i + 1) && !thieu.some(t => t[0] === i + 2) ? `\n@muc sau_trang_${i + 1} Phần sau trang ${i + 1} chưa đọc được` : '')).join('\n');

  // Văn bản mới giống văn bản đã có bao nhiêu phần: so từng cụm 3 chữ liền nhau, đổi ra tỉ lệ chữ giống
  const cum = dong => { const t = dong.map(x => x.chu).join(' ').normalize('NFC').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean), s = new Set(); for (let i = 2; i < t.length; i++) s.add(t[i - 2] + ' ' + t[i - 1] + ' ' + t[i]); return s; };
  function timGiong(doanMoi, vanBan, doan) {
    const moi = cum(doanMoi.flatMap(d => d.dong)); let nhat = null;
    if (moi.size) for (const v of vanBan) {
      const co = cum(doan.filter(d => d.van_ban === v.k).flatMap(d => d.dong)); let chung = 0;
      for (const x of moi) if (co.has(x)) chung++;
      const giong = Math.cbrt(chung / moi.size); if (!nhat || giong > nhat.giong) nhat = { giong, v };
    }
    return nhat;
  }
  // Dấu riêng của file, để biết đúng file này đã thêm rồi thì khỏi tốn lượt đọc
  async function dauFile(files) {
    const ra = []; for (const f of files) ra.push([...new Uint8Array(await crypto.subtle.digest('SHA-256', await f.arrayBuffer()))].map(x => x.toString(16).padStart(2, '0')).join(''));
    return ra.join('-');
  }
  const LY_DO = { 429: 'AI hết lượt', RECITATION: 'AI không chịu chép', 'trống': 'AI trả về trống' };
  const ghiTrang = ds => ds.map(([so, vi]) => so + (LY_DO[vi] ? ` (${LY_DO[vi]})` : '')).join(', ');

  // Câu hỏi gửi sang Google để biết văn bản còn dùng được không
  const cauHoiGoogle = (so, ten) => `${so && /\d/.test(so) ? so + (ten ? ` (${ten.slice(0, 160)})` : '') : ten || so} đã bị thay thế chưa? Văn bản nào thay thế hoặc sửa đổi, hiệu lực từ ngày nào, còn điều khoản nào được áp dụng tiếp không? Dẫn nguồn chính thức.`;
  // Đoán số hiệu từ tên file, ví dụ 175_2024_nd-cp_30122024-signed.pdf. Không chắc thì trả về chuỗi rỗng
  function soTuTenFile(ten) {
    const m = String(ten || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().match(/(?:^|[^\d])(\d{1,4})[\s_.-]+((?:19|20)\d\d)[\s_.-]*(nd|ttlt|tt|qd|nq|qh\d{1,2})(?![a-z\d])(?:[\s_.-]*(cp|ttg|b[a-z]{1,5})(?![a-z]))?/);
    if (!m) return '';
    const LOAI = { nd: 'Nghị định', tt: 'Thông tư', ttlt: 'Thông tư liên tịch', qd: 'Quyết định', nq: 'Nghị quyết' }, k = m[3];
    return `${LOAI[k] || 'Luật'} ${+m[1] < 10 ? '0' + +m[1] : +m[1]}/${m[2]}/${k === 'nd' ? 'NĐ' : k === 'qd' ? 'QĐ' : k.toUpperCase()}${m[4] ? '-' + (m[4] === 'ttg' ? 'TTg' : m[4].toUpperCase()) : ''}`;
  }

  // ---------- Màn hình ----------
  // layKho: đợi văn bản trên Drive mở xong rồi trả về { nhom: [tên], vanBan }
  // cu: văn bản đã lưu cần đọc lại, lấy bản gốc trên Drive, chỉ đọc các trang còn thiếu rồi lưu đè
  function moKhung({ goi, layKho, chonNhom, xong, cu, khiDong }) {
    let nhom = [], vanBan = [], doan = [], dau = '';
    const k = el('dialog', null, 'them'); const tieuDe = cu ? 'Đọc lại văn bản' : 'Thêm văn bản luật'; k.setAttribute('aria-label', tieuDe); document.body.append(k);
    let files = [], nguon = null, trang = [], thieu = [], lan = null, dangLuu = false, tenMoi = '';
    const nut = (chu, lop, f) => { const b = el('button', chu, lop); b.type = 'button'; b.onclick = f; return b; };
    const hang = (...x) => { const h = el('div', null, 'hang'); h.append(...x); return h; };
    const oNhap = (ten, gia, kieu) => { const l = el('label', null, 'o-nhap'), i = el('input'); i.type = kieu || 'text'; i.value = gia || ''; l.append(el('span', ten), i); l.o = i; return l; };
    const dong = () => { if (dangLuu) return; lan?.abort(); k.close(); };
    k.oncancel = e => { if (lan || dangLuu) e.preventDefault(); };
    k.onclose = () => { k.remove(); khiDong?.(); };
    const ve = (...x) => { k.replaceChildren(el('h2', tieuDe), ...x); };

    function buocChon(loi) {
      lan = null;
      const tha = el('label', null, 'tha'), f = el('input'), ten = el('span', 'Kéo file vào đây hoặc bấm để chọn'); f.type = 'file'; f.multiple = true; f.accept = '.pdf,image/png,image/jpeg,image/webp';
      const nho = el('small', 'Một file PDF, hoặc nhiều ảnh chụp theo thứ tự trang'); tha.append(ten, nho, f); ten.setAttribute('role', 'status');
      const doc = nut('Cho AI đọc', 'chinh', buocKiemFile); doc.disabled = true;
      const hoi = el('p', null, 'hoi-gg'); hoi.hidden = true;
      const nhan = ds => { files = [...ds].sort((a, b) => a.name.localeCompare(b.name, 'vi', { numeric: true })); doc.disabled = !files.length; ten.textContent = files.length > 1 ? `${files.length} file: ${files[0].name}...` : files[0]?.name || 'Kéo file vào đây hoặc bấm để chọn'; tha.classList.toggle('co-file', !!files.length); const so = files.length === 1 ? soTuTenFile(files[0].name) : ''; hoi.hidden = !so; if (so) hoi.replaceChildren('Còn hiệu lực không? ', nut(`Kiểm tra hiệu lực ${so}`, 'lien', () => goi('hoiGoogle', cauHoiGoogle(so)))); nho.textContent = files.length ? 'Đã chọn xong. Bấm vào khung để đổi file khác' : 'Một file PDF, hoặc nhiều ảnh chụp theo thứ tự trang'; };
      f.onchange = () => { if (f.files.length) nhan(f.files); }; if (files.length) nhan(files);   // bấm Hủy ở hộp chọn thì giữ file cũ
      tha.ondragover = e => { e.preventDefault(); tha.classList.add('keo'); }; tha.ondragleave = () => tha.classList.remove('keo');
      tha.ondrop = e => { e.preventDefault(); tha.classList.remove('keo'); nhan(e.dataTransfer.files); };
      ve(tha, hoi, ...(loi ? [el('p', loi, 'canh')] : []), hang(nut('Đóng', '', dong), doc));
    }

    async function buocMoLai() {
      ve(el('p', 'Đang tải bản gốc từ Drive...'), hang(nut('Đóng', '', dong)));
      try {
        const goc = await goi('layGocLuat', cu.link_goc || []);
        files = goc.map(g => new File([Uint8Array.from(atob(g.base64), c => c.charCodeAt(0))], g.ten, { type: g.mimeType }));
        nguon = await moFile(files); buocXem.tt = { ...cu };
        const du = Array.isArray(cu.trang_goc) && cu.trang_goc.length === nguon.soTrang && cu.trang_thieu?.length;
        trang = du ? [...cu.trang_goc] : Array(nguon.soTrang).fill(''); thieu = du ? cu.trang_thieu.map(t => [t]) : [];
        if (k.open) buocDoc(null, du ? cu.trang_thieu : null);
      } catch (e) { if (k.open) buocHong(loiGon(e)); }
    }
    const loiGon = e => e.message.replace(/^Error invoking remote method '[^']*': (Error: )?/, '');
    const buocHong = loi => { lan = null; ve(el('p', loi, 'canh'), hang(nut('Đóng', '', dong), nut('Thử lại', 'chinh', buocMoLai))); };

    const tenLuat = v => `${[v.loai, v.so_hieu || v.ten].filter(Boolean).join(' ')} trong nhóm ${v.nhom}`;
    async function buocKiemFile() {
      const l = lan = new AbortController(); ve(el('p', 'Đang xem file này đã có chưa...'), hang(nut('Dừng', '', () => { l.abort(); buocChon(); })));
      dau = await dauFile(files).catch(() => ''); ({ vanBan } = await layKho());
      if (l.signal.aborted) return;
      const co = dau && vanBan.find(v => v.dau_file === dau); if (!co) return buocDoc();
      lan = null; ve(el('p', `File này đã được thêm rồi: ${tenLuat(co)}. Bạn không cần thêm lại.`, 'canh'), hang(nut('Vẫn đọc', '', () => buocDoc()), nut('Không thêm', 'chinh', dong)));
    }

    // Tự dò: số Điều bị nhảy thì đọc lại riêng từng trang ở chỗ đó bằng mô hình khác, đọc được nhiều Điều hơn thì mới thay
    let daDocLai = [];
    const nghiThieu = thu => thu.choThieu.filter(([, a, b]) => !thieu.some(([t]) => t >= a && t <= b));   // trang chưa đọc được đã có lời nhắc riêng
    async function doBu(chu, bao, dung) {
      let thu = TachLuat.tach(gopTrang(trang, thieu), { ma: 'x' });
      const toiDa = Math.min(40, Math.max(DOC_LAI_TOI_DA, Math.ceil(trang.length * .15))), chonTrang = new Set(), can = [];
      for (const c of nghiThieu(thu).sort((x, y) => x[2] - x[1] - (y[2] - y[1]))) { const them = Array.from({ length: c[2] - c[1] + 1 }, (_, i) => c[1] + i).filter(t => !chonTrang.has(t)); if (chonTrang.size + them.length > toiDa) continue; them.forEach(t => chonTrang.add(t)); can.push(c); }
      const lai = [...chonTrang].sort((a, b) => a - b); can.sort((x, y) => x[1] - y[1]);
      if (!lai.length) return [];
      bao(0, lai.length, `Chưa thấy Điều ${gonSo(can.map(c => c[0]))}, AI đang đọc lại ${lai.length} trang ở chỗ đó...`);
      try {
        const r = await docFile(nguon, goi, (x, t) => bao(x, t, `Đang đọc lại chỗ thiếu Điều: ${x}/${t} trang`), dung, lai, 3);
        if (dung.aborted) return [];
        const moi = trang.map((x, i) => r.trang[i] || x);
        if (TachLuat.tach(gopTrang(moi, thieu), { ma: 'x' }).thieuDieu.length < thu.thieuDieu.length) trang = moi;
        return lai;
      } catch (e) { return []; }   // đọc lại không được thì giữ bản đã đọc, biểu mẫu vẫn nhắc
    }

    // Đọc lại cả văn bản, rồi giữ bản đọc nào đủ hơn. Dừng hay lỗi giữa chừng thì vẫn còn bản đang có
    async function buocDocLai() {
      const thanh = el('progress'), chu = el('p', 'Đang đọc lại từ đầu...'); chu.setAttribute('aria-live', 'polite');
      const l = lan = new AbortController(), cuTrang = trang, cuThieu = thieu, cuLai = daDocLai;
      const thieuBaoNhieu = () => TachLuat.tach(gopTrang(trang, thieu), { ma: 'x' }).thieuDieu.length + 5 * thieu.length;
      const troVe = () => { trang = cuTrang; thieu = cuThieu; daDocLai = cuLai; };
      ve(chu, thanh, el('p', 'Bạn giữ màn hình này mở trong lúc AI đọc.', 'nho'), hang(nut('Dừng', '', () => { l.abort(); troVe(); buocXem(); })));
      const bao = (x, t, nhan) => { thanh.max = t; thanh.value = x; chu.textContent = nhan || `AI đã đọc lại ${x}/${t} trang`; };
      try {
        const truoc = thieuBaoNhieu(); bao(0, trang.length);
        const r = await docFile(nguon, goi, bao, l.signal, null, 1); if (l.signal.aborted) return;
        trang = Array.from(cuTrang, (x, i) => r.trang[i] || x || ''); thieu = r.thieu.filter(([t]) => !trang[t - 1]);
        const lai = await doBu(chu, bao, l.signal); if (l.signal.aborted) return; daDocLai = lai;
        const kem = thieuBaoNhieu() > truoc; if (kem) troVe(); if (!cu) luuTam.ghi(dau, trang);
        if (!buocXem.tt?.so_hieu && !cu) { const tt = await goi('docThongTinLuat', trang.join('\n')).catch(() => ({})); if (l.signal.aborted) return; buocXem.tt = { ...tt, ...Object.fromEntries(Object.entries(buocXem.tt || {}).filter(([, v]) => v)) }; }
        buocXem(kem ? 'Bản đọc lần trước đủ hơn nên app giữ bản trước.' : '', kem ? '' : 'Đã đọc lại xong. ');
      } catch (e) { if (!l.signal.aborted) { troVe(); buocXem('Chưa đọc lại được: ' + loiGon(e)); } }
    }

    async function buocDoc(_e, chi) {
      const thanh = el('progress'), chu = el('p', 'Đang mở file...'); chu.setAttribute('aria-live', 'polite');
      const l = lan = new AbortController();
      const nhoTam = !chi && !cu && !!dau; let daCo = 0;
      ve(chu, thanh, el('p', 'Bạn giữ màn hình này mở trong lúc AI đọc.' + (nhoTam ? ' Nếu phải dừng, lần sau bạn chọn lại đúng file này thì AI đọc tiếp.' : ''), 'nho'), hang(nut('Dừng', '', () => { l.abort(); chi ? buocXem() : cu ? dong() : buocChon(); })));
      try {
        if (!chi && !cu) { if (files.reduce((t, f) => t + f.size, 0) > FILE_TOI_DA) throw new Error('File lớn hơn 60 MB. Bạn giảm dung lượng hoặc tách ra nhé.'); nguon = await moFile(files); trang = Array(nguon.soTrang).fill(''); }
        if (nhoTam) { const san = await luuTam.lay(dau); if (l.signal.aborted) return; if (san?.length === trang.length) trang = san; daCo = trang.filter(Boolean).length; }
        const bao = (x, t, nhan) => { thanh.max = t; thanh.value = x; chu.textContent = nhan || `AI đã đọc ${x}/${t} trang`; };
        bao(daCo, chi ? chi.length : nguon.soTrang, daCo && `Đọc tiếp từ lần trước, đã có ${daCo}/${nguon.soTrang} trang`);
        const r = await docFile(nguon, goi, (x, t, nhan) => bao(x + daCo, t + daCo, nhan), l.signal, chi, 0, nhoTam ? { san: trang, luu: moi => luuTam.ghi(dau, trang.map((x, i) => moi[i] || x)) } : {});
        if (l.signal.aborted) return;
        r.trang.forEach((x, i) => { trang[i] = x; }); thieu = r.thieu; daDocLai = await doBu(chu, bao, l.signal); if (l.signal.aborted) return; if (nhoTam) luuTam.ghi(dau, trang);
        if (!trang.some(Boolean)) throw new Error('AI chưa đọc được trang nào. Bạn thử lại sau ít phút.');
        if (!chi && !cu) { chu.textContent = 'Đang tìm số hiệu và ngày hiệu lực...'; buocXem.tt = await goi('docThongTinLuat', trang.join('\n')).catch(() => ({})); }
        ({ nhom, vanBan, doan } = await layKho());
        if (!l.signal.aborted) buocXem('', daCo ? 'Đã đọc tiếp từ lần trước. ' : '');
      } catch (e) { if (!l.signal.aborted) (cu ? buocHong : buocChon)(e.message); }
    }

    const gonSo = ds => { const s = [...new Set(ds)].sort((a, b) => a - b), ra = []; s.forEach(n => { const c = ra.at(-1); if (c && n === c[1] + 1) c[1] = n; else ra.push([n, n]); }); return ra.map(([a, b]) => (a === b ? a : b === a + 1 ? `${a}, ${b}` : `${a} đến ${b}`)).join(', '); };
    function buocXem(loi, dauDong = '') {
      lan = null;
      const t = buocXem.tt || {}, thu = TachLuat.tach(gopTrang(trang, thieu), { ma: 'x' });
      const loai = oNhap('Loại', t.loai), so = oNhap('Số hiệu', t.so_hieu), ten = oNhap('Tên văn bản', t.ten), ban = oNhap('Ngày ban hành', t.ngay_ban_hanh, 'date'), luc = oNhap('Hiệu lực từ', t.hieu_luc_tu, 'date');
      const nh = el('div', null, 'nhom-list'), hopNhom = el('div', null, 'rong'), moi = el('input'); nh.setAttribute('role', 'radiogroup'); nh.setAttribute('aria-label', 'Nhóm văn bản luật'); hopNhom.append(el('span', 'Nhóm văn bản luật', 'ten-o'), nh);
      const dongNhom = (gia, noiDung) => { const l = el('label'), r = el('input'); r.type = 'radio'; r.name = 'nhom-luu'; r.value = gia; r.checked = gia === chonNhom; l.append(r, noiDung); nh.append(l); return r; };
      nhom.forEach(n => dongNhom(n, el('span', n)));
      moi.type = 'text'; moi.placeholder = 'Nhóm mới, gõ tên vào đây'; moi.setAttribute('aria-label', 'Tên nhóm mới'); moi.value = tenMoi;
      const rMoi = dongNhom('*', moi), nhomChon = () => cu ? cu.nhom : nh.querySelector(':checked')?.value;
      if (!nhom.length) rMoi.checked = true;
      moi.oninput = moi.onfocus = () => { rMoi.checked = true; xemTrung(); };
      const luoi = el('div', null, 'luoi'); ten.classList.add('rong'); luoi.append(loai, so, ten, ban, luc, ...(cu ? [] : [hopNhom]));
      const nhac = [], gan = cu ? null : timGiong(thu.json.doan, vanBan, doan), phan = gan ? Math.floor(gan.giong * 100 + 1e-9) : 0, trungLap = phan >= 99;
      if (trungLap) nhac.push(el('p', `Văn bản này giống ${phan}% với ${tenLuat(gan.v)}. Bạn không nên lưu để khỏi trùng.`, 'canh trung-lap'));
      else if (phan >= 90) nhac.push(el('p', `Văn bản này gần giống (${phan}%) ${tenLuat(gan.v)}. Bạn xem có phải cùng một văn bản không rồi hãy lưu.`, 'canh'));
      if (thieu.length) { const p = el('p', `Chưa đọc được trang ${ghiTrang(thieu)}. Hỏi về các trang này sẽ thiếu hoặc sai. `, 'canh'); p.append(nut('Đọc lại các trang này', 'lien', e => { giu(); buocDoc(e, thieu.map(t => t[0])); })); nhac.push(p); }
      if (thu.thieuDieu.length) { const cho = nghiThieu(thu), a = Math.min(...cho.map(c => c[1])), b = Math.max(...cho.map(c => c[2])); nhac.push(el('p', `Chưa nhận ra Điều ${gonSo(thu.thieuDieu)}` + (cho.length ? ` (khoảng trang ${a === b ? a : a + ' đến ' + b})` + (daDocLai.length ? ' dù AI đã đọc lại chỗ đó' : '') : '') + '. Bạn bấm Đọc lại, nếu vẫn thiếu thì xem bản gốc nhé.', 'canh')); }
      const giu = () => { buocXem.tt = { ...t, loai: loai.o.value.trim(), so_hieu: so.o.value.trim(), ten: ten.o.value.trim(), ngay_ban_hanh: ban.o.value, hieu_luc_tu: luc.o.value }; chonNhom = nhomChon(); tenMoi = moi.value.trim(); };
      const trung = el('p', '', 'canh'), xemTrung = () => { const m = taoMa(so.o.value); const co = !cu && m && vanBan.filter(v => v.ma === m), nay = nhomChon() === '*' ? moi.value.trim() : nhomChon(); trung.textContent = !co?.length || trungLap ? '' : co.some(v => v.nhom === nay) ? 'Nhóm này đã có văn bản cùng số hiệu. Lưu sẽ thay bản cũ, bấm Hủy để giữ bản cũ.' : `Văn bản này đã có trong nhóm ${co[0].nhom}.`; };
      so.o.oninput = xemTrung; nh.addEventListener('change', () => { bao.textContent = ''; xemTrung(); }); xemTrung();
      const luu = nut('Lưu', trungLap ? '' : 'chinh', async () => {
        giu(); const tt = buocXem.tt, nhomLuu = nhomChon() === '*' ? moi.value.trim() : nhomChon();
        const thong = !tt.so_hieu && !tt.ten ? 'Bạn điền số hiệu hoặc tên văn bản nhé.' : !nhomLuu ? nhomChon() ? 'Bạn điền tên nhóm mới nhé.' : 'Bạn chọn nhóm nhé.' : '';
        if (thong) { bao.textContent = thong; return; }
        dangLuu = true; k.querySelectorAll('button,input,select').forEach(x => { x.disabled = true; }); luu.textContent = 'Đang lưu...'; bao.textContent = '';
        try {
          const j = TachLuat.tach(gopTrang(trang, thieu), {
            ma: cu ? cu.ma : taoMa(tt.so_hieu || tt.ten), loai: tt.loai, so_hieu: tt.so_hieu, ten: tt.ten, co_quan: tt.co_quan || '', ngay_ban_hanh: tt.ngay_ban_hanh || null, hieu_luc_tu: tt.hieu_luc_tu || null, thay_the: tt.thay_the || '',
            tinh_trang: 'chua_xac_nhan', ghi_chu_tinh_trang: 'Văn bản này do AI đọc từ file, bạn đối chiếu bản gốc khi cần dùng chính thức.' + (thieu.length ? ` Chưa đọc được trang ${thieu.map(t => t[0]).join(', ')}.` : ''),
            file_goc: cu?.file_goc || files.map(f => f.name).join(', '), cach_lay_chu: 'AI đọc từ file, chưa đối chiếu với bản gốc.' }).json;
          Object.assign(j.van_ban[0], { so_trang: trang.length, trang_thieu: thieu.map(t => t[0]), trang_goc: Array.from(trang, x => x || ''), dau_file: cu ? cu.dau_file || '' : dau }, cu && { link_goc: cu.link_goc, da_thay_the: !!cu.da_thay_the, hieu_luc_kt: cu.hieu_luc_kt || '', hieu_luc_cau: cu.hieu_luc_cau || '', hieu_luc_ngay: cu.hieu_luc_ngay || '' });
          const goc = []; if (!cu) for (const f of files) goc.push({ ten: f.name, mimeType: f.type || 'application/pdf', base64: await base64(await f.arrayBuffer()) });
          await goi('luuVanBanLuat', { nhom: nhomLuu, du_lieu: j, goc });
          dangLuu = false; if (!cu) luuTam.xoa(dau); k.close(); xong(nhomLuu, [tt.loai, tt.so_hieu || tt.ten].filter(Boolean).join(' '), j.van_ban[0].ma);
        } catch (e) { dangLuu = false; buocXem('Chưa lưu được: ' + loiGon(e)); }
      });
      const hoi = el('p', null, 'hoi-gg'); hoi.append('Trước khi lưu: ', nut('Kiểm tra hiệu lực văn bản', 'lien', () => { const s = so.o.value.trim(), t = ten.o.value.trim(); if (!s && !t) { bao.textContent = 'Bạn điền số hiệu hoặc tên văn bản nhé.'; return; } goi('hoiGoogle', cauHoiGoogle([loai.o.value.trim(), s].filter(Boolean).join(' '), t)); }));
      const docLai = nut('Đọc lại', 'doc-lai', () => { giu(); buocDocLai(); });
      const bao = el('p', loi || '', 'canh'); bao.setAttribute('aria-live', 'polite');
      ve(el('p', dauDong + `Đã đọc ${trang.length - thieu.length}/${trang.length} trang` + (thu.soDieu ? `, ${thu.soDieu} Điều` : '') + '. Bạn xem lại thông tin rồi lưu.'), ...nhac, luoi, hoi, trung, bao, trungLap ? hang(docLai, luu, nut('Hủy', 'chinh', dong)) : hang(docLai, nut('Hủy', '', dong), luu));
    }
    k.showModal(); cu ? buocMoLai() : buocChon();
    return { ban: () => !!lan || dangLuu };
  }
  const xuat = { lamSach, timGiong, moKhung, docFile, tachTrang, moFile, cauHoiGoogle, soTuTenFile };
  window.ThemLuat = xuat;
})();
