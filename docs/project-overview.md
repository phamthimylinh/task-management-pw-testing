# Tổng quan dự án Task Vibe (dành cho tester)

> Cập nhật: 21/12/2026, theo code ở commit `762e04b` (`feat: update choose time`) của BE và `6978a86` (`feat: update change`) của FE, cộng phần **chưa commit** (working tree) của module Tài khoản ở cả hai repo (mục 4, module 2). Phần chưa commit có thể còn đổi: rà lại khi dev commit.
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
  - **Thông báo cần thêm hai tiến trình** (hướng dẫn đầy đủ: `task-management-be/docs/REALTIME_SETUP.md`): `php artisan schedule:work` (bộ lập lịch chạy mỗi phút; không chạy thì **không có nhắc hạn nào**) và `php artisan reverb:start` (WebSocket cổng 8080; không chạy hoặc không cấu hình thì chuông hỏi lại server mỗi 30 giây, không mất thông báo). `composer dev` chạy gộp cả `serve`, `reverb:start` và `schedule:work`. Không cần queue worker cho thông báo. Cần chạy `php artisan migrate` để có 3 bảng mới (`notifications`, `notification_settings`, `task_due_reminders`).
  - **Múi giờ ứng dụng**: `APP_TASK_TIMEZONE` trong `.env` BE (mặc định `Asia/Ho_Chi_Minh`), phải bằng `NEXT_PUBLIC_APP_TIMEZONE` của FE (xem mục 3, "Múi giờ ứng dụng").
- FE: `npm install`, rồi `npm run dev` (mặc định `http://localhost:3000`). Sao `.env.example` thành `.env` (`.env` bị gitignore). Địa chỉ API đặt ở biến `NEXT_PUBLIC_BASE_URL`, phải gồm cả `/api`, ví dụ `http://localhost:8000/api`. Các biến `NEXT_PUBLIC_*` được **nhúng lúc build**: đổi xong phải chạy lại `npm run dev` hoặc build lại. `NEXT_PUBLIC_REVERB_APP_KEY` để trống thì tắt thời gian thực (chuông dùng polling).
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
| **Múi giờ ứng dụng** | Một múi giờ cho cả hệ thống, mặc định `Asia/Ho_Chi_Minh` (UTC+7): `APP_TASK_TIMEZONE` ở BE, `NEXT_PUBLIC_APP_TIMEZONE` ở FE, hai giá trị phải bằng nhau. Hạn công việc (`due_date`) là giờ trên đồng hồ ở múi giờ này, "hôm nay" của màn Việc hằng ngày và `utc_offset` FE gửi lên cũng lấy từ đây (`src/lib/time.ts`), **không** theo múi giờ của trình duyệt. |
| **Thông báo** | Mục trong hộp thư của chuông trên header, có `type` (hiện chỉ `task.due_soon`) và `data`; câu chữ ghép ở FE theo `type`. |

## 4. Danh sách module

