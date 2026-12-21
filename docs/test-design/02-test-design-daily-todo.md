# Thiết kế test: Việc hằng ngày (Daily To-do)

> Cập nhật: 14/12/2026 (thiết kế), rà lại với code ngày 21/12/2026 ở **mục 0** (đọc mục 0 trước: một số test case đã lệch với giao diện và múi giờ hiện tại).
> **Tính năng đã có code (BE và FE, 15/12/2026) nhưng chưa ai chạy thử trên trình duyệt và chưa có test Playwright.** Mọi "kết quả mong đợi" trong file này vẫn là **theo spec**, không phải hành vi đã quan sát trên hệ thống. Test BE do dev viết nằm ở `DailyTaskTest` (xem mục 5.20 cho phần vòng 2). Chữ hiển thị, hook kiểm thử (`data-testid`, tên truy cập), các điểm còn mở (mục 8.2) phải được rà lại khi code xong, trước khi viết test Playwright.
> Đọc trước: [project-overview.md](../project-overview.md) (tổng quan), [00-test-object.md](../00-test-object.md) (phạm vi), [01-test-strategy.md](../01-test-strategy.md) (chiến lược, quy ước).
> Căn cứ: [daily-todo-requirements.md](../../../task-management-be/docs/specs/daily-todo-requirements.md) (bản 14/12/2026: việc hằng ngày là Task thường, bảng `daily_todos` riêng đã bị bỏ). Bản đã đồng bộ với spec sau khi BA chốt các điểm mơ hồ và thêm quyết định D16 đến D24 (mục 8 liệt kê cái đã chốt và cái còn mở).
> Kế hoạch triển khai: [daily-todo-tasks.md](../../../task-management-be/docs/specs/daily-todo-tasks.md) (PM viết lại ngày 14/12/2026 theo spec mới, task T0 đến T17, chia MVP và phần có điều kiện; test lead phụ trách T14 đến T17). Chỉ tham khảo phân công và thứ tự; **luật nghiệp vụ lấy từ spec**.
> Quy ước ghi tham chiếu: `FR-n` và `AC` là mục 4 của spec, `§n` là mục n của spec, `§10 UI#n` là kịch bản giao diện thứ n ở mục 10 của spec, `Dn` là quyết định ở mục 12, `Rn` là rủi ro ở mục 14.

## 0. Rà lại với code ngày 21/12/2026 (đọc trước các mục sau)

File này viết theo spec ngày 14/12 và phản hồi vòng 2 ngày 15/12. Đối chiếu với code FE hiện tại (`task-management-fe`, commit `6978a86`), màn `/daily` và cách tính ngày đã đổi ở các điểm dưới đây. **Chỗ nào xung đột với các mục 1 đến 8, mục này thắng** cho tới khi test được chạy thử trên hệ thống thật. Mọi điều trong mục này rút từ đọc code và chuỗi `messages/vi/daily.json`, **chưa chạy trên trình duyệt**.

### 0.1. Múi giờ: `timezoneId` của trình duyệt không còn quyết định ngày

FE tính "hôm nay", gom ngày và gửi `utc_offset` theo **múi giờ ứng dụng** (`APP_TIMEZONE`, mặc định `Asia/Ho_Chi_Minh`; `src/lib/time.ts`: `nowInApp`, `appUtcOffset`), không theo múi giờ trình duyệt. `fetchDailyTasks` luôn gửi `utc_offset = appUtcOffset()` (420 với mặc định). Múi giờ ứng dụng là biến build của FE (`NEXT_PUBLIC_APP_TIMEZONE`), không đặt riêng được cho từng test. Hệ quả:

- Mục 3.4 (3 dòng đầu), mục 4.2, mục 4.5 và TC-DLY-030, 031, 032 dựa vào việc đổi `timezoneId` để đổi ngày: **không còn đúng**. Cặp mốc `16:59:59Z` và `17:00:00Z` luôn rơi vào hai ngày liền kề vì offset luôn là 420, trình duyệt ở đâu cũng vậy.
- **TC-DLY-030 được thay bằng TC-DLY-102** (loại A: đồng hồ thật, chỉ ghi đè `timezoneId`; không cần seed; vẫn P0). **TC-DLY-031 và 032 hủy**: E2E không có cách nào đưa offset khác 420 vào FE. Biên offset (âm, +14, ±840, 841) do PHPUnit giữ: TC-DLY-051, `DailyTaskTest::test_the_day_follows_utc_offset` và `test_paging_respects_the_offset_on_the_cursor`.
- Mọi chỗ trong file này ghi "giờ địa phương", "23:59 địa phương" đọc là **giờ ở múi giờ ứng dụng**. Khi cài `page.clock` (TC-DLY-029, 071), tính thời điểm theo múi giờ đó (23:59 ở UTC+7 là 16:59 UTC).
- Loại B còn lại sau khi bỏ 030 đến 032: 007, 033, 034, 035, 036, 070, 071, 072 và các test case vòng 2 cần ngày cũ (081, 097; TC-100 đã thay bằng TC-103 đến 105).

### 0.2. Giao diện `/daily` đã đổi so với bản thiết kế

| Nội dung trong file này | Code hiện tại | Test case bị ảnh hưởng |
|---|---|---|
| Dải 7 ngày `daily-week` trên `/daily` (mục 4.7 hàng "Dải tuần", TC-091, TC-100) | **Không còn trên `/daily`.** Thay bằng thẻ thống kê `daily-stats` gồm 4 ô: "Tuần này" (phần trăm và `Đã xong {done}/{total} công việc`), "Chuỗi ngày" (`{n} ngày`, kèm "Dài nhất trong 16 tuần"), "Đã bấm giờ hôm nay" (kèm tổng tuần), và heatmap "16 tuần gần nhất" (`daily-heatmap`, mỗi ô `daily-heat-cell` có `data-date` và `aria-label` dạng `T2 14/12: đã xong 3/5`; ô ngày không có việc bị `disabled` trừ hôm nay). `daily-week-today` và `daily-week-day` **chỉ còn ở khối Dashboard** (TC-096 đến 098 vẫn dùng được). Khi đang lọc, thẻ thống kê ẩn | TC-100 viết lại thành TC-103 đến 105. TC-091: thay `daily-week` bằng `daily-stats`. Thêm TC-103 đến 105 |
| Ngày cũ nằm rời trong cột phải (TC-007, 033 đến 036, 072) | Ngày cũ **gom theo tháng**: `daily-month` (`data-month="YYYY-MM"`) với nút `daily-month-toggle` (`aria-expanded`). Hai tháng mới nhất mở sẵn, tháng cũ hơn thu gọn; khi có bộ lọc thì mở hết. Thẻ ngày cũ vẫn thu gọn sẵn bên trong | TC-007, 033 đến 036, 072: thẻ ngày cũ chỉ thấy khi tháng chứa nó đang mở; thêm TC-106 |
| Tiến độ thẻ ngày cũ đọc `Đã hoàn thành 3/5 công việc` (TC-007) | Thẻ ngày cũ **chỉ hiện chữ `3/5`**; câu đầy đủ nằm ở `aria-label` của `daily-progress` (kiểm bằng `toHaveAccessibleName`). Thẻ Hôm nay vẫn hiện đủ câu. `progressbar` và `aria-valuenow`: thẻ Hôm nay là vòng tròn khi có việc; thẻ ngày cũ là thanh chỉ khi tiến độ từ 1% đến 99% (không có ở 0% và 100%) | TC-004, 005, 007, 068, 101 |
| "Cả trang không có dòng tổng chung nào" (TC-007) | Thẻ `daily-stats` có tổng tuần và chuỗi ngày. Đúng chỉ khi nói về các **thẻ ngày**: không có dòng tổng chung trong thẻ ngày | TC-007 bước (1) |
| Thẻ Hôm nay là một danh sách, tick xong dòng vẫn ở chỗ cũ (TC-004, 005, 006, 019, 022) | Thẻ Hôm nay chia hai mục: **"Cần làm · n"** và **"Đã xong · n"**. Việc vừa tick **chuyển xuống mục Đã xong**, mục này **thu gọn sẵn** (`daily-done-toggle`, `aria-expanded="false"`; khi thu gọn chỉ hiện tên các việc nối bằng dấu phẩy). Ô thêm việc nằm giữa hai mục. Bộ lọc `daily-filter` (Tất cả / Chưa xong / Đã xong, `daily-filter-all|open|done`) chỉ có khi Hôm nay đang mở và có việc; chọn "Đã xong" thì mục Đã xong tự mở | TC-004 (bước 3 và 4), 005, 006, 019, 022, 099: sau khi tick, mở `daily-done-toggle` rồi mới kiểm checkbox đã tick; "không đổi vị trí" (TC-022) chỉ đúng với việc chưa tick và với ngày cũ; thêm TC-107 |

Spec đã theo kịp code ở các điểm trên (FR-17 gom theo tháng, FR-20 thẻ thống kê và mục Cần làm / Đã xong, vòng 3); **file này mới là bên chậm**. Spec còn **tự mâu thuẫn**: mục 2 và mục 13 vẫn ghi không làm tổng tuần, tổng tháng và chuỗi ngày, trong khi FR-20 có "Tuần này" và "Chuỗi ngày". Theo FR-20 vì khớp code; đề nghị BA sửa mục 2 và 13. Phần còn lại của mục 5 (ô thêm nhiều dòng, sửa tại chỗ, nút chi tiết, nút timer, tìm và lọc theo ngày, khối Dashboard) khớp với code về hook và hành vi ở mức đã đọc.

### 0.3. Test case thay thế và bổ sung

Các test case dưới đây theo **code hiện tại**, chưa chạy trên trình duyệt. ID nối tiếp mục 5.20.

| ID | Tên (hành vi mong đợi) | Ưu tiên · Tầng · Tag | Dữ liệu / tiền điều kiện | Các bước | Kết quả mong đợi | Tham chiếu | Ghi chú |
|---|---|---|---|---|---|---|---|
| TC-DLY-102 | "Hôm nay" và thẻ ngày theo múi giờ ứng dụng, không theo múi giờ trình duyệt (thay TC-030) | P0 · E2E<br>`@p0` | `A` (đồng hồ thật, không dùng `page.clock`). User mới; một việc `Review chapter 4` tạo bằng API. Helper chọn `timezoneId` của trình duyệt trong hai múi giờ `Pacific/Pago_Pago` (UTC−11) và `Pacific/Kiritimati` (UTC+14) là cái **đang cho ngày khác** ngày ở UTC+7 (luôn có ít nhất một: Pago_Pago khác ngày khi giờ ở UTC+7 trước 18:00, Kiritimati khi từ 17:00) | (1) Mở `/daily`. (2) Bắt request `GET .../task/daily` | (1) Đúng một thẻ có chip `Hôm nay`, chip ngày là `DD/MM/YYYY` của ngày hiện tại **ở UTC+7**, `daily-day[data-date]` bằng ngày đó, chứa `Review chapter 4`. Không có thẻ nào mang ngày của múi giờ trình duyệt. (2) Query có `utc_offset=420` | §6, FR-2, R1 | Thay TC-030. Biên `16:59:59Z`/`17:00:00Z` ở PHPUnit TC-051. Nếu môi trường test đặt `NEXT_PUBLIC_APP_TIMEZONE` khác mặc định thì đổi `420` và múi giờ tham chiếu cho khớp (00-test-object, câu hỏi 10) |
| TC-DLY-103 | Thẻ "Tuần này" cập nhật theo tick | P1 · E2E<br>`@p1` | `A`. User mới; 4 việc hôm nay tạo bằng API | (1) Mở `/daily`. (2) Tick 2 việc. (3) Tick nốt 2 việc còn lại | (1) `daily-stats` ở ô "Tuần này": `0%`, `Đã xong 0/4 công việc`. (2) `50%`, `Đã xong 2/4 công việc`. (3) `100%`, `Đã xong 4/4 công việc`; ô "Chuỗi ngày" là `1 ngày` | FR-20 (stats strip, vòng 3) | Tuần tính từ thứ Hai tới hôm nay theo múi giờ ứng dụng; chạy ngày nào cũng có "hôm nay" trong tuần nên không phụ thuộc thứ. Spec chỉ đặt hook `daily-stats`, `daily-heatmap`, `daily-heat-cell`: từng ô "Tuần này" và "Chuỗi ngày" phải lấy theo chữ trong `daily-stats`, hoặc đề nghị dev thêm hook |
| TC-DLY-104 | Chuỗi ngày: ngày xong hết cộng vào chuỗi, hôm nay chưa có việc không làm đứt chuỗi | P1 · E2E<br>`@p1` | `D`. User mới; tạo 2 việc bằng API, tick cả hai; **sau đó** dời đồng hồ trình duyệt sang **ngày hôm sau** (cùng tuần, tránh qua thứ Hai) | (1) Mở `/daily` | (1) Ô "Chuỗi ngày" là `1 ngày`: hôm qua xong hết thì cộng, hôm nay không có việc nên không cộng và không làm đứt. Thẻ hôm qua có chip `Hôm qua` và `2/2` | FR-20 (Streak) | Không thêm việc bằng giao diện sau khi dời đồng hồ (mục 4.2). Chỉ kiểm ô "Chuỗi ngày", không kiểm "Tuần này" vì qua thứ Hai là tuần mới. Ca "hôm nay còn việc chưa xong vẫn giữ chuỗi" và "ngày không có việc ở giữa không đứt chuỗi" cần nhiều ngày cũ: loại B |
| TC-DLY-105 | Heatmap 16 tuần: ô hôm nay có mặt, ô ngày tương lai trống, bấm ô mở đúng thẻ | P1 · E2E<br>`@p1` | Phần (1) đến (3) loại `A`. Phần (4) loại **B** (seed: một ngày cũ trong 14 ngày gần nhất, một ngày cũ hơn 14 ngày) | (1) Mở `/daily` với 2 việc hôm nay, tick 1. (2) Đọc `daily-heat-cell` của hôm nay. (3) Bấm ô đó. (4) Bấm ô của ngày đã tải; rồi ô của ngày **chưa** tải (cũ hơn 14 ngày có việc) | (1) `daily-heatmap` có mặt; có `daily-heat-cell` với `data-date` là hôm nay; không có `daily-heat-cell` nào có `data-date` sau hôm nay. (2) `aria-label` của ô hôm nay dạng `T2 14/12: đã xong 1/2`. (3) Cuộn tới thẻ Hôm nay. (4) Ngày đã tải: tháng và thẻ của nó mở rộng, cuộn tới. Ngày chưa tải: tự đặt `Từ ngày` = `Đến ngày` = ngày đó, chỉ còn thẻ ngày đó (thẻ thống kê ẩn vì đang lọc) | FR-20 (heat map) | Ô ngày không có việc (trừ hôm nay) bị `disabled`. Phần (4) phụ thuộc helper seed (00-test-object, câu hỏi 7) |
| TC-DLY-106 | Ngày cũ gom theo tháng: hai tháng mới nhất mở sẵn, tháng cũ hơn thu gọn, bấm tiêu đề tháng đổi trạng thái | P2 · E2E<br>`@p2` | Loại **B** (seed): việc ở ba tháng liên tiếp, ví dụ tháng hiện tại, tháng trước và 2 tháng trước | (1) Mở `/daily`. (2) Bấm `daily-month-toggle` của tháng cũ nhất. (3) Bấm lại | (1) Có 3 `daily-month` theo `data-month` giảm dần; hai tháng đầu `aria-expanded="true"`, tháng thứ ba `false` (thẻ ngày của tháng thứ ba không thấy). (2) Mở, thấy thẻ ngày (vẫn thu gọn). (3) Đóng lại | FR-17 (gom theo tháng) | Phụ thuộc seed. Chỉ kiểm `aria-expanded` và việc thẻ ngày có hiện hay không, không kiểm chiều cao |
| TC-DLY-107 | Thẻ Hôm nay chia "Cần làm" và "Đã xong": tick chuyển dòng xuống mục Đã xong (thu gọn sẵn), bỏ tick chuyển lên | P1 · E2E<br>`@p1` | `A`. User mới; 3 việc hôm nay `Review chapter 4`, `Write test plan`, `Gym` (API) | (1) Mở `/daily`. (2) Tick `Gym`. (3) Bấm `daily-done-toggle`. (4) Chọn bộ lọc `Chưa xong`. (5) Chọn bộ lọc `Đã xong`. (6) Chọn `Tất cả`, bỏ tick `Gym` | (1) `Cần làm · 3`, chưa có mục Đã xong. (2) `Cần làm · 2`, `Đã xong · 1` thu gọn (`aria-expanded="false"`) kèm chữ `Gym` ở dòng tóm tắt; `Đã hoàn thành 1/3 công việc`. (3) Mở, thấy checkbox `Gym` đã tick. (4) Chỉ 2 việc chưa xong, không có mục Đã xong; tiến độ vẫn `1/3`. (5) Chỉ `Gym`, mục Đã xong tự mở, ô thêm việc ẩn; tiến độ vẫn `1/3`. (6) `Cần làm · 3`, mục Đã xong biến mất, `0/3`, ô thêm việc có lại | FR-20 (Today sections, view filter) | Ảnh hưởng TC-004, 005, 006, 019 (mục 0.2). Thứ tự trong "Cần làm" vẫn theo thời gian tạo. Bộ lọc không đổi tiến độ; khi một chế độ xem không có dòng nào thì hiện `Không có công việc nào trong chế độ xem này.` |

### 0.4. Số liệu sau khi rà

TC-DLY-030 chuyển thành TC-102; TC-031 và 032 hủy; TC-100 được thay bằng TC-103 đến 105; thêm TC-106 và 107. Tổng toàn tài liệu: 101 − 4 (030, 031, 032, 100) + 6 (102 đến 107) = **103 test case**; P0 vẫn **18** (030 thành 102). Số E2E: 73 → 75. Các bảng tổng hợp ở mục 5.19 và 5.20 và ma trận mục 6 **chưa** cập nhật theo số này.

## 1. Mục đích, căn cứ, phạm vi

### 1.1. Mục đích

Thiết kế bộ test cho màn `/daily` ("Việc hằng ngày"): mỗi ngày một thẻ liệt kê các task **mình tạo** trong ngày đó và **chưa giao cho ai khác**, kèm dòng tiến độ "Đã hoàn thành X/Y công việc"; chỉ thêm việc cho Hôm nay (từng dòng hoặc dán nhiều dòng); ngày cũ vẫn tick, sửa, xóa được; không chuyển việc chưa xong sang ngày sau. Việc hằng ngày là Task thường nên cũng hiện ở Dashboard và `/tasks*`.

File này chỉ là **thiết kế test**: danh sách điều kiện, dữ liệu, test case và kế hoạch tự động hóa. Code Playwright do test lead viết sau.

### 1.2. Căn cứ test

| Phần của spec | Dùng để thiết kế |
|---|---|
| §3.3 luật phạm vi (4 điều kiện) | Bảng quyết định mục 3.1 |
| FR-1 đến FR-13 và AC | Test case mục 5, ma trận mục 6 |
| §5 API (`GET`/`POST /api/task/daily`) | Đề xuất PHPUnit (TC-DLY-048 đến 063); E2E chỉ xem qua giao diện |
| §6 ngày, "hôm nay", múi giờ | Mục 3.4, nhóm test múi giờ và nửa đêm |
| §7, §8 phi chức năng, giao diện, i18n | Mục 3.6, 3.7, nhóm i18n, mobile, sidebar |
| §10 kịch bản kiểm thử (20 mục giao diện) | Đối chiếu ở mục 6 (cột "§10 UI#") |
| §3.3 (phần "What counts as an assignee"), §6.3 (thuật toán gom ngày, K = 1.000), §5.2 (`createDaily` gọi `TaskService::create()`) | Dòng DT-11 đến DT-13, đề xuất PHPUnit 074 đến 078 |
| §11 giới hạn đã biết (toast cố định tiếng Việt, nhãn trạng thái tiếng Anh, `en` không số nhiều) | Quy tắc "không kiểm tra chữ toast" (mục 5), mục 8 |
| §12 quyết định (D3, D5, D9, D12 còn chờ; D16 đến D24 đã chốt), §14 rủi ro | Mục 1.5, mục 8 và cột "Ghi chú" |

### 1.3. Phạm vi

| Trong phạm vi | Ngoài phạm vi (và ai phụ trách) |
|---|---|
| Màn `/daily`: thẻ ngày, dòng tiến độ, thêm một việc, dán nhiều dòng, tick, mở drawer sửa, xóa, chia sẻ qua project hoặc giao người | **Logic gom ngày ở server** (cắt ngày theo `utc_offset`, con trỏ `before`/`next_before`, giới hạn `limit`): PHPUnit (dev). E2E chỉ kiểm tra giao diện hiển thị đúng ngày |
| Nhất quán với Dashboard và `/tasks*` | **Index `(created_by, created_at)`, `EXPLAIN`, giới hạn số truy vấn `ceil(r / 1000) + 6`** (D5, D16, R4): dev và PHPUnit. Hiệu năng ngoài phạm vi (00-test-object, mục 3.3) |
| `vi` và `en`, một viewport mobile, quyền riêng tư giữa hai user | **Validation và mã lỗi của hai API mới** (422, 401, giới hạn 50 tiêu đề, 255/256 ký tự): PHPUnit |
| Điều hướng sidebar tới `/daily` | **DST, đổi múi giờ giữa chừng, lệch đồng hồ máy–server gần nửa đêm** (§6.5, §6.6, R1, R2): giới hạn đã biết của spec, không có test case, chỉ ghi nhận |
| | Các phần của drawer sửa task (timer, comment, sub-task, quyền theo role): thuộc module Task, Sub-task, Timer, Comment đã có |
| | Các tính năng spec đã loại (§2, §13): tổng tuần/tháng, thêm việc cho ngày khác, mang việc sang ngày sau, kéo thả sắp xếp, tìm kiếm/lọc, nhập từ Notion, nhắc việc. Chỉ kiểm tra chúng **không xuất hiện** khi rẻ (TC-DLY-007, 022) |

### 1.4. Mức ưu tiên và lý do

Module **Việc hằng ngày: P1** (00-test-object, mục 3.1), cùng nhóm với "View task cá nhân": lỗi làm người dùng thấy thiếu hoặc thừa việc, nhưng task vẫn xem được ở `/tasks`. Ưu tiên từng test case theo rủi ro riêng:

| Rủi ro | Vì sao quan trọng | Ưu tiên | Test case chính |
|---|---|:-:|---|
| **Sai ngày** (múi giờ, nửa đêm, dấu `utc_offset`) | Việc hiện ở sai thẻ, người dùng tin là mất việc; ngày suy ra lúc đọc nên lỗi nằm ở cả FE (gửi offset) lẫn BE (áp offset) | P0 | 030 (P0), 031, 032, 029 (+ PHPUnit 051) |
| **Sai phạm vi danh sách** | Việc người khác giao hiện trong danh sách của mình, hoặc việc mình tạo biến mất | P0 | 001, 023 (+ PHPUnit 049, 050) |
| **Sai X/Y** | Con số là lý do tồn tại của màn hình; nhiều đường làm đổi X/Y (tick, xóa, giao người, đổi trạng thái, thêm việc) | P0 | 005, 004 |
| **Mất hoặc ghi sai dữ liệu** | Dán nhầm khó hoàn tác (xóa mềm, không có màn khôi phục, R6); tạo hàng loạt phải tất cả hoặc không | P0 | 012, 009 (+ PHPUnit 057, 058, 074) |
| **Lộ dữ liệu giữa hai user** | Danh sách gom theo tài khoản | P0 | 041 (+ PHPUnit 062) |
| Thêm một việc và dán: gửi trùng, bỏ ký hiệu, đếm sau khi làm sạch, biên 50/51, dòng quá 255 ký tự, chữ đã gõ trong ô | Quy tắc chỉ có ở FE, FE không có khung unit test nên E2E là tầng duy nhất kiểm tra tự động | P1 | 011, 013, 015, 016, 018, 064, 065, 066, 067 |
| Ngày cũ, phân trang, giữ trạng thái thẻ qua nửa đêm, trạng thái lỗi tải, i18n, mobile, sidebar | Quan trọng nhưng có cách khác để làm, hoặc ít người gặp | P1 | 007, 008, 033, 034, 035, 037, 039, 040, 043, 071, 072 |
| Hiển thị chi tiết, hook trợ năng, ca hiếm, lỗi giả lập, nhất quán Dashboard | Hiển thị hoặc tổng hợp | P2 | 014, 017, 020, 021, 026, 032, 036, 038, 042, 044, 068, 069, 070, 073 |

