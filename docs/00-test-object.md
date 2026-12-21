# Đối tượng kiểm thử (Test Object)

> Cập nhật: 21/12/2026 (rà lại theo code mới nhất, gồm phần chưa commit của module Tài khoản).
> Đọc trước: [project-overview.md](project-overview.md) (tổng quan hệ thống, thuật ngữ, danh sách module).
> Cách test: [01-test-strategy.md](01-test-strategy.md).

## 1. Mục đích

Xác định **test cái gì**: hệ thống nào, phiên bản nào, module nào nằm trong phạm vi, module nào không, và căn cứ để đánh giá đúng/sai.

## 2. Hệ thống được kiểm thử

| Mục | Giá trị |
|---|---|
| Tên hệ thống | Task Vibe |
| Frontend | `task-management-fe`, commit `6978a86` (`feat: update change`, 21/12/2026) + **thay đổi chưa commit**: trang Tài khoản (`/settings/account`), menu avatar, sidebar |
| Backend | `task-management-be`, commit `762e04b` (`feat: update choose time`, 15/12/2026) + **thay đổi chưa commit**: `PATCH /api/profile`, `PUT /api/profile/password`, bỏ `PUT /api/users/{id}`, `UserPolicy`, `ProfileTest` |
| Cách tiếp cận | Kiểm thử hệ thống qua giao diện web (end-to-end): trình duyệt → FE → BE → DB |
| Ngôn ngữ giao diện | `vi` (mặc định), `en` |

Khi một trong hai repo có commit mới làm đổi hành vi, cập nhật bảng trên và rà lại mục 3.

## 3. Phạm vi kiểm thử

### 3.1. Module trong phạm vi

Mức ưu tiên dựa trên rủi ro: **P0** là lỗi chặn người dùng hoặc làm sai dữ liệu, **P1** là tính năng quan trọng nhưng có cách khác để làm, **P2** là hiển thị hoặc tổng hợp.

| # | Module | Ưu tiên | Lý do |
|---|---|:-:|---|
| 1 | Auth | P0 | Mọi luồng khác phụ thuộc; chặn truy cập khi chưa đăng nhập |
| 4 | Project | P0 | Module mới (thay List/Group), là nền của Task |
| 5 | Thành viên & Role | P0 | Module mới, quyết định ai thấy và sửa được gì |
| 6 | Task (lõi) | P0 | Tính năng chính, dùng nhiều nhất |
| 7 | Giao task | P0 | Luật mới: chỉ giao cho thành viên project |
| 9 | Sub-task | P0 | Logic đồng bộ trạng thái cha/con phức tạp |
| 11 | Timer | P0 | Module mới, phụ thuộc thời gian, rủi ro mất hoặc ghi đôi giờ |
| 12 | Ghi giờ (Time log) | P1 | Gắn với Timer, tổng giờ phải đúng |
| 8 | View task cá nhân | P1 | Lọc sai thì người dùng thấy thiếu hoặc thừa task |
| 10 | Comment | P1 | Tính năng phụ trên task |
| 13 | Việc hằng ngày (Daily To-do), **đã có code (14 và 15/12/2026), chưa chạy thử E2E** | P1 | Màn liệt kê task theo ngày tạo kèm tiến độ X/Y. Sai ngày (múi giờ ứng dụng, nửa đêm) hoặc sai phạm vi thì người dùng thấy thiếu hoặc thừa việc, cùng nhóm rủi ro với View task cá nhân; task vẫn xem được ở `/tasks`. Một số ca bên trong vẫn là P0 (sai ngày, lộ dữ liệu giữa user), xem [02-test-design-daily-todo.md](test-design/02-test-design-daily-todo.md) (đọc mục 0 trước: một số test case đã lệch với giao diện) |
| 14 | Thông báo (chuông, nhắc công việc sắp đến hạn), **đã có code, chưa có test Playwright** | P1 | Người dùng lỡ hạn nếu nhắc không đến hoặc đến sai giờ; nhưng task vẫn xem được ở `/tasks` và Dashboard. Chỉ có một loại thông báo (`task.due_soon`); lời mời và thông báo project chưa làm (mục 3.4). Phụ thuộc scheduler chạy mỗi phút |
| 2 | User & Tài khoản (đổi tên, đổi mật khẩu), **chưa commit** | P1 | Từ chỉ hiển thị (P2) thành có thao tác ghi: đổi mật khẩu sai thì người dùng bị khóa khỏi tài khoản hoặc token cũ còn sống; đổi tên phải cập nhật ngay ở sidebar và header. Có cách khác để làm nên không phải P0 |
| 3 | Dashboard | P2 | Chỉ tổng hợp dữ liệu từ các module khác (gồm khối hoàn thành việc hằng ngày) |