| # | Module | Chức năng chính | Màn hình |
|---|---|---|---|
| 1 | **Auth** | Đăng nhập, đăng ký, gửi mail đăng ký. Mọi trang không public đều yêu cầu đăng nhập. | `/login`, `/register` |
| 2 | **User & Tài khoản** | Hiển thị thông tin người đang đăng nhập; trang **Tài khoản của tôi**: đổi tên hiển thị, đổi mật khẩu (email chỉ đọc, không đổi được). Đổi mật khẩu thành công thì mọi token khác bị xóa, phiên hiện tại giữ nguyên; sai mật khẩu hiện tại trả `422` (không đăng xuất). BE có API quản lý user (`/api/users`) nhưng FE chưa có màn hình nào dùng; `PUT /api/users/{id}` đã bỏ (`405`), `DELETE /api/users/{id}` chỉ cho xóa chính mình. **Chưa commit** (spec `account-requirements.md`, 21/12/2026). | Header (menu avatar: một mục "Tài khoản của tôi"), Sidebar, `/settings/account` |
| 3 | **Dashboard** | Thống kê task, tiến độ theo dự án, thời gian đã làm, task sắp đến hạn, khối hoàn thành việc hằng ngày 7 ngày gần nhất. | `/` |
| 4 | **Project** | Tạo, sửa, xóa project (chỉ owner). Xóa project vẫn **giữ lại** task: task thành task không thuộc project nào (`project_id = null`), gồm cả sub-task và task đã xóa mềm. Người tạo và người được giao vẫn thấy task, owner hoặc manager không liên quan thì không còn thấy. Hộp thoại xác nhận báo số task được giữ lại (tính cả sub-task). Danh sách project của tôi ở sidebar, **thu gọn mặc định**: bấm tiêu đề `Dự án` (`sidebar-projects-toggle`, có `aria-expanded`) để mở; tạo project mới từ dấu `+` thì tự mở danh sách. Menu sidebar luôn hiện ngay; chỉ khối người dùng và danh sách project hiện biểu tượng xoay khi đang tải. URL cũ `/tasks/[listId]/[groupId]` tự chuyển sang `/projects/[id]`. | `/projects/[id]`, `/settings/projects` |
| 5 | **Thành viên & Role** | Mời thành viên bằng email của tài khoản đã có (hiện người được mời vào project ngay, chưa cần chấp nhận), đổi role, xóa thành viên, rời project. Người rời hoặc bị xóa được gỡ khỏi các task trong project. | Hộp thoại "Thành viên" |
| 6 | **Task (lõi)** | Tạo, sửa, xóa, đổi trạng thái, thêm nhanh, sửa inline, kéo-thả sắp xếp, chuyển task sang project khác. Đính kèm file chưa có giao diện (xem mục 7). | `/tasks`, trang project |
| 7 | **Giao task** | Task trong project chỉ giao được cho thành viên project. Task cá nhân chỉ giao được cho người tạo. | Ô chọn người được giao |
| 8 | **View task cá nhân** | Các danh sách All, Created (tôi tạo), Assigned (giao cho tôi), Completed (đã xong). | `/tasks`, `/tasks/created`, `/tasks/assigned`, `/tasks/completed` |
| 9 | **Sub-task** | Tạo, sửa, xóa, sắp xếp sub-task. Đồng bộ hoàn thành giữa task chính và sub-task. Badge tiến độ, ví dụ `3/5`. | Modal task |
| 10 | **Comment** | Xem, thêm, xóa bình luận trên task. | Modal task |
| 11 | **Timer** | Hai chế độ Pomodoro và bấm giờ tự do. Mini timer trên header, chế độ tập trung, cài đặt timer riêng của mỗi người. Timer tự dừng khi task hoàn thành hoặc bị xóa. | Nút ▶ ở các danh sách task, Header, `/settings/timer` |
| 12 | **Ghi giờ (Time log)** | Lịch sử ghi giờ theo ngày, ghi giờ thủ công, sửa và xóa bản ghi của chính mình. Tổng giờ của task tự tính lại. | Mục "Thời gian" trong modal task, nhãn `⏱` cạnh tiêu đề task |
| 13 | **Việc hằng ngày (Daily To-do)** | Liệt kê task **tôi tạo và chưa giao cho ai khác** theo ngày tạo, mỗi ngày một thẻ kèm tiến độ X/Y. Thẻ Hôm nay chia mục "Cần làm" và "Đã xong" (mục Đã xong thu gọn sẵn); thêm việc bằng ô nhập (Enter thêm, Shift+Enter xuống dòng, mỗi dòng một việc) hoặc dán nhiều dòng; sửa tiêu đề tại chỗ, nút chi tiết mở drawer, nút timer. Ngày cũ gom theo tháng, thu gọn sẵn, tick và sửa được. Phía trên là thẻ thống kê: % tuần này, chuỗi ngày, giờ đã bấm hôm nay, heatmap 16 tuần. Có ô tìm theo tiêu đề và lọc theo khoảng ngày. Việc hằng ngày là task thường (hiện cả ở Dashboard và `/tasks*`). | `/daily`, mục sidebar "Việc hằng ngày" |
| 14 | **Thông báo** | Chuông trên header: số chưa đọc, hộp thư (20 mục một trang, "Xem thêm"), đánh dấu đã đọc từng mục hoặc tất cả. Loại duy nhất hiện có: nhắc công việc sắp đến hạn (`task.due_soon`, mặc định trước 5 phút, mỗi hạn nhắc tối đa một lần). Cài đặt nhắc của từng người: bật hoặc tắt, chọn 5/10/15/30 phút, 1 giờ, 2 giờ, 1 ngày. Đẩy thời gian thực bằng Reverb, mất kết nối thì hỏi lại mỗi 30 giây. **Lời mời chờ chấp nhận chưa làm** (mục 7). | Header (chuông), `/settings/notifications` |

Module 13 và 14 chưa có test Playwright (BE và FE có code từ 14 và 15/12/2026, chưa ai chạy thử trên trình duyệt). Xem mục 7.

**Các phần xuyên suốt** (không có màn hình riêng, nhưng ảnh hưởng đến hầu hết module):