### 1.5. Quyết định còn chờ chủ sản phẩm

Spec mục 12 còn 4 quyết định chưa được chủ sản phẩm xác nhận (D3 cần chủ sản phẩm; D5, D9, D12 là mặc định có thể đổi). Test case phụ thuộc ghi "(phụ thuộc Dx)" và dùng giá trị mặc định làm mong đợi. **D16 đến D24** (thuật toán gom ngày, `LoadError`, làm sạch khi dán, người dùng đã xóa mềm, thứ tự thẻ, thêm một việc, tính lại Hôm nay, câu chữ tiến độ, hook kiểm thử) là mặc định BA đã chốt trong spec: test dùng thẳng, danh sách ở mục 8.

| # | Mặc định của spec | Ảnh hưởng tới test | Nếu đổi |
|---|---|---|---|
| D3 | Việc tạo thẳng trong project và chưa giao **vẫn được liệt kê** | TC-DLY-002 | Đổi mong đợi hoặc bỏ test case; bảng quyết định (mục 3.1) đổi dòng DT-3, DT-4 |
| D5 | Thêm index `(created_by, created_at)`; kế hoạch của PM làm có điều kiện (đo trước, T11 và T12) | Không ảnh hưởng E2E ("tính năng vẫn đúng khi chưa có index"); chỉ đề xuất PHPUnit 056, spec §10 ghi rõ bỏ dòng này nếu hoãn D5 | Bỏ TC-DLY-056 |
| D9 | **Tắt** toast thành công khi tick ở `/daily` (tùy chọn `silent` qua 3 file dùng chung; bỏ D9 thì không file nào đổi) | TC-DLY-021 (chỉ kiểm tra có hay không có toast thành công, không dựa vào chữ toast) | Mong đợi đổi: tick ở `/daily` có toast như các trang khác |
| D12 | Không đổi drawer; chỉ có chip project trên dòng và dòng gợi ý dưới tiêu đề | TC-DLY-025 | Thêm test case cho chữ cảnh báo trong ô `Dự án` của drawer |

## 2. Phân tầng test

Theo nguyên tắc một quy tắc chỉ kiểm tra chi tiết ở **một** tầng ([01-test-strategy.md](../01-test-strategy.md), mục 2). Lưu ý: **FE không có khung unit test** (`package.json` của FE chỉ có `dev`, `build`, `start`, `lint`), nên quy tắc chỉ nằm ở FE (tách dòng khi dán, giới hạn 50 ở FE, tính "Hôm nay", rollover, chữ hiển thị) chỉ có E2E và thủ công để kiểm tra.

### 2.1. Quy tắc → tầng

| Quy tắc (spec) | PHPUnit (dev) | Playwright (test lead) | Thủ công |
|---|---|---|---|
| Luật phạm vi 4 điều kiện, `total`/`done` (FR-1, FR-4) | **Toàn bộ ma trận** bảng quyết định (TC-049, 050, 052) | 1 ca đại diện đọc qua giao diện (TC-001, 002); hiệu ứng "rời danh sách" khi giao người (TC-023, 024, 026) | |
| Thế nào là "người được giao khác": mọi dòng `task_user`, người dùng đã xóa mềm không tính (§3.3, D19) | **Tầng duy nhất** (TC-075; không dựng được người dùng đã xóa mềm qua giao diện) | | |
| Gom ngày theo `utc_offset`, giá trị hợp lệ (§6) | Mặc định 0, `420`, `-300`, `±840`, `841`, `abc`, `330`; mốc `16:59:59`/`17:00:00` (TC-051) | FE gửi đúng dấu và đúng offset: hôm nay theo múi giờ ứng dụng (TC-102; TC-030 đến 032 đã thay hoặc hủy, mục 0.1) | |
| Phân trang theo ngày: `limit` 1–60, `before`, `next_before`; quét từng chunk K = 1.000 (FR-2, §5.1, §6.3) | 20 ngày, đúng 14, ngày thưa, `limit`/`before` sai; biên chunk (TC-053, 076) | Nút "Tải thêm ngày cũ hơn" xuất hiện/ẩn đúng, nối trang, làm mới nhiều trang, tải thêm bị lỗi (TC-033 đến 036, 072) | |
| Thứ tự trong ngày: `id` tăng dần; `created_at` không giảm, trùng giây thường gặp nhưng không đảm bảo (§5.2, D10) | TC-054, 078 | Thứ tự dòng theo lần dán, giữ nguyên sau khi tải lại (TC-012) | |
| Tạo hàng loạt: mặc định (TODO, `project_id` null, giao riêng mình, `position` 0), tất cả hoặc không (kể cả khi một lần `create()` giữa lô lỗi), 1–50 tiêu đề, 255/256 ký tự, `created_at`/`created_by` bị bỏ qua (§5.2) | TC-057, 058, 059, 074, 077 | Dán mẫu (TC-012); 1 ca lỗi 422 đại diện bằng giả lập: thông báo hiện và danh sách không đổi (TC-017) | |
| Làm sạch khi dán (D18): chỉ áp dụng khi có ngắt dòng; bỏ ký hiệu `- * •` và 1 đến 3 chữ số kèm `.` hoặc `)` (phải có khoảng trắng theo sau), token `[ ]`/`[x]`/`[X]`, dòng chỉ còn ký hiệu bị bỏ; đếm "từ hai dòng" và trần 50 **sau khi làm sạch** (FR-6) | Không (BE chỉ nhận tiêu đề đã sạch) | **Tầng duy nhất tự động** (TC-012 đến 016, 018, 064, 065, 067) | Dán thật từ Notion (TC-046) |
| FE kiểm tra mỗi dòng dán tối đa 255 ký tự (theo code point) trước khi gửi; server vẫn 422 cả lô khi tiêu đề rỗng (FR-6, §5.2) | 256 ký tự và tiêu đề rỗng → 422 cả lô, nêu đúng `titles.N` (TC-058, 077) | Chặn ở FE, không gửi request, có thông báo nêu số dòng (TC-066) | |
| Giới hạn 50 dòng ở FE: không gửi request (FR-6) | 51 tiêu đề → 422 (TC-058) | 50 chấp nhận, 51 chặn ở FE, đếm sau khi làm sạch (TC-016, 065) | |
| Chữ đã gõ trong ô không bị đụng khi dán nhiều dòng (FR-6) | | Có (TC-067) | |
| Nhấn Enter lần hai khi request đang chờ bị bỏ qua; thêm một việc lỗi thì chữ còn nguyên (FR-5, D21) | | Có (TC-011, 073) | |
| Nhấn Enter khi đang gõ IME tiếng Việt (FR-5) | | Không mô phỏng được đáng tin cậy | **Thủ công** (TC-045) |
| Tick, xác nhận khi còn sub-task chưa xong, đồng bộ cha–con (FR-8) | Đã có (`TaskStatusTest`, `SubTaskTest`) | Hộp thoại xác nhận và con số X/Y trên màn Daily (TC-019) | |
| Hồi tố: giao người, xóa, chuyển project làm đổi X/Y các ngày cũ (§3.3) | Qua feed (TC-050) | Hiệu ứng trên giao diện (TC-023, 024, 026) | |
| `created_at` không đổi khi sửa/tick (ngày không trôi) | TC-061 | Tick hoặc giao việc ở ngày cũ thì việc vẫn ở đúng thẻ ngày đó (TC-007, 026) | |
| Chuyển task vào project, giao người, `403`/`404` (FR-10, FR-13) | Đã có (`TaskAssignmentTest`, `TaskAuthorizationTest`); thêm cô lập feed (TC-062) | Luồng trong drawer (TC-023 đến 025); cô lập giữa 2 user (TC-041) | |
| Giới hạn số truy vấn `ceil(r / 1000) + 6`, index (§6.3, §7, D5, D16) | TC-055, 056 | | |
| Hook kiểm thử bắt buộc: `aria-valuenow`, `daily-all-done`, `aria-label`/`aria-expanded`, `daily-loading`, `aria-current` (§7, D24) | | Được dùng làm locator ở TC-004, 005, 038, 043 và kiểm tra riêng ở TC-068, 069 | |
| Hiệu ứng phụ: việc mới tính vào Dashboard, `task/created`, `task/assigned` (R5) | TC-060 (qua API) | 1 ca xem trên giao diện (TC-044) | |
| Lỗi tải (cả lần đầu lẫn "Tải thêm"), đang tải, rỗng (FR-11) | | Có (TC-003, 027, 037, 038, 072) | |
| i18n, mobile, sidebar (§7, §8) | | Có (TC-039, 040, 043) | Trải nghiệm tổng thể (TC-047) |
| Qua nửa đêm với tab mở: tính lại Hôm nay khi `focus` và `visibilitychange`, thẻ giữ trạng thái mở/thu gọn (FR-12, D22); thẻ đứng sau Hôm nay khi đồng hồ lệch (FR-2, D20) | Không (server không biết "hôm nay") | `page.clock` (TC-029, 070, 071) | Giữ tab qua nửa đêm thật (TC-047) |

### 2.2. Đối chiếu test BE sẵn có

| Test hiện có (`task-management-be/tests/Feature/`) | Đã phủ | Còn thiếu cho Daily |
|---|---|---|
| `PersonalTaskTest::test_requires_authentication` | 401 cho `task/created`, `assigned`, `completed` | 401 cho hai route mới (TC-048) |
| `PersonalTaskTest::test_created_*`, `test_update_complete_*` | Phạm vi và đếm theo trạng thái của màn Created; tick lưu `completed_at` | Phạm vi mới (rule 4), gom ngày, phân trang |
| `DashboardTest::test_time_tracking_days_follow_the_client_utc_offset`, `test_rejects_invalid_utc_offset` | Mẫu cho `utc_offset` (đổi ngày theo offset, `abc` → 422) | Biên ±840, 841, mốc nửa đêm cho feed (TC-051) |
| `TaskStatusTest::test_tick_completes_and_untick_goes_back_to_todo`, `test_unticking_a_task_that_is_not_complete_keeps_its_status` | Tick/bỏ tick và việc chưa Complete | Không cần thêm |
| `SubTaskTest::test_progress_counts_are_returned_for_lists_and_details`, `test_deleting_the_parent_soft_deletes_its_sub_tasks`, `test_completing_the_parent_completes_every_sub_task` | Đếm sub-task, xóa cha xóa con, hoàn thành cha | Sub-task không vào danh sách ngày (TC-049) |
| `TaskAssignmentTest` (`test_a_task_outside_a_project_can_only_go_to_its_creator`, `test_moving_a_task_out_of_a_project_leaves_it_with_its_creator_only`, `test_moving_and_assigning_in_one_request_...`) | Luật giao, chuyển project làm đổi dữ liệu | Kết quả qua feed (TC-050) |
| `TaskAuthorizationTest::test_stranger_gets_403_on_every_task_endpoint` | 403 cho `update-complete`, `PUT`, `DELETE` của người ngoài | **Không lặp lại**; chỉ thêm "feed của B không có việc của A" (TC-062) |
| `TaskTest::test_can_create_task`, `test_can_delete_task` | Tạo một task, xóa mềm | Tạo hàng loạt qua `createDaily` (TC-057, 058, 059, 074, 077, 078) |
| `UserTest` (`assertSoftDeleted` khi xóa user), `TaskAssignmentTest::test_a_task_outside_a_project_can_only_go_to_its_creator` | User xóa mềm vẫn giữ dòng `task_user`; luật giao việc cá nhân | Người được giao đã xóa mềm không làm việc bị loại khỏi danh sách (TC-075) |

## 3. Kỹ thuật thiết kế và test condition

### 3.1. Bảng quyết định: danh sách của một ngày

Luật phạm vi (§3.3): một task thuộc danh sách của user khi **đủ cả 4**: (1) là task chính (`parent_id` null); (2) chưa xóa mềm; (3) `created_by` là user; (4) **không có người được giao nào khác user** (không ai, hoặc chỉ user). Có project hay không **không ảnh hưởng**. Ngày = ngày địa phương của `created_at`. Chi tiết ở §3.3 và D19: người được giao là một dòng `task_user` (cột `deleted_at` của bảng này bị bỏ qua, app không bao giờ ghi nó), nhưng **người dùng đã xóa mềm không tính là người được giao khác**, nên việc chỉ giao cho người đã xóa vẫn được liệt kê.

| Dòng | Người tạo | Người được giao | Thuộc project | Loại | Đã xóa mềm | Kết quả | Dữ liệu trong AC FR-1 | Tầng |
|---|---|---|:-:|---|:-:|:-:|---|---|
| DT-1 | Tôi | Chưa giao ai | Không | Task chính | Không | **Có** | (a) | PHPUnit; E2E TC-001 |
| DT-2 | Tôi | Chỉ tôi | Không | Task chính | Không | **Có** | (b) | PHPUnit; E2E TC-001 |
| DT-3 | Tôi | Chưa giao ai | Có | Task chính | Không | **Có** (phụ thuộc D3) | (c) | PHPUnit; E2E TC-002 |
| DT-4 | Tôi | Chỉ tôi | Có | Task chính | Không | **Có** (phụ thuộc D3) | Suy ra từ luật | PHPUnit |
| DT-5 | Tôi | Tôi và B | Có (bắt buộc: giao người khác cần project) | Task chính | Không | Không | (d) | PHPUnit; E2E TC-001, 023 |
| DT-6 | Tôi | Chỉ B | Có | Task chính | Không | Không | (e) | PHPUnit; E2E TC-001 |
| DT-7 | Tôi | Bất kỳ | Bất kỳ | **Sub-task** | Không | Không (chỉ hiện qua badge `3/5` của cha) | (f) | PHPUnit; E2E TC-001, 019 |
| DT-8 | Tôi | Chưa giao ai | Không | Task chính | **Có** | Không | (g) | PHPUnit; E2E TC-001 |
| DT-9 | B | Giao cho tôi | Có | Task chính | Không | Không (rule 3) | "do B tạo, giao cho tôi" | PHPUnit; E2E TC-001, 041 |
| DT-10 | B (tôi là owner hoặc manager của project, nên thấy được) | Chưa giao | Có | Task chính | Không | Không (rule 3) | Không có trong AC | PHPUnit (đề xuất thêm) |
| DT-11 | Tôi | Chỉ một người dùng **đã xóa mềm** | Có | Task chính | Không | **Có** (D19) | §10 BE, §3.3 | PHPUnit (TC-075) |
| DT-12 | Tôi | Tôi và một người dùng đã xóa mềm | Có | Task chính | Không | **Có** (D19) | §10 BE, §3.3 | PHPUnit (TC-075) |
| DT-13 | Tôi | Tôi và một người dùng đang hoạt động, dòng `task_user` có `deleted_at` khác null (ghi thẳng, app không bao giờ làm vậy) | Có | Task chính | Không | Không (mọi dòng `task_user` đều tính) | §10 BE | PHPUnit (TC-075) |

Không tạo được qua API (không có dòng): task cá nhân (không project) mà giao người khác (`assertAssignable` trả 422). Việc đi từ DT-1 sang DT-5 và ngược lại là hồi tố (TC-023, 024). DT-11 đến DT-13 không dựng được qua giao diện (cần người dùng đã xóa mềm hoặc ghi thẳng `task_user`): chỉ PHPUnit.

**Quy ước chọn tầng:** PHPUnit phủ **mọi dòng**; E2E chỉ dựng một bộ dữ liệu hỗn hợp một lần (TC-001) để xác nhận giao diện hiển thị đúng danh sách, không kiểm tra lại từng dòng ở mức API.

### 3.2. Phân vùng tương đương và biên: thêm một việc và dán nhiều dòng

**Thêm một việc (FR-5)**

| Lớp | Giá trị đại diện | Kết quả mong đợi | TC |
|---|---|---|---|
| Rỗng | `` | Không gửi request, không có dòng mới | 010 |
| Chỉ khoảng trắng | `   ` | Không gửi request | 010 |
| Có khoảng trắng hai đầu | `  Gym  ` | Tạo `Gym` | 010 |
| Biên 255 ký tự | 255 ký tự | Tạo đủ 255 ký tự | 010 |
| Biên 256 ký tự | gõ thêm ký tự thứ 256 | Không nhận (`maxLength` 255) | 010 |
| Unicode | `Ôn tập chương 4 ✅` | Hiển thị đúng, giữ sau khi tải lại | 010 |
| Thêm thành công | `Gym` | Dòng mới ở cuối, ô rỗng và giữ focus, **không có thông báo** (D21) | 009 |
| Enter lần hai khi request đang chờ | Hai Enter liên tiếp | Bỏ qua lần hai, chỉ một việc; ô vẫn bật (D21, FR-5 AC) | 011 |
| Thêm lỗi | Server trả lỗi | Chữ đã gõ còn nguyên, có toast lỗi, không có dòng mới | 073 |
| Đang gõ IME | Telex chưa chốt ký tự | Enter không gửi | 045 (thủ công) |

**Dán nhiều dòng (FR-6, D18).** Chỉ áp dụng khi văn bản dán **có ngắt dòng**; không có ngắt dòng thì là dán thường (chèn tại con trỏ, không làm sạch). Làm sạch từng dòng theo thứ tự: (1) tách theo `\r\n`, `\n` hoặc `\r`; (2) trim; (3) bỏ **một** ký hiệu đầu dòng **có khoảng trắng theo sau**: `-`, `*`, `•`, hoặc 1 đến 3 chữ số kèm `.` hoặc `)`; (4) bỏ một token `[ ]`, `[x]` hoặc `[X]` có khoảng trắng theo sau (việc tạo ra không bao giờ đã tick); (5) trim lại; (6) bỏ dòng nếu rỗng hoặc chỉ gồm ký hiệu và/hoặc token. Thụt lề bị bỏ qua (không có phân cấp). **Đếm sau khi làm sạch:** không còn dòng nào thì bỏ qua (không chèn, không gửi); còn đúng một dòng thì chèn bản đã làm sạch vào ô tại con trỏ (chưa tạo gì cho tới Enter); từ 2 đến 50 dòng thì tạo ngay và báo `Đã thêm {số dòng} công việc`; hơn 50 thì không gửi. **Độ dài:** FE kiểm tra từng dòng đã làm sạch tối đa 255 ký tự theo code point trước khi gửi; quá thì không gửi và có thông báo nêu số dòng. **Chữ đã gõ:** dán nhiều dòng không đụng tới chữ đang có trong ô.

| Lớp | Giá trị đại diện | Kết quả mong đợi | TC |
|---|---|---|---|
| Mẫu 1 của spec (6 dòng: có dòng trống, đệm trắng, `- `, dòng khoảng trắng, `1. `) | Xem TC-012 | 4 việc theo thứ tự, `0/4` | 012 |
| Từng ký hiệu được nêu | `- `, `* `, `• `, `1. `, `1) `, `[ ] `, `[x] `, `- [ ] `, `- [x] ` | Bỏ ký hiệu, việc chưa tick | 013 |
| Chỉ bỏ **một** ký hiệu | `- - Nested dash` | `- Nested dash` | 013 |
| Ngắt dòng và khoảng trắng | `\r\n`, `\r` đơn, tab, dòng thụt lề, dòng toàn tab/khoảng trắng | Tách đúng, bỏ dòng rỗng | 014 |
| Mẫu 2 của spec: ký hiệu có điều kiện | `1.5 kg rice`, `-Gym`, `10. Water plants`, `2) Call`, `[X] Pay rent`, `-`, `1.` | 5 việc `1.5 kg rice`, `-Gym`, `Water plants`, `Call`, `Pay rent`, chưa tick; hai dòng cuối bị bỏ | 018 |
| Biên số chữ số của ký hiệu | `100. Call` (3 chữ số); `1000. Year` (4 chữ số); `[x]Gym` (token không có khoảng trắng sau) | `Call`; `1000. Year` giữ nguyên; `[x]Gym` giữ nguyên | 018 |
| Không có ngắt dòng | `- Gym` | Dán thường: ô chứa nguyên `- Gym`, không làm sạch | 015 |
| Một ngắt dòng, một dòng thật | `Review chapter 4` + ngắt dòng cuối | Bản đã làm sạch vào ô, chưa tạo gì | 015 |
| Không còn dòng nào sau khi làm sạch | `-`, `1.`, `[ ]`, dòng trống | Bỏ qua: không chèn, không gửi | 064 |
| Còn đúng một dòng sau khi làm sạch | `Gym` + `-` | `Gym` vào ô, chưa tạo gì | 064 |
| Còn hai dòng nhưng thô nhiều hơn | `Gym`, `-`, `Read` | 2 việc, thông báo `Đã thêm 2 công việc` | 064 |
| Biên 50 sau khi làm sạch | 50 dòng thật + dòng trống + dòng chỉ ký hiệu (hơn 50 dòng thô) | Tạo đủ 50 | 065 |
| Biên 51 sau khi làm sạch | 51 dòng thật + dòng trống | Thông báo `Mỗi lần dán tối đa 50 công việc.`, không gửi | 016, 065 |
| Dòng đúng 255 code point (emoji, 510 đơn vị UTF-16) | 255 ký tự `😀` | Được tạo | 066 |
| Dòng 256 ký tự | `Valid one` / 256 ký tự / `Valid two` | Không gửi, thông báo `Mỗi công việc tối đa 255 ký tự (dòng 2 quá dài).` | 066 |
| Có chữ đang gõ trong ô | `Buy milk` đang trong ô, dán 2 dòng | Tạo 2 việc, ô vẫn là `Buy milk` | 067 |
| Server trả 422 (ép bằng giả lập) | Phản hồi lỗi giả | Toast với message của server, danh sách không đổi | 017 |

### 3.3. Chuyển trạng thái: tick, bỏ tick và X/Y

Trạng thái của thẻ ngày theo (X, Y): **S0** Y = 0 (chỉ thẻ Hôm nay ảo), **S1** 0 ≤ X < Y, **S2** X = Y > 0 (kiểu thành công, biểu tượng `Đã xong tất cả`). Chỉ `COMPLETE` tính vào X; mọi trạng thái khác (kể cả In Progress) vào Y mà không vào X và hiện chưa tick.