Số thứ tự module theo [project-overview.md](project-overview.md), mục 4.

### 3.2. Phần xuyên suốt trong phạm vi

Không test riêng, mà áp lên các module ở mục 3.1:

| Phần | Cách áp dụng |
|---|---|
| Phân quyền | Với các vai trò `owner`, `manager`, `member`, người ngoài project: E2E kiểm tra nút, menu và danh sách task hiện đúng theo vai trò, cộng 1 thao tác bị từ chối đại diện cho mỗi nhóm hành động. Mã `403`/`404` của từng API do PHPUnit kiểm tra (`TaskAuthorizationTest`, `ProjectMemberTest`, `ProjectTest`). Đối chiếu bảng quyền trong spec project mục 4.2 |
| Đa ngôn ngữ | Chạy lại các luồng P0 chính ở cả `vi` và `en`; kiểm tra không còn chuỗi chưa dịch |
| Chuyển hướng URL cũ | `/tasks/[listId]/[groupId]` chuyển sang `/projects/[id]` |

### 3.3. Đặc tính chất lượng

| Đặc tính | Trong phạm vi | Ghi chú |
|---|:-:|---|
| Chức năng | ✓ | Trọng tâm chính |
| Phân quyền (ở mức nghiệp vụ) | ✓ | Theo mục 3.2 |
| Tương thích trình duyệt | ✓ | Chromium là chính; Firefox, WebKit chạy bộ smoke |
| Giao diện responsive | Một phần | Chỉ các luồng P0 trên một viewport mobile |
| Hiệu năng, tải | ✗ | Ngoài phạm vi |
| Bảo mật (pentest) | ✗ | Ngoài phạm vi, chỉ kiểm tra phân quyền nghiệp vụ |
| Khả năng truy cập (a11y) | ✗ | Ngoài phạm vi giai đoạn này |

### 3.4. Ngoài phạm vi

