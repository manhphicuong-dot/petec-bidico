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
   - Từ giờ chỉ những email nhân viên đã thêm trong mục **Cài đặt → Nhân sự** của app mới đăng nhập và xem được dữ liệu.

3. **Đưa thư mục `github/` lên GitHub Pages hoặc Firebase Hosting:**
   - Đẩy thư mục `github/` lên repository GitHub (file `.gitignore` đã chặn sẵn các file key bí mật).
   - Bật **Settings → Pages** chọn nhánh chứa thư mục này, hoặc dùng `firebase deploy --only hosting`.
   - Gửi đường link Web cho nhân viên — mọi người mở trên máy tính hoặc điện thoại và bấm **Đăng nhập Google** là dùng chung dữ liệu tức thì với bản Windows.
