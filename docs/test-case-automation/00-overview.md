# Tổng quan test case cần tự động hóa (Playwright)

> Cập nhật: 21/12/2026, theo code BE `762e04b` và FE `6978a86` cộng phần chưa commit của module Tài khoản.
> Đọc trước: [project-overview.md](../project-overview.md) (hệ thống, module), [00-test-object.md](../00-test-object.md) (phạm vi, ưu tiên), [01-test-strategy.md](../01-test-strategy.md) (chiến lược, quy ước, dữ liệu).
> **Trạng thái:** mới là danh sách chọn lọc, **chưa có test design** (trừ Việc hằng ngày, đã có ở [02-test-design-daily-todo.md](../test-design/02-test-design-daily-todo.md), và Auth, đã có ở [03-test-design-auth.md](../test-design/03-test-design-auth.md)) và **chưa có test Playwright nào** (repo chỉ có `tests/example.spec.ts` của template). Test design cho từng nhóm sẽ làm sau; mỗi mục dưới đây sẽ được tách thành các test case có mã riêng theo quy ước ở 01-test-strategy, mục 8 (ví dụ `TC-PRJ-001`).

## 1. Mục đích và cách đọc

File này trả lời một câu hỏi: **trong toàn bộ hệ thống, cái nào đáng viết test tự động ở tầng E2E, và viết theo thứ tự nào.** Nó không mô tả bước test chi tiết.

- Cột **#** là thứ tự ưu tiên toàn cục, từ trên xuống dưới: làm số nhỏ trước.
- Cột **Căn cứ** chỉ chỗ lấy kết quả mong đợi (spec, doc test design, hoặc "hành vi hiện tại" khi chưa có spec).
- Cột **Tag** theo 01-test-strategy, mục 8: `@smoke` (chạy cả 3 trình duyệt), `@p0`, `@p1`, `@p2`, `@i18n`, `@mobile`, `@slow`.
- Các mã `TC-DLY-xxx` là mã trong doc 02.

## 2. Nguyên tắc chọn

Một test đáng tự động hóa ở E2E khi đủ cả bốn điều kiện:

1. **Rủi ro cao:** lỗi chặn người dùng hoặc làm sai dữ liệu (mức P0, P1 theo 00-test-object, mục 3.1).
2. **Đúng tầng:** là hành vi chỉ kiểm tra được qua giao diện (hiện hay ẩn nút, hộp xác nhận, đồng bộ giữa trang và giữa tab, quy tắc chỉ nằm ở FE). Quy tắc chỉ có ở API thì để PHPUnit (01-test-strategy, mục 2); xem mục 5 của file này.
3. **Xác định được:** chạy lại cho cùng kết quả, không phụ thuộc giờ server, cron hay dữ liệu dùng chung.
4. **Đáng chi phí:** gộp nhiều trường hợp cùng một bộ dữ liệu vào một test (ví dụ chạy theo bảng dữ liệu) thay vì mỗi trường hợp một test riêng.

## 3. Tóm tắt các nhóm

