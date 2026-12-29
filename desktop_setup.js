(function () {
  if (!window.vggDesktopBridge) return;

  const style = document.createElement('style');
  style.textContent = `
    #vgg-cloud-modal-bg {
      position: fixed; inset: 0; z-index: 99999; background: rgba(15,23,42,0.55);
      display: none; align-items: center; justify-content: center; padding: 16px;
      font-family: system-ui, -apple-system, sans-serif;
    }
    #vgg-cloud-modal {
      background: #fff; border-radius: 16px; max-width: 580px; width: 100%; max-height: 90vh; overflow-y: auto;
      padding: 22px; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.35);
      color: #1e293b;
    }
    #vgg-cloud-modal.vgg-inline-mode {
      max-width: none; max-height: none; overflow-y: visible;
      box-shadow: 0 1px 3px rgba(15,23,42,0.06); border: 1px solid #e2e8f0;
    }
    .vgg-field { margin-bottom: 14px; }
    .vgg-label { display: block; font-size: 11px; font-weight: 700; text-transform: uppercase; color: #64748b; margin-bottom: 5px; }
    .vgg-input, .vgg-textarea {
      width: 100%; box-sizing: border-box; border: 1px solid #cbd5e1; border-radius: 8px;
      padding: 8px 10px; font-size: 13px; color: #0f172a; outline: none;
    }
    .vgg-input:focus, .vgg-textarea:focus { border-color: #ea580c; }
    .vgg-btn {
      border: none; border-radius: 8px; padding: 8px 14px; font-size: 12px; font-weight: 700;
      cursor: pointer; display: inline-flex; align-items: center; gap: 6px;
    }
    .vgg-btn-primary { background: #ea580c; color: #fff; }
    .vgg-btn-primary:hover { background: #c2410c; }
    .vgg-btn-dark { background: #0f172a; color: #fff; }
    .vgg-btn-light { background: #f1f5f9; color: #334155; }
    .vgg-mode-tabs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 16px; }
    .vgg-mode-tab {
      border: 2px solid #e2e8f0; border-radius: 10px; padding: 10px 12px; cursor: pointer;
      background: #f8fafc; text-align: left; transition: all 0.15s;
    }
    .vgg-mode-tab.active {
      border-color: #ea580c; background: #fff7ed;
    }
    .vgg-mode-title { font-size: 13px; font-weight: 800; color: #0f172a; }
    .vgg-mode-sub { font-size: 11px; color: #64748b; margin-top: 2px; }
  `;
  document.head.appendChild(style);

  const bg = document.createElement('div');
  bg.id = 'vgg-cloud-modal-bg';
  bg.innerHTML = `
    <div id="vgg-cloud-modal">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;padding-bottom:12px;border-bottom:1px solid #e2e8f0;">
        <div>
          <div style="font-size:16px;font-weight:800;color:#0f172a;">Cài Đặt Kết Nối, Chế Độ &amp; Đồng Bộ</div>
          <div style="font-size:12px;color:#64748b;">Cấu hình ID/API trước, chọn chế độ làm việc Cloud/Local và đồng bộ dữ liệu khi cần</div>
        </div>
        <button id="vgg-close-modal" class="vgg-btn vgg-btn-light">✕</button>
      </div>

      <!-- 1. CÀI ĐẶT KẾT NỐI & TÀI KHOẢN GOOGLE -->
      <div style="margin-bottom:14px;padding:14px;border-radius:12px;border:1px solid #e2e8f0;background:#ffffff;">
        <div style="font-size:12px;font-weight:800;color:#0f172a;margin-bottom:10px;display:flex;align-items:center;gap:6px;">
          <span>🔑 1. TÀI KHOẢN KẾT NỐI</span>
        </div>

        <div id="vgg-auth-field" class="vgg-field" style="margin-bottom:0;">
          <label id="vgg-auth-label" class="vgg-label">Tài khoản Google</label>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span id="vgg-auth-status" style="font-size:12px;font-weight:600;color:#d97706;">⚠ Chưa đăng nhập Google</span>
            <button id="vgg-login-btn" class="vgg-btn vgg-btn-primary">Đăng Nhập Google</button>
            <button id="vgg-logout-btn" class="vgg-btn vgg-btn-light" style="display:none;">Đăng Xuất</button>
          </div>
        </div>

        <div id="vgg-local-folder-field" class="vgg-field" style="display:none;margin-top:10px;margin-bottom:0;">
          <label class="vgg-label">Thư mục lưu dữ liệu trên máy</label>
          <div style="display:flex;gap:8px;align-items:center;">
            <input id="vgg-local-dir" class="vgg-input" readonly placeholder="Chọn thư mục trên ổ cứng...">
            <button type="button" id="vgg-pick-local-dir" class="vgg-btn vgg-btn-dark" style="white-space:nowrap;">Chọn thư mục...</button>
          </div>
        </div>

        <div id="vgg-secret-field" class="vgg-field" style="margin-top:10px;margin-bottom:0;">
          <label class="vgg-label">File OAuth JSON (client_secret_*.json)</label>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span id="vgg-secret-status" style="font-size:12px;font-weight:600;color:#dc2626;">✖ Chưa chọn file JSON</span>
            <button id="vgg-pick-secret" class="vgg-btn vgg-btn-dark">Chọn file JSON...</button>
          </div>
        </div>

        <div id="vgg-firebase-field" class="vgg-field" style="display:none;margin-top:10px;margin-bottom:0;">
          <label class="vgg-label">Khóa Firebase Service Account (.json)</label>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span id="vgg-firebase-status" style="font-size:12px;font-weight:600;color:#dc2626;">✖ Chưa chọn file Firebase JSON</span>
            <button type="button" id="vgg-pick-firebase-key" class="vgg-btn vgg-btn-dark">Chọn file Firebase JSON...</button>
          </div>
        </div>
      </div>

      <!-- 2. CHỌN CHẾ ĐỘ LÀM VIỆC (CLOUD / LOCAL) -->
      <div id="vgg-mode-section" style="margin-bottom:14px;">
        <div class="vgg-label" style="margin-bottom:6px;">2. Chế độ làm việc hiện tại</div>
        <div class="vgg-mode-tabs" style="margin-bottom:0;">
          <button type="button" id="vgg-mode-cloud" class="vgg-mode-tab active" style="display:none;">
            <div class="vgg-mode-title">☁️ Chế độ Cloud</div>
            <div class="vgg-mode-sub">Google Sheets &amp; Drive</div>
          </button>
          <button type="button" id="vgg-mode-firebase" class="vgg-mode-tab">
            <div class="vgg-mode-title">🔥 Chế độ Firebase</div>
            <div class="vgg-mode-sub">Firestore (nhanh) &amp; Drive</div>
          </button>
          <button type="button" id="vgg-mode-local" class="vgg-mode-tab">
            <div class="vgg-mode-title">💾 Chế độ Local</div>
            <div class="vgg-mode-sub">Ổ cứng máy tính</div>
          </button>
        </div>
      </div>

      <!-- 3. ĐỒNG BỘ DỮ LIỆU (THU GỌN MẶC ĐỊNH, BẤM ĐỂ MỞ) -->
      <details style="margin-bottom:14px;padding:12px;border-radius:12px;border:1px solid #e2e8f0;background:#f8fafc;">
        <summary style="font-size:12px;font-weight:800;color:#0f172a;cursor:pointer;user-select:none;">🔄 3. Đồng Bộ Dữ Liệu</summary>
        <div style="margin-top:12px;">
          <div style="display:none;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px;">
            <div id="vgg-sync-section" style="padding:12px;border-radius:10px;border:1px solid #fed7aa;background:#fff7ed;display:flex;flex-direction:column;justify-content:space-between;gap:8px;">
              <div>
                <div style="font-size:11px;font-weight:800;color:#9a3412;">☁️ → 💾 TẢI TỪ CLOUD VỀ MÁY</div>
                <div style="font-size:11px;color:#7c2d12;margin-top:2px;line-height:1.35;">Sao lưu &amp; gộp hồ sơ từ Drive về Local</div>
              </div>
              <button type="button" id="vgg-sync-btn" class="vgg-btn vgg-btn-primary" style="width:100%;justify-content:center;">⬇️ Đồng Bộ Về Máy</button>
              <div id="vgg-sync-progress-wrap" style="display:none;">
                <div style="height:6px;width:100%;background:#e2e8f0;border-radius:999px;overflow:hidden;">
                  <div id="vgg-sync-bar" style="height:100%;width:0%;background:#ea580c;transition:width 0.2s;"></div>
                </div>
                <div id="vgg-sync-status" style="font-size:10px;color:#334155;margin-top:4px;font-weight:600;"></div>
              </div>
            </div>

            <div id="vgg-sync-up-section" style="padding:12px;border-radius:10px;border:1px solid #bae6fd;background:#f0f9ff;display:flex;flex-direction:column;justify-content:space-between;gap:8px;">
              <div>
                <div style="font-size:11px;font-weight:800;color:#0369a1;">💾 → ☁️ ĐẨY TỪ MÁY LÊN CLOUD</div>
                <div style="font-size:11px;color:#0c4a6e;margin-top:2px;line-height:1.35;">Đẩy hồ sơ mới &amp; file từ Local lên Cloud</div>
              </div>
              <button type="button" id="vgg-sync-up-btn" class="vgg-btn vgg-btn-dark" style="width:100%;justify-content:center;">⬆️ Đẩy Lên Cloud</button>
              <div id="vgg-sync-up-progress-wrap" style="display:none;">
                <div style="height:6px;width:100%;background:#e2e8f0;border-radius:999px;overflow:hidden;">
                  <div id="vgg-sync-up-bar" style="height:100%;width:0%;background:#0284c7;transition:width 0.2s;"></div>
                </div>
                <div id="vgg-sync-up-status" style="font-size:10px;color:#334155;margin-top:4px;font-weight:600;"></div>
              </div>
            </div>
          </div>

          <div id="vgg-fb-sync-section" style="margin-bottom:12px;padding:12px;border-radius:10px;border:1px solid #fecaca;background:#fef2f2;display:flex;flex-direction:column;gap:8px;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
              <div>
                <div style="font-size:11px;font-weight:800;color:#991b1b;">🔥 → 💾 TẢI DỮ LIỆU TỪ FIREBASE VỀ MÁY</div>
                <div style="font-size:11px;color:#7f1d1d;margin-top:2px;">Lấy Firebase làm gốc: tải &amp; đồng bộ dữ liệu từ Firebase về ổ cứng Local</div>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button type="button" id="vgg-migrate-fb-btn" class="vgg-btn" style="display:none;background:#dc2626;color:#fff;white-space:nowrap;">🔥 Đồng Bộ Lên Firebase</button>
                <button type="button" id="vgg-sync-luat-fb-btn" class="vgg-btn" style="background:#b91c1c;color:#fff;white-space:nowrap;">📚 Chép Luật Drive → Firebase</button>
                <button type="button" id="vgg-fb-to-local-btn" class="vgg-btn vgg-btn-dark" style="white-space:nowrap;">💾 Tải Firebase Về Máy</button>
              </div>
            </div>
            <div id="vgg-fb-sync-progress-wrap" style="display:none;">
              <div style="height:6px;width:100%;background:#fee2e2;border-radius:999px;overflow:hidden;">
                <div id="vgg-fb-sync-bar" style="height:100%;width:0%;background:#dc2626;transition:width 0.2s;"></div>
              </div>
              <div id="vgg-fb-sync-status" style="font-size:10px;color:#7f1d1d;margin-top:4px;font-weight:600;"></div>
            </div>
          </div>

          <div style="display:none;grid-template-columns:1fr 1fr;gap:8px;padding-top:10px;border-top:1px solid #e2e8f0;">
            <div>
              <label style="display:block;font-size:10px;font-weight:700;color:#64748b;margin-bottom:3px;">VỀ MÁY: TRÙNG TÊN FILE</label>
              <select id="vgg-sync-file-mode" class="vgg-input" style="padding:5px 8px;font-size:11px;">
                <option value="keep_both">Giữ cả 2 (Thêm hậu tố Cloud)</option>
                <option value="overwrite_cloud">Ghi đè theo bản Google Drive</option>
              </select>
            </div>
            <div>
              <label style="display:block;font-size:10px;font-weight:700;color:#64748b;margin-bottom:3px;">VỀ MÁY: TRÙNG MÃ SKU</label>
              <select id="vgg-sync-doc-mode" class="vgg-input" style="padding:5px 8px;font-size:11px;">
                <option value="keep_local">Giữ thông tin đang có ở Local</option>
                <option value="prefer_cloud">Cập nhật theo Google Sheets</option>
              </select>
            </div>
            <div>
              <label style="display:block;font-size:10px;font-weight:700;color:#64748b;margin-bottom:3px;">LÊN CLOUD: TRÙNG MÃ SKU</label>
              <select id="vgg-sync-up-doc-mode" class="vgg-input" style="padding:5px 8px;font-size:11px;">
                <option value="skip_existing">Chỉ đẩy hồ sơ mới (Giữ bản Cloud)</option>
                <option value="overwrite_cloud">Cập nhật đè thông tin lên Cloud</option>
              </select>
            </div>
            <div>
              <label style="display:block;font-size:10px;font-weight:700;color:#64748b;margin-bottom:3px;">LÊN CLOUD: FILE ĐÍNH KÈM</label>
              <select id="vgg-sync-up-file-mode" class="vgg-input" style="padding:5px 8px;font-size:11px;">
                <option value="skip_if_has_drive">Chỉ tải nếu Cloud chưa có file</option>
                <option value="upload_new">Tải lại file từ Local lên Drive</option>
              </select>
            </div>
          </div>
        </div>
      </details>

      <div id="vgg-cloud-msg" style="font-size:12px;margin-bottom:10px;color:#dc2626;"></div>

      <div style="display:flex;justify-content:flex-end;gap:8px;border-top:1px solid #e2e8f0;padding-top:12px;">
        <button id="vgg-cancel-btn" class="vgg-btn vgg-btn-light">Đóng</button>
        <button id="vgg-save-btn" class="vgg-btn vgg-btn-primary">💾 Lưu Cài Đặt</button>
      </div>
    </div>
  `;

  const initSetupUI = async () => {
    if (!document.body.contains(bg)) document.body.appendChild(bg);

    const modalEl = bg.querySelector('#vgg-cloud-modal');
    const q = (sel) => modalEl.querySelector(sel);
    let currentMode = 'firebase';
    let lastStatus = { hasClientSecret: false, hasFirebaseKey: false, firebaseProjectId: '', isAuthenticated: false, hasSpreadsheetId: false, geminiKeyCount: 0, storageMode: 'firebase', localDataDir: '' };

    const applyModeUI = (mode) => {
      currentMode = (mode === 'local') ? 'local' : 'firebase';
      q('#vgg-mode-cloud').classList.toggle('active', currentMode === 'cloud');
      q('#vgg-mode-firebase').classList.toggle('active', currentMode === 'firebase');
      q('#vgg-mode-local').classList.toggle('active', currentMode === 'local');

      if (currentMode === 'local') {
        q('#vgg-local-folder-field').style.display = 'block';
        q('#vgg-secret-field').style.display = 'none';
        q('#vgg-firebase-field').style.display = 'none';
        q('#vgg-auth-field').style.display = 'none';
      } else if (currentMode === 'firebase') {
        q('#vgg-local-folder-field').style.display = 'none';
        q('#vgg-secret-field').style.display = lastStatus.hasClientSecret ? 'none' : 'block';
        q('#vgg-firebase-field').style.display = 'block';
        q('#vgg-auth-field').style.display = 'block';
        q('#vgg-auth-label').textContent = 'Tài khoản Google (để xem/lưu file PDF Drive)';
      } else {
        q('#vgg-local-folder-field').style.display = 'none';
        q('#vgg-secret-field').style.display = lastStatus.hasClientSecret ? 'none' : 'block';
        q('#vgg-firebase-field').style.display = 'none';
        q('#vgg-auth-field').style.display = 'block';
        q('#vgg-auth-label').textContent = 'Tài khoản Google';
      }
    };

    const syncHeaderBadge = (mode) => {
      const tabLabel = document.getElementById('vgg-online-storage-tab-label');
      if (tabLabel) {
        tabLabel.textContent = mode === 'local'
          ? 'Lưu Trữ Ổ Cứng (Local)'
          : (mode === 'firebase' ? 'Lưu Trữ Firebase (Firestore)' : 'Lưu Trữ Online (Google Drive)');
      }
    };

    const refreshStatus = async () => {
      try {
        const st = await window.vggDesktopBridge.getStatus();
        lastStatus = st;
        const isWeb = Boolean(st.isWeb || (window.vggDesktopBridge && window.vggDesktopBridge.isWeb));
        if (isWeb) {
          q('#vgg-secret-field').style.display = 'none';
          q('#vgg-firebase-field').style.display = 'none';
          q('#vgg-local-folder-field').style.display = 'none';
          if (q('#vgg-mode-section')) q('#vgg-mode-section').style.display = 'none';
          if (!st.firebaseConfigured) {
            q('#vgg-cloud-msg').textContent = 'Bản Web chưa có mã firebaseConfig trong web-config.js.';
          }
        }
        if (st.localDataDir) q('#vgg-local-dir').value = st.localDataDir;

        q('#vgg-secret-status').innerHTML = st.hasClientSecret
          ? '<span style="color:#16a34a;">✔ Đã nạp file client_secret.json</span>'
          : '<span style="color:#dc2626;">✖ Chưa chọn file JSON</span>';
        q('#vgg-firebase-status').innerHTML = st.hasFirebaseKey
          ? `<span style="color:#16a34a;">✔ Đã nạp Firebase (${st.firebaseProjectId || 'OK'})</span>`
          : '<span style="color:#dc2626;">✖ Chưa chọn file Firebase JSON</span>';
        q('#vgg-auth-status').innerHTML = (st.isAuthenticated || st.googleSignedIn)
          ? `<span style="color:#16a34a;">✔ Đã đăng nhập Google${st.googleEmail ? ' (' + st.googleEmail + ')' : ''}</span>`
          : '<span style="color:#d97706;">⚠ Chưa đăng nhập Google</span>';
        q('#vgg-login-btn').style.display = (st.isAuthenticated || st.googleSignedIn) ? 'none' : 'inline-flex';
        q('#vgg-logout-btn').style.display = (st.isAuthenticated || st.googleSignedIn) ? 'inline-flex' : 'none';

        if (!isWeb) applyModeUI(st.storageMode || 'cloud');
        syncHeaderBadge(st.storageMode || 'cloud');
        return st;
      } catch (err) {
        q('#vgg-cloud-msg').textContent = 'Lỗi kiểm tra trạng thái: ' + (err && err.message ? err.message : String(err));
        return lastStatus;
      }
    };

    const openModal = async () => {
      q('#vgg-cloud-msg').textContent = '';
      modalEl.classList.remove('vgg-inline-mode');
      q('#vgg-close-modal').style.display = 'inline-flex';
      q('#vgg-cancel-btn').style.display = 'inline-flex';
      if (modalEl.parentElement !== bg) {
        bg.appendChild(modalEl);
      }
      bg.style.display = 'flex';
      await refreshStatus();
    };

    const mountInline = async (hostEl) => {
      if (!hostEl) return;
      q('#vgg-cloud-msg').textContent = '';
      bg.style.display = 'none';
      modalEl.classList.add('vgg-inline-mode');
      q('#vgg-close-modal').style.display = 'none';
      q('#vgg-cancel-btn').style.display = 'none';
      if (modalEl.parentElement !== hostEl) {
        hostEl.innerHTML = '';
        hostEl.appendChild(modalEl);
      }
      await refreshStatus();
    };

    window.openVggCloudModal = openModal;
    window.mountVggCloudInline = mountInline;
    q('#vgg-close-modal').onclick = () => { bg.style.display = 'none'; };
    q('#vgg-cancel-btn').onclick = () => { bg.style.display = 'none'; };
    q('#vgg-mode-cloud').onclick = () => applyModeUI('cloud');
    q('#vgg-mode-firebase').onclick = () => applyModeUI('firebase');
    q('#vgg-mode-local').onclick = () => applyModeUI('local');

    q('#vgg-pick-local-dir').onclick = async () => {
      const res = await window.vggDesktopBridge.pickLocalFolder();
      if (res && !res.canceled && res.dirPath) {
        q('#vgg-local-dir').value = res.dirPath;
      }
    };

    q('#vgg-pick-secret').onclick = async () => {
      try {
        const res = await window.vggDesktopBridge.pickClientSecret();
        if (res && !res.canceled) await refreshStatus();
      } catch (e) {
        q('#vgg-cloud-msg').style.color = '#dc2626';
        q('#vgg-cloud-msg').textContent = e.message;
      }
    };

    q('#vgg-pick-firebase-key').onclick = async () => {
      try {
        const res = await window.vggDesktopBridge.pickFirebaseKey();
        if (res && !res.canceled) {
          q('#vgg-cloud-msg').style.color = '#16a34a';
          q('#vgg-cloud-msg').textContent = `Đã nạp khóa Firebase Project: ${res.projectId || 'OK'}`;
          await refreshStatus();
        }
      } catch (e) {
        q('#vgg-cloud-msg').style.color = '#dc2626';
        q('#vgg-cloud-msg').textContent = e.message;
      }
    };

    q('#vgg-login-btn').onclick = async () => {
      const msg = q('#vgg-cloud-msg');
      msg.style.color = '#0369a1';
      msg.textContent = 'Đang mở trình duyệt để đăng nhập Google...';
      try {
        await window.vggDesktopBridge.loginGoogle();
        msg.style.color = '#16a34a';
        msg.textContent = 'Đăng nhập Google thành công! Đang tải lại giao diện...';
        await refreshStatus();
        setTimeout(() => window.location.reload(), 450);
      } catch (e) {
        msg.style.color = '#dc2626';
        msg.textContent = e.message;
      }
    };

    q('#vgg-logout-btn').onclick = async () => {
      await window.vggDesktopBridge.logoutGoogle();
      await refreshStatus();
      setTimeout(() => window.location.reload(), 300);
    };

    q('#vgg-migrate-fb-btn').onclick = async () => {
      const btn = q('#vgg-migrate-fb-btn');
      const wrap = q('#vgg-fb-sync-progress-wrap');
      const bar = q('#vgg-fb-sync-bar');
      const statusEl = q('#vgg-fb-sync-status');
      const msg = q('#vgg-cloud-msg');
      msg.textContent = '';

      if (!lastStatus.hasFirebaseKey || !lastStatus.isAuthenticated) {
        msg.style.color = '#dc2626';
        msg.textContent = 'Cần đăng nhập Google trước khi đồng bộ dữ liệu từ Google Sheets lên Firebase.';
        return;
      }

      btn.disabled = true;
      btn.style.opacity = '0.6';
      wrap.style.display = 'block';
      bar.style.width = '12%';
      statusEl.textContent = 'Đang đọc dữ liệu từ Google Sheets và đẩy lên Firebase...';

      let unsub = null;
      if (typeof window.vggDesktopBridge.onSyncProgress === 'function') {
        unsub = window.vggDesktopBridge.onSyncProgress((info) => {
          if (!info) return;
          if (info.phase === 'read') bar.style.width = '35%';
          else if (info.phase === 'write') bar.style.width = '72%';
          else if (info.phase === 'done') bar.style.width = '100%';
          if (info.message) statusEl.textContent = info.message;
        });
      }

      try {
        const res = await window.vggDesktopBridge.migrateSheetsToFirebase();
        bar.style.width = '100%';
        statusEl.textContent = `Hoàn tất! Đã đồng bộ ${res.documents || 0} hồ sơ, ${res.folders || 0} thư mục lên Firebase.`;
        msg.style.color = '#16a34a';
        msg.textContent = 'Đồng bộ lên Firebase thành công!';
      } catch (e) {
        msg.style.color = '#dc2626';
        msg.textContent = (e && e.message) || 'Lỗi đồng bộ lên Firebase.';
      } finally {
        if (unsub) unsub();
        btn.disabled = false;
        btn.style.opacity = '1';
      }
    };

    q('#vgg-sync-luat-fb-btn').onclick = async () => {
      const btn = q('#vgg-sync-luat-fb-btn');
      const wrap = q('#vgg-fb-sync-progress-wrap');
      const bar = q('#vgg-fb-sync-bar');
      const statusEl = q('#vgg-fb-sync-status');
      const msg = q('#vgg-cloud-msg');
      msg.textContent = '';
      if (!lastStatus.hasFirebaseKey || !lastStatus.isAuthenticated) {
        msg.style.color = '#dc2626';
        msg.textContent = 'Cần đăng nhập Google trước khi chép file JSON Luật từ Drive sang Firebase.';
        return;
      }
      btn.disabled = true; btn.style.opacity = '0.6';
      wrap.style.display = 'block'; bar.style.width = '30%';
      statusEl.textContent = 'Đang đọc các file JSON Luật từ Google Drive và chép sang Firebase...';
      try {
        const res = await window.api.luatDongBoFirebase();
        bar.style.width = '100%';
        statusEl.textContent = `Hoàn tất! Đã đồng bộ ${(res && res.count) || 0} văn bản Luật sang Firebase.`;
        msg.style.color = '#16a34a';
        msg.textContent = 'Đã chép kho Luật sang Firebase thành công!';
      } catch (e) {
        msg.style.color = '#dc2626';
        msg.textContent = (e && e.message) || 'Lỗi chép kho Luật sang Firebase.';
      } finally {
        btn.disabled = false; btn.style.opacity = '1';
      }
    };

    q('#vgg-fb-to-local-btn').onclick = async () => {
      const btn = q('#vgg-fb-to-local-btn');
      const wrap = q('#vgg-fb-sync-progress-wrap');
      const bar = q('#vgg-fb-sync-bar');
      const statusEl = q('#vgg-fb-sync-status');
      const msg = q('#vgg-cloud-msg');
      msg.textContent = '';

      if (!lastStatus.hasFirebaseKey || !lastStatus.isAuthenticated) {
        msg.style.color = '#dc2626';
        msg.textContent = 'Cần đăng nhập Google trước khi tải dữ liệu từ Firebase về máy.';
        return;
      }

      btn.disabled = true;
      btn.style.opacity = '0.6';
      wrap.style.display = 'block';
      bar.style.width = '15%';
      statusEl.textContent = 'Đang tải dữ liệu từ Firebase & Drive về Local...';

      let unsub = null;
      if (typeof window.vggDesktopBridge.onSyncProgress === 'function') {
        unsub = window.vggDesktopBridge.onSyncProgress((info) => {
          if (!info) return;
          if (info.phase === 'read') bar.style.width = '40%';
          else if (info.phase === 'write') bar.style.width = '75%';
          else if (info.phase === 'done') bar.style.width = '100%';
          if (info.message) statusEl.textContent = info.message;
        });
      }

      try {
        const res = await window.vggDesktopBridge.syncFirebaseToLocal({
          fileMode: q('#vgg-sync-file-mode').value,
          docMode: q('#vgg-sync-doc-mode').value
        });
        bar.style.width = '100%';
        statusEl.textContent = `Hoàn tất! Đã tải ${(res && res.documents) || 0} hồ sơ từ Firebase về Local.`;
        msg.style.color = '#16a34a';
        msg.textContent = 'Tải từ Firebase về máy thành công!';
      } catch (e) {
        msg.style.color = '#dc2626';
        msg.textContent = (e && e.message) || 'Lỗi tải từ Firebase về máy.';
      } finally {
        if (unsub) unsub();
        btn.disabled = false;
        btn.style.opacity = '1';
      }
    };

    let unsubscribeSyncProgress = null;
    q('#vgg-sync-btn').onclick = async () => {
      const btn = q('#vgg-sync-btn');
      const wrap = q('#vgg-sync-progress-wrap');
      const bar = q('#vgg-sync-bar');
      const statusEl = q('#vgg-sync-status');
      const msg = q('#vgg-cloud-msg');
      msg.textContent = '';

      if (!lastStatus.hasSpreadsheetId || !lastStatus.isAuthenticated) {
        msg.style.color = '#dc2626';
        msg.textContent = 'Cần nhập ID dữ liệu (Google Sheet) và Đăng nhập Google ở chế độ Cloud trước khi đồng bộ.';
        return;
      }

      btn.disabled = true;
      btn.style.opacity = '0.6';
      wrap.style.display = 'block';
      bar.style.width = '8%';
      statusEl.textContent = 'Đang chuẩn bị đồng bộ...';

      if (unsubscribeSyncProgress) unsubscribeSyncProgress();
      unsubscribeSyncProgress = window.vggDesktopBridge.onSyncProgress((p) => {
        if (!p) return;
        statusEl.textContent = p.message || '';
        if (p.phase === 'files' && p.total > 0) {
          const pct = Math.min(92, 15 + Math.round((p.current / p.total) * 77));
          bar.style.width = pct + '%';
        } else if (p.phase === 'merge') {
          bar.style.width = '96%';
        }
      });

      try {
        const res = await window.vggDesktopBridge.syncCloudToLocal({
          fileConflictMode: q('#vgg-sync-file-mode').value,
          docConflictMode: q('#vgg-sync-doc-mode').value
        });
        bar.style.width = '100%';
        statusEl.textContent = `Hoàn tất! Thư mục mới: ${res.foldersCreated} | Hồ sơ mới: ${res.docsAdded}, cập nhật: ${res.docsUpdated}, giữ Local: ${res.docsKept} | File tải về: ${res.filesDownloaded}, bỏ qua trùng: ${res.filesSkippedSame}, giữ cả 2: ${res.filesKeptBoth}${res.filesFailed ? `, lỗi: ${res.filesFailed}` : ''}`;
        msg.style.color = '#16a34a';
        msg.textContent = 'Đồng bộ Cloud → Ổ cứng thành công! Nếu đang ở chế độ Local, bấm "Lưu & Tải Lại App" để xem dữ liệu mới.';
      } catch (e) {
        bar.style.width = '0%';
        msg.style.color = '#dc2626';
        msg.textContent = 'Lỗi đồng bộ: ' + (e && e.message ? e.message : String(e));
      } finally {
        btn.disabled = false;
        btn.style.opacity = '1';
        if (unsubscribeSyncProgress) {
          unsubscribeSyncProgress();
          unsubscribeSyncProgress = null;
        }
      }
    };

    q('#vgg-sync-up-btn').onclick = async () => {
      const btn = q('#vgg-sync-up-btn');
      const wrap = q('#vgg-sync-up-progress-wrap');
      const bar = q('#vgg-sync-up-bar');
      const statusEl = q('#vgg-sync-up-status');
      const msg = q('#vgg-cloud-msg');
      msg.textContent = '';

      const localVal = q('#vgg-local-dir').value.trim();
      if (!localVal) {
        msg.style.color = '#dc2626';
        msg.textContent = 'Vui lòng chọn thư mục Local trước khi đẩy lên Cloud.';
        return;
      }
      if (!lastStatus.hasSpreadsheetId) {
        msg.style.color = '#dc2626';
        msg.textContent = 'Chưa có ID dữ liệu (Google Sheet).';
        return;
      }
      if (!lastStatus.isAuthenticated) {
        msg.style.color = '#dc2626';
        msg.textContent = 'Vui lòng Đăng nhập Google ở chế độ Cloud trước khi đẩy dữ liệu lên.';
        return;
      }

      btn.disabled = true;
      btn.style.opacity = '0.6';
      wrap.style.display = 'block';
      bar.style.width = '8%';
      statusEl.textContent = 'Đang chuẩn bị đẩy dữ liệu Local lên Cloud...';

      if (unsubscribeSyncProgress) unsubscribeSyncProgress();
      unsubscribeSyncProgress = window.vggDesktopBridge.onSyncProgress((p) => {
        if (!p) return;
        statusEl.textContent = p.message || '';
        if (p.phase === 'files' && p.total > 0) {
          const pct = Math.min(92, 15 + Math.round((p.current / p.total) * 77));
          bar.style.width = pct + '%';
        } else if (p.phase === 'merge') {
          bar.style.width = '96%';
        }
      });

      try {
        const res = await window.vggDesktopBridge.syncLocalToCloud({
          docConflictMode: q('#vgg-sync-up-doc-mode').value,
          fileConflictMode: q('#vgg-sync-up-file-mode').value
        });
        bar.style.width = '100%';
        statusEl.textContent = `Hoàn tất! Thư mục mới: ${res.foldersCreated} | Hồ sơ mới: ${res.docsAdded}, cập nhật: ${res.docsUpdated}, bỏ qua trùng: ${res.docsSkipped} | File đẩy lên Drive: ${res.filesUploaded} | Quy trình mới: ${res.workflowsAdded}${res.docsFailed ? `, lỗi: ${res.docsFailed}` : ''}`;
        msg.style.color = '#16a34a';
        msg.textContent = 'Đẩy dữ liệu Local → Google Cloud thành công!';
      } catch (e) {
        bar.style.width = '0%';
        msg.style.color = '#dc2626';
        msg.textContent = 'Lỗi đẩy lên Cloud: ' + (e && e.message ? e.message : String(e));
      } finally {
        btn.disabled = false;
        btn.style.opacity = '1';
        if (unsubscribeSyncProgress) {
          unsubscribeSyncProgress();
          unsubscribeSyncProgress = null;
        }
      }
    };

    q('#vgg-save-btn').onclick = async () => {
      const storageMode = currentMode;
      const localDataDir = q('#vgg-local-dir').value.trim();
      if (storageMode === 'local' && !localDataDir) {
        q('#vgg-cloud-msg').style.color = '#dc2626';
        q('#vgg-cloud-msg').textContent = 'Vui lòng chọn thư mục lưu dữ liệu trên máy.';
        return;
      }
      if (storageMode === 'firebase' && !lastStatus.hasFirebaseKey) {
        q('#vgg-cloud-msg').style.color = '#dc2626';
        q('#vgg-cloud-msg').textContent = 'Vui lòng chọn file khóa Firebase Service Account (.json) trước khi lưu chế độ Firebase.';
        return;
      }
      await window.vggDesktopBridge.saveConfig({ storageMode, localDataDir });
      bg.style.display = 'none';
      await window.vggDesktopBridge.reloadApp();
    };

    const st = await refreshStatus();
    if (st.storageMode !== 'local' && (!st.hasClientSecret || !st.isAuthenticated || !st.hasSpreadsheetId)) {
      await openModal();
    }
  };

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', initSetupUI);
  } else {
    initSetupUI();
  }
})();
