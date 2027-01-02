// Phê duyệt trên web, dùng với màn phe-duyet/index.html của app. web-bridge.js nạp file này.
// App (từ 3.7.101) ghi sẵn: webNguoi/{email} là danh sách của riêng từng người, webPhieu/{mã} là yêu cầu đang chờ kèm email được duyệt từng bước.
// Web ghi quyết định vào webPhieu, luật Firestore kiểm quyền, không cần máy nào mở app. App mở lên sau đó đưa vào hồ sơ thật.
// File này không có trong renderer/, nên npm run sync-web không ghi đè.
const ngu = (ms) => new Promise((r) => setTimeout(r, ms));
const DOI_NHAN = 60000, DOI_XONG = 150000;
export const gt = (v) => (v == null || 'nullValue' in v ? null : 'mapValue' in v ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, gt(x)])) : 'arrayValue' in v ? (v.arrayValue.values || []).map(gt) : 'integerValue' in v ? Number(v.integerValue) : Object.values(v)[0]);

// nguoiDung(): người dùng Firebase đang đăng nhập, hoặc null. baoTin(tieuDe, dsDong): hiện hộp báo
export function taoPheDuyet({ projectId, nguoiDung, baoTin }) {
  const GOC = `projects/${projectId}/databases/(default)/documents`;
  let S = null, P = new Map();   // S: danh sách app ghi cho người này. P: tình trạng mới nhất của từng yêu cầu đang chờ
  const email = () => { const u = nguoiDung(); if (!u) throw new Error('Bạn đăng nhập Google trước giúp.'); return u.email.toLowerCase(); };
  async function goi(duong, o) {
    let r;
    email();
    try { r = await fetch('https://firestore.googleapis.com/v1/' + GOC + duong, { ...o, headers: { Authorization: 'Bearer ' + await nguoiDung().getIdToken(), 'Content-Type': 'application/json' } }); }
    catch (_e) { throw Object.assign(new Error('Mất kết nối mạng.'), { mang: true }); }
    if (!r.ok) throw Object.assign(new Error(r.status === 403 ? 'Firebase chưa cho phép tài khoản này.' : 'Firebase báo lỗi ' + r.status + '.'), { ma: r.status });
    return r.json();
  }
  const ghi = (writes) => goi(':commit', { method: 'POST', body: JSON.stringify({ writes }) });

  async function docNguoi() {
    const n = await goi('/webNguoi/' + encodeURIComponent(email())).catch((e) => { if (e.ma === 404) return null; throw e; });
    if (!n) throw new Error(`Tài khoản ${email()} chưa được cấp quyền duyệt trên web. Mở app từ bản 3.7.101 một lần để app ghi quyền, và kiểm tra email này trong Nhân sự.`);
    S = JSON.parse(gt(n.fields.du));
    if (n.fields.may) localStorage.setItem('may', gt(n.fields.may));
    return S;
  }
  // Phiếu văn phòng phẩm của từng phòng không lưu mã trong hồ sơ, nên không hiện mã
  const coMa = (id) => !String(id).startsWith('vpp:P|');
  async function layPheDuyet() {
    const [, p] = await Promise.all([docNguoi(), goi(':runQuery', { method: 'POST', body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'webPhieu' }], where: { fieldFilter: { field: { fieldPath: 'xem' }, op: 'ARRAY_CONTAINS', value: { stringValue: email() } } } } }) })]);
    P = new Map(p.filter((x) => x.document).map(({ document: d }) => { const v = gt({ mapValue: d }); return [v.ma, { ...v, ten: d.name, moc: d.updateTime }]; }));
    baoLoi(S.loiWeb || []);
    const ten = new Map([[S.toi.id, S.toi.ten], ...S.nguoi.map((x) => [x.id, x.ten])]);
    // Ghép quyết định đã bấm trên web mà app chưa đưa vào hồ sơ
    const ds = S.ds.map((y) => {
      if (y.tt !== 'cho') return y;
      const d = P.get(y.id), { qb, ...z } = y;
      if (!d || d.v !== String(y.moc || '')) return { ...z, q: '' };   // app đang cập nhật yêu cầu này
      z.b = z.b.map((b, i) => { const q = d.qd['b' + i]; return q ? { ...b, tt: q.viec, ai: ten.get(q.ai) || q.ai, luc: q.luc, chu: q.chu, ma: coMa(y.id) ? q.ma : '' } : b; });
      z.tt = d.tt; z.i = Math.min(d.buoc, z.b.length - 1);
      z.q = d.tt === 'cho' && (d.nguoi['b' + d.buoc] || []).includes(email()) ? (qb ? qb[d.buoc] : y.q) || '' : '';
      return z;
    });
    return { ...S, hs: undefined, loiWeb: undefined, ds };
  }
  // Lượt duyệt trên web không đưa được vào hồ sơ (yêu cầu vừa bị rút chẳng hạn): phải nói cho người bấm biết
  function baoLoi(ds) {
    const xem = localStorage.getItem('loiWeb') || '', moi = ds.filter((x) => x.luc > xem);
    if (!moi.length) return;
    localStorage.setItem('loiWeb', moi.map((x) => x.luc).sort().pop());
    baoTin('Có lượt duyệt chưa được ghi vào hồ sơ', moi.map((x) => `${x.ten || 'Yêu cầu'}: ${x.loi}`));
  }

  const maSau = () => { const a = new Uint32Array(1); do crypto.getRandomValues(a); while (a[0] >= 4294800000); return String(100000 + a[0] % 900000); };
  async function pheDuyetXuLy(p) {
    p = p || {};
    const viec = p.viec, chu = String(p.chu || '').trim().slice(0, 1900), cu = P.get(p.id);
    if (!['duyet', 'tra', 'tuchoi'].includes(viec)) throw new Error('Thao tác duyệt không hợp lệ.');
    if (viec !== 'duyet' && !chu) throw new Error('Hãy ghi lý do để người gửi biết cần làm gì.');
    await layPheDuyet();
    const d = P.get(p.id), y = S.ds.find((x) => x.id === p.id);
    if (!d || !y || d.tt !== 'cho' || d.buoc !== p.buoc || (cu && cu.v !== d.v) || d.v !== String(y.moc || '')) throw new Error('Yêu cầu này vừa thay đổi, bạn bấm Tải lại giúp.');
    if (d.khoa) throw new Error('Yêu cầu này đang được cập nhật, bạn thử lại sau ít giây.');
    const s = (v) => ({ stringValue: v }), k = 'b' + d.buoc, ma = viec === 'duyet' ? maSau() : '', het = d.buoc + 1 === d.so;
    const fields = { qd: { mapValue: { fields: { [k]: { mapValue: { fields: { ai: s(email()), viec: s(viec), chu: s(chu), ma: s(ma) } } } } } }, buoc: { integerValue: String(viec === 'duyet' ? d.buoc + 1 : d.buoc) }, tt: s(viec !== 'duyet' ? viec : het ? 'xong' : 'cho'), co: { booleanValue: true } };
    try { await ghi([{ update: { name: d.ten, fields }, updateMask: { fieldPaths: [...['ai', 'viec', 'chu', 'ma'].map((c) => `qd.${k}.${c}`), 'buoc', 'tt', 'co'] }, updateTransforms: [{ fieldPath: `qd.${k}.luc`, setToServerValue: 'REQUEST_TIME' }], currentDocument: { updateTime: d.moc } }]); }
    catch (e) {
      if (e.mang) {   // mất mạng giữa chừng: xem đã ghi chưa
        const moi = await layPheDuyet().catch(() => null), q = moi && (P.get(p.id) || { qd: {} }).qd[k];
        if (!q || q.ai !== email() || q.ma !== ma) throw new Error(moi ? 'Mất kết nối, chưa ghi được. Bạn bấm lại giúp.' : 'Mất kết nối mạng. Chưa rõ đã ghi xong chưa, bạn bấm Tải lại để xem.');
      } else throw new Error(e.ma === 403 ? 'Bạn không được duyệt bước này.' : e.ma === 400 || e.ma === 409 ? 'Yêu cầu này vừa thay đổi, bạn bấm Tải lại giúp.' : e.message);
    }
    goiMay();
    const kq = await layPheDuyet(), z = kq.ds.find((x) => x.id === p.id);
    kq.bao = viec === 'tra' ? 'Đã trả lại để sửa.' : viec === 'tuchoi' ? 'Đã từ chối.' : `${coMa(p.id) ? `Mã duyệt ${ma}. ` : ''}${het ? 'Đã duyệt xong.' : `Đã chuyển sang ${z && z.b[z.i] ? z.b[z.i].ten : 'bước sau'}.`}`;
    return kq;
  }

  // Báo cho Apps Script (nếu đã bật) đưa ngay vào hồ sơ và gửi Zalo. Chỉ là tiếng gõ cửa, không mang quyền hay nội dung gì
  function goiMay() {
    const u = localStorage.getItem('may') || '';
    if (/^https:\/\/script\.google\.com\/(a\/)?(macros|[\w.-]+)(\/[\w.-]+)*\/exec$/.test(u)) fetch(u, { method: 'POST', mode: 'no-cors', keepalive: true, credentials: 'omit', body: '{"duyet":1}' }).catch(() => {});
  }
  // Gửi mới, gửi lại, rút: một máy đang mở app, hoặc Apps Script, chạy đúng hàm của app dưới tên người này
  async function nhoApp(ten, ds) {
    const u = nguoiDung(), id = [...crypto.getRandomValues(new Uint8Array(15))].map((b) => b.toString(16).padStart(2, '0')).join(''), name = `${GOC}/webDuyet/${id}`, s = (v) => ({ stringValue: v });
    await ghi([{ update: { name, fields: { email: s(email()), nguoi: s((u.displayName || '').slice(0, 190)), ten: s(ten), p: s(JSON.stringify(ds)), tt: s('cho') } }, updateTransforms: [{ fieldPath: 'luc', setToServerValue: 'REQUEST_TIME' }], currentDocument: { exists: false } }]);
    goiMay();
    const t0 = Date.now();
    for (;;) {
      await ngu(Date.now() - t0 < 15000 ? 1000 : 2500);
      let f;
      try { f = (await goi('/webDuyet/' + id)).fields; } catch (e) { if (e.mang && Date.now() - t0 < DOI_XONG) continue; throw new Error(e.message + ' Chưa rõ đã ghi xong chưa, bạn bấm Tải lại để xem.'); }
      const tt = f.tt.stringValue, qua = Date.now() - t0;
      if (tt === 'xong') return JSON.parse(f.kq.stringValue);
      if (tt === 'loi') throw new Error(f.kq.stringValue);
      if (tt === 'cho' && qua > DOI_NHAN) {
        // Hủy được nghĩa là chưa máy nào nhận, chắc chắn chưa có gì được ghi
        if (await ghi([{ delete: name, currentDocument: { exists: true } }]).then(() => true, () => false)) throw new Error('Chưa gửi được, chưa có gì được ghi. Gửi yêu cầu, gửi lại và rút cần một máy đang mở app từ bản 3.7.101. Duyệt thì lúc nào cũng được.');
      }
      if (qua > DOI_XONG) throw new Error('Hệ thống chưa trả lời. Chưa rõ đã ghi xong chưa, bạn bấm Tải lại để xem.');
    }
  }
  const quaApp = (ten) => async (p) => {
    if (ten === 'pheDuyetGui' && !(p && ['de', 'tt'].includes(p.k))) throw new Error('Loại yêu cầu này gửi trong app trên máy tính.');
    const { bao } = await nhoApp(ten, [p]);
    return { ...await layPheDuyet(), bao };
  };

  // Tra mã trong các yêu cầu của người này, kể cả lượt vừa duyệt trên web chưa vào hồ sơ
  async function timMa(ma) {
    const so = (v) => String(v || '').replace(/\s/g, ''), { ds } = await layPheDuyet();
    const y = ds.find((x) => x.b.some((b) => b.tt === 'duyet' && so(b.ma) === ma));
    if (!y) return ds.some((x) => x.b.some((b) => (b.ls || []).some((l) => so(l.ma) === ma))) ? { loi: `Mã ${ma} đã hết hiệu lực vì nội dung được sửa và duyệt lại.` } : null;
    if (y.tt !== 'xong') return { loi: `Mã ${ma} là của bước ${y.b.findIndex((b) => so(b.ma) === ma) + 1}/${y.b.length}, "${y.ten}". Yêu cầu này chưa được duyệt đủ các bước.` };
    return { phieu: { approvalCode: ma, title: y.ten, requesterName: y.gui.ten, requesterStaffCode: '', amount: y.tien || 0, steps: y.b.filter((b) => b.tt === 'duyet').map((b) => ({ roleTitle: b.chuc || '', actedBy: b.ai || b.ten, actedByCode: '', actedAt: b.luc })) } };
  }

  // Hồ sơ kèm các yêu cầu đang chờ người này, để mở được file ngay trong lúc duyệt
  async function hoSoKem() {
    const s = S || await docNguoi();
    return Object.values(s.hs || {}).map(({ tep, ...d }) => ({ ...d, fileUrl: (tep[0] || {}).url || '', fileName: (tep[0] || {}).ten || '', attachments: tep.slice(1).map((t) => ({ name: t.ten, url: t.url, fileUrl: t.url })) }));
  }
  // Đọc cả bảng nhưng chỉ lấy các cột cần cho danh sách
  async function docBang(bang, cot) {
    const ra = [];
    let trang = '';
    do {
      const d = await goi(`/${bang}?pageSize=300${cot.map((c) => '&mask.fieldPaths=' + c).join('')}${trang ? '&pageToken=' + encodeURIComponent(trang) : ''}`);
      for (const x of d.documents || []) ra.push(gt({ mapValue: x }));
      trang = d.nextPageToken || '';
    } while (trang);
    return ra;
  }
  return { docBang, hoSoKem, timMa, docNguoi, quen: () => { S = null; P = new Map(); }, rpc: { layPheDuyet, pheDuyetXuLy, pheDuyetGui: quaApp('pheDuyetGui'), pheDuyetGuiLai: quaApp('pheDuyetGuiLai'), pheDuyetRut: quaApp('pheDuyetRut'), pheDuyetCaiDat: async () => { throw new Error('Đổi quy trình làm trong app trên máy tính.'); } } };
}