| Từ | Sự kiện | Đến | TC |
|---|---|---|---|
| S0 | Thêm một việc | S1 `0/1` | 004, 010 |
| S0 | Dán N dòng | S1 `0/N` | 012 |
| S1 | Tick việc chưa xong khiến X + 1 = Y | S2 | 004, 005 |
| S1 | Tick (X + 1 < Y) | S1 | 005 |
| S2 | Bỏ tick một việc | S1 (X − 1), mất biểu tượng | 005 |
| S2 | Thêm việc mới (Hôm nay) | S1 (Y + 1), mất biểu tượng | 005 |
| S1 | Xóa việc **chưa xong** khiến X = Y − 1 | S2 | 005 |
| S1 | Xóa việc đã xong | S1 hoặc S0 (X − 1, Y − 1) | 027 |
| S1 hoặc S2 | Xóa việc cuối cùng của **Hôm nay** | S0: thẻ rỗng, không có `progressbar`, `Chưa có công việc` | 027 |
| S1 hoặc S2 | Xóa việc cuối cùng của **ngày cũ** | Thẻ ngày biến mất | 028 |
| S1 | Đổi trạng thái việc đã xong sang In Progress trong drawer | X − 1, Y giữ | 006 |
| S1 | Giao việc cho người khác (việc rời danh sách) | Y − 1 (và X − 1 nếu việc đã xong); hồi tố cả ngày cũ | 023, 026 |
| S1 | Gỡ người khác, việc quay lại | Y + 1 | 024 |
| S1 | Tick cha còn sub-task chưa xong | Hộp thoại xác nhận; Hủy: không đổi; Đồng ý: X + 1 (sub-task không tính) | 019 |
| Bất kỳ | Tick lỗi (server trả 500) | Không đổi (không optimistic, D14) | 020 |
| Bất kỳ | Thêm một việc lỗi | Không đổi X/Y, chữ đã gõ còn trong ô | 073 |
| Bất kỳ | X/Y thay đổi | `aria-valuenow` = X/Y làm tròn thành phần trăm 0 đến 100 (1/3 → 33, 2/3 → 67); biểu tượng `daily-all-done` chỉ có khi X = Y > 0; Y = 0 thì không có `progressbar` | 068, 004, 005 |

### 3.4. Biên thời gian

| Mốc | Dữ liệu | Kết quả mong đợi | TC |
|---|---|---|---|
| 23:59:59 → 00:00:00 ở múi giờ ứng dụng (UTC+7) | `16:59:59Z` và `17:00:00Z` | Hai ngày liền kề **dù trình duyệt ở múi giờ nào** (mục 0.1). Biên chi tiết: PHPUnit | 102 (thay 030), 051 |
| Offset âm (UTC−5) | `04:59:59Z` và `05:00:00Z` | **Hủy ở E2E** (FE luôn gửi offset của múi giờ ứng dụng, mục 0.1); bắt lỗi nhầm dấu offset ở PHPUnit | ~~031~~, 051 |
| Offset lớn nhất +14 (840) | `09:59:59Z` và `10:00:00Z` | **Hủy ở E2E**, như trên; BE chấp nhận 840 ở PHPUnit | ~~032~~, 051 |
| Biên `utc_offset` ±840, 841, `abc`, 330 | | PHPUnit (không có múi giờ thật nào ở −840; thấp nhất là −12:00 = −720) | 051 |
| Đồng hồ trình duyệt 23:59 → 00:01 rồi tab nhận sự kiện `focus` của cửa sổ, hoặc `visibilitychange` của tài liệu (D22) | Việc của ngày hôm trước | Chip "Hôm nay" chuyển sang thẻ mới rỗng, mở rộng, có ô thêm; thẻ cũ thành "Hôm qua" và **vẫn mở rộng**; chữ gõ dở ở ô cũ bị bỏ | 029 |
| Mỗi thẻ giữ trạng thái mở/thu gọn của riêng mình qua nửa đêm | Thẻ người dùng đã thu gọn hoặc mở rộng trước nửa đêm | Giữ nguyên sau khi đổi ngày | 071 |
| Qua cuối tháng, cuối năm | 31/12/2026 23:59 → 01/01/2027 00:01 | "Hôm qua" là `31/12/2026`; ngày hiển thị `01/01/2027` | 029 (biến thể) |
| Thẻ có ngày **sau** hôm nay (đồng hồ máy chậm hơn server, R2) | Việc mang `created_at` ở "tương lai" của trình duyệt | Hôm nay luôn đứng đầu (thẻ ảo nếu rỗng), thẻ ngày sau hôm nay đứng liền sau, trước các ngày cũ hơn hôm nay (D20) | 070 |
| Ngày cũ (nhiều ngày trước) | Seed `created_at` | Vẫn tick, sửa, xóa; thẻ thu gọn | 007, 026, 028 |
| DST, đổi múi giờ giữa chừng | | Giới hạn đã biết (§6.5, R1), không có test case | |
| Lệch đồng hồ máy–server gần nửa đêm | | Giới hạn đã biết (R2); cũng là lý do không trộn test dùng đồng hồ thật với `page.clock` (mục 4.2) | |

### 3.5. Phân trang theo ngày

Trang đầu trả **14 ngày gần nhất có việc** (tính cả Hôm nay nếu Hôm nay có việc), cộng thẻ Hôm nay ảo nếu Hôm nay rỗng. Ngày không có việc không bao giờ hiện.

| Số ngày có việc (không kể hôm nay) | Mong đợi | TC |
|---|---|---|
| 0 | Chỉ thẻ Hôm nay ảo, không có nút | 003 |
| 14 (cách quãng, xen ngày trống) | 14 thẻ + Hôm nay ảo, **không** có nút | 033 |
| 15 | 14 thẻ + nút; bấm → thêm 1 thẻ, nút ẩn | 034 |
| 20 | PHPUnit (14 + 6; `before`, `next_before`) | 053 |
| Sau khi tải thêm rồi tick ở thẻ vừa tải | Mọi thẻ được làm mới, không trùng thẻ | 035 |
| Xóa ngày cuối cùng của trang 1 sau khi đã tải thêm | Không trùng, không mất ngày (đề xuất; chỉ có ý nghĩa nếu FE phân trang bằng `useInfiniteQuery`, xem mục 8.2, O2) | 036 |
| "Tải thêm ngày cũ hơn" bị lỗi (cần từ 15 ngày để có nút) | Thẻ đã tải giữ nguyên, `LoadError` thay cho nút, Thử lại tải được; không có toast | 072 |

Kết quả quan sát được (thẻ, nút) không phụ thuộc cách FE cài `useInfiniteQuery` (spec §8.3, kế hoạch T7): test viết theo hành vi.

### 3.6. Trạng thái giao diện

| Trạng thái | Nơi kiểm tra | TC |
|---|---|---|
| Rỗng (Hôm nay chưa có việc: gợi ý + `Chưa có công việc`) | Người dùng mới; sau khi xóa hết | 003, 027 |
| Đang tải (`TaskLoader` bọc trong `data-testid="daily-loading"`) | Làm chậm request feed | 038 |
| Lỗi tải lần đầu: `LoadError` có sẵn thay cho các thẻ, Thử lại tải lại | Ép request feed lỗi | 037 |
| Lỗi khi bấm "Tải thêm ngày cũ hơn": thẻ giữ nguyên, `LoadError` thay cho nút, không toast (D17) | Ép request thứ hai lỗi | 072 |
| Lỗi tạo hàng loạt (422) | Giả lập phản hồi 422 (FE đã chặn dòng trống và dòng quá 255 nên không còn cách gây 422 thật từ giao diện) | 017 |
| Lỗi thêm một việc | Ép request tạo lỗi | 073 |
| Lỗi tick | Ép request tick lỗi | 020 |

### 3.7. i18n, responsive, quyền riêng tư, nhất quán

- **i18n:** các khóa `daily.*` và `common.daily` ở `vi`/`en` (TC-039; TC-007 chạy lại ở `en` để kiểm tra chip `Today`/`Yesterday`). Ngày luôn `DD/MM/YYYY`; tiêu đề việc là chữ của người dùng, không dịch. Chữ `en` của dòng tiến độ **cố định, không số nhiều** (D23): `Completed 0 of 1 tasks`. Chỉ kiểm tra chữ thuộc khóa `daily.*` và `common.daily`; **không kiểm tra chữ toast** của luồng dùng chung (tick, lưu, xóa) và nhãn trạng thái trong drawer, vì spec §11 ghi nhận chúng cố định tiếng Việt hoặc tiếng Anh.
- **Responsive:** một viewport mobile 360 px, luồng thêm, dán, tick (TC-040). Chỉ P0-flow theo 00-test-object, mục 3.3.
- **Quyền riêng tư:** hai user, danh sách gom theo tài khoản (TC-041). `403` của từng API do PHPUnit.
- **Nhất quán:** việc hằng ngày là Task thường, nên tạo ở `/tasks` (không chọn người) thì hiện ở `/daily`, và việc tạo ở `/daily` hiện ở Dashboard, `/tasks/created`, `/tasks/assigned` (TC-001, 044).

## 4. Dữ liệu test và môi trường

### 4.1. User riêng cho mỗi test

Danh sách `/daily`, Dashboard và `/tasks*` gộp theo tài khoản, nên **mỗi test đăng ký user riêng** (`POST /api/auth/register`, rồi `POST /api/auth/login`, nạp cookie `access_token` như 01-test-strategy, mục 5). Test cần người thứ hai (B) đăng ký thêm một user. Tiêu đề việc dùng dữ liệu trung tính (`Review chapter 4`, `Write test plan`, `Gym`, `Answer questions`), thêm hậu tố duy nhất khi test chạy song song cùng một project.

### 4.2. Ba loại dữ liệu và đồng hồ, không trộn

`created_at` do **server đóng dấu** và không có API nào đặt được (spec §6.1, R9). Vì vậy:

| Loại | Dữ liệu | Đồng hồ | Dùng cho | Ký hiệu |
|---|---|---|---|---|
| **A** | Việc tạo bằng API hoặc giao diện, `created_at` = giờ thật của server | **Đồng hồ thật**, không dùng `page.clock`. "Hôm nay" là ngày thật theo **múi giờ ứng dụng** (mục 0.1) | Mọi luồng tạo/tick/sửa/xóa/dán trên thẻ Hôm nay | `A` |
| **D** | Việc tạo bằng API với đồng hồ thật, **xong rồi mới** dời đồng hồ **trình duyệt** (`page.clock`) sang ngày hôm sau hoặc qua nửa đêm; không cần helper seed | `page.clock` chỉ cài khi mở trang | **Tối đa một ngày cũ** ("Hôm qua"): nhãn Hôm qua, tick/sửa/xóa ở ngày cũ, không mang việc sang ngày sau, rollover | `D` |
| **B** | Việc **seed trực tiếp vào DB** với `created_at` tường minh (mục 4.4) | `page.clock` cố định ngày giả của trình duyệt (gợi ý: 14/12/2026 10:00 giờ địa phương) | Nhiều ngày cũ, phân trang, mốc `16:59:59`/`17:00:00`, ngày tương lai | `B` |

**Không trộn trong một test.** Lý do: `page.clock` chỉ đổi giờ trình duyệt, không đổi giờ server (01-test-strategy, mục 7). Nếu dời đồng hồ trình duyệt rồi thêm việc bằng giao diện, server vẫn đóng dấu giờ thật, việc rơi vào thẻ của ngày thật chứ không phải "Hôm nay" giả. Hệ quả cho loại D và B: **không thêm việc bằng giao diện sau khi đã dời đồng hồ**.

**Bảo vệ gần nửa đêm (loại A và D).** Nếu test chạy sát 00:00 ở múi giờ ứng dụng (gợi ý ±5 phút), việc vừa tạo có thể nhảy sang thẻ ngày mới giữa chừng và test chập chờn. Helper đầu test nên bỏ qua có ghi chú (hoặc chờ qua mốc) trong khoảng này. Mốc 00:00 đó **không phụ thuộc máy chạy test** (máy CI ở múi giờ nào cũng vậy): với mặc định `Asia/Ho_Chi_Minh` là 17:00 UTC.

### 4.3. Helper tạo dữ liệu nền qua API (đã có)

Dựng dữ liệu nền bằng **`POST /api/tasks` (đã có)**, không dùng endpoint mới để dựng nền cho test không kiểm tra nó (tránh test khác cùng hỏng khi endpoint mới hỏng).

| Cần tạo | API hiện có | Lưu ý |
|---|---|---|
| User | `POST /api/auth/register`, `POST /api/auth/login` | Đăng nhập trả `{ token }`, không bọc `data` |
| Việc cá nhân chưa giao | `POST /api/tasks` với `title`, không `user_ids` | Gửi `position: 0` (giống thêm nhanh ở FE; tránh `max(position)+1` toàn cục, R12). Thêm nhanh ở `/tasks` cũng không giao ai nếu không chọn người |
| Việc chỉ giao mình | `POST /api/tasks` với `user_ids: [id của mình]` | |
| Project, thành viên | `POST /api/projects` (`name`); `POST /api/projects/{id}/members` (`email`, `role`) | Hiện thêm thành viên ngay; khi có lời mời chờ chấp nhận (00-test-object, mục 3.4) helper này phải đổi, nên gom vào **một** hàm |
| Việc trong project, chưa giao hoặc giao người khác | `POST /api/tasks` với `project_id` (+ `user_ids`) | Chỉ owner/manager của project tạo được task trong project |
| Việc do B tạo, giao cho A | B tạo project riêng, thêm A làm member, B tạo task với `user_ids: [A]` | Member không tạo được task trong project |
| Sub-task | `POST /api/tasks/{task}/subtasks` (`title`) | Tối đa 30 mỗi task |
| Hoàn thành / bỏ hoàn thành | `POST /api/task/update-complete` (`id`, `is_complete`) | |
| Trạng thái In Progress | `PATCH /api/tasks/{id}` với `status: 3` | `TaskStatusEnum`: COMPLETE 1, TODO 2, IN_PROGRESS 3, IN_REVIEW 4, PENDING 5 |
| Việc đã xóa mềm | Tạo rồi `DELETE /api/tasks/{id}` | |
| Tạo hàng loạt | `POST /api/task/daily` (**mới**) | Chỉ test của chính nó dùng |
| Việc với **`created_at` tường minh** | **KHÔNG CÓ API** | Cần helper seed (mục 4.4) |

### 4.4. Phụ thuộc chưa có: helper seed `created_at`

Spec nói rõ: không có API đặt `created_at` (§6.1, R9), và §10 giao cho dev và test lead thống nhất một helper (factory, seeder hoặc SQL). **Chưa có.** Cần chốt trước khi viết nhóm test loại B (8 test case sau mục 0.1: 007, 033 đến 036, 070 đến 072; TC-030 đến 032 đã chuyển hoặc hủy). Nhóm loại D (5 test case: 008, 026, 028, 029, 069) **không cần seed**. Xem mục 7.

Kế hoạch của PM ([daily-todo-tasks.md](../../../task-management-be/docs/specs/daily-todo-tasks.md), mục "E2E seed helper", T4 và T15) so sánh các phương án và **đề xuất lệnh artisan phía BE** (dev làm, T4) kèm **helper phía Playwright** gọi lệnh đó (test lead làm, T15), dùng loại D ở mọi chỗ một ngày cũ là đủ. Đây là đề xuất chưa làm: chưa có lệnh, chưa có helper. Hợp đồng đề xuất chỉ tạo **task cá nhân chưa giao ai** với `title`, `created_at` (UTC) và `status` chọn trước, nên test cần project hoặc người được giao khác phải dựng thêm bằng API hoặc bằng drawer sau khi seed (TC-026 làm vậy). Hợp đồng cuối cùng do dev và test lead chốt; file này chỉ đòi các điều sau:

- Chèn **một lượt** nhiều việc (có test cần 16 ngày), `created_at` bất kỳ kể cả ngày trong "tương lai" của trình duyệt (TC-070), `status` chọn được.
- Trả về `id` để dọn, chỉ ghi cho đúng tài khoản test được chỉ định.
- Chỉ chạy trên DB **riêng cho E2E**, không bao giờ trỏ vào DB của PHPUnit (`RefreshDatabase` xóa sạch) hay DB dev có dữ liệu thật.

Các phương án khác (route chỉ dành cho test, nối MySQL trực tiếp từ test runner) và ưu nhược của chúng nằm ở kế hoạch PM, không lặp lại ở đây.

### 4.5. `timezoneId`, `locale`, đồng hồ

- `locale: 'vi-VN'` (mặc định cho mọi test); test `@i18n` chạy thêm ở `en`.
- `timezoneId` mặc định cho Daily: **`Asia/Ho_Chi_Minh`** (UTC+7, không DST), trùng múi giờ ứng dụng mặc định cho dễ đọc. Chỉ **TC-DLY-102** ghi đè bằng `test.use({ timezoneId })` (`Pacific/Pago_Pago` hoặc `Pacific/Kiritimati`) để chứng minh ngày **không** đổi theo trình duyệt. Chọn múi giờ **không DST** để kết quả không phụ thuộc ngày chạy.
- Ở Daily, việc nào nằm ở thẻ ngày nào do **múi giờ ứng dụng** quyết định (FE gửi `appUtcOffset()`, 420 với mặc định), **không** phải `timezoneId` (mục 0.1). Môi trường test phải đặt `NEXT_PUBLIC_APP_TIMEZONE` (FE, lúc build) bằng `APP_TASK_TIMEZONE` (BE).
- Ngày "hôm nay" của test A: tính từ giờ thật **theo múi giờ ứng dụng** (ví dụ `new Intl.DateTimeFormat('en-GB', { timeZone, day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date())` ra `DD/MM/YYYY`).
- `page.clock` (test B và D): cài **trước** `page.goto`; rollover dùng tua đồng hồ rồi phát sự kiện. FE tính lại "Hôm nay" khi cửa sổ nhận `focus` và khi tài liệu nhận `visibilitychange` (FR-12, D22): TC-029 chạy cả hai sự kiện, không có bộ đếm giờ nào khác.

### 4.6. Dọn dữ liệu

- Việc xóa qua API là **xóa mềm** (`DELETE /api/tasks/{id}`, cả sub-task); dòng vẫn còn trong DB tới khi reset. Vì mỗi test có user riêng nên không ảnh hưởng test khác, nhưng DB dùng chung sẽ phình dần: nên reset DB theo lô (00-test-object, câu hỏi 2).
- Dọn bằng API theo thứ tự trong 01-test-strategy, mục 5: xóa task trước, rồi project. Với việc tạo qua giao diện dán (không biết `id`), lấy `GET /api/task/created` rồi xóa từng việc. Việc seed: dọn bằng chính helper seed.
- Test xóa project còn task (nếu có) phải tự xóa task còn lại.

### 4.7. Locator và `data-testid`

Spec §7 và D24 **bắt buộc** các hook sau (tên truy cập trước, `data-testid` khi role chưa đủ). Chúng là điều kiện để tự động hóa: khi FE xong, kiểm tra đủ hook trước khi viết test.

| Phần tử | Locator | Hook theo spec §7 |
|---|---|---|
| Thẻ ngày | `getByTestId('daily-day')`, lọc `[data-date="2026-12-11"]` | `daily-day` với `data-date="YYYY-MM-DD"` (ngày địa phương) |
| Dòng tiến độ | `getByTestId('daily-progress')` (chữ `Đã hoàn thành 3/5 công việc`) | `daily-progress` = chữ tiến độ |
| Thanh tiến độ | `getByRole('progressbar')`, kiểm tra `aria-valuenow` | `role="progressbar"`, `aria-valuenow` = X/Y làm tròn thành phần trăm 0 đến 100 (MUI `LinearProgress` determinate); **không có khi Y = 0** |
| Biểu tượng "đã xong tất cả" | `getByTestId('daily-all-done')`, tên truy cập `Đã xong tất cả`/`All done` | `data-testid="daily-all-done"` kèm tên truy cập `daily.allDone`; chỉ có khi X = Y > 0, không chỉ là tooltip |
| Nút mở rộng/thu gọn | `getByRole('button', { name })`, kiểm tra `aria-expanded` | `aria-label` `daily.expand`/`daily.collapse` và `aria-expanded` |
| Dòng việc | `getByTestId('daily-row')` | `daily-row` |
| Ô tìm kiếm, ngày bắt đầu, ngày kết thúc (vòng 2) | `getByTestId('daily-search')`, `daily-from`, `daily-to` (là chính thẻ `input`) | Spec FR-14 |
| Xóa bộ lọc, không có kết quả (vòng 2) | `getByTestId('daily-clear-filters')`, `getByTestId('daily-no-results')` | Spec FR-14 |
| Tiêu đề dòng và ô sửa tại chỗ (vòng 2) | `getByTestId('daily-title')` (hiển thị), `getByTestId('daily-title-input')` (đang sửa) | Spec FR-15 |
| Nút chi tiết khi hover (vòng 2) | `getByTestId('daily-row-details')` hoặc `getByRole('button', { name: 'Chi tiết' })` | Spec FR-15; ẩn bằng `opacity: 0` nên dùng `hover()` rồi mới kiểm tra, **không** dùng `toBeHidden` |
| ~~Dải tuần~~ (đã bỏ khỏi `/daily`, mục 0.2), thẻ thống kê, bộ lọc Hôm nay (vòng 2 và 3) | Thẻ thống kê: `getByTestId('daily-stats')`, `daily-heatmap`, `daily-heat-cell` (lọc theo `[data-date]`). Bộ lọc Hôm nay: `daily-filter`, `daily-filter-all` / `daily-filter-open` / `daily-filter-done`. Mục Đã xong của Hôm nay: `daily-done-toggle`. Gom tháng: `daily-month` (`data-month`), `daily-month-toggle`. `daily-week-day` và `daily-week-today` **chỉ còn ở Dashboard** | Spec FR-17, FR-20 |
| Khối Dashboard (vòng 2) | `getByTestId('daily-week-today')`, `getByTestId('daily-week-day')` lọc theo `[data-date]`, kiểm tra `data-percent` (rỗng khi không có việc) | Spec FR-19 |
| Nút timer (vòng 2) | `getByTestId('timer-start')`, `getByTestId('timer-running')` | Sẵn có của `TimerButton` |
| Checkbox | `getByRole('checkbox', { name: 'Review chapter 4' })` | Tên truy cập = tiêu đề việc |
| Ô thêm việc | `getByLabel('Thêm công việc')` | Nhãn `daily.addLabel` |
| Khung chờ | `getByTestId('daily-loading')` | `data-testid="daily-loading"` |
| Mục sidebar "Việc hằng ngày" | `getByRole('link', { name })`, kiểm tra `aria-current="page"` | `aria-current="page"` khi được chọn; **chỉ mục mới**, `Sidebar.tsx` hiện không đặt `aria-current` cho mục nào |

Phần tử không có hook riêng thì dùng locator thường: badge sub-task (chữ `3/5`) và chip project (MUI `Chip` bấm được, tên project trong dòng); chip `Hôm nay`/`Hôm qua`, nút `Tải thêm ngày cũ hơn`, nút `Thử lại` (`getByText`, `getByRole('button', { name })`); `LoadError` là `Alert` MUI (`getByRole('alert')`, chữ `Không tải được danh sách công việc.`); thông báo `Đã thêm 4 công việc` là toast `react-toastify` tự tắt sau 3 giây; drawer sửa task (`getByRole('dialog')`, ô `Tên công việc`, `Dự án`, `Người thực hiện`, nút `Lưu thay đổi`, `Xoá công việc`, hộp thoại `Xoá công việc này?` với `Xoá`/`Huỷ`; thực chất là `Dialog` MUI, toàn màn hình ở viewport hẹp). **Quy tắc:** chỉ kiểm tra chữ toast thuộc khóa `daily.*` (thông báo dán); không kiểm tra chữ toast của tick, lưu, xóa (spec §10, §11).

### 4.8. Giả lập thao tác dán (đề xuất)

Khi FE xong, thử trên Chromium, Firefox, WebKit: phát sự kiện `paste` tổng hợp lên ô thêm với `DataTransfer` chứa `text/plain` (nếu FE đọc `event.clipboardData`). Cách thay thế: cấp quyền clipboard và nhấn `ControlOrMeta+V` (đáng tin cậy ở Chromium, hạn chế ở trình duyệt khác). Test smoke chạy ở cả 3 trình duyệt (01-test-strategy, mục 6) nên cách giả lập phải chạy được cả 3. Chốt khi viết test.

