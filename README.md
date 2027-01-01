# Hướng Dẫn Đưa MRE CRM 2026 Lên Online (Chạy Trên Mọi Thiết Bị)

Hệ thống **MRE CRM 2026** được thiết kế để chạy trực tiếp trên trình duyệt web và kết nối thời gian thực với **Google Sheets Database** của bạn thông qua Google Apps Script. 

Bằng cách đưa ứng dụng lên máy chủ đám mây (Online), bạn có thể truy cập, quản lý và sử dụng CRM này trên **bất kỳ máy tính, điện thoại hay máy tính bảng nào**.

---

## 🚀 Cách 1: Triển Khai Lên Vercel (Miễn Phí & Nhanh Nhất - Khuyên Dùng)

Vercel là nền tảng máy chủ đám mây miễn phí tốt nhất để chạy các ứng dụng React. Bạn có thể triển khai dự án này chỉ với 4 bước đơn giản:

### Bước 1: Đẩy mã nguồn lên GitHub của bạn
1. Tạo một Repository mới trên tài khoản GitHub cá nhân (đặt tên là `crmmre2026`).
2. Tải và cài đặt Git trên máy tính của bạn (nếu chưa có).
3. Đẩy mã nguồn thư mục này lên Repo vừa tạo:
   ```bash
   git init
   git add .
   git commit -m "Initial commit for online CRM"
   git branch -M main
   git remote add origin https://github.com/TÊN_TÀI_KHOẢN_CỦA_BẠN/crmmre2026.git
   git push -u origin main
   ```

### Bước 2: Liên kết với Vercel
1. Truy cập vào trang web [Vercel.com](https://vercel.com/) và đăng nhập bằng tài khoản GitHub của bạn.
2. Nhấp vào nút **Add New...** > **Project**.
3. Vercel sẽ liệt kê các kho lưu trữ GitHub của bạn. Tìm dự án `crmmre2026` và nhấp vào nút **Import**.

### Bước 3: Cấu hình biến môi trường và Deploy
1. Tại phần cấu hình Vercel, mục **Environment Variables** (Biến môi trường), thêm biến sau nếu bạn muốn sử dụng AI Chat chung mặc định (không bắt buộc vì người dùng có thể nhập API Key trực tiếp trên giao diện cài đặt):
   * Key: `GEMINI_API_KEY`
   * Value: *[Mã API Key Google AI Studio của bạn]*
2. Nhấp vào nút **Deploy**.
3. Chờ khoảng 1 phút, Vercel sẽ biên dịch ứng dụng và cấp cho bạn một đường dẫn URL truy cập online miễn phí (Ví dụ: `https://crmmre2026.vercel.app`).

---

## 📁 Cách 2: Triển Khai Chạy Server Node.js (Render.com hoặc Railway.app)

Nếu bạn muốn chạy Express Backend truyền thống (`server.ts`):
1. Đăng ký tài khoản miễn phí trên [Render.com](https://render.com/).
2. Chọn **New** > **Web Service** và kết nối tới repo GitHub của bạn.
3. Cấu hình các lệnh chạy:
   * **Build Command**: `npm install && npm run build`
   * **Start Command**: `npm start`
4. Cấu hình biến môi trường `GEMINI_API_KEY` trong phần **Environment**.
5. Nhấp Deploy. Render sẽ khởi tạo server chạy online liên tục.

---

## 🔄 Cách Sử Dụng Trên Bất Kỳ Thiết Bị Nào

Sau khi ứng dụng đã chạy Online (ví dụ trên link Vercel của bạn):

1. **Thiết bị thứ nhất (Ví dụ: Máy tính A):**
   * Truy cập đường dẫn CRM online.
   * Vào phần **Database / Cài đặt** > Nhập URL Google Apps Script Web App của bạn.
   * Bấm **Lưu cấu hình**.
   * Bấm **Đồng bộ lên Sheets** để tải toàn bộ dữ liệu đang có từ App lên Google Sheet.

2. **Thiết bị thứ hai (Ví dụ: Điện thoại hoặc Máy tính B):**
   * Truy cập đường dẫn CRM online.
   * Vào phần **Cài đặt** > Nhập đúng đường dẫn URL Google Apps Script của bạn.
   * Bấm **Tải dữ liệu về App**.
   * Toàn bộ dữ liệu khách hàng, đơn hàng, chi phí từ Google Sheet sẽ được tải xuống thiết bị này tức thì!
   * Từ thời điểm này, mọi thao tác cập nhật trên máy B sẽ tự động ghi đè lên Google Sheet, và máy A chỉ cần bấm "Tải dữ liệu về App" để cập nhật trạng thái mới nhất.

---

## 🛠️ Cập nhật Apps Script Cầu Nối Trên Google Sheets

Để tính năng gửi Email tự động hoạt động thực tế trên thiết bị online, hãy chắc chắn bạn đã cập nhật Apps Script mới nhất có trong tab **Cài đặt CRM**:
1. Mở file Google Sheet liên kết.
2. Click **Tiện ích mở rộng** > **Apps Script**.
3. Dán đè đoạn mã code Apps Script mới nhất (Đã bao gồm tính năng tự động gửi Gmail kích hoạt HTML).
4. Nhấp **Triển khai** > **Triển khai mới** (Cấu hình: *Execute as: Me*, *Who has access: Anyone*).
5. Copy đường dẫn link Web App dán vào ô cài đặt trên CRM online của bạn.