- **Validation và mã lỗi của từng API**: đã có PHPUnit ở `task-management-be/tests/Feature/`. E2E chỉ kiểm tra giao diện hiển thị lỗi đúng.
- **Migration dữ liệu cũ** (List/Group → Project): kiểm tra ở tầng backend.
- **Logic timer phụ thuộc thời gian server** (phiên Pomodoro quá giờ, giới hạn 8 giờ, quyết toán khi không mở trình duyệt): backend giả lập thời gian trong PHPUnit (`travelTo`, `travel`), E2E không điều khiển được đồng hồ server.
- **Việc hằng ngày, logic ngày giờ ở server và index** (tính năng đã có code từ 15/12/2026, chưa có test Playwright): gom task theo ngày địa phương từ `utc_offset`, con trỏ phân trang, giá trị `utc_offset` hợp lệ, số truy vấn và index `(created_by, created_at)` do PHPUnit kiểm tra (`DailyTaskTest`). `utc_offset` FE gửi là offset của **múi giờ ứng dụng** (`src/lib/time.ts`), không phải của trình duyệt, nên `timezoneId` của Playwright không còn là cách mô phỏng biên múi giờ ở E2E: các ca biên múi giờ ở PHPUnit, E2E chỉ giữ một ca xác nhận "hôm nay" theo múi giờ ứng dụng dù trình duyệt đặt múi giờ khác. E2E kiểm tra giao diện hiển thị đúng ngày và không điều khiển được đồng hồ server (`page.clock` chỉ đổi giờ trình duyệt, vẫn làm FE tính "hôm nay" khác đi). Không có API đặt `created_at`, nên test ngày cũ cần helper seed trực tiếp vào DB (câu hỏi 7).
- **Gửi mail đăng ký**: mail được đưa vào hàng đợi (`QUEUE_CONNECTION=database`), nên ở local chỉ ghi ra log (`MAIL_MAILER=log`) khi có worker chạy (`php artisan queue:work`); không kiểm tra hộp thư thật. Mail chứa một mật khẩu ngẫu nhiên, không phải mật khẩu người dùng đã nhập khi đăng ký (`UserService::create`), nên không dùng làm căn cứ test (đăng nhập bằng mật khẩu đã nhập).
- **Thông báo trình duyệt (Notification API) và âm thanh** khi hết phiên timer hoặc khi có thông báo mới lúc tab bị ẩn: chỉ kiểm tra toast và tiêu đề tab.
- **Kênh thời gian thực (Reverb/WebSocket) và logic quét nhắc hạn ở server:** logic "khi nào nhắc, không nhắc lặp, múi giờ, Reverb chết" do PHPUnit kiểm tra (`TaskDueReminderTest`, `NotificationTest`). E2E không bắt buộc có Reverb: không cấu hình thì chuông tự chuyển sang hỏi lại mỗi 30 giây, đủ cho test giao diện. Test chuông cần scheduler chạy hoặc một cách gọi `php artisan notifications:send-due-reminders` (câu hỏi 11).
- **Đính kèm file của task**: FE hiện không có giao diện thêm, xem hay xóa file đính kèm (`AttachmentField` trong `task-form-fields.tsx` được định nghĩa nhưng không nơi nào dùng, và không có chỗ nào hiển thị `task.attachments`). BE có API `POST` và `DELETE /api/tasks/{task}/attachments`, nhưng `tests/Feature/` chưa có test nào cho phần này. Ghi nhận là hạn chế: không test E2E cho tới khi FE có giao diện; trước mắt chỉ thử tay qua Swagger.
- **Lời mời chờ chấp nhận và thông báo của project** (được mời, bị gỡ, đổi role, project bị xóa...): BE đã có spec (`notification-requirements.md`, `notification-design.md`, `notification-tasks.md`) nhưng chưa làm, mọi task trong `notification-tasks.md` còn `todo` hoặc `blocked`, BE chưa có bảng `project_invitations` hay route `invitations`. Hiện mời thành viên vẫn là thêm ngay (`POST /api/projects/{project}/members`). Khi tính năng này vào, luồng "mời thành viên" đổi thành lời mời chờ chấp nhận (`POST .../members` bị thay bằng `POST /api/projects/{project}/invitations`), test mời thành viên phải viết lại. **Phần nền của hộp thông báo đã làm** (chuông có số thật, hộp thư, đánh dấu đã đọc, nhắc công việc sắp đến hạn, trang cài đặt thông báo) và nằm **trong** phạm vi (module 14, mục 3.1): chỉ có loại `task.due_soon`.
- **Gửi lại mail đăng ký, nhận mail thật, SMTP:** ngoài phạm vi (xem mục "Gửi mail đăng ký" ở trên). Email cho lời mời (giai đoạn 4 của spec thông báo) và email nhắc hạn đều chưa có.
- **Xóa tài khoản và ảnh đại diện:** `DELETE /api/users/{id}` (chỉ xóa chính mình) có ở BE nhưng FE không có nút; upload avatar không có (spec tài khoản mục 2). PHPUnit kiểm tra quyền xóa (`UserTest`).
- Các tính năng ghi "ngoài phạm vi" hoặc "giai đoạn sau" trong các spec.

## 4. Căn cứ kiểm thử (Test Basis)

