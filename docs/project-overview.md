# Tổng quan dự án Task Vibe (dành cho tester)

> Cập nhật: 14/12/2026, theo code ở commit `68d2c1b` (`feat: design noti`) của BE và `07a561e` (`feat: project update`) của FE.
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

- BE: `composer install`, `cp .env.example .env`, `php artisan key:generate`, chỉnh thông tin DB trong `.env` và tạo sẵn database rỗng (mặc định `task_management`). Sau đó `php artisan migrate --seed`, rồi `php artisan serve` (mặc định `http://localhost:8000`).
  - Seeder **xóa sạch** các bảng `users`, `attachments`, `projects`, `project_user`, `tasks`, `task_user` trước khi nạp dữ liệu mẫu. Chỉ chạy trên DB dùng riêng cho test, không chạy trên DB đang có dữ liệu cần giữ.
  - Mail đăng ký đi qua queue (`.env.example` đặt `QUEUE_CONNECTION=database`): không chạy `php artisan queue:work` thì mail không được xử lý, nhưng đăng ký và đăng nhập vẫn dùng được.
  - Tài liệu API (Swagger): `php artisan l5-swagger:generate`, rồi mở `http://localhost:8000/api/documentation`.
- FE: `npm install`, rồi `npm run dev` (mặc định `http://localhost:3000`). Địa chỉ API đặt ở biến `NEXT_PUBLIC_BASE_URL`, phải gồm cả `/api`, ví dụ `http://localhost:8000/api`. Repo FE không có `.env.example` và `.env` bị gitignore, nên tự tạo file `.env` này.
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
| 2 | **User & Profile** | Hiển thị thông tin người đang đăng nhập. BE có API quản lý user (`/api/users`) nhưng FE chưa có màn hình nào dùng. | Header, Sidebar |
| 3 | **Dashboard** | Thống kê task, tiến độ theo dự án, thời gian đã làm, task sắp đến hạn. | `/` |
| 4 | **Project** | Tạo, sửa, xóa project (chỉ owner). Xóa project vẫn **giữ lại** task: task thành task không thuộc project nào (`project_id = null`), gồm cả sub-task và task đã xóa mềm. Người tạo và người được giao vẫn thấy task, owner hoặc manager không liên quan thì không còn thấy. Hộp thoại xác nhận báo số task được giữ lại (tính cả sub-task). Danh sách project của tôi ở sidebar. URL cũ `/tasks/[listId]/[groupId]` tự chuyển sang `/projects/[id]`. | `/projects/[id]`, `/settings/projects` |
| 5 | **Thành viên & Role** | Mời thành viên bằng email của tài khoản đã có (hiện người được mời vào project ngay, chưa cần chấp nhận), đổi role, xóa thành viên, rời project. Người rời hoặc bị xóa được gỡ khỏi các task trong project. | Hộp thoại "Thành viên" |
| 6 | **Task (lõi)** | Tạo, sửa, xóa, đổi trạng thái, thêm nhanh, sửa inline, kéo-thả sắp xếp, chuyển task sang project khác. Đính kèm file chưa có giao diện (xem mục 7). | `/tasks`, trang project |
| 7 | **Giao task** | Task trong project chỉ giao được cho thành viên project. Task cá nhân chỉ giao được cho người tạo. | Ô chọn người được giao |
| 8 | **View task cá nhân** | Các danh sách All, Created (tôi tạo), Assigned (giao cho tôi), Completed (đã xong). | `/tasks`, `/tasks/created`, `/tasks/assigned`, `/tasks/completed` |
| 9 | **Sub-task** | Tạo, sửa, xóa, sắp xếp sub-task. Đồng bộ hoàn thành giữa task chính và sub-task. Badge tiến độ, ví dụ `3/5`. | Modal task |
| 10 | **Comment** | Xem, thêm, xóa bình luận trên task. | Modal task |
| 11 | **Timer** | Hai chế độ Pomodoro và bấm giờ tự do. Mini timer trên header, chế độ tập trung, cài đặt timer riêng của mỗi người. Timer tự dừng khi task hoàn thành hoặc bị xóa. | Nút ▶ ở các danh sách task, Header, `/settings/timer` |
| 12 | **Ghi giờ (Time log)** | Lịch sử ghi giờ theo ngày, ghi giờ thủ công, sửa và xóa bản ghi của chính mình. Tổng giờ của task tự tính lại. | Mục "Thời gian" trong modal task, nhãn `⏱` cạnh tiêu đề task |

**Sắp có, CHƯA CÓ TRONG CODE:** module **13. Việc hằng ngày (Daily To-do)**, màn hình `/daily` (dự kiến). Mới ở giai đoạn spec, BE và FE chưa có code, nên chưa nằm trong bảng trên và không phải hành vi hiện tại. Xem mục 7.

**Các phần xuyên suốt** (không có màn hình riêng, nhưng ảnh hưởng đến hầu hết module):

- **Phân quyền** theo role trong project và theo quan hệ với task (người tạo, người được giao). Xem mục 5.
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
| Tạo sub-task | ✓ | ✓ | ✓ trong task mình thấy được |

Người không phải thành viên không thấy project: xem chi tiết trả `404`, các API khác trả `403`.
Nguồn đầy đủ: spec project, mục 4.2 đến 4.5.