## 5. Bảng test case

**Cách đọc.** Cột "Ưu tiên · Tầng · Tag" ghi ưu tiên, tầng (E2E / PHPUnit / Thủ công) và tag theo 01-test-strategy, mục 8. Cột "Dữ liệu" bắt đầu bằng `A` (đồng hồ thật), `D` (tạo bằng đồng hồ thật rồi dời đồng hồ trình duyệt, không cần seed) hoặc `B` (seed `created_at` + `page.clock`), xem mục 4.2. Chữ vi là chữ mặc định (`locale: 'vi-VN'`, khớp spec §10). Chữ cái trong dấu huyền ở đầu ô là **loại dữ liệu**; ở chỗ khác trong ô, "A" và "B" là hai tài khoản test (A là user chính). "(phụ thuộc Dx)" xem mục 1.5; điểm còn mở xem mục 8. Mọi mong đợi là **theo spec**. **Không kiểm tra chữ toast** của luồng dùng chung (tick, lưu, xóa; spec §10, §11); chỉ chữ thuộc khóa `daily.*`. Từ TC-064 trở đi là test case thêm sau khi spec chốt D16 đến D24: xếp theo khu vực, không theo số thứ tự.

### 5.1. Phạm vi danh sách

| ID | Tên (hành vi mong đợi) | Ưu tiên · Tầng · Tag | Dữ liệu / tiền điều kiện | Các bước | Kết quả mong đợi | Tham chiếu | Ghi chú |
|---|---|---|---|---|---|---|---|
| TC-DLY-001 | Hôm nay chỉ liệt kê việc mình tạo mà chưa giao cho ai khác | P0 · E2E<br>`@p0` | `A`. User A; project `Website` do A tạo, B là thành viên. Tạo bằng API: (a) `Review chapter 4` không giao ai; (b) `Write test plan` giao riêng A; (d) `Team sync` trong `Website`, giao A và B; (e) `Prepare slides` trong `Website`, giao riêng B; (f) sub-task `Draft outline` của (a); (g) `Fix login bug` do B tạo trong project riêng `Sprint board` của B (B thêm A làm member) và giao A; (h) `Old todo` tạo rồi xóa | (1) Đăng nhập A, mở `/daily` | Thẻ Hôm nay có đúng 2 dòng theo thứ tự tạo: `Review chapter 4` (badge `0/1`), `Write test plan`; dòng tiến độ `Đã hoàn thành 0/2 công việc`. Không thấy `Team sync`, `Prepare slides`, `Draft outline`, `Fix login bug`, `Old todo` ở bất kỳ đâu trên trang | FR-1 AC, §3.3, §10 UI#9 | Ca đại diện cho DT-1, 2, 5, 6, 7, 8, 9; ma trận đầy đủ ở PHPUnit TC-049. Không đưa việc trong project chưa giao vào đây (phụ thuộc D3, xem TC-002). Kế hoạch PM (T16) đề nghị bỏ kịch bản spec #9 khỏi E2E vì PHPUnit đã phủ: test lead quyết định (mục 7.2) |
| TC-DLY-002 | Việc tạo thẳng trong project và chưa giao vẫn được liệt kê, kèm chip project | P1 · E2E<br>`@p1` | `A`. A là owner project `Website`; tạo bằng API `Gym` trong `Website`, không `user_ids` | (1) Mở `/daily` | Thẻ Hôm nay có dòng `Gym` kèm chip `Website`; `Đã hoàn thành 0/1 công việc` | FR-1 AC (c), §3.3, FR-10 | **(phụ thuộc D3)**; DT-3. Nếu D3 đổi (chỉ `project_id` null), dòng không xuất hiện |

### 5.2. Thẻ ngày và dòng tiến độ

| ID | Tên (hành vi mong đợi) | Ưu tiên · Tầng · Tag | Dữ liệu / tiền điều kiện | Các bước | Kết quả mong đợi | Tham chiếu | Ghi chú |
|---|---|---|---|---|---|---|---|
| TC-DLY-003 | Người dùng mới thấy thẻ Hôm nay rỗng kèm gợi ý | P0 · E2E<br>`@smoke @p0` | `A`. User mới, chưa có task | (1) Mở `/daily` (vi) | Tiêu đề `Việc hằng ngày`; dòng phụ `Các công việc bạn đã tạo và chưa giao cho ai khác, theo ngày tạo.`; đúng 1 thẻ `daily-day` có `data-date` = hôm nay theo `timezoneId`, header `DD/MM/YYYY` hôm nay + chip `Hôm nay`; thẻ mở rộng, có ô nhãn `Thêm công việc` (placeholder `Thêm công việc rồi nhấn Enter. Dán nhiều dòng để thêm nhiều việc`); chữ `Hôm nay chưa có việc nào. Thêm việc hoặc dán một danh sách (mỗi việc một dòng).`; tiến độ `Chưa có công việc`; **không** có `progressbar`; trang không có `NaN` hay `0/0`; không có nút `Tải thêm ngày cũ hơn`; nút mở rộng/thu gọn của thẻ có `aria-expanded="true"`; không có `daily-all-done` | FR-2 (thẻ ảo), FR-3, FR-4 (Y=0), FR-11, §7 (hook), §10 UI#1 | Cần bảo vệ gần nửa đêm (mục 4.2) |
| TC-DLY-004 | Luồng sáng–tối: thêm việc, tick, tải lại vẫn còn tick | P0 · E2E<br>`@smoke @p0` | `A`. User mới | (1) Mở `/daily`. (2) Gõ `Review chapter 4`, Enter. (3) Tick checkbox tên `Review chapter 4`. (4) Tải lại trang | (2) Có dòng `Review chapter 4`, chưa tick; `Đã hoàn thành 0/1 công việc`. (3) Tiêu đề gạch ngang và mờ; `Đã hoàn thành 1/1 công việc`; `aria-valuenow` = 100; biểu tượng `daily-all-done` có tên `Đã xong tất cả`; bấm checkbox không mở drawer. (4) Vẫn đã tick, `1/1`. Sau bước (2) **không** có thông báo `Đã thêm` (thêm một việc không có thông báo) | FR-5, FR-8, FR-4, §7 (hook), §9 luồng 1–2, §10 UI#1 | D21: thêm một việc không có thông báo; chỉ lần dán mới có |
| TC-DLY-005 | Dòng tiến độ đúng qua các mốc 1/4, 4/4, 3/4, xóa, thêm | P0 · E2E<br>`@p0` | `A`. 4 việc `Review chapter 4`, `Write test plan`, `Gym`, `Answer questions` tạo bằng API; `Review chapter 4` đã hoàn thành (API) | (1) Mở `/daily`. (2) Tick lần lượt 3 việc còn lại. (3) Bỏ tick `Gym`. (4) Mở `Gym` trong drawer, `Xoá công việc`, xác nhận `Xoá`. (5) Thêm `Plan trip` bằng Enter | (1) `1/4`, `aria-valuenow` 25, không có biểu tượng `Đã xong tất cả`. (2) Lần lượt `2/4`, `3/4`, `4/4`; ở `4/4` `aria-valuenow` 100 và có biểu tượng. (3) `3/4`, mất biểu tượng. (4) `3/3`, biểu tượng quay lại. (5) `3/4`, mất biểu tượng. Mỗi số cập nhật sau khi server xác nhận (dùng `expect` tự chờ) | FR-4 AC, FR-8, FR-9, §7 (hook), §10 UI#3 | Xóa hết → trạng thái rỗng: TC-027. Làm tròn `aria-valuenow` (33, 67): TC-068. Không có phần trăm bằng chữ (D13): kiểm tra trang không có chữ `%` ở header. Biểu tượng `daily-all-done` chỉ có khi X = Y |
| TC-DLY-006 | Việc ở trạng thái khác Complete tính vào Y, không vào X, và hiện chưa tick | P1 · E2E<br>`@p1` | `A`. 2 việc `Review chapter 4`, `Write test plan`; `Review chapter 4` đã hoàn thành (API) | (1) Mở `/daily`. (2) Mở `Review chapter 4` trong drawer, đổi `Trạng thái` thành `In Progress`, `Lưu thay đổi`. (3) Tick `Review chapter 4`. (4) Bỏ tick lại | (1) Dòng có tick, `1/2`. (2) Drawer đóng; dòng vẫn ở thẻ, hết tick; `0/2`. (3) `1/2`. (4) Hết tick, `0/2` | FR-4, FR-7, FR-8 | Nhãn trạng thái trong drawer là tiếng Anh cố định kể cả ở `vi` (giới hạn đã biết, spec §11). Luật BE "bỏ tick việc chưa Complete giữ nguyên trạng thái" đã có PHPUnit |
| TC-DLY-007 | Hôm nay mở, ngày cũ thu gọn nhưng vẫn có tiến độ; tick được ngày cũ; ngày cũ không có ô thêm | P1 · E2E<br>`@p1 @i18n` | `B`. `page.clock` 14/12/2026 10:00 địa phương. Seed cho A: 14/12: 2 việc (1 xong); 13/12: 3 việc xong; 11/12: 5 việc (3 xong); 08/12: 1 việc chưa xong. Không có việc 12/12, 10/12, 09/12 | (1) Mở `/daily`. (2) Bấm header 11/12. (3) Tick việc thứ 4 ở 11/12. (4) Tải lại. (5) Bấm header Hôm nay | (1) 4 thẻ, `data-date` giảm dần: 2026-12-14, 13, 11, 08 (không có thẻ cho ngày trống). Chỉ Hôm nay hiện dòng. Chip `Hôm nay` ở 14/12, `Hôm qua` ở 13/12, **không** chip ở 11/12 và 08/12. Thẻ thu gọn vẫn hiện tiến độ: 13/12 `Đã hoàn thành 3/3 công việc` (kiểu thành công, có `daily-all-done`), 11/12 `Đã hoàn thành 3/5 công việc`, 08/12 `0/1`; nút mở rộng/thu gọn `aria-expanded` đúng (true ở Hôm nay, false ở các thẻ còn lại). Cả trang chỉ có 1 ô `Thêm công việc` (ở Hôm nay) và không có dòng tổng chung nào. (2) Hiện 5 dòng. (3) `Đã hoàn thành 4/5 công việc`, `aria-valuenow` = 80. (4) `4/5` còn nguyên; 11/12 thu gọn lại, Hôm nay mở lại (trạng thái mở/thu gọn không lưu). (5) Hôm nay thu gọn, dòng tiến độ vẫn hiện | FR-2, FR-3, FR-4, FR-8 AC, F4, F6, §7 (hook), §10 UI#11 | Chạy lại ở `en`: `Today`, `Yesterday`, `Completed 3 of 3 tasks`, `Completed 4 of 5 tasks`. Cần helper seed (mục 4.4). Thứ tự thẻ khi có thẻ ngày tương lai: TC-070 |
| TC-DLY-008 | Việc chưa xong của hôm qua không chuyển sang hôm nay | P1 · E2E<br>`@p1` | `D`. Tạo bằng API với đồng hồ thật 2 việc `Review chapter 4` (chưa xong), `Write test plan` (xong); rồi cài `page.clock` sang 10:00 giờ địa phương của ngày hôm sau, nên thẻ chứa 2 việc đó là thẻ "Hôm qua" của trình duyệt | (1) Mở `/daily`. (2) Mở rộng thẻ hôm qua | (1) Thẻ Hôm nay ảo: hint rỗng, `Chưa có công việc`, không có `Review chapter 4`. Thẻ Hôm qua: chip `Hôm qua`, thu gọn, `Đã hoàn thành 1/2 công việc`. (2) `Review chapter 4` vẫn chưa tick ở thẻ Hôm qua | F5, §2, §9 luồng 4, §10 UI#14 | Kế hoạch PM (T16) đề nghị bỏ kịch bản spec #14 khỏi E2E (ngày suy ra từ `created_at` nên PHPUnit phủ được): test lead quyết định |
| TC-DLY-068 | Hook tiến độ: `aria-valuenow` làm tròn thành phần trăm; `daily-all-done` chỉ có khi X = Y | P2 · E2E<br>`@p2` | `A`. 3 việc `Review chapter 4`, `Write test plan`, `Gym` tạo bằng API | (1) Mở `/daily`. (2) Tick lần lượt từng việc. (3) Bỏ tick việc cuối | (1) `Đã hoàn thành 0/3 công việc`, `aria-valuenow` = 0, không có `daily-all-done`. (2) `1/3` ứng với 33; `2/3` ứng với 67; `3/3` ứng với 100 và `daily-all-done` hiện với tên truy cập `Đã xong tất cả`. (3) `2/3` ứng với 67 và `daily-all-done` biến mất khỏi DOM | FR-4, §7 (hook), D24 | Bổ sung cho TC-004, 005 (25 và 100): các giá trị lẻ kiểm tra việc làm tròn (MUI làm tròn `aria-valuenow`). Y = 0 không có `progressbar`: TC-003 |
| TC-DLY-069 | Hook thẻ ngày: nút mở rộng/thu gọn có tên truy cập và `aria-expanded`; bấm nút hoặc bấm tiêu đề thẻ đều đổi trạng thái | P2 · E2E<br>`@p2` | `D`. Tạo bằng API với đồng hồ thật 2 việc `Review chapter 4`, `Write test plan`; rồi cài `page.clock` sang 10:00 giờ địa phương của ngày hôm sau, nên có thẻ Hôm nay ảo và thẻ Hôm qua | (1) Mở `/daily`. (2) Bấm nút của thẻ Hôm qua. (3) Đưa focus vào nút đó, nhấn Enter, rồi Space. (4) Bấm vào chữ ngày ở tiêu đề thẻ Hôm qua | (1) Thẻ Hôm nay: nút có tên truy cập (`Thu gọn` hoặc `Mở rộng`, theo spec `daily.collapse`/`daily.expand`) và `aria-expanded="true"`; thẻ Hôm qua: `aria-expanded="false"`, dòng ẩn. (2) `aria-expanded="true"`, hiện 2 dòng. (3) Mỗi lần nhấn đổi trạng thái (đóng, rồi mở). (4) Đổi trạng thái (spec FR-3: bấm tiêu đề thẻ đều đổi) | FR-3, §7 (hook), D24 | Tên truy cập ở từng trạng thái (mở thì tên nào) spec chưa nêu rõ (mục 8, O5): kiểm tra tên thuộc tập `{Mở rộng, Thu gọn}` và dựa vào `aria-expanded` để biết trạng thái |

### 5.3. Thêm một việc

| ID | Tên (hành vi mong đợi) | Ưu tiên · Tầng · Tag | Dữ liệu / tiền điều kiện | Các bước | Kết quả mong đợi | Tham chiếu | Ghi chú |
|---|---|---|---|---|---|---|---|
| TC-DLY-009 | Enter thêm một việc vào cuối thẻ Hôm nay, ô nhập được xóa và giữ focus | P0 · E2E<br>`@p0` | `A`. 2 việc tạo bằng API: `Review chapter 4`, `Write test plan` | (1) Mở `/daily`, click ô `Thêm công việc`, gõ `Gym`, Enter. (2) Không click lại, gõ `Pay bills`, Enter | (1) Dòng thứ 3 `Gym` ở cuối, chưa tick; `Đã hoàn thành 0/3 công việc`; ô rỗng và có focus. (2) Dòng thứ 4 `Pay bills`; `0/4`. Ở cả hai bước **không** có thông báo `Đã thêm` | FR-5 AC, D21 | D21: thêm một việc không có thông báo (dòng mới là phản hồi); chỉ lần dán có thông báo |
| TC-DLY-010 | Biên tiêu đề khi gõ: rỗng, khoảng trắng, đệm trắng, 255 ký tự, Unicode | P1 · E2E<br>`@p1` | `A`. User mới | (1) Enter khi ô rỗng. (2) Gõ 3 khoảng trắng, Enter. (3) Gõ `  Gym  `, Enter. (4) Gõ chuỗi 255 ký tự, Enter, rồi mở việc trong drawer đọc `Tên công việc`. (5) Thử gõ ký tự thứ 256 vào ô. (6) Gõ `Ôn tập chương 4 ✅`, Enter, tải lại | (1)(2) Không có request tạo, không thêm dòng. (3) Dòng `Gym` (không còn khoảng trắng hai đầu). (4) Dòng tạo đủ 255 ký tự. (5) Ô không nhận thêm (`maxLength` 255). (6) Hiển thị đúng `Ôn tập chương 4 ✅` trước và sau khi tải lại | FR-5, §5.2 | Ca 256 ở server: PHPUnit TC-058, 077; ca dán dòng quá 255: TC-066. Bước 5 dùng gõ từng ký tự (đề xuất: `fill` có thể bỏ qua `maxLength`, kiểm chứng khi viết test). `maxLength` của ô đếm đơn vị UTF-16 còn FE khi dán và server đếm code point (mục 8, O5): TC này chỉ dùng ký tự ASCII để 255 ký tự khớp ở cả ba nơi |
| TC-DLY-011 | Enter lần hai khi request đang chờ bị bỏ qua: hai Enter chỉ tạo một việc | P1 · E2E<br>`@p1` | `A`. User mới. Làm chậm request tạo ~1 giây bằng `page.route` rồi cho đi tiếp (request vẫn tới BE thật) | (1) Gõ `Gym`, nhấn Enter hai lần liên tiếp. (2) Chờ xong | (1) Ô vẫn bật (không `disabled`) trong lúc chờ, chỉ có 1 request tạo. (2) Chỉ 1 dòng `Gym`; `Đã hoàn thành 0/1 công việc`; ô rỗng và giữ focus | FR-5 AC, D21, §10 UI#2 | Nâng từ P2 lên P1 vì spec đã đưa vào AC và rủi ro là tạo trùng. Mock chỉ làm chậm. Đếm request bằng `page.waitForRequest`/bộ đếm route |
| TC-DLY-073 | Thêm một việc bị lỗi: chữ đã gõ còn nguyên, có toast lỗi, không có dòng mới | P2 · E2E<br>`@p2` | `A`. 1 việc `Review chapter 4` (API). Chặn request tạo (`POST .../task/daily`) bằng `page.route` trả 500 (chỉ để ép lỗi) | (1) Gõ `Gym`, Enter. (2) Bỏ chặn, nhấn Enter lại | (1) Có toast lỗi; ô vẫn chứa `Gym`; không có dòng mới; `Đã hoàn thành 0/1 công việc`. (2) Có dòng `Gym`, `0/2`, ô rỗng và giữ focus | FR-5 ("on failure the typed text stays and an error toast shows"), §8.4 | Không kiểm tra chữ toast (server `message` hoặc `daily.error`). Mock chỉ ép lỗi giao diện; chuyện tất cả hoặc không ở server do PHPUnit (TC-074) |

### 5.4. Dán nhiều dòng

Quy tắc tách dòng chỉ có ở FE: E2E là tầng tự động duy nhất (mục 2). Cách giả lập dán: mục 4.8.