- **Phân quyền** theo role trong project và theo quan hệ với task (người tạo, người được giao). Xem mục 5.
- **Đa ngôn ngữ** `vi` và `en`, đổi bằng nút chọn ngôn ngữ trên giao diện.
- **Múi giờ ứng dụng** (mục 3): ngày, giờ hạn và "hôm nay" tính theo một múi giờ cố định, không theo trình duyệt. Test không dựa vào `timezoneId` của Playwright để chọn ngày.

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

Đặc tả nghiệp vụ nằm ở `task-management-be/docs/specs/`. Các spec `project-requirements.md`, `subtask-requirements.md`, `timer-requirements.md` và `notification-requirements.md` có mục **9. Kịch bản kiểm thử**, dùng làm đầu vào khi viết test case (riêng `notification-requirements.md` mô tả lời mời chờ chấp nhận **chưa làm**, nên chưa dùng được các kịch bản e2e của nó). Spec sub-task chỉ có bảng kịch bản chung, chưa tách khối "Giao diện (e2e)". `notification-design.md` và `notification-tasks.md` không có mục này. `daily-todo-requirements.md` (viết bằng tiếng Anh) có mục **10. Test scenarios**, gồm khối Backend và khối giao diện (e2e). `task-due-reminder-requirements.md` chỉ liệt kê test BE (mục 7), phần giao diện ở mục 3.5, không có kịch bản e2e. `account-requirements.md` (tiếng Anh) có mục **8. Acceptance criteria**, trong đó tiêu chí 7 là kiểm tra trên trình duyệt (đầu vào cho E2E).

| Tài liệu | Nội dung |
|---|---|
| `specs/project-requirements.md` | Project, thành viên, role, phân quyền, giao task, chuyển dữ liệu cũ |
| `specs/subtask-requirements.md` | Sub-task, đồng bộ trạng thái hoàn thành |
| `specs/timer-requirements.md` | Timer, Pomodoro, time log, đồng bộ timer với trạng thái task |
| `specs/notification-requirements.md` | Lời mời chờ chấp nhận và 8 loại thông báo của project. **Chưa làm** (chỉ phần nền chuông và hộp thư đã làm, theo spec nhắc hạn bên dưới), xem mục 7 |
| `specs/notification-design.md`, `specs/notification-tasks.md` | Thiết kế kỹ thuật và danh sách task của tính năng trên (các task đều đang `todo` hoặc `blocked`) |
| `specs/task-due-reminder-requirements.md` | Nhắc công việc sắp đến hạn, chuông và hộp thư, cài đặt nhắc, đẩy thời gian thực (Reverb), múi giờ ứng dụng. **Đã làm** |
| `REALTIME_SETUP.md` | Cài đặt và chạy scheduler, Reverb ở local và server |
| `specs/daily-todo-requirements.md` | Việc hằng ngày: màn `/daily` liệt kê task theo ngày tạo, tiến độ X/Y mỗi ngày, thêm nhanh và dán nhiều dòng, tìm và lọc theo ngày. **Đã có code (14 và 15/12/2026)**, chưa chạy thử E2E, xem mục 7 |
| `specs/account-requirements.md` | Trang Tài khoản của tôi (đổi tên, đổi mật khẩu), siết `/api/users`. **Đã làm nhưng chưa commit** (21/12/2026) |
| `specs/daily-todo-tasks.md` | Kế hoạch triển khai tính năng trên ([xem file](../../task-management-be/docs/specs/daily-todo-tasks.md)): PM viết lại ngày 14/12/2026 theo spec mới, task T0 đến T17, chia MVP và phần có điều kiện; test lead phụ trách T14 đến T17 (nền Playwright tối thiểu, helper seed, E2E phần 1 và 2). Chỉ tham khảo phân công và thứ tự, luật nghiệp vụ lấy từ spec |
| `ideas/project-module.md` | Ý tưởng gốc của module Project |
| `DATABASE_ER_DIAGRAM.md` | Sơ đồ quan hệ cơ sở dữ liệu |

**Khi các spec mâu thuẫn:** `project-requirements.md` và hành vi code hiện tại thắng. Spec sub-task và timer viết trước khi có project nên còn dùng thuật ngữ group (`group_id`, chủ group, thành viên group): đọc là project. Mục 4.6 của spec sub-task (phân quyền task) đã lỗi thời, ví dụ cho thành viên group thấy mọi task, trong khi spec project mục 4.3 chỉ cho `member` thấy task được giao hoặc tự tạo. Hai spec này dùng để lấy luật nghiệp vụ của sub-task và timer.