| Nhóm | Nội dung | Mục (#) | Mức | Điều kiện để bắt đầu |
|---|---|---|---|---|
| Nền | Cấu hình, fixture, helper API | | | Chốt môi trường test (00-test-object, câu hỏi 1, 2) |
| **A** | Auth, Project, Thành viên, Phân quyền, Task, Sub-task | 1 đến 8 | P0 | Nền xong |
| **B** | Timer và Ghi giờ | 9 đến 13 | P0 (13 là P1) | Nền xong; user riêng cho mỗi test timer |
| **C** | Việc hằng ngày | 14 đến 19 | P0 và P1 | Nền xong; rà lại doc 02 theo mục 0 của nó |
| **D** | Tài khoản, Thông báo, View cá nhân, Comment, i18n, mobile | 20 đến 25 | P1 | Nền xong; riêng #21 cần scheduler |
| **E** | Dashboard, cài đặt timer, ngôn ngữ và menu | 26 đến 28 | P2 | Làm sau cùng |

## 4. Nền (giai đoạn 0)

Chặn mọi nhóm bên dưới. Chi tiết là checklist ở 01-test-strategy, mục 3. Điểm cần nhớ khi làm:

- `baseURL` (FE), `API_URL` (BE, có `/api/` và dấu `/` cuối), `locale: 'vi-VN'`, `timezoneId: 'Asia/Ho_Chi_Minh'`, ảnh chụp khi fail.
- Fixture: đăng ký bằng `POST /api/auth/register` rồi `POST /api/auth/login`, nạp cookie `access_token`; **mỗi test một user riêng** (timer, Dashboard, Daily, Tài khoản, Thông báo đều gộp theo tài khoản).
- Helper tạo dữ liệu nền qua API (project, thành viên, task, sub-task, bản ghi giờ). Hàm "thêm thành viên" gom vào **một** chỗ vì luồng mời sẽ đổi khi có lời mời chờ chấp nhận.
- Môi trường test phải đặt `NEXT_PUBLIC_APP_TIMEZONE` (FE, lúc build) bằng `APP_TASK_TIMEZONE` (BE). Múi giờ trình duyệt không đổi ngày hiển thị (01-test-strategy, mục 6).
- Test thông báo cần scheduler (`php artisan schedule:work`) hoặc cách gọi `notifications:send-due-reminders`; Reverb không bắt buộc.
- Dọn template: xóa `tests/example.spec.ts`, sửa `name` trong `package.json`, thêm `eslint.config.*`, thêm `.env` vào `.gitignore`, Firefox và WebKit chỉ chạy `@smoke`.

## 5. Danh sách test case cần tự động hóa

### Nhóm A. P0 lõi (làm trước)

| # | Test case cần tự động hóa | Tag | Căn cứ | Test design | Ghi chú |
|---|---|---|---|---|---|
| 1 | **Auth:** đăng ký (họ tên, email, mật khẩu, ô đồng ý điều khoản) rồi đăng nhập; sai mật khẩu hiện lỗi ngay tại form; chưa đăng nhập vào `/tasks`, `/daily`, `/projects/x` thì bị đưa về `/login`; đăng xuất | `@smoke @p0` | Hành vi hiện tại (chưa có spec) | **Có** ([03](../test-design/03-test-design-auth.md): TC-AUT-001 đến 016, chưa chạy thử) | **Không** viết ca "email trùng trả `422`": hiện kết thúc bằng lỗi DB (00-test-object, câu hỏi 12). Test Auth không dùng `storageState`. Thiết kế mở rộng thêm: `401` giữa phiên, hai tab, đăng nhập người khác trong cùng tab, trạng thái đang gửi, `en`. Phát hiện G1 đến G13 ở mục 8 của file 03 (có lỗi cần dev xem: mật khẩu đăng ký không có `min`, email chào mừng in sai mật khẩu, middleware in token ra log) |
| 2 | **Luồng xuyên suốt:** đăng nhập → tạo project → thêm member → tạo task → giao việc → hoàn thành | `@smoke @p0` | 01-test-strategy, mục 4 (kiểm thử luồng) | Chưa | Chạy ở cả 3 trình duyệt |
| 3 | **Phân quyền theo role:** một test lặp qua owner, manager, member, người ngoài. Kiểm tra nút và menu hiện hay ẩn (đổi tên, xóa, mời, tạo task, đổi người giao, xóa task), member chỉ thấy task được giao hoặc tự tạo, mỗi nhóm hành động có 1 thao tác bị từ chối | `@p0` | Spec project, mục 4.2 đến 4.5 và mục 9 (e2e) | Chưa | Ma trận `403` và `404` chi tiết để PHPUnit (`ProjectTest`, `ProjectMemberTest`, `TaskAuthorizationTest`) |
| 4 | **Project:** tạo, đổi tên, xóa từ sidebar. Xóa project còn task thì hộp thoại báo đúng số task giữ lại (gồm sub-task) và task vẫn còn ở `/tasks` của người tạo. URL cũ `/tasks/{listId}/{groupId}` chuyển sang `/projects/{groupId}` | `@p0` | Spec project, mục 4 và 9; 01-test-strategy, mục 5 | Chưa | Danh sách project ở sidebar thu gọn sẵn (`sidebar-projects-toggle`), tạo mới từ dấu `+` thì tự mở. Test xóa project phải tự xóa task còn lại |
| 5 | **Thành viên và role:** mời bằng email (thành viên mới hiện trong hộp thoại và trong ô chọn người giao), email không tồn tại, đổi role, xóa thành viên, rời project | `@p0` | Spec project, mục 4.5 và 9 | Chưa | Mời hiện là thêm ngay; viết lại khi có lời mời chờ chấp nhận (00-test-object, mục 3.4) |
| 6 | **Giao task:** ô chọn chỉ liệt kê thành viên project; task cá nhân chỉ giao cho chính mình; chuyển task sang project khác thì gỡ người được giao không thuộc project đích | `@p0` | Spec project, mục 4.4 | Chưa | Luật mới, rủi ro cao |
| 7 | **Task lõi:** tạo (modal), thêm nhanh, sửa, sửa inline, đổi trạng thái, xóa; kéo-thả sắp xếp rồi tải lại vẫn giữ thứ tự | `@p0` | Hành vi hiện tại và Swagger (chưa có spec) | Chưa | Kéo-thả dùng react-dnd HTML5 nên dễ chập chờn: đặt cuối nhóm, tách thành test riêng |
| 8 | **Sub-task:** tick sub-task cuối thì task chính hoàn thành; bỏ tick hoặc thêm mới thì task chính mở lại; tick task chính còn sub-task chưa xong thì hiện hộp xác nhận (đồng ý thì hoàn thành hết, hủy thì không đổi); badge `3/5`; sub-task không lẫn vào danh sách chính | `@p0` | Spec sub-task, mục 9 | Chưa | Quy tắc đồng bộ đã có ở `SubTaskTest`; E2E chỉ kiểm hộp xác nhận, badge và danh sách. 1 ca đại diện cho giới hạn 30 sub-task |

### Nhóm B. Timer và Ghi giờ

| # | Test case cần tự động hóa | Tag | Căn cứ | Test design | Ghi chú |
|---|---|---|---|---|---|
| 9 | Bắt đầu timer ở `/tasks`, sang `/tasks/assigned` thì mini-timer vẫn chạy; tải lại vẫn đúng giờ | `@p0` | Spec timer, mục 9 (e2e) | Chưa | Đặt độ dài riêng cho phiên bằng `focus_minutes`, không đổi cài đặt dùng chung (01-test-strategy, mục 7) |
| 10 | Đổi sang task khác thì toast báo và timer cũ dừng; hoàn thành task đang bấm giờ thì timer dừng | `@p0` | Spec timer, mục 9 | Chưa | |
| 11 | Hai tab cùng một context: pause ở tab 1, tab 2 cập nhật khi được focus lại | `@p0` | Spec timer, mục 9 | Chưa | Dùng 2 `page` trong một `context` |
| 12 | Phiên 1 phút kết thúc: có toast, tự vào nghỉ, bản ghi xuất hiện ở mục "Thời gian" | `@p0 @slow` | Spec timer, mục 9 | Chưa | Mất ít nhất 60 giây (phiên dưới 60 giây không được ghi giờ). Chạy theo lịch, không chạy mỗi pull request. `test.setTimeout` riêng |
| 13 | Ghi giờ thủ công, sửa, xóa; task có 20 phút ngày 10/12 và 2 bản ghi 25 phút ngày 11/12 thì nhãn `1h 10m`, lịch sử 2 nhóm ngày (`50m · 2 lần ghi`, `20m · 1 lần ghi`), tổng `3 lần ghi · 2 ngày` | `@p1` | Spec timer, mục 7 và 9 | Chưa | Tạo bản ghi quá khứ bằng `POST /api/tasks/{task}/time-logs` với `started_at` cũ, không cần seed DB |

### Nhóm C. Việc hằng ngày (chọn từ doc 02, đã chỉnh theo UI ngày 21/12)

| # | Test case cần tự động hóa | Tag | Căn cứ | Test design | Ghi chú |
|---|---|---|---|---|---|
| 14 | **Luồng chính:** thẻ Hôm nay rỗng kèm gợi ý (TC-DLY-003); thêm việc, tick, tải lại vẫn còn tick (004); Enter thêm một việc (009); Shift+Enter rồi Enter tạo nhiều việc theo thứ tự (088); dán danh sách mẫu (012); tiến độ X/Y qua các mốc (005); sửa tiêu đề tại chỗ (084) | `@smoke` cho 003, 004, 012; `@p0` còn lại | Spec daily FR-4 đến FR-9, FR-15, FR-16; doc 02 | **Có** (02) | Sau khi tick, việc chuyển sang mục "Đã xong" đang thu gọn: mở `daily-done-toggle` trước khi kiểm (doc 02, mục 0.2). Dữ liệu loại A, đồng hồ thật |
| 15 | **Phạm vi và riêng tư:** chỉ liệt kê việc mình tạo và chưa giao ai khác (001); giao việc cho người khác thì việc rời danh sách và Y giảm (023); user B không thấy việc của A (041). Thêm 024, 025 | `@p0` (001, 023, 041); `@p1` (024, 025) | Spec daily FR-1; doc 02 | **Có** (02) | PHPUnit đã có `test_scope_only_my_own_undelegated_root_tasks` và `test_users_do_not_see_each_others_days` |
| 16 | **"Hôm nay" theo múi giờ ứng dụng** dù trình duyệt đặt múi giờ khác (TC-DLY-102, thay TC-030) | `@p0` | Spec daily, mục 6; doc 02, mục 0.1 | **Có** (02, mục 0.3) | Không cần seed. Biên `16:59:59Z`/`17:00:00Z` để PHPUnit |
| 17 | **Quy tắc dán nhiều dòng** gom thành **một test chạy theo bảng dữ liệu**: bỏ ký hiệu đầu dòng đúng một lần, không đủ hai dòng thì chữ vào ô, biên 50 và 51 dòng, dòng quá 255 ký tự, không đụng chữ đang gõ (TC-DLY-013, 015, 016, 018, 064 đến 067) | `@p1` | Spec daily FR-6; doc 02 | **Có** (02) | Logic chỉ có ở FE ([clean-paste.ts](../../../task-management-fe/src/components/tasks/daily/clean-paste.ts)), FE không có khung unit test nên E2E là nơi duy nhất kiểm tra. Cách giả lập thao tác dán chạy được ở 3 trình duyệt cần chốt (doc 02, mục 4.8) |
| 18 | **Mục Cần làm / Đã xong và bộ lọc Hôm nay** (TC-DLY-107); **thẻ "Tuần này"**, **chuỗi ngày**, **heatmap** (TC-DLY-103, 104, 105 phần không cần seed) | `@p1` | Spec daily FR-17, FR-20; doc 02, mục 0.3 | **Có** (02, mục 0.3), chưa chạy thử | Cần hỏi dev có thêm `data-testid` cho từng ô thống kê không |
| 19 | **Tìm theo tiêu đề** và **lọc theo khoảng ngày**, xóa bộ lọc trả lại như cũ (TC-DLY-079; 081 cần ngày cũ) | `@p1` | Spec daily FR-14 | **Có** (02) | 079 làm được ngay (loại A); 081 cần helper seed |

### Nhóm D. P1 còn lại

| # | Test case cần tự động hóa | Tag | Căn cứ | Test design | Ghi chú |
|---|---|---|---|---|---|
| 20 | **Tài khoản (mới):** đổi tên thì sidebar và header đổi ngay, không tải lại; đổi mật khẩu thành công thì ô được xóa trắng và đăng nhập lại được bằng mật khẩu mới; sai mật khẩu hiện tại báo lỗi dưới ô và **không bị đăng xuất**; kiểm tra phía client (dưới 8 ký tự, trùng mật khẩu cũ, nhập lại không khớp); menu avatar chỉ có một mục "Tài khoản của tôi" dẫn tới trang | `@p1` | `account-requirements.md`, mục 8 (tiêu chí 7) | Chưa | Xác định, không cần cron nên làm sớm trong nhóm D. User riêng; không thử sai mật khẩu quá 5 lần mỗi phút (`429`). Phần chưa commit, có thể còn đổi |
| 21 | **Thông báo (mới):** trang cài đặt lưu lại sau tải lại (bật tắt, số phút nhắc); chuông: task có hạn trong 2 đến 3 phút → chạy `notifications:send-due-reminders` → chuông hiện 1 → bấm mở đúng project hoặc `/tasks`, số giảm → "đánh dấu tất cả đã đọc" | `@p1` | `task-due-reminder-requirements.md`, mục 3.1, 3.4, 3.5 và 4 | Chưa | Phần cài đặt làm được ngay. Phần chuông cần scheduler hoặc cách gọi artisan (00-test-object, câu hỏi 11). Chỉ có loại `task.due_soon` |
| 22 | **View cá nhân:** Created, Assigned, Completed đúng tập; sub-task hiện ở Assigned kèm tên task chính | `@p1` | Spec sub-task, mục 9; hành vi hiện tại | Chưa | |
| 23 | **Comment:** thêm, xóa | `@p1` | Hành vi hiện tại (chưa có spec) | Chưa | Một test CRUD |
| 24 | **i18n:** duyệt các màn chính ở `en`, kiểm tra không còn khóa chưa dịch; chạy lại luồng P0 chính ở `en` | `@p1 @i18n` | 00-test-object, mục 3.2 | Chưa | Không kiểm chữ toast và nhãn trạng thái vì còn hard-code (spec daily, mục 11) |
| 25 | **Mobile** (một thiết bị, ví dụ Pixel 5): đăng nhập, mở sidebar, tạo task, thêm việc ở `/daily` | `@p1 @mobile` | 00-test-object, mục 3.3 | Chưa | Cần bật project mobile trong cấu hình |

### Nhóm E. P2 (sau cùng)

| # | Test case cần tự động hóa | Tag | Căn cứ | Test design | Ghi chú |
|---|---|---|---|---|---|
| 26 | **Dashboard:** số liệu với user mới và dữ liệu biết trước (tổng, hoàn thành, quá hạn, tiến độ project); khối hoàn thành việc hằng ngày cập nhật khi tick (TC-DLY-096) | `@p2` | Hành vi hiện tại; spec daily FR-19 | Một phần (096 trong 02) | Phải dùng user riêng vì Dashboard gộp theo tài khoản |
| 27 | **Trang `/settings/timer`:** lưu cài đặt, khôi phục mặc định | `@p2` | Spec timer, mục 7 | Chưa | Dùng user riêng vì cài đặt timer theo từng user; các test timer khác không được đổi cài đặt dùng chung (#9) |
| 28 | **Đổi ngôn ngữ, menu người dùng:** chuyển `vi` và `en`, mở menu avatar | `@p2` | Hành vi hiện tại | Chưa | |

## 6. Không tự động hóa ở E2E, hoặc hoãn

### Không làm ở E2E (để tầng khác)

| Nội dung | Vì sao | Tầng nào |
|---|---|---|
| Ma trận `403`, `404`, `422` và validation từng API | Nguyên tắc một quy tắc một tầng (01-test-strategy, mục 2) | PHPUnit (đã có khoảng 280 test method) |
| Timer phụ thuộc giờ server: phiên 25 phút, giới hạn 8 giờ, phiên dưới 60 giây, tự bắt đầu nghỉ | `page.clock` không đổi được giờ server | PHPUnit với `travelTo` |
| Biên `utc_offset`, DST, phân trang theo con trỏ, số truy vấn, index của Việc hằng ngày | FE luôn gửi offset của múi giờ ứng dụng nên E2E không đổi được; logic ở server | PHPUnit (`DailyTaskTest`) |
| Giới hạn `429` khi đổi mật khẩu, xóa token khác sau khi đổi mật khẩu, `405` của `PUT /api/users/{id}` | Hành vi API | PHPUnit (`ProfileTest`, `UserTest`) |
| Logic quét nhắc hạn: khi nào nhắc, không nhắc lặp, Reverb chết | Phụ thuộc giờ server và cron | PHPUnit (`TaskDueReminderTest`) |
| Đăng ký email trùng | BE chưa có luật `unique`, kết quả không phải `422` | Hỏi dev, ghi bug |
| Gõ tiếng Việt kiểu Telex, dán thật từ Notion hoặc Docs, âm thanh, thông báo của trình duyệt | Không tự động hóa được ổn định | Thủ công (TC-DLY-045, 046, 092) |
| Gộp thành assertion phụ: các TC chỉ kiểm hook hiển thị (TC-DLY-068, 069, 070, 087) | Không đáng một test riêng | Thêm vào test liên quan |

### Hoãn (chờ điều kiện)

| Nội dung | Chờ gì |
|---|---|
| Daily cần ngày cũ: phân trang (TC-DLY-033 đến 036, 072), tiến độ ngày cũ (007, 071), lọc khoảng ngày (081), dải 7 ngày ở Dashboard (097), gom theo tháng (106), bấm heatmap vào ngày chưa tải (105 phần 4) | Helper seed `created_at` (00-test-object, câu hỏi 7) |
| Test mời thành viên theo lời mời chờ chấp nhận, thông báo của project (được mời, bị gỡ, đổi role, project bị xóa) | Tính năng chưa làm (câu hỏi 5) |
| Đính kèm file của task | FE chưa có giao diện |
| Xóa tài khoản, ảnh đại diện | FE không có; spec Tài khoản ngoài phạm vi |
| Kênh thời gian thực (Reverb/WebSocket) | Không bắt buộc cho test giao diện; chuông có polling 30 giây dự phòng |

## 7. Thứ tự triển khai đề xuất

1. **Nền** (mục 4), cộng #1 và #2 chạy xanh trên local và CI.
2. **Nhóm A** (#3 đến #8), vì là P0 và dùng chung helper dữ liệu. Làm #3 sớm vì nó cắt ngang Project, Member, Task.
3. **Nhóm B** (#9 đến #11, #13), tách #12 (`@slow`) ra lịch chạy riêng.
4. **Nhóm C phần không cần seed** (#14 đến #19 trừ các ca ghi "cần seed"): nhóm này đã có test design nên có thể làm song song với nhóm A khi có người.
5. **Nhóm D**, bắt đầu bằng #20 (Tài khoản) và phần cài đặt của #21; #21 phần chuông chờ scheduler.
6. **Nhóm E** và các test `@i18n`, `@mobile`.

Tiêu chí kết thúc một đợt (01-test-strategy, mục 9): 100% test P0 pass, P1 pass ít nhất 95%, không còn bug nghiêm trọng chưa xử lý, báo cáo HTML được lưu.

## 8. Phụ thuộc và câu hỏi còn mở

Các câu hỏi được đánh số theo [00-test-object.md](../00-test-object.md), mục 6.

| # | Câu hỏi | Chặn |
|---|---|---|
| 1, 2 | Chạy trên môi trường nào, có reset hoặc seed DB được không | Nền, CI |
| 5 | Khi nào có lời mời chờ chấp nhận | Viết lại #5 |
| 7 | Helper seed `created_at`: ai làm, hợp đồng thế nào | Các test Daily cần ngày cũ (mục 6, phần Hoãn) |
| 10 | Múi giờ ứng dụng của môi trường test, FE và BE có bằng nhau không | Mọi test có ngày giờ (#14 đến #19, #26) |
| 11 | Môi trường có scheduler, có cách gọi `notifications:send-due-reminders` từ test không | #21 phần chuông |
| 12 | Đăng ký email trùng có được sửa không | Ca email trùng của #1; 3 test BE đang fail sẵn |
| 13 | Dev có đổi `data-testid` hoặc chữ giao diện của trang Tài khoản khi commit không | #20 |
| Mới | Thêm `data-testid` cho Project, Thành viên, bảng task và các ô thống kê Daily | Locator ổn định cho nhóm A, #18 |
