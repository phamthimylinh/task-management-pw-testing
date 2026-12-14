# Đối tượng kiểm thử (Test Object)

> Cập nhật: 14/12/2026.
> Đọc trước: [project-overview.md](project-overview.md) (tổng quan hệ thống, thuật ngữ, danh sách module).
> Cách test: [01-test-strategy.md](01-test-strategy.md).

## 1. Mục đích

Xác định **test cái gì**: hệ thống nào, phiên bản nào, module nào nằm trong phạm vi, module nào không, và căn cứ để đánh giá đúng/sai.

## 2. Hệ thống được kiểm thử

| Mục | Giá trị |
|---|---|
| Tên hệ thống | Task Vibe |
| Frontend | `task-management-fe`, commit `07a561e` (`feat: project update`) |
| Backend | `task-management-be`, commit `68d2c1b` (`feat: design noti`) |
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
| 13 | Việc hằng ngày (Daily To-do), **CHƯA CÓ TRONG CODE, mới có spec** | P1 | Màn mới liệt kê task theo ngày tạo kèm tiến độ X/Y. Sai ngày (múi giờ, nửa đêm) hoặc sai phạm vi thì người dùng thấy thiếu hoặc thừa việc, cùng nhóm rủi ro với View task cá nhân; task vẫn xem được ở `/tasks`. Một số ca bên trong vẫn là P0 (sai ngày, lộ dữ liệu giữa user), xem [02-test-design-daily-todo.md](02-test-design-daily-todo.md) |
| 3 | Dashboard | P2 | Chỉ tổng hợp dữ liệu từ các module khác |
| 2 | User & Profile | P2 | Giao diện chỉ hiển thị thông tin người đăng nhập |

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
- **Việc hằng ngày, logic ngày giờ ở server và index** (tính năng chưa có trong code): gom task theo ngày địa phương từ `utc_offset`, con trỏ phân trang, giá trị `utc_offset` hợp lệ, số truy vấn và index `(created_by, created_at)` do PHPUnit kiểm tra. E2E chỉ kiểm tra giao diện hiển thị đúng ngày và không điều khiển được đồng hồ server (`page.clock` chỉ đổi giờ trình duyệt). Không có API đặt `created_at`, nên test ngày cũ cần helper seed trực tiếp vào DB (câu hỏi 7).
- **Gửi mail đăng ký**: mail được đưa vào hàng đợi (`QUEUE_CONNECTION=database`), nên ở local chỉ ghi ra log (`MAIL_MAILER=log`) khi có worker chạy (`php artisan queue:work`); không kiểm tra hộp thư thật. Mail chứa một mật khẩu ngẫu nhiên, không phải mật khẩu người dùng đã nhập khi đăng ký (`UserService::create`), nên không dùng làm căn cứ test (đăng nhập bằng mật khẩu đã nhập).
- **Thông báo trình duyệt và âm thanh** khi hết phiên timer: chỉ kiểm tra toast và tiêu đề tab.
- **Đính kèm file của task**: FE hiện không có giao diện thêm, xem hay xóa file đính kèm (`AttachmentField` trong `task-form-fields.tsx` được định nghĩa nhưng không nơi nào dùng, và không có chỗ nào hiển thị `task.attachments`). BE có API `POST` và `DELETE /api/tasks/{task}/attachments`, nhưng `tests/Feature/` chưa có test nào cho phần này. Ghi nhận là hạn chế: không test E2E cho tới khi FE có giao diện; trước mắt chỉ thử tay qua Swagger.
- **Lời mời chờ chấp nhận và thông báo**: BE đã có spec (`notification-requirements.md`, `notification-design.md`, `notification-tasks.md`) nhưng chưa làm, mọi task trong `notification-tasks.md` còn `todo` hoặc `blocked`, BE chưa có bảng hay API tương ứng. Hiện mời thành viên vẫn là thêm ngay (`POST /api/projects/{project}/members`), còn quả chuông ở `Header.tsx` hiện số `15` viết cứng và chưa có hành động khi bấm. Khi tính năng này vào, luồng "mời thành viên" đổi thành lời mời chờ chấp nhận (`POST .../members` bị thay bằng `POST /api/projects/{project}/invitations`), test mời thành viên phải viết lại.
- Các tính năng ghi "ngoài phạm vi" hoặc "giai đoạn sau" trong các spec.

## 4. Căn cứ kiểm thử (Test Basis)

| Module | Căn cứ |
|---|---|
| Project, Thành viên & Role, Giao task | `task-management-be/docs/specs/project-requirements.md` |
| Sub-task | `task-management-be/docs/specs/subtask-requirements.md` |
| Timer, Ghi giờ | `task-management-be/docs/specs/timer-requirements.md` |
| Việc hằng ngày | `task-management-be/docs/specs/daily-todo-requirements.md` (bản 14/12/2026, viết bằng tiếng Anh). **Tính năng chưa cài đặt**: mọi kết quả mong đợi là theo spec, phải rà lại khi code xong. Thiết kế test: [02-test-design-daily-todo.md](02-test-design-daily-todo.md). Kế hoạch triển khai `daily-todo-tasks.md` (PM viết lại ngày 14/12/2026, task T0 đến T17, test lead phụ trách T14 đến T17) chỉ dùng để tham khảo phân công, không thay spec |
| Auth, Task lõi, View cá nhân, Comment, Dashboard, User | **Chưa có spec.** Dùng hành vi hiện tại trên giao diện và tài liệu Swagger làm căn cứ tạm; điểm nào nghi ngờ thì hỏi dev hoặc PO |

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
| 5 | Khi nào tính năng lời mời chờ chấp nhận và thông báo (mục 3.4) vào bản cần test? | Luồng mời thành viên đổi, test mời thành viên phải viết lại |
| 6 | Chủ sản phẩm chốt các quyết định D3, D9, D12 (và D5) của spec Việc hằng ngày? D3: việc tạo thẳng trong project và chưa giao có được liệt kê không; D9: tắt toast tick ở trang này; D12: cách báo khi chuyển việc vào project; D5: index | Các test case ghi "phụ thuộc Dx" ([02-test-design-daily-todo.md](02-test-design-daily-todo.md), mục 1.5); D5 không ảnh hưởng E2E |
| 7 | **Helper seed `created_at`** cho test nhiều ngày cũ, phân trang, múi giờ: kế hoạch PM đề xuất lệnh artisan phía BE (T4) và helper Playwright (T15), chưa ai làm. Dev và test lead chốt hợp đồng và ai làm? (Không có API đặt `created_at`; test chỉ cần một ngày cũ dùng được cách đồng hồ thật rồi dời đồng hồ trình duyệt, không cần seed) | 11 test case loại B của Việc hằng ngày, gồm ca P0 về múi giờ (02, mục 4.4); 5 test case loại D không cần seed |
| 8 | Dev cài đủ các hook kiểm thử mà spec đã đưa vào yêu cầu (§7, D24: `aria-valuenow`, `daily-all-done`, `aria-expanded`, `daily-loading`, `aria-current` ở sidebar)? | Locator của Việc hằng ngày (02, mục 4.7); TC-038, 072 |
| 9 | Khi nào tính năng Việc hằng ngày vào bản cần test? | Khi đó rà lại toàn bộ 02 rồi mới tự động hóa; PHPUnit viết được ngay khi BE xong (BE ra trước FE, spec mục 15) |
