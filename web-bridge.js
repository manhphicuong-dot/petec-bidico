// Cầu nối Web dùng Firebase Web SDK v10 — đọc/ghi chung 100% collection Firestore với bản Windows
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import { getFirestore, collection, doc, getDoc, getDocs, setDoc, deleteDoc } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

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
const fsSet = async (col, id, data) => {
  if (!db) throw new Error('Chưa điền firebaseConfig trong github/web-config.js');
  await setDoc(doc(db, col, String(id)), data, { merge: true });
};
const fsDel = async (col, id) => {
  if (!db) throw new Error('Chưa điền firebaseConfig trong github/web-config.js');
  await deleteDoc(doc(db, col, String(id)));
};

const gonMa = (v) => String(v || '').replace(/\s/g, '').toUpperCase();
const gonSo = (v) => String(v || '').replace(/\D/g, '');

async function layNguoiHienTai(usersCache = null) {
  await authReady;
  if (!currentAuthUser || !currentAuthUser.email) return null;
  const email = currentAuthUser.email.trim().toLowerCase();
  let u = null;
  try { u = await fsGet('users', email); } catch (_e) {}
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
      hasAnyUser: users.length > 0,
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
  async saveUserAccount(u) {
    const email = String((u && u.email) || '').trim().toLowerCase();
    if (!email) throw new Error('Thiếu email nhân sự.');
    await fsSet('users', email, { ...u, email });
    return { ok: true };
  },
  async deleteUserAccount(email) {
    const e = String(email || '').trim().toLowerCase();
    if (e) await fsDel('users', e);
    return { ok: true };
  },
  async getDocuments() { return await fsList('documents'); },
  async getFolders() { return await fsList('folders'); },
  async getSettingsData() { return (await fsGet('config', 'settings')) || {}; },
  async saveSettingsData(data) { await fsSet('config', 'settings', data || {}); return { ok: true }; },
  async getWorkflowTemplates() { return await fsList('workflow_templates').catch(() => []); },
  async getHandoverLogs() { return await fsList('handover_logs').catch(() => []); },
  async getBorrowLogs() { return await fsList('borrow_logs').catch(() => []); },
  async getActivityLogs() { return await fsList('activity_logs').catch(() => []); },
  async getDocEditGrants() { return await fsList('doc_edit_grants').catch(() => []); },
  async getMindMaps() { return await fsList('mind_maps').catch(() => []); },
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

    const approvals = await fsList('approvals').catch(() => []);
    const ap = approvals.find((x) => gonMa(x.approvalCode) === upper);
    if (ap) return { valid: true, code: ap.approvalCode, scannedAt: now, scanHistory: [], proposal: ap };

    const stepAp = approvals.find((x) => (x.steps || []).some((s) => gonMa(s.ma) === upper));
    if (stepAp && stepAp.status !== 'APPROVED') {
      const b = stepAp.steps.findIndex((s) => gonMa(s.ma) === upper) + 1;
      return { valid: false, code: upper, scannedAt: now, message: `Mã ${upper} là của bước ${b}/${stepAp.steps.length}, "${stepAp.title}". Yêu cầu này chưa được duyệt đủ các bước.` };
    }

    const nghiPhep = await fsList('nghi_phep').catch(() => []);
    for (const v of nghiPhep) {
      if (v.tt === 'xoa') continue;
      if (v.bgdDuyet && gonSo(v.bgdDuyet.ma) === num) {
        return { valid: true, code: num, scannedAt: now, scanHistory: [], proposal: { approvalCode: num, title: `Đơn xin nghỉ phép — ${v.ten}`, requesterName: v.ten, requesterStaffCode: v.phong || '', amount: 0, steps: [{ roleTitle: 'Trưởng phòng', actedBy: v.tpDuyet ? v.tpDuyet.ten : '', actedAt: v.tpDuyet ? v.tpDuyet.luc : '' }, { roleTitle: 'Ban Tổng Giám Đốc', actedBy: v.bgdDuyet.ten, actedAt: v.bgdDuyet.luc }] } };
      }
      if (v.tpDuyet && gonSo(v.tpDuyet.ma) === num) {
        return { valid: true, code: num, scannedAt: now, scanHistory: [], proposal: { approvalCode: num, title: `Đơn xin nghỉ phép — ${v.ten}`, requesterName: v.ten, requesterStaffCode: v.phong || '', amount: 0, steps: [{ roleTitle: 'Trưởng phòng', actedBy: v.tpDuyet.ten, actedAt: v.tpDuyet.luc }] } };
      }
    }

    const pheDuyet = await fsList('phe_duyet').catch(() => []);
    const pd = pheDuyet.find((x) => gonSo(x.ma) === num || gonMa(x.ma) === upper);
    if (pd) return { valid: true, code: upper, scannedAt: now, scanHistory: [], proposal: { approvalCode: upper, title: pd.ten || 'Yêu cầu phê duyệt', requesterName: (pd.nguoiGui && pd.nguoiGui.ten) || '', requesterStaffCode: '', amount: pd.tien || 0, steps: [{ roleTitle: (pd.nguoiDuyet && pd.nguoiDuyet.chuc) || 'Người duyệt', actedBy: pd.ai || '', actedAt: pd.luc || '' }] } };

    const vpp = await fsList('van_phong_pham').catch(() => []);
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
