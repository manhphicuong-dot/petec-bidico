// Cấu hình Web công khai lấy từ Firebase Console -> Project Settings -> Your apps -> Web app (</>)
// Bộ khóa này AN TOÀN để đưa lên GitHub Pages / Firebase Hosting khi đi kèm Firestore Security Rules.
window.VGG_WEB_CONFIG = {
  firebaseConfig: {
    apiKey: 'AIzaSyA4LoQgEqDk6s90qS30i6E8C8L6-QeEbJ4',
    authDomain: 'doc-track-6bbf1.firebaseapp.com',
    projectId: 'doc-track-6bbf1',
    storageBucket: 'doc-track-6bbf1.firebasestorage.app',
    messagingSenderId: '500371736782',
    appId: '1:500371736782:web:e1034e5e6832f3bc9ce89f',
    measurementId: 'G-MJDPDKXKN4'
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
