# Tự động khởi động PM2 app trên Windows bằng Task Scheduler

Trên hệ điều hành Windows, `pm2 startup` không hoạt động như trên Linux. Để ứng dụng Node.js sử dụng PM2 có thể tự khởi động lại sau khi máy tính khởi động, chúng ta sẽ sử dụng **Windows Task Scheduler** để gọi lệnh `pm2 resurrect`.

---

## 🧱 Yêu cầu

- Node.js và PM2 đã được cài đặt
- App đã được khởi động qua PM2
- PM2 đã được lưu trạng thái (`pm2 save`)

---

## 🔧 Từng bước thực hiện

### 1. Khởi động app bằng PM2

```bash
pm2 start app.js --name my-app
```

### 2.Lưu trạng thái app đang chạy

```bash
pm2 start app.js --name my-app
```

### 3.Tạo file batch để khởi động app

- Tạo một file mới có tên: pm2-startup.bat

```bash
@echo off
REM Di chuyển đến thư mục dự án nếu cần
cd C:\path\to\your\project

REM Khôi phục các app từ trạng thái đã lưu
call pm2 resurrect
```
> ✅ Nếu pm2 không được nhận dạng là lệnh (do chưa nằm trong PATH), bạn có thể thay bằng đường dẫn tuyệt đối:

```bash
call C:\Users\<YOUR_USERNAME>\AppData\Roaming\npm\pm2.cmd resurrect
```
## 🔧 Bước 4: Tạo Task trong Windows Task Scheduler

Sử dụng Windows Task Scheduler để tự động chạy `pm2 resurrect` mỗi khi máy tính khởi động lại.

### 1. Mở Task Scheduler

- Nhấn `Start` → tìm kiếm **Task Scheduler** → mở ứng dụng.

### 2. Tạo Task mới

- Chọn `Create Task` ở panel bên phải (❌ **KHÔNG chọn "Create Basic Task"**).

### 3. Cấu hình các tab

#### 🧾 Tab **General**

- **Name**: `PM2 Startup`
- **User account**: chọn tài khoản đang sử dụng
- ✅ Check `Run whether user is logged on or not`
- ✅ Check `Run with highest privileges`

#### ⏰ Tab **Triggers**

- Click `New`
- **Begin the task**: `At startup`
- ✅ Enable

#### ⚙️ Tab **Actions**

- Click `New`
- **Action**: `Start a program`
- **Program/script**: chọn đường dẫn tới file `pm2-startup.bat` bạn đã tạo trước đó

#### 🔋 Tab **Conditions** (tùy chọn)

- Bỏ check `Start the task only if the computer is on AC power` (nếu là máy tính cá nhân/laptop)

#### 🧩 Tab **Settings**

- ✅ `Allow task to be run on demand`
- ✅ `Restart the task if it fails`
- `Restart every`: 1 minute
- `Attempt to restart up to`: 3 times

### 4. Lưu Task

- Nhấn `OK`
- Nhập mật khẩu Windows (nếu được yêu cầu)

---

💡 **Tip**: Bạn có thể kiểm tra lại bằng cách click chuột phải vào task vừa tạo → chọn `Run` → sau đó dùng `pm2 list` để kiểm tra app có khởi động chưa.
