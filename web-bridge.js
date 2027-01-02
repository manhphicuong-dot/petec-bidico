// Cầu nối Web dùng Firebase Web SDK v10 — đọc/ghi chung 100% collection Firestore với bản Windows
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import { getFirestore, collection, doc, getDoc, getDocs } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import { taoPheDuyet } from './phe-duyet-web.js?v=2';

const cfg = (window.VGG_WEB_CONFIG && window.VGG_WEB_CONFIG.firebaseConfig) || {};
let app = null, auth = null, db = null;
const daCauHinh = Boolean(cfg.apiKey && cfg.projectId);

if (daCauHinh) {
  app = initializeApp(cfg);
  auth = getAuth(app);
  db = getFirestore(app);
}

const provider = new GoogleAuthProvider();
let currentAuthUser = null;
const authReady = auth
  ? new Promise((ok) => {
      getRedirectResult(auth).catch(() => {});
      onAuthStateChanged(auth, (u) => { currentAuthUser = u; ok(u); });
    })
  : Promise.resolve(null);

const fsList = async (col) => {
  if (!db) throw new Error('Chưa điền firebaseConfig trong github/web-config.js');
  const snap = await getDocs(collection(db, col));
  return snap.docs.map((d) => ({ ...d.data(), _id: d.id }));
};
const fsGet = async (col, id) => {
  if (!db) throw new Error('Chưa điền firebaseConfig trong github/web-config.js');
  const snap = await getDoc(doc(db, col, String(id)));
  return snap.exists() ? snap.data() : null;
};
// App lưu mỗi bản ghi dưới mã "id_" + base64url của tên
const maApp = (id) => 'id_' + btoa(String.fromCharCode(...new TextEncoder().encode(String(id)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const CHI_TRONG_APP = 'Việc này làm trong app trên máy tính.';
const pheDuyet = taoPheDuyet({
  projectId: cfg.projectId,
  nguoiDung: () => currentAuthUser,
  baoTin: (tieuDe, ds) => { if (window.Swal) window.Swal.fire({ title: tieuDe, text: ds.join('\n'), icon: 'warning', confirmButtonText: 'Đóng' }); else alert(tieuDe + '\n' + ds.join('\n')); }
});
// Các cột app dùng cho danh sách Công văn (DOC_LIST_FIELDS trong src/firebaseBackend.js)
const COT_HO_SO = ['_order', 'sku', 'loaiCongVan', 'soCongVan', 'tenCongVan', 'noiDung', 'noiDungCongVan', 'coQuanBanHanh', 'ngayBanHanh', 'nguoiBanGiao', 'nguoiGiaoNhan', 'ngayTiepNhan', 'phuongThuc', 'ngayGioGiaoNhan', 'luuY', 'folderCode', 'offlineLoc', 'fileUrl', 'thoiGianTao', 'createdAt', 'soBanDienTu', 'soBanGiayGoc', 'soBanCongChung', 'kyXacNhan', 'fileName', 'parentSku', 'hasAiJson', 'giaTriTaiChinh', 'soBanPhoto', 'attachments', 'extraAttachments', 'revisions', 'ownerDeptCode', 'shareScope', 'sharedDepts', 'viTri', 'nguoiDang'];
const biChan = (e) => e && (e.ma === 403 || e.code === 'permission-denied');

const gonMa = (v) => String(v || '').replace(/\s/g, '').toUpperCase();
const gonSo = (v) => String(v || '').replace(/\D/g, '');

async function layNguoiHienTai(usersCache = null) {
  await authReady;
  if (!currentAuthUser || !currentAuthUser.email) return null;
  const email = currentAuthUser.email.trim().toLowerCase();
  let u = null;
  try { u = await fsGet('users', maApp(email)); } catch (_e) {}
  if (!u && Array.isArray(usersCache)) {
    u = usersCache.find((x) => String(x.email || '').trim().toLowerCase() === email) || null;
  }
  if (u) return { ...u, email, name: u.name || currentAuthUser.displayName || email };
  const isRootAdmin = email === 'manhphicuong@gmail.com';
  return {
    email,
    name: currentAuthUser.displayName || (isRootAdmin ? 'Mạnh Phi Cường' : email),
    role: isRootAdmin ? 'admin' : 'staff',
    unregistered: !isRootAdmin
  };
}

const WEB_RPC = {
  ...pheDuyet.rpc,
  async getStatus() {
    await authReady;
    return {
      isWeb: true,
      storageMode: 'firebase',
      firebaseConfigured: daCauHinh,
      hasFirebaseKey: daCauHinh,
      isAuthenticated: Boolean(currentAuthUser),
      googleSignedIn: Boolean(currentAuthUser),
      googleEmail: currentAuthUser ? currentAuthUser.email : ''
    };
  },
  async getAuthBootstrapStatus() {
    await authReady;
    const users = currentAuthUser ? await fsList('users').catch(() => []) : [];
    const currentUser = await layNguoiHienTai(users);
    const realAdmin = Boolean(currentUser && currentUser.role === 'admin');
    return {
      hasAnyUser: users.length > 0 || Boolean(currentUser && !currentUser.unregistered),
      currentUser,
      realAdmin,
      activeTestEmail: '',
      testUsersList: realAdmin ? users.filter((u) => u.active !== false) : [],
      googleSignedIn: Boolean(currentAuthUser),
      googleEmail: currentAuthUser ? currentAuthUser.email : ''
    };
  },
  async getLicenseUnlockStatus() { return { unlocked: true, hasSavedKey: true }; },
  async getUserInfo() {
    const u = await layNguoiHienTai();
    if (!u) return { isRegistered: false, email: '' };
    return { isRegistered: !u.unregistered, ...u };
  },
  async getUsersList() { return await fsList('users'); },
  async saveUserAccount() { throw new Error(CHI_TRONG_APP); },
  async deleteUserAccount() { throw new Error(CHI_TRONG_APP); },
  // Luật Firestore cho lãnh đạo và quản trị đọc toàn bộ. Người khác thấy hồ sơ kèm các yêu cầu đang chờ mình
  async getDocuments() {
    await authReady;
    if (!currentAuthUser) return [];
    let ds;
    try { ds = await pheDuyet.docBang('documents', COT_HO_SO); }
    catch (e) { if (!biChan(e)) throw e; return await pheDuyet.hoSoKem().catch(() => []); }
    const thuTu = (d) => Number(d._order) || Date.parse(d.createdAt || d.thoiGianTao || '') || 0;
    return ds.map((d) => ({ ...d, noiDungCongVan: d.noiDungCongVan || d.noiDung || '', nguoiBanGiao: d.nguoiBanGiao || d.nguoiGiaoNhan || '', hasAiJson: Boolean(d.hasAiJson) })).sort((a, b) => thuTu(b) - thuTu(a));
  },
  async getFolders() { await authReady; return await fsList('folders').catch((e) => { if (biChan(e)) return []; throw e; }); },
  async getSettingsData() { await authReady; return (await fsGet('settings', maApp('main')).catch((e) => { if (biChan(e)) return null; throw e; })) || {}; },
  async saveSettingsData() { throw new Error(CHI_TRONG_APP); },
  async getWorkflowTemplates() { return await fsList('workflowTemplates').catch(() => []); },
  async getHandoverLogs() { return await fsList('handoverLogs').catch(() => []); },
  async getBorrowLogs() { return await fsList('borrowLogs').catch(() => []); },
  async getActivityLogs() { return await fsList('activityLogs').catch(() => []); },
  async getDocEditGrants() { const ra = {}; for (const x of await fsList('docEditGrants').catch(() => [])) if (x.sku) ra[String(x.sku).trim().toUpperCase()] = x.assignedEditors || []; return ra; },
  async getMindMaps() { return await fsList('mindMaps').catch(() => []); },
  async getDriveFolderUrl() { return { url: '' }; },
  async layPheDuyetCan() { return []; },
  async layBanGiu() { return null; },
  async verifyApprovalCode(rawInput) {
    let raw = String(rawInput || '').trim();
    if (!raw) throw new Error('Chưa có mã duyệt hoặc dữ liệu QR để kiểm tra.');
    let code = raw;
    try {
      if (raw.startsWith('{')) {
        const p = JSON.parse(raw);
        code = String(p.code || p.approvalCode || '').trim();
      } else if (raw.includes('|')) {
        code = String(raw.split('|')[0] || '').trim();
      }
    } catch (_e) {}
    const upper = gonMa(code), num = gonSo(code);
    const now = new Date().toISOString();

    await authReady;
    const cuaToi = await pheDuyet.timMa(upper).catch((e) => { if (e.mang) throw e; return null; });
    if (cuaToi) return cuaToi.phieu ? { valid: true, code: upper, scannedAt: now, scanHistory: [], proposal: cuaToi.phieu } : { valid: false, code: upper, scannedAt: now, message: cuaToi.loi };

    // Phần dưới chỉ Ban lãnh đạo và quản trị đọc được
    let chan = false;
    const approvals = await fsList('approvals').catch((e) => { chan = biChan(e); return []; });
    if (chan) return { valid: false, code: upper, scannedAt: now, message: `Không tìm thấy mã duyệt "${upper}" trong các yêu cầu của bạn. Mã của người khác thì bạn kiểm tra trong app.` };
    const ap = approvals.find((x) => gonMa(x.approvalCode) === upper);
    if (ap) return { valid: true, code: ap.approvalCode, scannedAt: now, scanHistory: [], proposal: ap };

    const stepAp = approvals.find((x) => (x.steps || []).some((s) => gonMa(s.ma) === upper));
    if (stepAp && stepAp.status !== 'APPROVED') {
      const b = stepAp.steps.findIndex((s) => gonMa(s.ma) === upper) + 1;
      return { valid: false, code: upper, scannedAt: now, message: `Mã ${upper} là của bước ${b}/${stepAp.steps.length}, "${stepAp.title}". Yêu cầu này chưa được duyệt đủ các bước.` };
    }

    const nghiPhep = await fsList('nghiPhep').catch(() => []);
    for (const v of nghiPhep) {
      if (v.tt === 'xoa') continue;
      const luot = Array.isArray(v.duyet) ? v.duyet : [], k = luot.findIndex((x) => num && gonSo(x.ma) === num);
      if (k >= 0) return { valid: true, code: num, scannedAt: now, scanHistory: [], proposal: { approvalCode: num, title: `Đơn xin nghỉ phép — ${v.ten}`, requesterName: v.ten, requesterStaffCode: v.phong || '', amount: 0, steps: luot.slice(0, k + 1).map((x) => ({ roleTitle: x.cot === 'bgd' ? 'Ban Tổng Giám Đốc' : 'Trưởng phòng', actedBy: x.ten, actedByCode: '', actedAt: x.luc })) } };
      if (v.bgdDuyet && gonSo(v.bgdDuyet.ma) === num) {
        return { valid: true, code: num, scannedAt: now, scanHistory: [], proposal: { approvalCode: num, title: `Đơn xin nghỉ phép — ${v.ten}`, requesterName: v.ten, requesterStaffCode: v.phong || '', amount: 0, steps: [{ roleTitle: 'Trưởng phòng', actedBy: v.tpDuyet ? v.tpDuyet.ten : '', actedAt: v.tpDuyet ? v.tpDuyet.luc : '' }, { roleTitle: 'Ban Tổng Giám Đốc', actedBy: v.bgdDuyet.ten, actedAt: v.bgdDuyet.luc }] } };
      }
      if (v.tpDuyet && gonSo(v.tpDuyet.ma) === num) {
        return { valid: true, code: num, scannedAt: now, scanHistory: [], proposal: { approvalCode: num, title: `Đơn xin nghỉ phép — ${v.ten}`, requesterName: v.ten, requesterStaffCode: v.phong || '', amount: 0, steps: [{ roleTitle: 'Trưởng phòng', actedBy: v.tpDuyet.ten, actedAt: v.tpDuyet.luc }] } };
      }
    }

    const rieng = await fsList('pheDuyet').catch(() => []);
    const pd = rieng.find((x) => gonSo(x.ma) === num || gonMa(x.ma) === upper);
    if (pd) return { valid: true, code: upper, scannedAt: now, scanHistory: [], proposal: { approvalCode: upper, title: pd.ten || 'Yêu cầu phê duyệt', requesterName: (pd.nguoiGui && pd.nguoiGui.ten) || '', requesterStaffCode: '', amount: pd.tien || 0, steps: [{ roleTitle: (pd.nguoiDuyet && pd.nguoiDuyet.chuc) || 'Người duyệt', actedBy: pd.ai || '', actedAt: pd.luc || '' }] } };

    const vpp = await fsList('vanPhongPham').catch(() => []);
    const kv = vpp.find((x) => gonSo(x.ma) === num);
    if (kv) return { valid: true, code: num, scannedAt: now, scanHistory: [], proposal: { approvalCode: num, title: kv.tenFile ? `Bảng báo giá VPP (${kv.tenFile})` : 'Tổng hợp văn phòng phẩm', requesterName: kv.guiTen || '', requesterStaffCode: '', amount: 0, steps: [{ roleTitle: 'Người duyệt VPP', actedBy: kv.duyetTen || '', actedAt: kv.lucDuyet || kv.luc || '' }] } };

    return { valid: false, code: upper, scannedAt: now, message: `Không tìm thấy mã duyệt "${upper}" trên hệ thống.` };
  }
};

const bridgeImpl = {
  getStatus: () => WEB_RPC.getStatus(),
  loginGoogle: async () => {
    if (!auth) throw new Error('Chưa điền firebaseConfig trong github/web-config.js');
    try {
      const res = await signInWithPopup(auth, provider);
      currentAuthUser = res.user;
      return { ok: true, email: res.user.email };
    } catch (err) {
      const code = err && err.code ? String(err.code) : '';
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment' || code === 'auth/cancelled-popup-request') {
        await signInWithRedirect(auth, provider);
        return { ok: true, redirecting: true };
      }
      throw new Error('Đăng nhập Google thất bại: ' + (err && err.message ? err.message : code));
    }
  },
  logoutGoogle: async () => {
    if (auth) await signOut(auth);
    currentAuthUser = null;
    pheDuyet.quen();
    return { ok: true };
  },
  saveConfig: async () => ({ ok: true }),
  callRpc: async (methodName, args = []) => {
    if (!daCauHinh) throw new Error('Bản Web chưa cấu hình firebaseConfig trong github/web-config.js');
    if (typeof WEB_RPC[methodName] === 'function') return await WEB_RPC[methodName](...(args || []));
    throw new Error(`Hàm "${methodName}" cần thêm vào web-bridge.js hoặc Cloud Functions khi triển khai Web đầy đủ.`);
  }
};

if (typeof window.__vggWebResolve === 'function') window.__vggWebResolve(bridgeImpl);