Các module Auth, Dashboard, Task lõi, Comment chưa có spec riêng. Khi test các module này, đối chiếu với hành vi trên giao diện và Swagger.

Backend đã có test API (PHPUnit) ở `task-management-be/tests/Feature/` cho hầu hết module (20 file, khoảng 280 test method, gồm `DailyTaskTest`, `NotificationTest`, `TaskDueReminderTest`, `ProfileTest`). Test Playwright nên tập trung vào luồng người dùng trên giao diện, không lặp lại các kiểm tra validation ở tầng API. Theo `account-requirements.md` mục 9 và 10, toàn bộ bộ PHPUnit ngày 21/12/2026 là 279 pass, **3 fail có sẵn** (xem mục 7); tài liệu này chưa chạy lại số đó.

## 7. Hạn chế đã biết

Đây là trạng thái hiện tại của hệ thống. Chưa viết test E2E cho các điểm dưới đây và không lấy chúng làm kết quả mong đợi, cho tới khi dev cập nhật.

- **Đính kèm file:** BE có API `POST /api/tasks/{task}/attachments`, `DELETE /api/tasks/{task}/attachments/{attachment}`, và nhận `attachments` khi tạo, sửa task bằng multipart. FE không có giao diện thêm, hiển thị hay xóa file: component `AttachmentField` có trong code nhưng chưa màn hình nào dùng. Ngoài phạm vi E2E cho tới khi FE có giao diện.
- **Lời mời chờ chấp nhận:** các spec `notification-requirements.md`, `notification-design.md`, `notification-tasks.md` mô tả tính năng **chưa làm**: BE chưa có bảng `project_invitations` hay route `invitations`, FE chưa có giao diện lời mời; 8 loại thông báo của project (được mời, bị gỡ, đổi role, project bị xóa...) cũng chưa có. Hiện mời thành viên vẫn là thêm ngay (`POST /api/projects/{project}/members`). Khi làm xong, mời thành viên đổi thành lời mời chờ người kia chấp nhận, nên các test "mời thành viên bằng email" sẽ phải viết lại theo luồng mới.
- **Thông báo (đã làm một phần):** chuông trên header **đã nối dữ liệu thật** (số `15` cứng không còn). Hiện chỉ có **một loại** thông báo, `task.due_soon`, kết quả mong đợi theo `task-due-reminder-requirements.md`. Phụ thuộc môi trường: không có scheduler chạy mỗi phút thì không có thông báo nào được tạo; không có Reverb thì chuông cập nhật chậm (30 giây). Chưa có test Playwright.
- **Việc hằng ngày (Daily To-do):** spec `daily-todo-requirements.md`; BE (`/api/task/daily`) và FE (`/daily`, mục sidebar) đã có code từ 14 và 15/12/2026, giao diện còn đổi tiếp trong ngày 15/12 (thẻ thống kê, heatmap, gom tháng, mục Cần làm / Đã xong) nhưng chưa ai chạy thử trên trình duyệt. Thiết kế test ở [02-test-design-daily-todo.md](test-design/02-test-design-daily-todo.md): kết quả mong đợi trong đó là theo spec, chưa đối chiếu với hệ thống thật, và **một số test case đã lệch với giao diện hiện tại** (xem mục 0 của file đó). Việc hằng ngày là task thường nên mỗi lần dán danh sách sẽ làm đổi số liệu trên Dashboard và các danh sách `/tasks*` (chủ sản phẩm đã chấp nhận, spec mục 3.2).
- **Đăng ký email trùng:** `POST /api/auth/register` dùng `UserRequest`, không có luật `unique` cho `email` (cột `users.email` có unique ở DB). Theo `account-requirements.md` mục 4.4, email trùng kết thúc bằng lỗi cơ sở dữ liệu chứ không phải `422` (chưa thử chạy ở đây). Không viết E2E "đăng ký email trùng" với kết quả `422`; hỏi dev hoặc ghi bug.
- **3 test BE đang fail sẵn** (theo `account-requirements.md` mục 9): `UserTest` ca tạo user với email đã có (do lỗi trên) và 2 ca của `UserRegistrationTest` (gọi `/api/users` khi chưa đăng nhập nên bị `401`). Cả ba thuộc nhóm đăng ký, không phải mới do thay đổi gần đây; cần biết trước khi dùng tiêu chí "PHPUnit của module đang pass" ([01-test-strategy.md](01-test-strategy.md), mục 9) cho module Auth.