## 6. Tài liệu tham khảo

Đặc tả nghiệp vụ nằm ở `task-management-be/docs/specs/`. Các spec `project-requirements.md`, `subtask-requirements.md`, `timer-requirements.md` và `notification-requirements.md` có mục **9. Kịch bản kiểm thử**, dùng làm đầu vào khi viết test case. Spec sub-task chỉ có bảng kịch bản chung, chưa tách khối "Giao diện (e2e)". `notification-design.md` và `notification-tasks.md` không có mục này. `daily-todo-requirements.md` (viết bằng tiếng Anh) có mục **10. Test scenarios**, gồm khối Backend và khối giao diện (e2e).

| Tài liệu | Nội dung |
|---|---|
| `specs/project-requirements.md` | Project, thành viên, role, phân quyền, giao task, chuyển dữ liệu cũ |
| `specs/subtask-requirements.md` | Sub-task, đồng bộ trạng thái hoàn thành |
| `specs/timer-requirements.md` | Timer, Pomodoro, time log, đồng bộ timer với trạng thái task |
| `specs/notification-requirements.md` | Lời mời chờ chấp nhận và hộp thông báo. **Chưa làm**, xem mục 7 |
| `specs/notification-design.md`, `specs/notification-tasks.md` | Thiết kế kỹ thuật và danh sách task của tính năng trên (các task đều đang `todo` hoặc `blocked`) |
| `specs/daily-todo-requirements.md` | Việc hằng ngày: màn `/daily` liệt kê task theo ngày tạo, tiến độ X/Y mỗi ngày, thêm nhanh và dán nhiều dòng. **Chưa làm**, xem mục 7 |
| `specs/daily-todo-tasks.md` | Kế hoạch triển khai tính năng trên ([xem file](../../task-management-be/docs/specs/daily-todo-tasks.md)): PM viết lại ngày 14/12/2026 theo spec mới, task T0 đến T17, chia MVP và phần có điều kiện; test lead phụ trách T14 đến T17 (nền Playwright tối thiểu, helper seed, E2E phần 1 và 2). Chỉ tham khảo phân công và thứ tự, luật nghiệp vụ lấy từ spec |
| `ideas/project-module.md` | Ý tưởng gốc của module Project |
| `DATABASE_ER_DIAGRAM.md` | Sơ đồ quan hệ cơ sở dữ liệu |

**Khi các spec mâu thuẫn:** `project-requirements.md` và hành vi code hiện tại thắng. Spec sub-task và timer viết trước khi có project nên còn dùng thuật ngữ group (`group_id`, chủ group, thành viên group): đọc là project. Mục 4.6 của spec sub-task (phân quyền task) đã lỗi thời, ví dụ cho thành viên group thấy mọi task, trong khi spec project mục 4.3 chỉ cho `member` thấy task được giao hoặc tự tạo. Hai spec này dùng để lấy luật nghiệp vụ của sub-task và timer.

Các module Auth, Dashboard, Task lõi, Comment chưa có spec riêng. Khi test các module này, đối chiếu với hành vi trên giao diện và Swagger.

Backend đã có test API (PHPUnit) ở `task-management-be/tests/Feature/` cho hầu hết module. Test Playwright nên tập trung vào luồng người dùng trên giao diện, không lặp lại các kiểm tra validation ở tầng API.

## 7. Hạn chế đã biết

Đây là trạng thái hiện tại của hệ thống. Chưa viết test E2E cho các điểm dưới đây và không lấy chúng làm kết quả mong đợi, cho tới khi dev cập nhật.

- **Đính kèm file:** BE có API `POST /api/tasks/{task}/attachments`, `DELETE /api/tasks/{task}/attachments/{attachment}`, và nhận `attachments` khi tạo, sửa task bằng multipart. FE không có giao diện thêm, hiển thị hay xóa file: component `AttachmentField` có trong code nhưng chưa màn hình nào dùng. Ngoài phạm vi E2E cho tới khi FE có giao diện.
- **Lời mời và thông báo:** các spec `notification-*` mô tả tính năng **chưa làm**: BE chưa có bảng, route hay code thông báo, FE chưa có giao diện. Hiện mời thành viên là thêm ngay. Khi làm xong, mời thành viên đổi thành lời mời chờ người kia chấp nhận, nên các test "mời thành viên bằng email" sẽ phải viết lại theo luồng mới.
- **Chuông thông báo trên header:** số `15` trên icon chuông là giá trị gán cứng trong FE, chưa nối với dữ liệu nào và bấm vào không có tác dụng.
- **Việc hằng ngày (Daily To-do):** spec `daily-todo-requirements.md` đã có nhưng tính năng **chưa làm**: BE chưa có route `/api/task/daily`, FE chưa có màn `/daily` hay mục sidebar. Thiết kế test viết trước ở [02-test-design-daily-todo.md](02-test-design-daily-todo.md): mọi kết quả mong đợi trong đó là theo spec, chưa chạy được và không phải hành vi hiện tại. Khi làm xong, việc hằng ngày là task thường nên mỗi lần dán danh sách sẽ làm đổi số liệu trên Dashboard và các danh sách `/tasks*` (chủ sản phẩm đã chấp nhận, spec mục 3.2).
