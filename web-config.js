// Cấu hình Web công khai lấy từ Firebase Console -> Project Settings -> Your apps -> Web app (</>)
// Bộ khóa này AN TOÀN để đưa lên GitHub Pages / Firebase Hosting khi đi kèm Firestore Security Rules.
window.VGG_WEB_CONFIG = {
  firebaseConfig: {
    apiKey: '',
    authDomain: '',
    projectId: '',
    storageBucket: '',
    messagingSenderId: '',
    appId: ''
  },
  // Tùy chọn: OAuth Web Client ID từ Google Cloud Console nếu dùng Xuất Google Docs / Xem file Drive trên trình duyệt
  googleClientId: ''
};

// Cầu nối đồng bộ tạm thời cho trình duyệt Web (chỉ chạy khi không có Electron preload)
(function () {
  if (window.vggDesktopBridge) return;
  var cho = new Promise(function (ok) { window.__vggWebResolve = ok; });
  window.vggDesktopBridge = {
    isWeb: true,
    getStatus: function () { return cho.then(function (b) { return b.getStatus(); }); },
    loginGoogle: function () { return cho.then(function (b) { return b.loginGoogle(); }); },
    logoutGoogle: function () { return cho.then(function (b) { return b.logoutGoogle(); }); },
    reloadApp: function () { location.reload(); },
    openExternalUrl: function (u) { if (u) window.open(u, '_blank', 'noopener'); },
    saveConfig: function (p) { return cho.then(function (b) { return b.saveConfig(p); }); },
    onUpdateProgress: function () { return function () {}; },
    onSyncProgress: function () { return function () {}; },
    callRpc: function (m, a) { return cho.then(function (b) { return b.callRpc(m, a); }); }
  };
})();