| ID | Tên (hành vi mong đợi) | Ưu tiên · Tầng · Tag | Dữ liệu / tiền điều kiện | Các bước | Kết quả mong đợi | Tham chiếu | Ghi chú |
|---|---|---|---|---|---|---|---|
| TC-DLY-012 | Dán danh sách mẫu: tạo cùng lúc đúng các việc, giữ thứ tự | P0 · E2E<br>`@smoke @p0` | `A`. User mới. Văn bản dán 6 dòng: `Review chapter 4`; dòng trống; `  Write test plan  `; `- Gym`; dòng chỉ có khoảng trắng; `1. Answer questions` | (1) Mở `/daily`, focus ô thêm, dán. (2) Tải lại | (1) Cùng lúc 4 dòng theo thứ tự `Review chapter 4`, `Write test plan`, `Gym`, `Answer questions`, chưa tick; `Đã hoàn thành 0/4 công việc`; thông báo `Đã thêm 4 công việc`; không có hộp thoại xác nhận; chỉ 1 request tạo. (2) Thứ tự giữ nguyên | FR-6 AC, D4, D18, §9 luồng 1, §10 UI#2 | Thứ tự dựa vào `id` tăng dần: các việc thường cùng giây nhưng spec không đảm bảo (§5.2), nên test không giả định `created_at` trùng. Không có hộp thoại xác nhận (D4, chủ sản phẩm đã quyết) |
| TC-DLY-013 | Ký hiệu đầu dòng được bỏ đúng một lần; `[x]` không tạo việc đã tick | P1 · E2E<br>`@p1` | `A`. Dán 10 dòng: `- Gym`; `* Review chapter 4`; `• Write test plan`; `1. Answer questions`; `1) Team sync`; `[ ] Prepare slides`; `[x] Fix login bug`; `- [ ] Plan trip`; `- [x] Pay bills`; `- - Nested dash` | (1) Dán | 10 dòng theo thứ tự với tiêu đề `Gym`, `Review chapter 4`, `Write test plan`, `Answer questions`, `Team sync`, `Prepare slides`, `Fix login bug`, `Plan trip`, `Pay bills`, `- Nested dash`; **không dòng nào đã tick**; `Đã hoàn thành 0/10 công việc` | FR-6 (bước 3, 4), D18 | Ký hiệu có khoảng trắng theo sau; ca `10.`, `2)`, `[X]`, không khoảng trắng: TC-018. Có thể tách thành test theo bảng, mỗi dòng một test |
| TC-DLY-014 | Ngắt dòng kiểu Windows, tab, thụt lề, dòng toàn khoảng trắng | P2 · E2E<br>`@p2` | `A`. Dán chuỗi: `Line one\r\nLine two\r\n\r\n\t\r\n   Line three   \r\n\t- Indented item\rLine five` | (1) Dán | 5 việc theo thứ tự: `Line one`, `Line two`, `Line three`, `Indented item`, `Line five`; `Đã hoàn thành 0/5 công việc` | FR-6 (bước 1 đến 6), D18 | Tách theo `\r\n`, `\n` và `\r` đơn; thụt lề bị bỏ qua (không có phân cấp); trim rồi mới bỏ ký hiệu nên `\t- Indented item` ra `Indented item` |
| TC-DLY-015 | Dán không đủ hai dòng: chữ vào ô, không tạo gì cho tới khi Enter | P1 · E2E<br>`@p1` | `A`. User mới | (1) Dán `- Gym` (không có ngắt dòng). (2) Enter. (3) Dán `Review chapter 4` kèm một ngắt dòng cuối. (4) Enter | (1) Dán thường: ô chứa nguyên `- Gym` (không làm sạch); không có request tạo, không có thông báo `Đã thêm`. (2) 1 dòng, tiêu đề `- Gym` (chỉ trim). (3) Có ngắt dòng và còn đúng một dòng sau khi làm sạch: bản đã làm sạch `Review chapter 4` được chèn vào ô tại con trỏ; chưa có request tạo. (4) Dòng thứ 2 `Review chapter 4`; `Đã hoàn thành 0/2 công việc`; ở mọi bước không có thông báo `Đã thêm` | FR-6 ("When it applies", "Counting, after cleaning"), D18, §10 UI#2 | Thay cho bản cũ ("do trình duyệt xử lý ngắt dòng"): FE tự chèn bản đã làm sạch nên kết quả xác định. Ca không còn dòng nào và ca còn một dòng giữa nhiều dòng thô: TC-064. Kiểm tra trên 3 trình duyệt: TC-046 |
| TC-DLY-016 | Biên 50 và 51 dòng | P1 · E2E<br>`@p1` | `A`. User mới. 51 dòng `Task 01`…`Task 51`; sau đó 50 dòng `Item 01`…`Item 50` | (1) Dán 51 dòng. (2) Dán 50 dòng | (1) Thông báo `Mỗi lần dán tối đa 50 công việc.`; không có request tạo; không dòng mới; vẫn `Chưa có công việc`. (2) 50 dòng theo thứ tự, `0/50`, thông báo `Đã thêm 50 công việc` | FR-6 AC, §5.2, D18 | FE chặn ở 51; BE chặn 51 tiêu đề riêng ở PHPUnit TC-058. Test này chỉ dùng dòng thật; biên khi có dòng trống và dòng chỉ ký hiệu (đếm sau khi làm sạch): TC-065 |
| TC-DLY-017 | Server trả 422 cho lần tạo hàng loạt: hiện thông báo lỗi, danh sách không đổi | P2 · E2E<br>`@p2` | `A`. User mới. Dán hợp lệ 3 dòng `Review chapter 4`, `Write test plan`, `Gym`; giả lập phản hồi 422 (`page.route` trả 422 với `message` do test đặt) cho `POST .../task/daily` | (1) Dán. (2) Bỏ giả lập, tải lại | (1) Có toast lỗi chứa `message` mà test đã đặt (spec §8.4: toast hiện `message` của server); **không** dòng nào được thêm; `Chưa có công việc`. (2) Vẫn rỗng | FR-13, §5.2 (422), §8.4, §10 UI#18 | Đổi so với bản cũ: FE nay chặn dòng trống và dòng quá 255 ký tự trước khi gửi (TC-066) nên **không còn cách gây 422 thật từ giao diện**; ca này chỉ kiểm tra cách giao diện xử lý một 422. Tất cả hoặc không ở server: PHPUnit TC-058, 074, 077. Hạ từ P1 xuống P2 vì dùng giả lập |
| TC-DLY-018 | Ký hiệu chỉ bị bỏ khi có khoảng trắng theo sau; `10.`, `2)`, `[X]` là ký hiệu; dòng chỉ ký hiệu bị bỏ | P1 · E2E<br>`@p1` | `A`. User mới. Lần dán 1 (mẫu của spec): `1.5 kg rice`; `-Gym`; `10. Water plants`; `2) Call`; `[X] Pay rent`; `-`; `1.` . Lần dán 2 (user mới khác hoặc sau khi xóa): `100. Call`; `1000. Year`; `[x]Gym`; `*Bold* item` | (1) Dán lần 1. (2) Dán lần 2 | (1) 5 việc theo thứ tự `1.5 kg rice`, `-Gym`, `Water plants`, `Call`, `Pay rent`, chưa tick; hai dòng cuối bị bỏ; `Đã hoàn thành 0/5 công việc`; thông báo `Đã thêm 5 công việc`. (2) 4 việc `Call`, `1000. Year`, `[x]Gym`, `*Bold* item` (1 đến 3 chữ số mới là ký hiệu; token không có khoảng trắng sau thì giữ nguyên) | FR-6 (bước 3, 4, 6; AC thứ hai), D18, §10 UI#2 | Đã chốt trong spec (trước đây là "chờ làm rõ"); nâng lên P1. Lần dán 2 là biên suy từ quy tắc "1 đến 3 chữ số" và "có khoảng trắng theo sau": dev xác nhận khi cài |
| TC-DLY-064 | Đếm sau khi làm sạch: không còn dòng nào thì bỏ qua; còn một dòng thì vào ô; còn hai dòng thì tạo | P1 · E2E<br>`@p1` | `A`. User mới. Lần dán 1: `-`, `1.`, `[ ]` và một dòng trống. Lần dán 2: `Gym` và `-`. Lần dán 3: `Review chapter 4`, `-`, `Read notes` | (1) Dán lần 1. (2) Dán lần 2. (3) Enter. (4) Dán lần 3 | (1) Bỏ qua: không chèn gì vào ô, không có request, không có thông báo, không có dòng. (2) Còn đúng một dòng: `Gym` được chèn vào ô, chưa có request tạo. (3) Dòng `Gym`, `0/1`. (4) Còn hai dòng (3 dòng thô): 2 việc `Review chapter 4`, `Read notes` theo thứ tự, thông báo `Đã thêm 2 công việc` (số dòng sau làm sạch), `Đã hoàn thành 0/3 công việc` | FR-6 ("Counting, after cleaning"), D18, §10 UI#2 | Ca "một dòng ở giữa nhiều dòng thô" là điểm dễ sai: đếm trước khi làm sạch sẽ tạo `Gym` ngay |
| TC-DLY-065 | Biên 50 và 51 tính sau khi làm sạch, không tính dòng trống và dòng chỉ ký hiệu | P1 · E2E<br>`@p1` | `A`. User mới. Lần dán 1: 51 dòng thật `Task 01` đến `Task 51` xen 3 dòng trống và 2 dòng `-` (56 dòng thô). Lần dán 2: 50 dòng thật `Item 01` đến `Item 50` xen 5 dòng trống và 3 dòng `-` (58 dòng thô) | (1) Dán lần 1. (2) Dán lần 2 | (1) Thông báo `Mỗi lần dán tối đa 50 công việc.`; không có request; không dòng mới. (2) 50 dòng thật theo thứ tự, `Đã hoàn thành 0/50 công việc`, thông báo `Đã thêm 50 công việc` | FR-6 ("the 50-line cap evaluated after cleaning"), D18 | Bổ sung cho TC-016 (chỉ dòng thật). Ca 51 tiêu đề gửi thẳng lên BE: PHPUnit TC-058 |
| TC-DLY-066 | Dòng quá 255 ký tự (theo code point) bị FE chặn: không gửi, nêu số dòng; đúng 255 thì được | P1 · E2E<br>`@p1` | `A`. User mới. Lần dán 1: `Valid one`; một dòng 256 ký tự `a`; `Valid two`. Lần dán 2: một dòng gồm 255 emoji `😀` (510 đơn vị UTF-16) và `Valid two` | (1) Dán lần 1. (2) Dán lần 2. (3) Mở việc đầu bằng drawer | (1) Không có request; thông báo `Mỗi công việc tối đa 255 ký tự (dòng 2 quá dài).`; **không** tạo `Valid one` và `Valid two`; không có dòng. (2) 2 việc được tạo, thông báo `Đã thêm 2 công việc`. (3) `Tên công việc` giữ đủ 255 emoji | FR-6 ("Length"), D18, §8.4 (`daily.pasteLineTooLong`) | Số "dòng 2" là dòng của lần dán hay của danh sách đã làm sạch: spec chưa nói (mục 8, O3); test dùng lần dán không có dòng trống nên hai cách đếm trùng. Server tính `max:255` theo ký tự: 256 ký tự ở BE do PHPUnit |
| TC-DLY-067 | Dán nhiều dòng không đụng tới chữ đang gõ trong ô | P1 · E2E<br>`@p1` | `A`. User mới | (1) Gõ `Buy milk` vào ô (chưa Enter). (2) Dán 2 dòng `Review chapter 4`, `Write test plan`. (3) Nhấn Enter | (2) Tạo ngay 2 việc theo thứ tự, thông báo `Đã thêm 2 công việc`; ô **vẫn là** `Buy milk` (không bị chèn thêm, không bị xóa). (3) Dòng thứ 3 `Buy milk`; thứ tự `Review chapter 4`, `Write test plan`, `Buy milk`; `Đã hoàn thành 0/3 công việc` | FR-6 ("Typed text"; AC thứ ba), D18, §10 UI#2 | |

### 5.5. Tick và bỏ tick

| ID | Tên (hành vi mong đợi) | Ưu tiên · Tầng · Tag | Dữ liệu / tiền điều kiện | Các bước | Kết quả mong đợi | Tham chiếu | Ghi chú |
|---|---|---|---|---|---|---|---|
| TC-DLY-019 | Tick việc còn sub-task chưa xong: hiện xác nhận; đồng ý thì hoàn thành cả sub-task; badge đúng và sub-task không vào X/Y | P1 · E2E<br>`@p1` | `A`. Việc `Review chapter 4` có 3 sub-task `Draft outline`, `Read notes`, `Summarize` (API), `Draft outline` đã xong; việc `Write test plan` không có sub-task | (1) Mở `/daily`. (2) Tick `Review chapter 4`. (3) Bấm `Huỷ`. (4) Tick lại, bấm `Hoàn thành tất cả`. (5) Tick `Write test plan` | (1) `Review chapter 4` có badge `1/3`, `Write test plan` không badge, không dòng sub-task nào; `0/2`. (2) Hộp thoại `Hoàn thành tất cả công việc con?`, nội dung `Còn 2 công việc con chưa hoàn thành. Hoàn thành "Review chapter 4" sẽ hoàn thành luôn các công việc con này.`. (3) Đóng, dòng chưa tick, `0/2`. (4) Dòng đã tick, badge `3/3`, `1/2`. (5) Không có hộp thoại; `2/2` | FR-8, FR-1 (f), FR-4, §8.3, §10 UI#6 | Đồng bộ cha–con ở BE đã có PHPUnit (`SubTaskTest`); ở đây chỉ kiểm tra hộp thoại và con số trên màn Daily |
| TC-DLY-020 | Tick bị lỗi: checkbox và X không đổi, có thông báo lỗi | P2 · E2E<br>`@p2` | `A`. 2 việc. Chặn request `POST .../task/update-complete` bằng `page.route` trả 500 (chỉ để ép lỗi) | (1) Tick `Review chapter 4`. (2) Bỏ chặn, tick lại | (1) Có toast lỗi; checkbox vẫn chưa tick; `0/2` (không optimistic). (2) `1/2` | FR-4 (cập nhật sau khi server xác nhận), D14 | Nếu D14 đổi sang optimistic thì bước 1 phải kiểm tra hoàn tác. Mock chỉ ép lỗi giao diện, không dùng làm bằng chứng cho dữ liệu |
| TC-DLY-021 | Tick ở `/daily` không hiện toast thành công; ở `/tasks` vẫn hiện | P2 · E2E<br>`@p2` | `A`. 1 việc `Review chapter 4` | (1) Tick ở `/daily`. (2) Mở `/tasks`, tick một việc | (1) Không có toast thành công nào hiện sau khi tick; `Đã hoàn thành 1/1 công việc` vẫn cập nhật. (2) Toast thành công hiện như cũ (hành vi hiện có của `/tasks` không đổi) | D9, R11, §8.3, §11 | **(phụ thuộc D9)**: mặc định spec là tắt toast ở trang này bằng tùy chọn `silent`. Kiểm tra có hay không có toast (số toast trong `ToastContainer`), **không** so chữ toast: chữ này cố định tiếng Việt (giới hạn đã biết, §11). Nếu D9 bị bác thì (1) có toast như các trang khác |

### 5.6. Mở, sửa, chia sẻ, chuyển project

| ID | Tên (hành vi mong đợi) | Ưu tiên · Tầng · Tag | Dữ liệu / tiền điều kiện | Các bước | Kết quả mong đợi | Tham chiếu | Ghi chú |
|---|---|---|---|---|---|---|---|
| TC-DLY-022 | Sửa bằng drawer có sẵn; dòng việc tối giản và không đổi vị trí | P1 · E2E<br>`@p1` | `A`. 3 việc `Review chapter 4`, `Write test plan`, `Gym`; `Write test plan` có hạn chót, mức ưu tiên khác mặc định và người được giao là A (API) | (1) Mở `/daily`. (2) Click tiêu đề `Write test plan`. (3) Đổi `Tên công việc` thành `Write test plan v2`, `Lưu thay đổi`. (4) Tải lại | (1) Dòng không hiển thị hạn chót, mức ưu tiên, avatar người được giao, nút hẹn giờ, chip trạng thái, nút xóa. (2) Drawer `Chỉnh sửa công việc` mở với `Tên công việc` = `Write test plan`. (3) Drawer đóng; dòng đổi tên, vẫn ở vị trí thứ 2; `0/3`. (4) Giữ nguyên thứ tự (theo ngày tạo, không theo lần sửa) | FR-7, §8.3, D15, FR-9 ("no delete button on the row") | Sửa hạn chót trong drawer thuộc module Task |
| TC-DLY-023 | Giao việc cho người khác (sau khi chuyển vào project): việc rời danh sách, Y giảm | P0 · E2E<br>`@p0` | `A`. A là owner project `Website`, B là thành viên (API). 2 việc cá nhân chưa giao `Review chapter 4`, `Write test plan` | (1) Mở `/daily` (`0/2`). (2) Mở `Review chapter 4`: `Dự án` = `Website`, thêm B vào `Người thực hiện` (giữ A), `Lưu thay đổi`. (3) Mở `/tasks/created` | (2) Drawer đóng; `Review chapter 4` biến khỏi Hôm nay; `Đã hoàn thành 0/1 công việc`. (3) `Review chapter 4` vẫn có ở `Đã tạo` | FR-1 AC 2, FR-10, §3.3, §9 luồng 3, §10 UI#7 | DT-5; "giao chỉ cho B" (DT-6) cùng kết quả, PHPUnit. Mời B qua API: gom vào một helper (mục 4.3) |
| TC-DLY-024 | Gỡ người khác khỏi việc: việc quay lại đúng ngày cũ | P1 · E2E<br>`@p1` | `A`. Như TC-023 sau bước (2) | (1) Từ `/tasks/created`, mở `Review chapter 4`, gỡ B khỏi `Người thực hiện`, `Lưu thay đổi`. (2) Mở `/daily` | (2) `Review chapter 4` có lại ở Hôm nay, đứng **trước** `Write test plan` (tạo trước), kèm chip `Website`; `0/2` | FR-1 AC 2, §3.3 | Spec §10 UI#7 không nói rõ màn mở drawer; việc đã rời `/daily` nên mở từ `/tasks/created` |
| TC-DLY-025 | Chỉ chuyển vào project (không giao ai): việc ở lại và hiện chip project | P1 · E2E<br>`@p1` | `A`. A là owner project `Website`. Việc cá nhân `Gym` chưa giao | (1) Mở `/daily`, mở `Gym`, đặt `Dự án` = `Website`, giữ nguyên người, `Lưu thay đổi`. (2) Bấm chip `Website` trên dòng | (1) `Gym` vẫn ở Hôm nay, `0/1`, có chip `Website`; trang project `Website` liệt kê `Gym`. (2) Chuyển tới trang `/projects/{id}` | FR-10, §3.3, §9 luồng 3, §10 UI#8 | **(phụ thuộc D12)**: mặc định không đổi drawer; nếu chọn phương án cảnh báo trong drawer thì thêm test case cho chữ cảnh báo. Việc không có project thì không có chip (đã kiểm tra ở TC-001) |
| TC-DLY-026 | Giao việc ở ngày cũ làm đổi X/Y của đúng ngày đó (hồi tố) | P2 · E2E<br>`@p2` | `D`. A là owner project `Website`, B thành viên (API). Tạo bằng API với đồng hồ thật 3 việc cá nhân T1 (đã hoàn thành), T2, T3 (chưa xong); rồi cài `page.clock` sang 10:00 giờ địa phương của ngày hôm sau, nên cả 3 việc ở thẻ "Hôm qua" | (1) Mở `/daily`, mở rộng thẻ Hôm qua (`1/3`). (2) Mở T1, đặt `Dự án` = `Website` và thêm B vào `Người thực hiện`, `Lưu thay đổi` | (2) T1 rời thẻ Hôm qua; thẻ này `Đã hoàn thành 0/2 công việc` (X và Y cùng giảm vì T1 đã xong); thẻ Hôm nay ảo không đổi | §3.3 (retroactive), R3, FR-1 AC 2 | Không cần `project_id` trong dữ liệu: chuyển project và giao người làm trong drawer như TC-023. Nếu cần nhiều ngày cũ thì dùng loại B |

### 5.7. Xóa

| ID | Tên (hành vi mong đợi) | Ưu tiên · Tầng · Tag | Dữ liệu / tiền điều kiện | Các bước | Kết quả mong đợi | Tham chiếu | Ghi chú |
|---|---|---|---|---|---|---|---|
| TC-DLY-027 | Xóa qua drawer: hủy thì giữ, đồng ý thì mất; xóa hết về trạng thái rỗng | P1 · E2E<br>`@p1` | `A`. 2 việc `Review chapter 4` (đã hoàn thành qua API), `Write test plan` | (1) Mở `/daily` (`1/2`), mở `Review chapter 4`, `Xoá công việc`; hộp thoại `Xoá công việc này?` → `Huỷ`. (2) `Xoá công việc` → `Xoá`. (3) Tải lại. (4) Xóa nốt `Write test plan` | (1) Hộp thoại đóng, dòng còn, `1/2`. (2) Dòng biến mất, `0/1` (X và Y cùng giảm vì việc đã xong). (3) Vẫn `0/1`. (4) Thẻ Hôm nay rỗng: hint `Hôm nay chưa có việc nào...`, `Chưa có công việc`, không có `progressbar`, không `NaN`/`0/0` | FR-9, FR-4, FR-11, §10 UI#5 | Xóa mềm kể cả sub-task do PHPUnit đã có. Không có màn khôi phục (R6): ghi nhận |
| TC-DLY-028 | Xóa việc cuối cùng của một ngày cũ: thẻ ngày biến mất | P1 · E2E<br>`@p1` | `D`. Tạo bằng API với đồng hồ thật 1 việc `Review chapter 4`; rồi cài `page.clock` sang 10:00 giờ địa phương của ngày hôm sau, nên việc đó là thẻ "Hôm qua" duy nhất | (1) Mở `/daily`, mở rộng thẻ Hôm qua, mở việc duy nhất, xóa (drawer, xác nhận) | Thẻ Hôm qua biến mất khỏi trang; chỉ còn thẻ Hôm nay ảo (`Chưa có công việc`) | FR-9, FR-3 | Nếu muốn kiểm tra thẻ ngày cũ còn lại không đổi khi xóa một ngày khác, cần hai ngày cũ: dùng loại B |

### 5.8. Hôm nay và nửa đêm

| ID | Tên (hành vi mong đợi) | Ưu tiên · Tầng · Tag | Dữ liệu / tiền điều kiện | Các bước | Kết quả mong đợi | Tham chiếu | Ghi chú |
|---|---|---|---|---|---|---|---|
| TC-DLY-029 | Qua nửa đêm: chip Hôm nay chuyển sang thẻ mới rỗng khi tab nhận `focus` hoặc `visibilitychange`; thẻ cũ thành Hôm qua và vẫn mở rộng | P1 · E2E<br>`@p1` | `D`. Tạo bằng API với đồng hồ thật 2 việc `Review chapter 4` (đã hoàn thành), `Write test plan` (ngày thật là N). `page.clock` cài ở 23:59 giờ địa phương của ngày N. Chạy hai lần: sự kiện `focus` của cửa sổ, rồi (test riêng, user mới) sự kiện `visibilitychange` của tài liệu | (1) Mở `/daily`. (2) Tua đồng hồ tới 00:01 ngày N+1 và phát sự kiện. (3) **Không thêm việc** | (1) Thẻ ngày N có chip `Hôm nay`, mở rộng, `Đã hoàn thành 1/2 công việc`. (2) Thẻ mới ngày N+1 ở trên cùng: chip `Hôm nay`, mở rộng, có ô thêm, hint rỗng, `Chưa có công việc`; thẻ ngày N có chip `Hôm qua`, **vẫn mở rộng** (các dòng còn hiện), vẫn `1/2`; chỉ còn 1 chip `Hôm nay` và 1 ô thêm | FR-12 AC, D22, §6.4, §10 UI#13 | Không thêm việc bằng giao diện sau khi tua đồng hồ vì server vẫn đóng dấu giờ thật (mục 4.2). Spec: không có bộ đếm giờ nào khác tính lại Hôm nay (chỉ `focus` và `visibilitychange`). Trạng thái từng thẻ qua nửa đêm khi người dùng đã tự thu gọn/mở rộng: TC-071. Biến thể P2 (loại B, vì cần ngày cố định): seed việc ngày 31/12/2026, đồng hồ 23:59 tới 01/01/2027 00:01, `Hôm qua` là `31/12/2026` và thẻ mới ghi `01/01/2027` |
| TC-DLY-070 | Hôm nay luôn đứng đầu; thẻ ngày sau hôm nay (đồng hồ máy chậm hơn server) đứng liền sau Hôm nay, trước các ngày cũ | P2 · E2E<br>`@p2` | `B`. `page.clock` 14/12/2026 10:00 giờ địa phương. Hai user riêng. User 1: seed 16/12 (1 việc), 14/12 (2 việc), 13/12 (1 việc), 10/12 (1 việc). User 2: như user 1 nhưng **không** có việc ngày 14/12 | (1) User 1 mở `/daily`. (2) User 2 mở `/daily` | (1) Thứ tự `data-date`: 2026-12-14, 2026-12-16, 2026-12-13, 2026-12-10. Chỉ 14/12 có chip `Hôm nay` và mở rộng; 16/12 không chip và thu gọn (`aria-expanded="false"`). (2) Thứ tự: thẻ Hôm nay ảo 2026-12-14 (chip, hint rỗng, `Chưa có công việc`), rồi 2026-12-16, 2026-12-13, 2026-12-10 | FR-2, D20, FR-12 (đoạn clock lệch), R2, §6.6 | Giả lập "đồng hồ máy chậm hơn server" bằng thẻ có `created_at` ở tương lai của trình duyệt. Seed phải nhận `created_at` bất kỳ (mục 4.4) |
| TC-DLY-071 | Qua nửa đêm: mỗi thẻ giữ trạng thái mở/thu gọn của mình; thẻ Hôm nay mới mở rộng và rỗng; chữ gõ dở ở ô cũ bị bỏ | P1 · E2E<br>`@p1` | `B`. Seed cho A: 14/12 (2 việc), 13/12 (1 việc), 12/12 (1 việc). `page.clock` cài ở 14/12/2026 23:59 giờ địa phương | (1) Mở `/daily`. (2) Gõ `Buy milk` vào ô thêm của thẻ Hôm nay (chưa Enter). (3) Thu gọn thẻ 14/12, mở rộng thẻ 13/12, để 12/12 thu gọn. (4) Tua đồng hồ tới 15/12 00:01 và phát `focus` | (4) Thẻ mới 15/12 ở trên cùng: chip `Hôm nay`, mở rộng, ô thêm **rỗng** (không có `Buy milk`; không có việc `Buy milk` được tạo). Thẻ 14/12 (chip `Hôm qua`) vẫn **thu gọn** (dòng ẩn, tiến độ vẫn hiện); thẻ 13/12 vẫn **mở rộng**; thẻ 12/12 vẫn thu gọn | FR-12, D22, §10 UI#13 | Bổ sung cho TC-029 (thẻ Hôm nay cũ vẫn mở rộng nếu người dùng chưa đụng tới). Không thêm việc bằng giao diện sau khi tua đồng hồ |

### 5.9. Múi giờ

> **Cập nhật 21/12/2026 (mục 0.1):** FE đã cố định múi giờ ứng dụng, `timezoneId` của trình duyệt không còn đổi ngày. TC-DLY-030 được **thay bằng TC-DLY-102** (mục 0.3); TC-DLY-031 và 032 **hủy**. Ba dòng dưới đây giữ lại để truy vết, **không viết thành test Playwright**.