| Module | Căn cứ |
|---|---|
| Project, Thành viên & Role, Giao task | `task-management-be/docs/specs/project-requirements.md` |
| Sub-task | `task-management-be/docs/specs/subtask-requirements.md` |
| Timer, Ghi giờ | `task-management-be/docs/specs/timer-requirements.md` |
| Việc hằng ngày | `task-management-be/docs/specs/daily-todo-requirements.md` (bản 14/12/2026, viết bằng tiếng Anh). **Tính năng đã có code (15/12/2026) nhưng chưa ai chạy thử E2E**: mọi kết quả mong đợi là theo spec, chưa đối chiếu với hệ thống thật, và giao diện đã đổi so với lúc thiết kế test. Thiết kế test: [02-test-design-daily-todo.md](test-design/02-test-design-daily-todo.md) (đọc mục 0 trước). Kế hoạch triển khai `daily-todo-tasks.md` (PM viết lại ngày 14/12/2026, task T0 đến T17, test lead phụ trách T14 đến T17) chỉ dùng để tham khảo phân công, không thay spec |
| Thông báo (chuông, nhắc hạn) | `task-management-be/docs/specs/task-due-reminder-requirements.md` (mục 3 luật nhắc và giao diện, mục 4 API); cài đặt môi trường: `task-management-be/docs/REALTIME_SETUP.md`. Phần lời mời và thông báo project trong `notification-requirements.md` **chưa làm**, không dùng làm căn cứ |
| Tài khoản (hồ sơ, đổi mật khẩu) | `task-management-be/docs/specs/account-requirements.md` (21/12/2026, tiếng Anh, **chưa commit**): mục 8 tiêu chí chấp nhận, tiêu chí 7 là kiểm tra trên trình duyệt; mục 7 là chữ giao diện `en` và `vi` |
| Auth, Task lõi, View cá nhân, Comment, Dashboard | **Chưa có spec.** Dùng hành vi hiện tại trên giao diện và tài liệu Swagger làm căn cứ tạm; điểm nào nghi ngờ thì hỏi dev hoặc PO |

Mỗi spec có mục **9. Kịch bản kiểm thử**. Spec project và spec timer có nhóm kịch bản ghi "Giao diện (e2e)", là đầu vào trực tiếp cho test Playwright. Spec sub-task chỉ có một bảng kịch bản chung, không tách nhóm e2e: chọn các dòng kiểm tra được qua giao diện. Spec Việc hằng ngày đánh số khác: kịch bản nằm ở mục **10. Test scenarios**, có khối "Giao diện (e2e)".

**Khi các spec mâu thuẫn nhau**, theo `project-requirements.md` và hành vi code hiện tại; điểm còn nghi ngờ thì hỏi dev (mục 6, câu 3).

- `subtask-requirements.md` và `timer-requirements.md` còn dùng thuật ngữ cũ `group` (`group_id`, "chủ group", "thành viên group"): đọc là **project**.
- `subtask-requirements.md` mục 4.6 cho cả thành viên group xem và sửa task; `project-requirements.md` mục 4.3 chỉ cho `member` thấy task được giao hoặc tự tạo. Theo spec project. Quyền xóa cũng khác: spec sub-task chỉ nêu người tạo và chủ group, spec project cho cả `manager`.
- `project-requirements.md` có chú thích "Đã đổi" về lời mời chờ chấp nhận, nhưng tính năng đó chưa làm (mục 3.4): hiện vẫn thêm thành viên ngay.

## 5. Giả định

- Mọi người dùng như nhau, chưa có quản trị viên hệ thống (spec project, mục 10).
- Test chạy trên môi trường có thể reset dữ liệu (xem chiến lược, mục 5).
- Tài khoản test được tạo bằng đăng ký hoặc seed, không dùng tài khoản thật.

## 6. Câu hỏi cần chốt

