// Cầu nối Web dùng Firebase Web SDK v10 — đọc/ghi chung 100% collection Firestore với bản Windows
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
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
  ? new Promise((ok) => onAuthStateChanged(auth, (u) => { currentAuthUser = u; ok(u); }))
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

async function layNguoiHienTai() {
  await authReady;
  if (!currentAuthUser || !currentAuthUser.email) return null;
  const email = currentAuthUser.email.trim().toLowerCase();
  const u = await fsGet('users', email);
  return u ? { ...u, email } : { email, name: currentAuthUser.displayName || email, role: 'guest', status: 'Chưa cấp quyền' };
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
  async getUserInfo() {
    const u = await layNguoiHienTai();
    if (!u) return { isRegistered: false, email: '' };
    return { isRegistered: u.role !== 'guest', ...u };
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
  async getConfigDoc(id) { return await fsGet('config', id); },
  async saveConfigDoc(id, data) { await fsSet('config', id, data); return { ok: true }; }
};

const bridgeImpl = {
  getStatus: () => WEB_RPC.getStatus(),
  loginGoogle: async () => {
    if (!auth) throw new Error('Chưa điền firebaseConfig trong github/web-config.js');
    const res = await signInWithPopup(auth, provider);
    currentAuthUser = res.user;
    return { ok: true, email: res.user.email };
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
