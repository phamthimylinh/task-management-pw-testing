# Đối tượng kiểm thử (Test Object)

> Cập nhật: 11/12/2026.
> Đọc trước: [project-overview.md](project-overview.md) (tổng quan hệ thống, thuật ngữ, danh sách module).
> Cách test: [01-test-strategy.md](01-test-strategy.md).

## 1. Mục đích

Xác định **test cái gì**: hệ thống nào, phiên bản nào, module nào nằm trong phạm vi, module nào không, và căn cứ để đánh giá đúng/sai.

## 2. Hệ thống được kiểm thử

| Mục | Giá trị |
|---|---|
| Tên hệ thống | Task Vibe |
| Frontend | `task-management-fe`, commit `41d63db` (`feat: build model same redmine (#13)`) |
| Backend | `task-management-be`, commit `022c8d2` (`feat: build model same redmine (#8)`) |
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
| 3 | Dashboard | P2 | Chỉ tổng hợp dữ liệu từ các module khác |
| 2 | User & Profile | P2 | Giao diện chỉ hiển thị thông tin người đăng nhập |

Số thứ tự module theo [project-overview.md](project-overview.md), mục 4.

### 3.2. Phần xuyên suốt trong phạm vi

Không test riêng, mà áp lên các module ở mục 3.1:

| Phần | Cách áp dụng |
|---|---|
| Phân quyền | Chạy cùng thao tác với các vai trò `owner`, `manager`, `member`, người ngoài project; đối chiếu bảng quyền trong spec project mục 4.2 |
| Đa ngôn ngữ | Chạy lại các luồng P0 chính ở cả `vi` và `en`; kiểm tra không còn chuỗi chưa dịch |
| Đính kèm file | Test trong module Task (thêm, xóa file đính kèm) |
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
- **Logic timer phụ thuộc thời gian server** (phiên Pomodoro quá giờ, giới hạn 8 giờ, quyết toán khi không mở trình duyệt): backend giả lập thời gian bằng `Carbon::setTestNow`, E2E không điều khiển được đồng hồ server.
- **Gửi mail đăng ký**: môi trường local ghi mail ra log (`MAIL_MAILER=log`), không kiểm tra hộp thư thật.
- **Thông báo trình duyệt và âm thanh** khi hết phiên timer: chỉ kiểm tra toast và tiêu đề tab.
- Các tính năng ghi "ngoài phạm vi" hoặc "giai đoạn sau" trong các spec.

## 4. Căn cứ kiểm thử (Test Basis)

| Module | Căn cứ |
|---|---|
| Project, Thành viên & Role, Giao task | `task-management-be/docs/specs/project-requirements.md` |
| Sub-task | `task-management-be/docs/specs/subtask-requirements.md` |
| Timer, Ghi giờ | `task-management-be/docs/specs/timer-requirements.md` |
| Auth, Task lõi, View cá nhân, Comment, Dashboard, User | **Chưa có spec.** Dùng hành vi hiện tại trên giao diện và tài liệu Swagger làm căn cứ tạm; điểm nào nghi ngờ thì hỏi dev hoặc PO |

Mỗi spec có mục **9. Kịch bản kiểm thử**. Các kịch bản ghi "Giao diện (e2e)" là đầu vào trực tiếp cho test Playwright.

## 5. Giả định

- Mọi người dùng như nhau, chưa có quản trị viên hệ thống (spec project, mục 10).
- Test chạy trên môi trường có thể reset dữ liệu (xem chiến lược, mục 5).
- Tài khoản test được tạo bằng đăng ký hoặc seed, không dùng tài khoản thật.

## 6. Câu hỏi cần chốt

| # | Câu hỏi | Ảnh hưởng |
|---|---|---|
| 1 | Test chạy trên môi trường nào: chỉ local, hay có staging? URL staging là gì? | Cấu hình `baseURL`, CI |
| 2 | Có được reset hoặc seed DB trên môi trường test không? | Cách chuẩn bị và dọn dữ liệu |
| 3 | Ai xác nhận hành vi đúng cho các module chưa có spec? | Căn cứ đánh giá đúng/sai |
| 4 | Có cần test trên mobile ở mức đầy đủ không? | Phạm vi responsive |