| ID | Tên (hành vi mong đợi) | Ưu tiên · Tầng · Tag | Dữ liệu / tiền điều kiện | Các bước | Kết quả mong đợi | Tham chiếu | Ghi chú |
|---|---|---|---|---|---|---|---|
| TC-DLY-030 | **[Thay bằng TC-DLY-102]** Mốc nửa đêm ở UTC+7: `16:59:59Z` và `17:00:00Z` là hai ngày; ở UTC là một ngày | P0 · E2E<br>`@p0` | `B`. `page.clock` 14/12/2026 10:00 địa phương. Seed cho A: `Late task` lúc `2026-12-10 16:59:59` UTC; `Early task` lúc `2026-12-10 17:00:00` UTC. Chạy hai lần: `timezoneId: 'Asia/Ho_Chi_Minh'` và `'UTC'` (user và dữ liệu riêng từng lần) | (1) Mở `/daily` ở mỗi múi giờ | `Asia/Ho_Chi_Minh`: hai thẻ liền kề `10/12/2026` (có `Late task`) và `11/12/2026` (có `Early task`). `UTC`: một thẻ `10/12/2026` có cả hai việc. `data-date` đúng từng thẻ | §6, FR-2, R1, §10 UI#10 | Kiểm tra FE gửi `utc_offset` đúng và BE áp đúng; logic cắt ngày và biên giá trị ở PHPUnit TC-051 |
| TC-DLY-031 | **[Hủy 21/12/2026]** Offset âm: `America/Bogota` (UTC−5) | P1 · E2E<br>`@p1` | `B`. Seed cho A: `Late task` lúc `2026-12-11 04:59:59` UTC; `Early task` lúc `2026-12-11 05:00:00` UTC. Chạy `America/Bogota` và `UTC` | (1) Mở `/daily` | `America/Bogota`: hai thẻ liền kề `10/12/2026` (`Late task`) và `11/12/2026` (`Early task`). `UTC`: một thẻ `11/12/2026` | §6 (local = UTC + offset) | Bắt lỗi nhầm dấu: nếu tính ngược dấu, cả hai cặp mốc (TC-030, 031) cùng rơi vào một ngày và test fail |
| TC-DLY-032 | **[Hủy 21/12/2026]** Offset lớn nhất +14: `Pacific/Kiritimati` | P2 · E2E<br>`@p2` | `B`. Seed cho A: `Late task` lúc `2026-12-10 09:59:59` UTC; `Early task` lúc `2026-12-10 10:00:00` UTC. `timezoneId: 'Pacific/Kiritimati'` | (1) Mở `/daily` | Trang tải bình thường (FE gửi 840, BE chấp nhận, không 422); hai thẻ liền kề `10/12/2026` (`Late task`) và `11/12/2026` (`Early task`) | §5.1 (`between:-840,840`), §6 | Không có múi giờ thật ở −840 (thấp nhất −12:00 = −720): biên −840 chỉ ở PHPUnit TC-051 |

### 5.10. Phân trang

| ID | Tên (hành vi mong đợi) | Ưu tiên · Tầng · Tag | Dữ liệu / tiền điều kiện | Các bước | Kết quả mong đợi | Tham chiếu | Ghi chú |
|---|---|---|---|---|---|---|---|
| TC-DLY-033 | Đúng 14 ngày có việc: không có nút "Tải thêm ngày cũ hơn" | P1 · E2E<br>`@p1` | `B`. `page.clock` 14/12/2026 10:00. Seed cho A 14 ngày, mỗi ngày 1 việc, **cách quãng 2 ngày**: 13/12, 11/12, 09/12, 07/12, 05/12, 03/12, 01/12, 29/11, 27/11, 25/11, 23/11, 21/11, 19/11, 17/11 | (1) Mở `/daily` | 15 thẻ `daily-day` (Hôm nay ảo + 14 ngày) theo `data-date` giảm dần; không có thẻ cho ngày trống; **không** có nút | FR-2 AC (14 ngày), §10 UI#12 | |
| TC-DLY-034 | 15 ngày: có nút, bấm thêm 1 ngày rồi nút ẩn | P1 · E2E<br>`@p1` | `B`. Như TC-033 thêm 15/11 | (1) Mở `/daily`. (2) Bấm `Tải thêm ngày cũ hơn` | (1) 15 thẻ, có nút. (2) 16 thẻ, thẻ cuối `data-date` 2026-11-15 (thu gọn), nút ẩn, `data-date` giảm dần và không trùng | FR-2 AC, §10 UI#12 | Spec dùng 20 ngày (14 + 6); 15 là biên nhỏ nhất và đủ đi qua đường "trang 2 chưa đầy". 20 ngày: PHPUnit TC-053 |
| TC-DLY-035 | Sau khi tải thêm, tick ở thẻ trang 2: cả hai trang được làm mới, không trùng thẻ | P1 · E2E<br>`@p1` | `B`. Như TC-034 thêm 13/11 (16 ngày) | (1) Bấm `Tải thêm ngày cũ hơn`. (2) Mở rộng thẻ 15/11, tick việc của thẻ | (2) Thẻ 15/11 `Đã hoàn thành 1/1 công việc` (kiểu thành công); tổng 17 thẻ (Hôm nay ảo + 16); mỗi `data-date` đúng một lần; nút vẫn ẩn | FR-2, §8.3 | `useInfiniteQuery` lần đầu dùng trong dự án; mọi tick làm mới khóa `['tasks', ...]` gồm cả trang đã tải |
| TC-DLY-036 | Xóa ngày cuối của trang 1 sau khi đã tải trang 2: không trùng, không mất ngày | P2 · E2E<br>`@p2` | `B`. Như TC-035 (16 ngày) | (1) Bấm `Tải thêm ngày cũ hơn`. (2) Xóa việc duy nhất của ngày thứ 14 (17/11) qua drawer | Còn 15 ngày có việc (+ Hôm nay ảo), mỗi `data-date` đúng một lần, không mất ngày nào, nút ẩn | FR-2, FR-9 | **Đề xuất** theo suy luận: rủi ro con trỏ `before` khi trang 1 co lại. Chưa chắc là lỗi, dev xác nhận cách làm mới nhiều trang |

### 5.11. Trạng thái rỗng, tải, lỗi

Trạng thái rỗng đã có ở TC-003 và TC-027.

| ID | Tên (hành vi mong đợi) | Ưu tiên · Tầng · Tag | Dữ liệu / tiền điều kiện | Các bước | Kết quả mong đợi | Tham chiếu | Ghi chú |
|---|---|---|---|---|---|---|---|
| TC-DLY-037 | Lỗi tải danh sách: hiện alert, bấm Thử lại thì tải được | P1 · E2E<br>`@p1` | `A`. 1 việc `Review chapter 4`. `page.route` trả 500 cho `GET .../task/daily` ở lần đầu | (1) Mở `/daily`. (2) Bỏ chặn, bấm `Thử lại` | (1) `LoadError` có sẵn thay cho các thẻ: `alert` với chữ `Không tải được danh sách công việc.` và nút `Thử lại`; chưa có thẻ ngày. (2) Thẻ Hôm nay có `Review chapter 4`, `Đã hoàn thành 0/1 công việc` | FR-11, D17, §8.3, §8.4, §10 UI#18 | D17: dùng nguyên `LoadError` của `tasks.personal`, không có khóa `daily.loadError`/`daily.retry`. Mock chỉ ép lỗi giao diện |
| TC-DLY-072 | "Tải thêm ngày cũ hơn" bị lỗi: thẻ đã tải giữ nguyên, `LoadError` thay cho nút, Thử lại tải được, không có toast | P1 · E2E<br>`@p1` | `B`. `page.clock` 14/12/2026 10:00. Seed cho A 15 ngày, mỗi ngày 1 việc, cách quãng 2 ngày: dữ liệu của TC-034 (14 ngày của TC-033 cộng 15/11) | (1) Mở `/daily` (14 thẻ + Hôm nay ảo, có nút). (2) Chặn lần gọi `task/daily` kế tiếp (`page.route` abort hoặc 500, chỉ để ép lỗi), bấm `Tải thêm ngày cũ hơn`. (3) Bỏ chặn, bấm `Thử lại` | (2) 15 thẻ đã tải vẫn còn nguyên; nút `Tải thêm ngày cũ hơn` biến mất, thay bằng `LoadError` (`alert` `Không tải được danh sách công việc.` và `Thử lại`) ngay dưới thẻ cuối; **không** có toast. (3) Thêm thẻ 15/11 (16 thẻ gồm Hôm nay ảo), `LoadError` và nút đều ẩn | FR-2 (đoạn cuối), FR-11, D17, §10 UI#18 | Spec §10 UI#18 ghi "with 14 seeded days" nhưng đúng 14 ngày thì không có nút (FR-2): cần từ 15 ngày (mục 8, O4). Lần gọi cần chặn là lần gọi thứ hai tới `task/daily` (khác lần đầu bởi `before` hoặc `limit`, tùy cách FE cài) |
| TC-DLY-038 | Đang tải: hiện trạng thái đang tải (`daily-loading`) rồi được thay bằng dữ liệu | P2 · E2E<br>`@p2` | `A`. 1 việc. Làm chậm `GET .../task/daily` 1–2 giây | (1) Mở `/daily` | Trong lúc chờ: `daily-loading` hiện, chưa có thẻ ngày thật; sau đó `daily-loading` biến mất và thẻ có dữ liệu hiện ra | FR-11, §7 (hook `daily-loading`), D24 | Kế hoạch PM (Scope review) đề nghị bỏ skeleton và dùng `TaskLoader` của trang, trong khi spec FR-11 và §7 vẫn đòi `daily-loading` (mục 8, O2): test này theo spec, bỏ nếu spec đổi. Tự động hóa sau cùng |

### 5.12. i18n

| ID | Tên (hành vi mong đợi) | Ưu tiên · Tầng · Tag | Dữ liệu / tiền điều kiện | Các bước | Kết quả mong đợi | Tham chiếu | Ghi chú |
|---|---|---|---|---|---|---|---|
| TC-DLY-039 | Sang `en`: mọi chữ `daily.*` đổi, số liệu và ngày giữ nguyên | P1 · E2E<br>`@i18n @p1` | `A`. User mới. `locale: 'en-US'` hoặc mở `/en/daily` | (1) Mở `/en/daily`. (2) Gõ `Gym`, Enter. (3) Dán 2 dòng `Review chapter 4`, `Write test plan`. (4) Tick cả 3 việc. (5) Chuyển về `vi` bằng bộ chọn ngôn ngữ | (1) Sidebar `Daily to-dos`; tiêu đề `Daily to-dos`; hint `Tasks you created and have not assigned to anyone else, by the day you created them.`; chip `Today`; ô nhãn `Add a task`, placeholder `Add a task and press Enter. Paste several lines to add many`; `Nothing planned for today yet. Add a task or paste a list (one task per line).`; `No tasks yet`. (2) `Completed 0 of 1 tasks` (câu cố định, không số nhiều: D23) và không có thông báo. (3) Thông báo `Added 2 tasks`; `Completed 0 of 3 tasks`. (4) `Completed 3 of 3 tasks`, biểu tượng `daily-all-done` có tên `All done`. (5) Chữ vi trở lại (`Đã hoàn thành 3/3 công việc`, `Việc hằng ngày`), tiêu đề việc và số liệu giữ nguyên; ngày luôn `DD/MM/YYYY` | §7 i18n, §8.4, D23, §10 UI#16, §11 | Chip `Yesterday` kiểm tra ở TC-007 (chạy lại ở `en`). Chỉ kiểm tra chữ khóa `daily.*` và `common.daily`; **không** kiểm tra chữ toast (tick, lưu, xóa) và nhãn trạng thái trong drawer vì chúng cố định ngôn ngữ (§11). `Completed 0 of 1 tasks` là nợ câu chữ đã biết: nếu BA đổi sang số nhiều thì sửa mong đợi |

### 5.13. Mobile

| ID | Tên (hành vi mong đợi) | Ưu tiên · Tầng · Tag | Dữ liệu / tiền điều kiện | Các bước | Kết quả mong đợi | Tham chiếu | Ghi chú |
|---|---|---|---|---|---|---|---|
| TC-DLY-040 | Mobile 360 px: thêm, dán, tick dùng được và không tràn ngang | P1 · E2E<br>`@mobile @p1` | `A`. User mới có 1 việc `Review chapter 4` (API). Viewport 360 × 740 | (1) Mở `/daily`. (2) Thêm `Gym`, Enter. (3) Dán 2 dòng `Write test plan`, `Answer questions`. (4) Tick `Gym`. (5) Mở một việc rồi đóng drawer | (1) Thẻ chiếm trọn bề ngang; trang không cuộn ngang (`scrollWidth` ≤ `clientWidth`); header với tiến độ không bị cắt hay chồng chữ. (2)(3)(4) Hoạt động như desktop: `Đã hoàn thành 1/4 công việc`. (5) Drawer mở toàn màn hình rồi đóng được | §7 (responsive), §10 UI#19 | Strategy dùng 1 thiết bị (ví dụ Pixel 5, rộng 393 px); spec nói 360 px nên đặt viewport 360 riêng cho test này (đề xuất). Drawer toàn màn hình ở viewport hẹp là hiện trạng `TaskDialog` |

### 5.14. Quyền riêng tư

| ID | Tên (hành vi mong đợi) | Ưu tiên · Tầng · Tag | Dữ liệu / tiền điều kiện | Các bước | Kết quả mong đợi | Tham chiếu | Ghi chú |
|---|---|---|---|---|---|---|---|
| TC-DLY-041 | User B không thấy việc của A; việc A giao cho B không vào `/daily` của B | P0 · E2E<br>`@p0` | `A`. A có `Review chapter 4` (không giao) và `Write test plan` (trong project `Website` của A, giao B; B là thành viên). B là user mới | (1) B mở `/daily`. (2) B mở `/tasks/assigned` | (1) Thẻ Hôm nay ảo rỗng, `Chưa có công việc`; không có tiêu đề nào của A. (2) `Write test plan` có trong `Được giao` của B (hiện trạng) nhưng không ở `/daily` | FR-13 AC, FR-1 (DT-9), §10 UI#15 | `403` khi B gọi `update-complete`/`PUT`/`DELETE` việc của A **đã có PHPUnit** (`TaskAuthorizationTest`): không lặp lại ở E2E (spec §10 UI#15 và FR-13 AC cũng đã bỏ ca này, mục 8) |
| TC-DLY-042 | Chưa đăng nhập vào `/daily` bị chuyển về trang đăng nhập | P2 · E2E<br>`@p2` | Không có cookie `access_token` | (1) Mở `/daily` | Chuyển tới `/vi/login` | §8.1, FR-13 | Middleware chung đã có; 1 ca xác nhận route mới không nằm trong danh sách public |

### 5.15. Điều hướng sidebar

| ID | Tên (hành vi mong đợi) | Ưu tiên · Tầng · Tag | Dữ liệu / tiền điều kiện | Các bước | Kết quả mong đợi | Tham chiếu | Ghi chú |
|---|---|---|---|---|---|---|---|
| TC-DLY-043 | Mục "Việc hằng ngày" nằm giữa Bảng điều khiển và Công việc, được chọn khi ở `/daily` | P1 · E2E<br>`@p1` | `A`. User mới, đã đăng nhập | (1) Mở `/`. (2) Bấm mục `Việc hằng ngày`. (3) Thu gọn sidebar, rê chuột vào biểu tượng | (1) Mục cấp 1 theo thứ tự: `Bảng điều khiển`, `Việc hằng ngày`, `Công việc`, `Cài đặt`. (2) URL `/vi/daily`, mục có `aria-current="page"` (các mục khác không có thuộc tính này). (3) Tooltip `Việc hằng ngày`. Ở `en`: `Daily to-dos` | §8.1, §7 (hook), D24, §10 UI#19 | `aria-current` được thêm cho mục mới; `Sidebar.tsx` hiện không đặt nó cho mục nào, nên đừng kiểm tra nó ở mục cũ. Nút thu gọn sidebar: xác nhận khi viết |

### 5.16. Nhất quán với Dashboard và `/tasks`

| ID | Tên (hành vi mong đợi) | Ưu tiên · Tầng · Tag | Dữ liệu / tiền điều kiện | Các bước | Kết quả mong đợi | Tham chiếu | Ghi chú |
|---|---|---|---|---|---|---|---|
| TC-DLY-044 | Việc hằng ngày là Task thường: Dashboard và `/tasks*` tính chung | P2 · E2E<br>`@p2` | `A`. User mới có 1 việc nền `Review chapter 4` tạo bằng API (chưa giao, chưa xong) | (1) Mở `/` (Bảng điều khiển): ghi lại `Tổng công việc`. (2) Mở `/daily`, dán 4 dòng, tick 1 việc. (3) Tải mới `/`. (4) Mở `/tasks/created`, `/tasks/assigned`, `/tasks/completed` | (1) `Tổng công việc` = 1, `Đã hoàn thành` = 0. (3) `Tổng công việc` = 5, `Đã hoàn thành` = 1. (4) 4 việc mới có ở `Đã tạo`; 3 việc chưa xong có ở `Được giao` (việc dán được giao cho chính mình); việc đã tick có ở `Đã hoàn thành` | §3.2, R5, F1, §10 UI#17 | Chiều ngược lại (việc tạo ở `/tasks` hiện ở `/daily`) đã nằm trong TC-001. Dùng tải mới `/` để không phụ thuộc cache. Số API ở PHPUnit TC-060. Kế hoạch PM (T16) đề nghị bỏ kịch bản spec #17 khỏi E2E (PHPUnit đã phủ): test lead quyết định |

### 5.17. Thủ công

| ID | Tên (hành vi mong đợi) | Ưu tiên · Tầng · Tag | Dữ liệu / tiền điều kiện | Các bước | Kết quả mong đợi | Tham chiếu | Ghi chú |
|---|---|---|---|---|---|---|---|
| TC-DLY-045 | Enter khi đang gõ tiếng Việt (Telex) không gửi việc | P1 · Thủ công | Bộ gõ Telex hoặc VNI (Windows hoặc macOS), Chromium, Firefox, Safari | (1) Focus ô thêm. (2) Gõ `Tooi ddang hoc5` (Telex ra `Tôi đang học`) và nhấn Enter **khi chữ cuối còn gạch chân** (đang soạn). (3) Nhấn Enter lần nữa khi đã chốt chữ | (2) Không tạo việc, chữ còn trong ô. (3) Tạo 1 việc với tiêu đề đã chốt (có dấu) | FR-5 ("Enter is ignored while an IME composition is active"), §10 UI#20 | Playwright không mô phỏng IME thật. Có thể thêm test tự động ở mức nhánh code bằng `compositionstart` + `keydown` Enter có `isComposing`, nhưng không thay thế thủ công |
| TC-DLY-046 | Dán thật từ Notion, Google Docs, Markdown ở 3 trình duyệt | P1 · Thủ công | Notion: danh sách gạch đầu dòng, danh sách đánh số (có mục từ 10 trở lên), danh sách có ô tick; trình duyệt Chromium, Firefox, Safari | (1) Sao chép trong nguồn, dán vào ô thêm. (2) Dán thử 1 dòng và 1 dòng kèm ngắt dòng cuối | (1) Mỗi dòng một việc, ký hiệu bị bỏ như TC-013 và TC-018, tối đa 50 dòng sau khi làm sạch. (2) Ghi lại hành vi từng trình duyệt | FR-6, §1 (thói quen Notion), TC-015 | Ghi lại ký hiệu Notion thực tế sinh ra (`-`, `•`, `1.`, `10.`, `[ ]`...) và đối chiếu với quy tắc D18; FE tự chèn bản đã làm sạch tại con trỏ nên hành vi ngắt dòng ở ô một dòng không còn do trình duyệt quyết định, nhưng vẫn kiểm tra cả 3 trình duyệt (vị trí con trỏ, thao tác hoàn tác của trình duyệt) |
| TC-DLY-047 | Dùng thử trọn một ngày (khám phá) | P2 · Thủ công | User thật dùng 12–20 việc mỗi ngày nhiều ngày | (1) Sáng dán danh sách. (2) Tick trong ngày. (3) Giữ tab mở qua nửa đêm thật rồi quay lại. (4) Xem ngày hôm qua, tick việc quên, sửa, xóa. (5) Chia sẻ một việc sang project | Ghi nhận: mật độ hiển thị, màu thành công và viền thẻ Hôm nay, dễ tìm việc ở ngày cũ, dòng gợi ý có giúp hiểu "việc biến mất" sau khi giao, thông báo; tab mở qua đêm: theo spec chỉ `focus` hoặc `visibilitychange` mới tính lại Hôm nay (không có bộ đếm giờ), nên thử cả khi vẫn dùng tab liên tục qua nửa đêm | FR-11, FR-12, D22, R2, R3 | Khám phá: không có mong đợi cố định |

### 5.18. Đề xuất PHPUnit cho dev

Chỉ liệt kê ở dạng đề xuất, theo spec §10 (khối Backend). Cột cuối đối chiếu test hiện có.