| # | Câu hỏi | Ảnh hưởng |
|---|---|---|
| 1 | Test chạy trên môi trường nào: chỉ local, hay có staging? URL staging là gì? | Cấu hình `baseURL`, CI |
| 2 | Có được reset hoặc seed DB trên môi trường test không? Trên local có sẵn `php artisan migrate:fresh --seed`; seeder TRUNCATE `users`, `projects`, `project_user`, `tasks`, `task_user`, `attachments`, nên xóa sạch dữ liệu đang có. Còn cần chốt cho môi trường dùng chung | Cách chuẩn bị và dọn dữ liệu |
| 3 | Ai xác nhận hành vi đúng cho các module chưa có spec? | Căn cứ đánh giá đúng/sai |
| 4 | Có cần test trên mobile ở mức đầy đủ không? | Phạm vi responsive |
| 5 | Khi nào tính năng lời mời chờ chấp nhận và thông báo của project (mục 3.4) vào bản cần test? (Phần chuông và nhắc hạn đã có code, không phụ thuộc câu này.) | Luồng mời thành viên đổi, test mời thành viên phải viết lại |
| 6 | Chủ sản phẩm chốt các quyết định D3, D9, D12 (và D5) của spec Việc hằng ngày? D3: việc tạo thẳng trong project và chưa giao có được liệt kê không; D9: tắt toast tick ở trang này; D12: cách báo khi chuyển việc vào project; D5: index | Các test case ghi "phụ thuộc Dx" ([02-test-design-daily-todo.md](test-design/02-test-design-daily-todo.md), mục 1.5); D5 không ảnh hưởng E2E |
| 7 | **Helper seed `created_at`** cho test nhiều ngày cũ, phân trang: kế hoạch PM đề xuất lệnh artisan phía BE (T4) và helper Playwright (T15), chưa ai làm. Dev và test lead chốt hợp đồng và ai làm? (Không có API đặt `created_at`; test chỉ cần một ngày cũ dùng được cách đồng hồ thật rồi dời đồng hồ trình duyệt, không cần seed) | Các test case loại B của Việc hằng ngày (02, mục 4.4); TC-030 đến 032 không còn thuộc loại B sau khi múi giờ cố định (02, mục 0); các test case loại D không cần seed |
| 8 | Hook kiểm thử của Việc hằng ngày: đã kiểm ở code ngày 21/12/2026, phần lớn **đã cài** (`daily-day` kèm `data-date`, `daily-progress`, `progressbar` + `aria-valuenow` ở thẻ Hôm nay, `daily-all-done`, `aria-expanded`, `daily-loading`, `aria-current` ở sidebar, `daily-search`, `daily-from`, `daily-to`, `daily-clear-filters`, `daily-no-results`, `daily-title`, `daily-title-input`, `daily-row-details`, `daily-filter-*`). **Không còn** `daily-week` ở `/daily` (TC-091, 100): thay bằng `daily-stats` và `daily-heat-cell`. Thẻ ngày cũ hiện tiến độ `3/5`, chữ đầy đủ chỉ nằm ở `aria-label`; thẻ ngày cũ chỉ có `progressbar` khi tiến độ từ 1% đến 99%. Dev xác nhận đó là chủ ý? | Locator của Việc hằng ngày (02, mục 4.7 và mục 0); TC-007, 038, 072, 091, 100 |
| 9 | Việc hằng ngày đã có code: cần chốt ngày bắt đầu tự động hóa. Trước đó rà lại toàn bộ 02 theo mục 0 | PHPUnit đã có (`DailyTaskTest`); E2E phần 1 làm được ngay khi có nền Playwright |
| 10 | Môi trường test đặt múi giờ ứng dụng là gì (`APP_TASK_TIMEZONE` ở BE và `NEXT_PUBLIC_APP_TIMEZONE` ở FE, mặc định `Asia/Ho_Chi_Minh`) và hai giá trị có bằng nhau không? `NEXT_PUBLIC_*` nhúng lúc build nên đổi phải build lại FE | Mọi test có ngày giờ (Daily, hạn task, nhắc hạn, Dashboard) |
| 11 | Môi trường test có chạy scheduler (`schedule:work` hoặc cron mỗi phút) và Reverb không? Có cách gọi `php artisan notifications:send-due-reminders` từ test (lệnh trực tiếp hoặc helper) không? | Test chuông và nhắc hạn (module 14); không có scheduler thì không thể tạo thông báo nào để kiểm tra |
| 12 | Dev xác nhận đăng ký email trùng là lỗi cần sửa (thêm luật `unique`) hay giữ nguyên? Hiện kết thúc bằng lỗi DB, không phải `422` (mục 7 của project-overview) | Test Auth: kết quả mong đợi của ca "đăng ký email đã tồn tại"; 3 test BE đang fail sẵn |
| 13 | Khi dev commit module Tài khoản: có đổi `data-testid` hay chữ giao diện so với bản đang ở working tree không? (Hiện có `account-name`, `account-email`; các ô mật khẩu chỉ có nhãn) | Locator của test Tài khoản |
