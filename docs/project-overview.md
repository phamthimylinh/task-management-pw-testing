# Tổng quan dự án Task Vibe (dành cho tester)

> Cập nhật: 11/12/2026, theo code ở commit `feat: build model same redmine` của BE và FE.
> Khi hệ thống đổi module hoặc tính năng, hãy cập nhật file này trước khi viết test.

## 1. Task Vibe là gì

Ứng dụng web quản lý công việc theo mô hình giống Redmine: **Project → Task → Sub-task**.
Mỗi project có thành viên mang role riêng (`owner`, `manager`, `member`). Người dùng tạo task, giao việc, theo dõi tiến độ và bấm giờ làm việc (Pomodoro hoặc bấm giờ tự do).

## 2. Thành phần hệ thống

| Repo | Công nghệ | Vai trò |
|---|---|---|
| `task-management-be` | Laravel, Sanctum (token), MySQL, Swagger | REST API, phân quyền, logic nghiệp vụ |
| `task-management-fe` | Next.js 15, MUI, React Query, next-intl | Giao diện web, 2 ngôn ngữ `vi` (mặc định) và `en` |
| `task-management-pw-testing` | Playwright | Test E2E (đang khởi tạo) |

**Chạy local**

- BE: `php artisan migrate --seed`, rồi `php artisan serve` (mặc định `http://localhost:8000`).
  - Tài liệu API (Swagger): `php artisan l5-swagger:generate`, rồi mở `http://localhost:8000/api/documentation`.
- FE: `npm run dev` (mặc định `http://localhost:3000`). Địa chỉ API đặt ở biến `NEXT_PUBLIC_BASE_URL` trong `.env`.
- Tài khoản seed (chỉ dùng ở local): `admin@example.com` và `user@example.com`, mật khẩu `password123`.

## 3. Thuật ngữ

| Thuật ngữ | Ý nghĩa |
|---|---|
| **Project** | Nơi chứa task và danh sách thành viên. Thay cho List/Group của phiên bản cũ. |
| **Task cá nhân** | Task không thuộc project nào. Chỉ giao được cho chính người tạo. |
| **Sub-task** | Task con của một task chính, chỉ một cấp, tối đa 30 sub-task mỗi task. |
| **Role** | Vai trò trong project: `owner` (người tạo, mỗi project đúng 1 người), `manager`, `member`. |
| **Trạng thái task** | `Todo`, `In Progress`, `In Review`, `Pending`, `Complete`. |
| **Mức ưu tiên** | `Low`, `Medium`, `High`. |
| **Timer** | Bộ bấm giờ cho một task, lưu ở server, mỗi người chỉ có một timer chạy cùng lúc. |
| **Phiên tập trung / phiên nghỉ** | Chế độ Pomodoro: phiên tập trung được tính giờ cho task, phiên nghỉ thì không. |
| **Time log (bản ghi thời gian)** | Một lần ghi giờ cho task, do timer tạo ra hoặc người dùng nhập tay. |

## 4. Danh sách module