| ID | Đề xuất kiểm tra | Ưu tiên · Tầng | Tham chiếu | Đối chiếu test hiện có |
|---|---|---|---|---|
| TC-DLY-048 | `GET` và `POST /api/task/daily` không token: 401 | P1 · PHPUnit | FR-13, §10 BE | `PersonalTaskTest::test_requires_authentication` chỉ có 3 route cũ |
| TC-DLY-049 | Ma trận phạm vi DT-1 đến DT-10: chỉ (a), (b), (c) được liệt kê, `total` = 3; ngày chỉ có việc bị loại thì không xuất hiện | P0 · PHPUnit | FR-1 AC 1, §3.3 | Chưa có; DT-10 là đề xuất thêm. Người được giao đã xóa mềm (DT-11 đến 13): TC-075 |
| TC-DLY-050 | Hồi tố: giao B (sau khi chuyển vào project) đổi `total`/`done`; gỡ B trả lại; xóa làm mất; chuyển project không giao người khác thì giữ; chuyển kèm người khác thì loại | P0 · PHPUnit | FR-1 AC 2, §3.3 | `TaskAssignmentTest` phủ luật giao và chuyển, chưa nhìn qua feed |
| TC-DLY-051 | `utc_offset`: mặc định 0, `420`, `-300`; mốc `16:59:59`/`17:00:00` UTC với `420` ở hai ngày; `840` và `-840` hợp lệ; `841`, `-841`, `abc` → 422; thêm `330` (UTC+5:30, đề xuất) | P0 · PHPUnit | §6, §5.1 | `DashboardTest::test_rejects_invalid_utc_offset` là mẫu |
| TC-DLY-052 | `total`/`done`: sub-task không tính; In Progress chỉ vào `total`; dòng có `sub_tasks_count`, `sub_tasks_done_count`; **hình dạng dòng** đúng các trường ở §5.1 (`formatTaskData` cộng `project`, `creator`, `parent`) và **không có** `is_overdue`, `due_bucket`, `completed_at`, `is_late` | P1 · PHPUnit | FR-4, §5.1, §10 BE | `SubTaskTest::test_progress_counts_...` cho view khác |
| TC-DLY-053 | Phân trang: 20 ngày → 14 + `next_before`; `before=` → 6 và `next_before` null; đúng 14 → null; ngày thưa; `limit` 0, 61, `before` sai → 422 (đề xuất thêm `limit` 1 và 60 hợp lệ); với hơn 1.000 việc giữa con trỏ và cuối trang (chèn hàng loạt) vẫn đúng ngày và số đếm | P1 · PHPUnit | FR-2, §5.1, §10 BE | Chưa có. Biên chunk: TC-076 |
| TC-DLY-054 | Thứ tự trong ngày: `created_at` tăng dần rồi `id`; lô tạo hàng loạt giữ thứ tự dòng (`id` tăng dần) | P1 · PHPUnit | §5.1, D10 | Chưa có. Chuyện `created_at` trùng: TC-078 |
| TC-DLY-055 | Giới hạn số truy vấn (không tính xác thực): với `r` dưới 1.000 feed chạy tối đa 7 truy vấn cho 14 ngày có nhiều việc, sub-task, project, và số này **không đổi** khi số việc mỗi ngày tăng gấp đôi; với `r` khoảng 2.500 số truy vấn tăng đúng bằng số chunk A thêm vào (`ceil(r / 1000) + 6`) | P1 · PHPUnit | §6.3, §7, §10 BE, D16, R4 | Chưa có. Thay cho bản cũ "không đổi theo số việc" (không còn đúng khi `r` vượt 1.000) |
| TC-DLY-056 | `tasks` có index `(created_by, created_at)` | P2 · PHPUnit | §3.4, §10 BE | **(phụ thuộc D5)**: chỉ khi D5 được chọn; hoãn D5 thì bỏ dòng này, không test nào khác đổi. Chưa có |
| TC-DLY-057 | Tạo hàng loạt: 201; mỗi việc `project_id` null, TODO, giao riêng người tạo, `position` 0, không hạn, không mô tả, `created_by` là người đăng nhập, `completed_at` null, không có sub-task hay file đính kèm; `id` tăng dần theo dòng và `created_at` **không giảm**; tiêu đề được trim, giữ tiếng Việt và emoji; response cùng dạng với feed | P0 · PHPUnit | §5.2, §10 BE | `TaskTest::test_can_create_task` (endpoint khác) |
| TC-DLY-058 | Tạo hàng loạt: 422 và **không tạo gì** khi `titles` thiếu, rỗng hoặc không phải mảng, có 51 tiêu đề, phần tử không phải chuỗi, tiêu đề 256 ký tự (255 hợp lệ) | P0 · PHPUnit | §5.2, §10 BE | Chưa có. Lỗi theo từng dòng (`titles.N`): TC-077 |
| TC-DLY-059 | `created_at`, `created_by`, `project_id`, `user_ids` (và trường khác) gửi lên bị bỏ qua | P1 · PHPUnit | §5.2, §6.1, §10 BE | Chưa có |
| TC-DLY-060 | Hiệu ứng phụ chấp nhận: việc mới tính vào `GET /api/dashboard` `stats.total`, có trong `task/created` và `task/assigned` | P2 · PHPUnit | §3.2, R5 | `DashboardTest::test_stats_only_count_...` là mẫu |
| TC-DLY-061 | `created_at` không đổi sau `PUT`, `PATCH`, `update-complete` | P1 · PHPUnit | §6, §10 BE | Chưa có |
| TC-DLY-062 | Riêng tư: feed của B không có việc của A; tạo hàng loạt của B không chạm dữ liệu của A | P0 · PHPUnit | FR-13, §10 BE | `TaskAuthorizationTest::test_stranger_gets_403_on_every_task_endpoint` đã có 403 cho `update-complete`/`PUT`/`DELETE`: **không lặp lại**, chỉ thêm phần feed và tạo hàng loạt |
| TC-DLY-063 | Xóa project: việc tạo trong project mà chưa giao vẫn ở feed với `project` null; việc có người khác được giao vẫn bị loại (đề xuất) | P2 · PHPUnit | §3.3 (project không ảnh hưởng) | `ProjectTest` đã có phần xóa project giữ task |
| TC-DLY-074 | `createDaily` tất cả hoặc không: khi một lần `TaskService::create()` giữa lô lỗi (ví dụ lần thứ 3 trong 5 tiêu đề, dùng đối tượng giả của `TaskService` chỉ trong test PHPUnit này), **không việc nào của lô còn lại** (savepoint lùi cả các việc đã tạo), phản hồi là lỗi, dữ liệu khác không đổi | P0 · PHPUnit | §5.2, D6, R10, §10 BE | Chưa có. Khác TC-058/077: ở đó lỗi do validation trước khi tạo, ở đây lỗi xảy ra **sau khi** đã tạo vài việc |
| TC-DLY-075 | Người được giao đã xóa mềm không tính là "người khác": việc chỉ giao cho người đã xóa mềm **được liệt kê**; việc giao cho tôi và người đã xóa mềm **được liệt kê**; việc giao cho tôi và người đang hoạt động thì không; dòng `task_user` có `deleted_at` khác null (ghi thẳng, app không làm vậy) vẫn tính là người được giao | P1 · PHPUnit | §3.3, D19, §10 BE (DT-11 đến 13) | Chưa có; `UserTest` đã có xóa mềm user (`assertSoftDeleted`) nhưng chưa nhìn qua feed |
| TC-DLY-076 | Biên chunk của bước A (K = 1.000): đúng 1.000 và 1.001 việc thuộc phạm vi; một ngày trải qua biên chunk (các dòng cuối chunk và đầu chunk cùng ngày); có `before` với nhiều việc cũ hơn; kết quả ngày, `total`, `done`, `next_before` đều đúng | P1 · PHPUnit | §6.3, D16, §10 BE | Chưa có. Số truy vấn theo `r`: TC-055 |
| TC-DLY-077 | Tạo hàng loạt: một tiêu đề **rỗng sau khi trim** hoặc **256 ký tự** ở giữa lô → 422 cho **cả yêu cầu**, lỗi nêu đúng `titles.N`, không tạo việc nào (FE không bao giờ gửi các ca này, nên chỉ BE kiểm tra) | P1 · PHPUnit | §5.2, FR-6 ("Length"), §10 BE | Chưa có. Tách khỏi TC-058 (hình dạng và giới hạn của `titles`) |
| TC-DLY-078 | `created_at` đóng dấu theo từng lần chèn: dưới `travelTo` mọi việc của lô có cùng `created_at` (chỉ khẳng định "trùng" ở đây); không dùng `travelTo` thì `created_at` không giảm và `id` tăng dần, kể cả khi lô vắt qua ranh giới giây; feed vẫn trả đúng thứ tự dòng | P2 · PHPUnit | §5.2, D10, §10 BE | Chưa có. Spec: trùng giây là phổ biến nhưng **không đảm bảo** |

### 5.19. Tổng hợp số test case

| Tầng | P0 | P1 | P2 | Tổng |
|---|:-:|:-:|:-:|:-:|
| E2E (TC-001 đến 044 và 064 đến 073) | 9 | 31 | 14 | 54 |
| Thủ công (TC-045 đến 047) | 0 | 2 | 1 | 3 |
| PHPUnit đề xuất (TC-048 đến 063 và 074 đến 078) | 7 | 10 | 4 | 21 |
| **Tổng** | 16 | 43 | 19 | 78 |

E2E P0: 001, 003, 004, 005, 009, 012, 023, 030, 041. Tag `@smoke` (chạy ở cả 3 trình duyệt): 003, 004, 012. Tag `@i18n`: 007 (chạy lại ở `en`), 039. Tag `@mobile`: 040.

Theo loại dữ liệu (mục 4.2): loại **B** (cần seed) có 8 test case (sau mục 0.1): 007, 033 đến 036, 070, 071, 072; loại **D** (đồng hồ thật rồi dời đồng hồ trình duyệt, không cần seed) có 6 (thêm 104 sau mục 0.3): 008, 026, 028, 029, 069, 104; còn lại là loại **A**.

Thay đổi so với bản đầu, do spec chốt D16 đến D24: TC-011 từ P2 lên P1 (đã là AC); TC-018 từ P2 lên P1 và từ "chờ làm rõ" thành mong đợi theo spec; TC-017 từ P1 xuống P2 (FE đã chặn nên chỉ còn ca giả lập 422); TC-055 đổi nội dung (giới hạn truy vấn theo `r`); TC-008, 026, 028, 029 chuyển từ loại B sang D; thêm TC-064 đến 078.

### 5.20. Vòng 2 (phản hồi của chủ sản phẩm 15/12/2026)

Bổ sung theo spec FR-14 đến FR-18: tìm và lọc ngày, sửa tiêu đề tại chỗ, nút chi tiết khi hover, ô thêm nhiều dòng, nút timer, bố cục hai cột. Các test case dưới đây **chưa chạy trên hệ thống thật**; số thứ tự nối tiếp mục 5.19.

| ID | Tên (hành vi mong đợi) | Ưu tiên · Tầng · Tag | Dữ liệu / tiền điều kiện | Các bước | Kết quả mong đợi | Tham chiếu | Ghi chú |
|---|---|---|---|---|---|---|---|
| TC-DLY-079 | Tìm theo tiêu đề thu hẹp danh sách và tiến độ ngày, xóa bộ lọc trả lại như cũ | P1 · E2E<br>`@p1` | `A`. 3 việc hôm nay (API): `Learn K6`, `Gym`, `k6 again`; tick `Gym` | (1) Mở `/daily`, gõ `k6` vào ô tìm (chờ ~300 ms). (2) Bấm `Xóa bộ lọc` | (1) Còn 2 dòng `Learn K6`, `k6 again`; thẻ Hôm nay ghi `Đã hoàn thành 0/2 công việc` (chỉ đếm việc khớp); có dòng gợi ý đang lọc; không có ô thêm việc. (2) Ô tìm rỗng, đủ 3 dòng, `1/3`, ô thêm việc xuất hiện lại | FR-14, D25 | Tìm chữ hoa/thường không phân biệt (theo collation DB); chỉ tìm trong tiêu đề, không tìm trong mô tả |
| TC-DLY-080 | Tìm không có kết quả hiện thông báo; ký tự `%` và `_` được hiểu đúng nghĩa | P2 · E2E<br>`@p2` | `A`. 2 việc hôm nay: `100% done`, `100 items` | (1) Gõ `0%`. (2) Gõ `_`. (3) Gõ `zzz` | (1) Chỉ `100% done`. (2) Không có việc nào, thấy `Không có công việc nào khớp với bộ lọc.` (`daily-no-results`), không có thẻ Hôm nay rỗng. (3) Giống (2) | FR-14 | Ca `%`/`_` đã có test BE (TC-DLY-094); E2E chỉ cần một ca đại diện |
| TC-DLY-081 | Lọc theo khoảng ngày (gồm cả hai đầu) chỉ liệt kê các ngày trong khoảng | P1 · E2E<br>`@p1` | Loại **B** (cần seed): việc ở 10/12, 11/12, 12/12, 13/12 và hôm nay | (1) Chọn `Từ ngày` 11/12 và `Đến ngày` 12/12. (2) Chọn `Từ ngày` = `Đến ngày` = 13/12. (3) Xóa bộ lọc | (1) Chỉ 2 thẻ 12/12 và 11/12, đều mở sẵn. (2) Chỉ thẻ 13/12. (3) Thẻ Hôm nay và các ngày cũ trở lại, ngày cũ thu gọn | FR-14, D26 | Phụ thuộc helper seed (mục 4.4). Có thể kết hợp tìm chữ và khoảng ngày |
| TC-DLY-082 | `Đến ngày` trước `Từ ngày` báo lỗi tại ô và không gửi lọc | P2 · E2E<br>`@p2` | `A`. 1 việc hôm nay | (1) Chọn `Từ ngày` 14/12 rồi `Đến ngày` 10/12. (2) Sửa `Đến ngày` thành 15/12 | (1) Thấy `Ngày kết thúc phải sau hoặc bằng ngày bắt đầu`; không có request `task/daily` kèm `from`/`to`; danh sách như chưa lọc. (2) Hết lỗi, lọc có hiệu lực | FR-14 | Chặn request bằng `page.waitForRequest`/theo dõi, không chặn phản hồi |
| TC-DLY-083 | Đang lọc thì không có ô thêm việc; thẻ Hôm nay không khớp thì không hiện | P2 · E2E<br>`@p2` | `A`. 1 việc hôm nay `Gym` | (1) Gõ `zzz`. (2) Gõ `Gym` | (1) Không có thẻ Hôm nay, không có ô thêm việc. (2) Thẻ Hôm nay chỉ có `Gym`, mở sẵn, không có ô thêm việc | FR-14 |  |
| TC-DLY-084 | Bấm tiêu đề để sửa tại chỗ: Enter lưu, drawer không mở | P0 · E2E<br>`@p0` | `A`. 2 việc hôm nay: `Review chapter 4`, `Gym` | (1) Bấm tiêu đề `Gym`: thấy ô sửa, chữ được chọn sẵn. (2) Gõ `Gym 7am`, Enter. (3) Tải lại trang | (1) Có `daily-title-input`, drawer chưa mở. (2) Dòng ghi `Gym 7am`; không có toast thành công; thứ tự dòng không đổi; tiến độ không đổi. (3) Vẫn `Gym 7am` | FR-15, D27 | Lưu bằng `PATCH tasks/{id}`; hỏi chủ sản phẩm có cần toast thành công không (hiện không có) |
| TC-DLY-085 | Sửa tại chỗ: Esc hủy, rỗng hoặc không đổi giữ nguyên, click ra ngoài thì lưu | P1 · E2E<br>`@p1` | `A`. 1 việc `Gym` | (1) Bấm tiêu đề, gõ thêm chữ, Esc. (2) Bấm tiêu đề, xóa hết chữ, Enter. (3) Bấm tiêu đề, Enter không đổi gì. (4) Bấm tiêu đề, gõ `Gym 2`, click ra vùng trống. (5) Sửa việc **đã tick** và việc ở **ngày cũ** (loại B) | (1) Giữ `Gym`, không request. (2) Giữ `Gym`, không request. (3) Không request. (4) Lưu `Gym 2`. (5) Sửa được như việc chưa tick | FR-15 | Gõ quá 255 ký tự bị `maxLength` chặn; Telex xem TC-DLY-092 |
| TC-DLY-086 | Hover dòng hiện nút chi tiết, bấm mở drawer sửa của đúng việc | P1 · E2E<br>`@p1` | `A`. 2 việc hôm nay | (1) Di chuột vào dòng 1. (2) Bấm `Chi tiết`. (3) Đóng drawer. (4) Dùng Tab để focus vào dòng 2 | (1) Nút chi tiết hiện ở cuối dòng (chỉ dòng được hover). (2) Drawer mở đúng việc đó; bấm vào tiêu đề thì **không** mở drawer. (4) Nút hiện khi focus nằm trong dòng | FR-15 | Nút ẩn bằng `opacity`, nên dùng `toHaveCSS('opacity', ...)` |
| TC-DLY-087 | Màn hình cảm ứng (không hover) luôn thấy nút chi tiết | P2 · E2E<br>`@mobile` | `A`. Project mobile (`hasTouch`), 1 việc | (1) Mở `/daily` | (1) Nút `Chi tiết` thấy ngay không cần hover; bấm mở drawer | FR-15 | Cần project Playwright mobile (Phase 0) |
| TC-DLY-088 | Shift+Enter xuống dòng, Enter tạo mỗi dòng một việc theo thứ tự | P0 · E2E<br>`@p0` | `A`. User mới | (1) Click ô thêm, gõ `Review chapter 4`, Shift+Enter, `Write test plan`, Shift+Enter, `Gym`. (2) Enter | (1) Chưa có việc nào; ô có 3 dòng. (2) 3 dòng `Review chapter 4`, `Write test plan`, `Gym` theo thứ tự, `0/3`, toast `Đã thêm 3 công việc`, ô rỗng và vẫn có focus | FR-16, D29 | Việc tạo cùng giây vẫn đúng thứ tự (TC-DLY-054) |
| TC-DLY-089 | Ô thêm nhiều dòng: dòng trống, một dòng, ký hiệu tự gõ, giới hạn | P1 · E2E<br>`@p1` | `A`. User mới | (1) Chỉ Shift+Enter rồi Enter. (2) Gõ `Gym`, Shift+Enter, Enter. (3) Gõ `- Gym`, Shift+Enter, dòng trống, Shift+Enter, `1. Pay`, Enter. (4) Gõ 1 dòng 256 ký tự, Enter. (5) Gõ 51 dòng, Enter | (1) Không request. (2) 1 việc `Gym`, không toast `Đã thêm`. (3) 2 việc `- Gym`, `1. Pay` (**không** bỏ ký hiệu khi gõ). (4) Không request, có toast báo dòng 1 quá dài, chữ còn nguyên. (5) Không request, toast báo tối đa 50, chữ còn nguyên | FR-16 | Dán nhiều dòng vẫn theo mục 5.4 (tạo ngay, có làm sạch ký hiệu) |
| TC-DLY-090 | Nút timer cạnh ô tick: bắt đầu, đồng hồ chạy trên dòng, ẩn khi việc đã tick | P1 · E2E<br>`@p1` | `A`. 2 việc hôm nay. Chưa có timer đang chạy | (1) Bấm biểu tượng play ở `Write test plan`, chọn `Bấm giờ`/Pomodoro mặc định, bắt đầu. (2) Tick `Review chapter 4` | (1) Popover bắt đầu mở, sau khi bắt đầu thấy đồng hồ chạy (`timer-running`) ngay trên dòng đó, dòng kia vẫn có biểu tượng play. (2) Việc đã tick không còn biểu tượng play | FR-18, D28 | Quy tắc timer (một timer mỗi user...) thuộc phần timer, không test lại ở đây; dọn timer sau test |
| TC-DLY-091 | **[Sửa theo mục 0.2: dải tuần `daily-week` thành thẻ thống kê `daily-stats`; ngày cũ gom theo tháng]** Bố cục phương án A: hai cột khi màn rộng (Hôm nay trái; dải tuần và ngày cũ phải), một cột khi hẹp; không bị giới hạn chiều rộng giữa trang | P2 · E2E<br>`@p2`<br>(dữ liệu loại **B**) | Loại **B** (có ngày cũ) và `A` (chỉ Hôm nay) | (1) Viewport 1440 px: mở `/daily`. (2) Viewport 900 px. (3) User chỉ có Hôm nay, viewport 1440 px | (1) Thẻ Hôm nay bên trái, dải tuần (`daily-week`) và các ngày cũ bên phải (so `boundingBox`: `x` khác nhau, cùng hàng đầu); nội dung chiếm hết vùng chính (lề trái bằng lề của Dashboard). (2) Một cột: Hôm nay, dải tuần, ngày cũ. (3) Vẫn hai cột (dải tuần ở cột phải) | FR-17 | Kiểm tra vị trí, không chụp ảnh so sánh |
| TC-DLY-092 | Telex khi sửa tiêu đề và khi gõ nhiều dòng: Enter chốt chữ không lưu/tạo việc | P1 · Thủ công | Bộ gõ Telex/VNI, Chromium, Firefox, Safari | (1) Bấm tiêu đề, gõ `Tooi ddang hoc5` và Enter khi chữ cuối còn gạch chân. (2) Làm tương tự trong ô thêm nhiều dòng | (1) Enter chốt chữ, tiêu đề chưa lưu; Enter lần hai mới lưu. (2) Chưa tạo việc nào; Enter lần hai mới tạo | FR-15, FR-16 | Bổ sung cho TC-DLY-045 |

**Đề xuất PHPUnit (đã được dev viết trong `DailyTaskTest`):**

| ID | Kiểm tra | Ưu tiên · Tầng | Tham chiếu | Đối chiếu test hiện có |
|---|---|---|---|---|
| TC-DLY-093 | `q`: chỉ khớp tiêu đề, tổng mỗi ngày chỉ đếm việc khớp; `%` và `_` đúng nghĩa đen | P1 · PHPUnit | FR-14, §5.1 | **Đã có**: `DailyTaskTest::test_search_matches_title_only...`, `test_search_treats_percent_and_underscore_literally` |
| TC-DLY-094 | `from`/`to` gồm cả hai đầu theo ngày địa phương với `utc_offset`; phân trang với con trỏ và kết thúc `next_before = null` | P1 · PHPUnit | FR-14, §5.1 | **Đã có**: `test_date_range_is_inclusive...`, `test_date_range_pages_with_the_cursor...` |
| TC-DLY-095 | Kiểm tra tham số lọc: `to` < `from`, sai định dạng, `q` quá 100 ký tự → 422 | P2 · PHPUnit | FR-14, §5.1 | **Đã có**: `test_filter_validation` |

Tổng vòng 2: E2E 13 (TC-079 đến 091) gồm P0 = 2 (084, 088), P1 = 6, P2 = 5 (trong đó 087 gắn `@mobile`); Thủ công 1 (TC-092, P1); PHPUnit 3 (093 đến 095; 2 P1, 1 P2). **Tổng sau vòng 2, chưa tính khối Dashboard và phương án A: 95 test case** (P0 = 18).

**Thiết kế lại phương án A (FR-17, FR-20):**

| ID | Tên (hành vi mong đợi) | Ưu tiên · Tầng · Tag | Dữ liệu / tiền điều kiện | Các bước | Kết quả mong đợi | Tham chiếu | Ghi chú |
|---|---|---|---|---|---|---|---|
| TC-DLY-099 | Bộ lọc Tất cả / Chưa xong / Đã xong của thẻ Hôm nay chỉ đổi các dòng hiển thị, không đổi tiến độ | P1 · E2E<br>`@p1` | `A`. 10 việc hôm nay (API), tick 3 | (1) Mở `/daily`. (2) Bấm `Chưa xong`. (3) Bấm `Đã xong`. (4) Bấm `Tất cả`. (5) Với 0 việc chưa xong (tick hết), bấm `Chưa xong` | (1) Vòng tiến độ `30%`, `Đã hoàn thành 3/10 công việc`. (2) 7 dòng, tiến độ vẫn `3/10`. (3) 3 dòng. (4) 10 dòng. (5) Thấy `Không có công việc nào trong chế độ xem này.` | FR-20 | Bộ lọc `daily-filter-all/open/done`; chỉ hiện khi Hôm nay có việc và đang mở |
| TC-DLY-100 | **[Thay bằng TC-DLY-103 đến 105, 21/12/2026: `daily-week` không còn trên `/daily`]** Dải 7 ngày: vòng % đúng, ngày không có việc bị vô hiệu, bấm ngày có việc mở và cuộn tới thẻ | P1 · E2E<br>`@p1` | Loại **B**: hôm nay 3/10, hôm qua 5/5, 2 ngày trước 0/2, các ngày cũ hơn trong tuần không có việc, một ngày xa 20 ngày trước | (1) Mở `/daily`. (2) Bấm nút hôm qua trong `daily-week`. (3) Bấm nút ngày không có việc | (1) 7 nút từ cũ đến mới, `data-percent` rỗng ×4, `0`, `100`, `30`; hôm qua hiện `✓`; nút Hôm nay có viền; tên truy cập dạng `T2 14/12: đã xong 5/5`. (2) Thẻ hôm qua mở rộng. (3) Nút bị `disabled`, không có gì thay đổi | FR-20 | Cần seed `created_at`. Dải ẩn khi đang lọc |
| TC-DLY-101 | Thẻ Hôm nay có vòng tiến độ (`progressbar`, `aria-valuenow`), thẻ ngày cũ dùng thanh; Hôm nay rỗng thì không có vòng | P2 · E2E<br>`@p2` | `A`. User mới, rồi thêm 2 việc | (1) Mở `/daily`. (2) Thêm 2 việc, tick 1 | (1) Thẻ Hôm nay không có `progressbar`, thấy `Chưa có công việc`. (2) Vòng `aria-valuenow=50`, chữ `50%` | FR-17, D24 | Mỗi thẻ có đúng một `progressbar` |

**Dashboard (FR-19):**

