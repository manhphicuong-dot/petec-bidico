# PETEC BIDICO — Bản Web (GitHub Pages / Firebase Hosting)

Thư mục `github/` chứa toàn bộ mã nguồn **bản Web**, dùng **chung 100% dữ liệu Firebase (Firestore)** với bản Windows `PETEC BIDICO`.

> **Lưu ý:** Không tự sửa giao diện trong `github/` nếu muốn dùng chung với Windows — hãy sửa trong `renderer/` rồi chạy `npm run sync-web` để đồng bộ sang đây.

## Cách đưa lên Web & dùng chung dữ liệu Firebase

1. **Lấy cấu hình Web từ Firebase:**
   - Vào **Firebase Console** → chọn đúng dự án Firebase mà app Windows đang dùng → **Project Settings** → **Your apps** → chọn biểu tượng **Web (`</>`)**.
   - Chép phần `firebaseConfig` dán vào file `web-config.js` trong thư mục này.
   - Bật **Authentication → Sign-in method → Google**.

2. **Bật bảo mật theo danh sách Nhân sự (`users`):**
   - Vào **Firestore Database → Rules** trên Firebase Console.
   - Dán nội dung từ file `firestore.rules` rồi bấm **Publish**.
   - Lãnh đạo và quản trị (theo mục **Cài đặt → Nhân sự** của app) đọc được công văn. Người khác thấy yêu cầu phê duyệt của mình và hồ sơ kèm theo. Không ai sửa thẳng được dữ liệu từ trình duyệt, trừ quyết định duyệt đúng lượt của mình.

3. **Đưa thư mục `github/` lên GitHub Pages hoặc Firebase Hosting:**
   - Đẩy thư mục `github/` lên repository GitHub (file `.gitignore` đã chặn sẵn các file key bí mật).
   - Bật **Settings → Pages** chọn nhánh chứa thư mục này, hoặc dùng `firebase deploy --only hosting`.
   - Gửi đường link Web cho nhân viên — mọi người mở trên máy tính hoặc điện thoại và bấm **Đăng nhập Google** là dùng chung dữ liệu tức thì với bản Windows.

## Phê duyệt trên Web

`phe-duyet-web.js` nối màn Phê duyệt với Firestore, `web-bridge.js` nạp file này. App từ bản 3.7.101 ghi quyền duyệt theo email (`webNguoi`, `webPhieu`), web ghi quyết định, app mở lên thì đưa vào hồ sơ. Duyệt không cần máy nào mở app. Gửi mới, gửi lại, rút cần một máy đang mở app 3.7.101. Hai file này không nằm trong `renderer/`, `npm run sync-web` không ghi đè.