| # | Module | Chức năng chính | Màn hình |
|---|---|---|---|
| 1 | **Auth** | Đăng nhập, đăng ký, gửi mail đăng ký. Mọi trang không public đều yêu cầu đăng nhập. | `/login`, `/register` |
| 2 | **User & Profile** | Quản lý user, hiển thị thông tin người đang đăng nhập. | Header, Sidebar |
| 3 | **Dashboard** | Thống kê task, tiến độ theo dự án, thời gian đã làm, task sắp đến hạn. | `/` |
| 4 | **Project** | Tạo, sửa, xóa project (còn task thì không xóa được). Danh sách project của tôi ở sidebar. URL cũ `/tasks/[listId]/[groupId]` tự chuyển sang `/projects/[id]`. | `/projects/[id]`, `/settings/projects` |
| 5 | **Thành viên & Role** | Mời thành viên bằng email của tài khoản đã có, đổi role, xóa thành viên, rời project. Người rời hoặc bị xóa được gỡ khỏi các task trong project. | Hộp thoại "Thành viên" |
| 6 | **Task (lõi)** | Tạo, sửa, xóa, đổi trạng thái, thêm nhanh, sửa inline, kéo-thả sắp xếp, đính kèm file, chuyển task sang project khác. | `/tasks`, trang project |
| 7 | **Giao task** | Task trong project chỉ giao được cho thành viên project. Task cá nhân chỉ giao được cho người tạo. | Ô chọn người được giao |
| 8 | **View task cá nhân** | Các danh sách All, Created (tôi tạo), Assigned (giao cho tôi), Completed (đã xong). | `/tasks`, `/tasks/created`, `/tasks/assigned`, `/tasks/completed` |
| 9 | **Sub-task** | Tạo, sửa, xóa, sắp xếp sub-task. Đồng bộ hoàn thành giữa task chính và sub-task. Badge tiến độ, ví dụ `3/5`. | Modal task |
| 10 | **Comment** | Xem, thêm, xóa bình luận trên task. | Modal task |
| 11 | **Timer** | Hai chế độ Pomodoro và bấm giờ tự do. Mini timer trên header, chế độ tập trung, cài đặt timer riêng của mỗi người. Timer tự dừng khi task hoàn thành hoặc bị xóa. | Nút ▶ ở các danh sách task, Header, `/settings/timer` |
| 12 | **Ghi giờ (Time log)** | Lịch sử ghi giờ theo ngày, ghi giờ thủ công, sửa và xóa bản ghi của chính mình. Tổng giờ của task tự tính lại. | Mục "Thời gian" trong modal task, nhãn `⏱` cạnh tiêu đề task |

**Các phần xuyên suốt** (không có màn hình riêng, nhưng ảnh hưởng đến hầu hết module):

- **Phân quyền** theo role trong project và theo quan hệ với task (người tạo, người được giao). Xem mục 5.
- **Đính kèm file** dùng chung cho task và các đối tượng khác.
- **Đa ngôn ngữ** `vi` và `en`, đổi bằng nút chọn ngôn ngữ trên giao diện.

## 5. Phân quyền theo role trong project (tóm tắt)

| Hành động | owner | manager | member |
|---|:-:|:-:|:-:|
| Thấy project trong danh sách | ✓ | ✓ | ✓ |
| Thấy **mọi** task của project | ✓ | ✓ | ✗ (chỉ task được giao hoặc tự tạo) |
| Sửa thông tin project | ✓ | ✓ | ✗ |
| Xóa project | ✓ | ✗ | ✗ |
| Mời thành viên | ✓ (role bất kỳ trừ `owner`) | ✓ (chỉ role `member`) | ✗ |
| Đổi role thành viên | ✓ | ✗ | ✗ |
| Xóa thành viên | ✓ (trừ chính mình) | ✓ (chỉ `member`) | ✗ |
| Rời project | ✗ | ✓ | ✓ |
| Tạo task trong project, chuyển task vào project | ✓ | ✓ | ✗ |
| Sửa task (trạng thái, hạn, mô tả...) | ✓ | ✓ | ✓ với task mình thấy được |
| Đổi người được giao, xóa task | ✓ | ✓ | ✗ (trừ khi là người tạo task) |

Người không phải thành viên không thấy project: xem chi tiết trả `404`, các API khác trả `403`.
Nguồn đầy đủ: spec project, mục 4.2 đến 4.5.

## 6. Tài liệu tham khảo

Đặc tả nghiệp vụ nằm ở `task-management-be/docs/specs/`. Mỗi file đều có mục **9. Kịch bản kiểm thử**, dùng làm đầu vào khi viết test case.

| Tài liệu | Nội dung |
|---|---|
| `specs/project-requirements.md` | Project, thành viên, role, phân quyền, giao task, chuyển dữ liệu cũ |
| `specs/subtask-requirements.md` | Sub-task, đồng bộ trạng thái hoàn thành |
| `specs/timer-requirements.md` | Timer, Pomodoro, time log, đồng bộ timer với trạng thái task |
| `ideas/project-module.md` | Ý tưởng gốc của module Project |
| `DATABASE_ER_DIAGRAM.md` | Sơ đồ quan hệ cơ sở dữ liệu |

Các module Auth, Dashboard, Task lõi, Comment chưa có spec riêng. Khi test các module này, đối chiếu với hành vi trên giao diện và Swagger.

Backend đã có test API (PHPUnit) ở `task-management-be/tests/Feature/` cho hầu hết module. Test Playwright nên tập trung vào luồng người dùng trên giao diện, không lặp lại các kiểm tra validation ở tầng API.