| ID | Tên (hành vi mong đợi) | Ưu tiên · Tầng · Tag | Dữ liệu / tiền điều kiện | Các bước | Kết quả mong đợi | Tham chiếu | Ghi chú |
|---|---|---|---|---|---|---|---|
| TC-DLY-096 | Dashboard: khối hoàn thành việc hằng ngày hiện % hôm nay và cập nhật khi tick | P1 · E2E<br>`@p1` | `A`. 5 việc hôm nay (API), tick 3 | (1) Mở Dashboard. (2) Sang `/daily`, tick việc thứ 4, quay lại Dashboard | (1) Khối `Hoàn thành việc hằng ngày`: số lớn `60%`, dòng `Hôm nay: đã xong 3/5 công việc`; cột cuối (`daily-week-day`, `data-date` hôm nay) có `data-percent="60"`. (2) `80%` | FR-19, D30 | Mở rộng thêm: hôm nay chưa có việc thì `–` và `Hôm nay chưa có công việc` |
| TC-DLY-097 | Dashboard: 7 ngày liền kề, ngày không có việc là `–`, ngày 100% có dấu tích | P1 · E2E<br>`@p1` | Loại **B** (seed): hôm nay 3/5; hôm qua 5/5; hôm kia 0/2; 4 ngày cũ hơn không có việc | (1) Mở Dashboard | (1) Đúng 7 cột, cũ nhất bên trái; `data-percent` từ trái sang phải: rỗng ×4, `0`, `100`, `60`; cột hôm qua có biểu tượng tích; mỗi cột có tên truy cập dạng `T2 14/12: đã xong 3/5 công việc (60%)` | FR-19 | Việc ngoài 7 ngày không ảnh hưởng |
| TC-DLY-098 | Dashboard: khối daily lỗi thì chỉ khối đó báo lỗi, các khối còn lại vẫn hiện | P2 · E2E<br>`@p2` | `A`. Chặn `GET .../task/daily` bằng `page.route` trả 500 (chỉ để ép lỗi) | (1) Mở Dashboard. (2) Bỏ chặn, bấm `Thử lại` trong khối | (1) Khối daily hiện cảnh báo và `Thử lại`; thẻ thống kê và các khối khác vẫn hiện. (2) Khối hiện dữ liệu | FR-19 |  |

Tính thêm: 3 E2E (P1 ×2, P2 ×1), hook `daily-week-today`, `daily-week-day` (với `data-date`, `data-percent`). Tổng toàn tài liệu: **101 test case** (P0 = 18; phương án A thêm TC-099 đến 101, 3 E2E: P1 ×2, P2 ×1).

Tác động lên test case cũ: TC-DLY-009, 010, 011, 073 mô tả ô thêm việc một dòng (Enter thêm, giới hạn 255 bằng `maxLength`, ô vẫn bật khi chờ): nay ô là nhiều dòng, **không còn `maxLength`**, ô bị `disabled` khi đang gửi, và quá 255 ký tự được báo bằng toast, không bị chặn lúc gõ; TC-DLY-010 bước (5) và TC-DLY-011 phải viết lại khi làm E2E. Dòng việc nay có thêm nút timer và nút chi tiết; bấm tiêu đề **không còn** mở drawer (TC-DLY-022 ở mục 5.6 mô tả bấm tiêu đề mở drawer phải đổi sang bấm `Chi tiết`).

## 6. Ma trận truy vết

| Mục spec | Nội dung | Test case |
|---|---|---|
| FR-1 | Danh sách của một ngày (luật 4 điều kiện) | E2E 001, 002; PHPUnit 049, 050, 075; AC 2 (giao rồi gỡ): 023, 024, 026 |
| FR-2 | Feed, phân trang 14 ngày, thẻ Hôm nay luôn đứng đầu, thẻ ngày sau hôm nay, tải thêm bị lỗi | 003, 007, 033, 034, 035, 036, 070, 072; PHPUnit 053, 076 |
| FR-3 | Thẻ ngày: header, chip, mở/thu gọn (tên truy cập, `aria-expanded`) | 003, 007, 008, 069 |
| FR-4 | Dòng tiến độ: X/Y, Y = 0, X = Y (`daily-all-done`), `aria-valuenow`, trạng thái khác Complete | 003, 004, 005, 006, 007, 027, 068; PHPUnit 052 |
| FR-5 | Thêm một việc (Hôm nay): không thông báo, Enter lần hai bị bỏ qua, lỗi giữ chữ | 004, 009, 010, 011, 073, 045 |
| FR-6 | Dán nhiều dòng: làm sạch, đếm sau khi làm sạch, 255 ký tự, chữ đã gõ | 012, 013, 014, 015, 016, 017, 018, 064, 065, 066, 067, 046; PHPUnit 058, 077 |
| FR-7 | Mở và sửa bằng drawer có sẵn | 006, 022, 023 |
| FR-8 | Tick và bỏ tick (mọi ngày, xác nhận sub-task) | 004, 005, 006, 007, 019, 020, 021 |
| FR-9 | Xóa qua drawer | 005, 027, 028, 036; không có nút xóa trên dòng: 022 |
| FR-10 | Chia sẻ qua project và giao người | 002, 023, 024, 025, 026 |
| FR-11 | Rỗng, tải, lỗi (`LoadError`, cả "Tải thêm"), gợi ý dưới tiêu đề | 003, 027, 037, 038, 072 |
| FR-12 | "Hôm nay" và nửa đêm: `focus`, `visibilitychange`, thẻ giữ trạng thái, chữ gõ dở bị bỏ | 029, 071, 003, 008; thủ công 047 |
| FR-13 | Quyền riêng tư và mã lỗi (chỉ cô lập feed; 403 do `TaskAuthorizationTest`) | 041, 042; PHPUnit 048, 062 |
| §3.3, §3.2 | Luật phạm vi, người được giao đã xóa mềm, hồi tố, hiệu ứng phụ | 001, 023, 024, 026, 044; PHPUnit 049, 050, 060, 063, 075 |
| §3.4, D5, R4 | Index (có điều kiện), số truy vấn | PHPUnit 055, 056 |
| §5.1 `GET /api/task/daily` | Offset, phân trang, thứ tự, hình dạng dòng | PHPUnit 051, 052, 053, 054 (+ E2E 033 đến 036, 102) |
| §5.2 `POST /api/task/daily` | Tạo hàng loạt (`createDaily`, savepoint, thứ tự `id`) | PHPUnit 057, 058, 059, 074, 077, 078; E2E 012, 016, 017, 066 |
| §6 (6.1, 6.2, 6.4 đến 6.6) | Ngày, múi giờ, `utc_offset`, Hôm nay | 102 (thay 030; 031, 032 hủy), 029; PHPUnit 051, 061 |
| §6.3, D16 | Thuật toán gom ngày: chunk K = 1.000, `ceil(r / K) + 6` truy vấn | PHPUnit 053, 055, 076 |
| §7 | i18n, responsive, hook bắt buộc (tên checkbox, `aria-valuenow`, `daily-all-done`, `aria-expanded`, `daily-loading`, `aria-current`, nhãn ô nhập) | 039, 040, 068, 069, 038, 043; dùng làm locator ở 004, 005, 009 |
| §8.1 | Sidebar, route | 043, 042 |
| §8.3 | Dòng tối giản, tái dùng thành phần | 019, 022 |
| §8.4 | Khóa i18n `daily.*` (gồm `daily.pasteLineTooLong`, `daily.added`) | 003, 012, 016, 019, 027, 039, 066 |
| §9 | Luồng chính 1 đến 4 | 004, 012 (1); 004, 005 (2); 023, 025 (3); 008, 007, 029 (4) |
| §10 UI#1–#20 | Kịch bản giao diện của spec | #1: 003, 004; #2: 011, 012, 015, 016, 018, 064, 065, 066, 067; #3: 005; #4: 022; #5: 027; #6: 019; #7: 023, 024; #8: 025; #9: 001; #10: 030; #11: 007; #12: 033, 034, 035; #13: 029, 071; #14: 008; #15: 041, 042; #16: 039; #17: 044; #18: 017, 037, 072; #19: 040, 043; #20: 045 |
| §11 Giới hạn đã biết | Nhãn trạng thái tiếng Anh, toast cố định tiếng Việt, `en` không số nhiều | Không kiểm tra chữ toast và nhãn trạng thái ở bất kỳ test case nào; `Completed 0 of 1 tasks`: 039 |
| D3, D9, D12 | Quyết định chờ chủ sản phẩm | 002; 021; 025 |
| D16 đến D24 | Quyết định đã chốt trong spec | D16: 053, 055, 076; D17: 037, 072; D18: 013 đến 018, 064 đến 067; D19: 075; D20: 070; D21: 009, 011, 073; D22: 029, 071; D23: 039; D24: 004, 005, 038, 043, 068, 069 |
| R1, R2 | DST, đổi múi giờ, lệch đồng hồ | R2 được mô phỏng một phần bằng thẻ ngày tương lai (TC-070); DST và đổi múi giờ giữa chừng **không có test case** (giới hạn đã biết, mục 1.3) |
| R3, R6 | Hồi tố, dán nhầm khó hoàn tác | 023, 026, 027; thủ công 047 |
| R10 | Bulk lệch khỏi luật tạo một task | PHPUnit 057, 074 |

**FR/AC không có test case:** không có FR nào thiếu. Các mục không có test case có chủ đích: DST và đổi múi giờ giữa chừng (§6.5, R1, giới hạn spec chấp nhận); lệch đồng hồ thật giữa máy và server (R2, chỉ mô phỏng bằng thẻ ngày tương lai); `EXPLAIN` trên 20.000 task (§3.4, dev kiểm tra thủ công); §13 ý tưởng sau này (ngoài phạm vi). Kịch bản spec #9, #14, #17 có test case E2E (TC-001, 008, 044) nhưng kế hoạch PM đề nghị bỏ khỏi E2E vì PHPUnit đã phủ; nếu test lead đồng ý bỏ thì phần nào còn phụ thuộc E2E sẽ chỉ còn PHPUnit: #9 do TC-049, #17 do TC-060; riêng "không mang việc sang ngày sau" (#14) PHPUnit hiện **chưa có dòng nào nêu rõ**, nên đề nghị thêm một ca vào TC-053 (việc chưa xong của hôm qua chỉ nằm ở ngày của nó).

## 7. Kế hoạch tự động hóa

### 7.1. Phụ thuộc

| # | Phụ thuộc | Chặn | Ai |
|---|---|---|---|
| 1 | Tính năng cài đặt xong. BE có thể ra trước FE (spec §15; kế hoạch PM: T1 đến T4 ở BE): PHPUnit TC-048 đến 063 và 074 đến 078 viết được ngay khi BE xong | Mọi E2E | Dev |
| 2 | **Nền Playwright tối thiểu** (kế hoạch PM T14; trích từ Giai đoạn 0 của [01-test-strategy.md](../01-test-strategy.md), mục 3): `baseURL`, `locale`, `timezoneId`, fixture đăng nhập, helper API. **Giai đoạn 0 đầy đủ** (project mobile, `@smoke` ở Firefox/WebKit, CI) cho phần 2 | Phần 1; phần 2 | Test lead |
| 3 | **Helper seed `created_at`** (mục 4.4; kế hoạch PM đề xuất lệnh artisan T4 phía BE và helper T15 phía Playwright, chưa làm) | Loại B: 007, 033 đến 036, 070, 071, 072, 081, 097, 105 phần (4), 106 | Dev và test lead |
| 4 | Hook kiểm thử **bắt buộc** (spec §7, D24; mục 4.7) được FE cài đặt | 004, 005, 038, 043, 068, 069 | Dev |
| 5 | Quyết định D3, D9, D12 (mục 1.5) | 002, 021, 025 | Chủ sản phẩm |
| 6 | Điểm còn mở ở mục 8.2 (O5 trở đi; O2 đến O4 đã chốt ngày 14/12) | 069, 010, 066, 005 | Dev |
| 7 | Cách giả lập thao tác dán chạy ở 3 trình duyệt (mục 4.8) | 012 đến 018, 064 đến 067 | Test lead |
| 8 | Dev rà tài liệu tester khi phát hành và trả danh sách lệch (kế hoạch PM T13) | Cập nhật file này | Dev, QA |

Điều kiện bắt đầu theo 01-test-strategy, mục 9: code đã merge và deploy lên môi trường test, PHPUnit của module đang pass.

### 7.2. Thứ tự

Cách chia hai phần khớp với kế hoạch PM (T16 là phần 1, T17 là phần 2); file này là thiết kế kịch bản cho hai task đó, test lead quyết định phạm vi cuối cùng.

**E2E phần 1: Chromium để bàn, đồng hồ thật hoặc loại D, không cần seed** (làm được khi có (1), (2), (4); 37 test case):

1. `@smoke`: TC-003, 004, 012.
2. P0: TC-001, 005, 009, 023, 041.
3. P1 loại A: TC-002, 006, 010, 011, 013, 015, 016, 018, 019, 022, 024, 025, 027, 039, 043, 064, 065, 066, 067. P1 loại D: TC-008, 028, 029.
4. P2: TC-014, 021, 042, 044, 068; loại D: TC-026, 069.
5. Thêm theo mục 0 (21/12/2026): **TC-102 (P0, loại A, thay TC-030)** đưa vào nhóm P0 ở mục 2; P1: TC-103, 107 (loại A), TC-104 (loại D), TC-105 phần (1) đến (3); sửa các bước của TC-004, 005, 006, 019, 022 theo mục 0.2 (mục Đã xong thu gọn) trước khi viết.

Kế hoạch PM đề nghị bỏ khỏi E2E các kịch bản spec #9, #14, #17 (PHPUnit đã phủ, một quy tắc một tầng): tương ứng TC-001, 008, 044. Test lead quyết định; nếu bỏ thì cập nhật mục 5.19 và mục 6, và thêm vào PHPUnit ca "việc chưa xong của hôm qua chỉ ở ngày của nó" (mục 6).

**E2E phần 2: loại B (seed), mobile, trạng thái lỗi và đang tải, `@smoke` ở Firefox và WebKit** (cần (3) và Giai đoạn 0 đầy đủ; 17 test case): TC-007 trước, rồi 033, 034, 035, 071, 072, 037, 040; P2: 036, 070, 017, 020, 038, 073; thêm TC-105 phần (4), TC-106, TC-081, TC-097 (cần ngày cũ). TC-030 đến 032 đã chuyển hoặc hủy (mục 0.1). Rủi ro "sai ngày" nay có một ca P0 **không cần seed** (TC-102) ở phần 1; helper seed vẫn cần cho ngày cũ và phân trang nhưng không còn là điều kiện để phủ rủi ro cao nhất. Viết loại A, D và B ở **tệp spec riêng** để không trộn (mục 4.2).

**Thủ công:** TC-045 (IME), 046 (dán thật), 047 (dùng thử trọn ngày): làm trong đợt kiểm thử đầu tiên khi FE xong, kết quả đối chiếu lại với TC-013, 018 và mục 8.

**PHPUnit đề xuất:** dev làm khi BE xong, ưu tiên các ca P0 trước: TC-049, 050, 051, 057, 058, 062, 074; sau đó P1, P2.

## 8. Câu hỏi và rủi ro về khả năng test

Spec thuộc BE nên tester **không sửa**. Mục này gồm hai phần: cái spec đã chốt (từ các câu hỏi ở bản đầu của file này) và cái còn mở hoặc mới.

### 8.1. Đã chốt trong spec

| Câu hỏi ở bản đầu | Spec nay nói | Ảnh hưởng test |
|---|---|---|
| Ký hiệu khi dán: mọi số hay chỉ `1.`; có cần khoảng trắng; `[X]` hoa; dòng chỉ còn ký hiệu thành rỗng thì sao | **D18, FR-6**: 1 đến 3 chữ số kèm `.` hoặc `)` là ký hiệu (`10.`, `2)`); ký hiệu phải có khoảng trắng theo sau (`1.5 kg rice`, `-Gym` giữ nguyên); `[ ]`, `[x]`, `[X]`; dòng chỉ còn ký hiệu hoặc token thì bị bỏ, FE không bao giờ gửi tiêu đề rỗng | TC-013, 014, 018, 064 |
| Đếm "từ hai dòng" và trần 50 trước hay sau khi làm sạch; FE có kiểm tra 255 ký tự khi dán không | **D18**: đếm **sau** khi làm sạch; còn một dòng thì chèn vào ô; FE kiểm tra 255 code point từng dòng và có khóa `daily.pasteLineTooLong` | TC-015, 016, 064, 065, 066 |
| Dán nhiều dòng khi ô đang có chữ | **D18, FR-6**: chữ đã gõ không bị đụng tới | TC-067 |
| Hook kiểm thử (màu thành công, biểu tượng, skeleton, sidebar, tên nút, làm tròn) | **§7, D24**: `aria-valuenow` làm tròn 0 đến 100, `daily-all-done` kèm tên truy cập, `aria-label` và `aria-expanded` cho nút mở/thu gọn, `daily-loading`, `aria-current="page"` chỉ cho mục sidebar mới | Mục 4.7; TC-068, 069 |
| Sự kiện tính lại "Hôm nay"; trạng thái thẻ cũ sau nửa đêm; thẻ ngày sau hôm nay | **D22, D20, FR-12, FR-2**: chỉ `focus` của cửa sổ và `visibilitychange` của tài liệu, không có bộ đếm giờ; mỗi thẻ giữ trạng thái mở/thu gọn của mình, thẻ Hôm nay cũ vẫn mở rộng; chữ gõ dở ở ô cũ bị bỏ; thẻ ngày sau hôm nay đứng liền sau Hôm nay | TC-029, 070, 071 |
| Chữ báo lỗi tải; lỗi "Tải thêm ngày cũ hơn" | **D17, FR-11**: dùng nguyên `LoadError` (`Không tải được danh sách công việc.` và `Thử lại`), không có khóa `daily.loadError`/`daily.retry`; "Tải thêm" lỗi thì thẻ giữ nguyên, `LoadError` thay cho nút, không toast | TC-037, 072 |
| `en` không số nhiều; thêm một việc có thông báo không | **D23, FR-4**: câu cố định (`Completed 0 of 1 tasks`), nợ câu chữ đã biết. **D21, FR-5**: thêm một việc không có thông báo; số trong `Đã thêm {count} công việc` luôn từ 2 trở lên | TC-009, 039 |
| Toast cố định tiếng Việt, nhãn trạng thái tiếng Anh | **§11** (giới hạn đã biết) và §10: không kiểm tra chữ toast; chỉ kiểm tra chữ `daily.*` | Quy tắc ở mục 4.7 và mục 5; TC-021, 039 |
| Enter hai lần liên tiếp | **D21, FR-5 AC**: lần hai bị bỏ qua khi request đang chờ, ô vẫn bật | TC-011 |
| Spec §10 UI#15 đòi kiểm tra B bị 403 bằng API | Đã bỏ khỏi §10 và FR-13 AC (đã có `TaskAuthorizationTest`); khớp với quyết định không lặp lại ở E2E | TC-041 |
| Chữ thông báo của E2E (tiếng Anh trong lần chạy `vi`) | §10 nay ghi chữ `vi` (`Đã thêm 4 công việc`, `Đã hoàn thành 3/5 công việc`); `en` chỉ ở kịch bản i18n | Toàn bộ mục 5 |
| Người được giao đã xóa mềm (mới) | **D19, §3.3**: không tính là người khác; mọi dòng `task_user` đều tính | TC-075 |
| Thuật toán gom ngày, số truy vấn (mới) | **D16, §6.3**: chunk K = 1.000, tối đa `ceil(r / K) + 6` truy vấn (thường 7), thay cho "số truy vấn không đổi" | TC-055, 076 |
| Cách tạo hàng loạt, thứ tự (mới) | **§5.2, D6**: `createDaily` trong một transaction gọi `TaskService::create()` từng dòng (savepoint); `created_at` đóng dấu từng lần chèn (trùng giây thường gặp nhưng không đảm bảo), thứ tự theo `id` | TC-012, 054, 057, 074, 078 |

### 8.2. Còn mở hoặc mới

| # | Loại | Vấn đề | Ảnh hưởng test | Hỏi ai |
|---|---|---|---|---|
| O1 | Phụ thuộc | **Helper seed `created_at`** (R9): kế hoạch PM đề xuất lệnh artisan (T4) và helper Playwright (T15) nhưng **chưa ai làm**. Hợp đồng đề xuất chỉ tạo task cá nhân chưa giao ai (`title`, `created_at`, `status`), nên ca cần project hay người được giao khác phải dựng thêm bằng API hoặc drawer | 11 test case loại B (mục 4.4) | Dev, test lead |
| O2 | Đã chốt (14/12) | Skeleton: spec FR-11 và §7 nay dùng `TaskLoader` bọc trong `daily-loading`, khớp kế hoạch. "Tải thêm ngày cũ hơn": spec §8.3 và kế hoạch (T7) đều dùng `useInfiniteQuery`, nên TC-036 và cách chặn lần gọi thứ hai ở TC-072 (tham số `before`) giữ nguyên. Spec §15 đã cập nhật theo kế hoạch (T0 đến T17). | TC-038, 036, 072 | Test lead |
| O3 | Đã chốt (14/12) | `{line}` của `daily.pasteLineTooLong` là số thứ tự trong danh sách **đã làm sạch** (sau khi bỏ dòng trống và dòng chỉ ký hiệu), cùng cách đếm với trần 50 (spec FR-6). TC-066 nên có thêm một biến thể dán dòng trống trước dòng quá dài để phân biệt hai cách đếm | TC-066 | Test lead |
| O4 | Đã chốt (14/12) | Spec §10 UI#18 đã sửa thành 15 ngày (đúng 14 ngày thì không có nút "Tải thêm", FR-2) | TC-072 | |
| O5 | Thiếu | (1) Nút mở/thu gọn: `aria-label` theo trạng thái nào (mở thì tên nào) chưa nêu, chỉ nêu cặp khóa `daily.expand`/`daily.collapse`; (2) `maxLength` của ô thêm đếm đơn vị UTF-16 còn FE khi dán và server đếm code point: gõ 255 emoji bị chặn từ khoảng 127 ký tự, chặt hơn đường dán (không sai, nhưng không nhất quán); (3) thanh tiến độ chưa nêu tên truy cập | TC-069, 010, 066, 005 | Dev |
| O6 | Khả năng test | Sau khi FE chặn dòng trống và dòng quá 255 ký tự, **không còn cách gây 422 thật từ giao diện**: ca "422" của kịch bản #18 chỉ kiểm tra được bằng phản hồi giả (TC-017); tất cả hoặc không và 422 thật do PHPUnit | TC-017; PHPUnit 058, 074, 077 | Test lead đồng ý |
| O7 | Khả năng test | (1) Test loại A và D chạy sát nửa đêm **theo múi giờ ứng dụng** chập chờn (mục 4.2); (2) biên `utc_offset` (±840, DST) không mô phỏng được ở E2E: FE luôn gửi offset của múi giờ ứng dụng (mục 0.1), để PHPUnit; (3) lệch đồng hồ thật giữa máy và server (R2) chỉ mô phỏng được bằng thẻ ngày tương lai (TC-070) | TC-003, 004, 070, 102 | Test lead |
| O8 | Phụ thuộc | Setup giao việc cần B là thành viên project. Hiện thêm thành viên là có ngay; khi tính năng lời mời chờ chấp nhận vào (00-test-object, mục 3.4, câu hỏi 5), helper phải đổi cho TC-001, 023, 024, 026, 041 | Các TC trên | Dev, test lead |
| O9 | Thiếu | Dán hai lần cùng danh sách tạo việc trùng tiêu đề: spec không có ràng buộc duy nhất và không nói gì; test mặc định cho phép trùng | Không test case nào kiểm tra việc trùng tiêu đề; nếu BA muốn chặn hoặc cảnh báo thì thêm test case | BA |

**Câu hỏi riêng cho chủ sản phẩm:** D3 (việc tạo thẳng trong project và chưa giao có liệt kê không), D9 (tắt toast tick bằng tùy chọn `silent`), D12 (cảnh báo trong drawer hay chỉ chip và dòng gợi ý). D5 (index) có điều kiện và không ảnh hưởng E2E.
