# Chiến lược kiểm thử (Test Strategy)

> Cập nhật: 11/12/2026.
> Test cái gì: [00-test-object.md](00-test-object.md). Tổng quan hệ thống: [project-overview.md](project-overview.md).

## 1. Mục tiêu

- Phát hiện sớm lỗi ở các luồng người dùng chính, nhất là các module mới: Project, Thành viên & Role, Timer.
- Xác nhận phân quyền theo role hoạt động đúng trên giao diện.
- Có bộ test tự động chạy được trên CI, đủ ổn định để dùng làm kiểm tra hồi quy trước mỗi lần deploy.

## 2. Phân tầng kiểm thử

| Tầng | Công cụ | Ai viết | Kiểm tra gì |
|---|---|---|---|
| API / tích hợp backend | PHPUnit (`task-management-be/tests/Feature/`) | Dev | Validation, mã lỗi `403`/`404`/`422`, phân quyền chi tiết, logic phụ thuộc thời gian server, migration |
| E2E giao diện | Playwright (repo này) | Tester | Luồng người dùng từ đầu đến cuối, hiển thị, tương tác (kéo-thả, modal, timer), đồng bộ giữa trang và giữa tab |
| Thủ công / khám phá | Trình duyệt | Tester | Trải nghiệm, giao diện, những gì khó tự động hóa (âm thanh, thông báo trình duyệt) |

**Nguyên tắc:** một quy tắc nghiệp vụ chỉ cần kiểm tra chi tiết ở **một** tầng. E2E không lặp lại toàn bộ trường hợp validation của API, mà chọn 1 trường hợp đại diện để xác nhận giao diện hiển thị lỗi đúng.

## 3. Cách tiếp cận theo rủi ro

Thứ tự triển khai theo mức ưu tiên trong [00-test-object.md](00-test-object.md), mục 3.1.

| Giai đoạn | Nội dung | Kết quả cần có |
|---|---|---|
| **0. Nền tảng** | Cấu hình `baseURL`, fixture đăng nhập theo role, helper tạo dữ liệu qua API, 1 smoke test: đăng nhập → tạo project → tạo task | Pipeline chạy xanh trên local và CI |
| **1. P0** | Auth, Project, Thành viên & Role, Task lõi, Giao task, Sub-task, Timer | Có test cho các kịch bản e2e trong spec và luồng chính |
| **2. P1** | Ghi giờ, View task cá nhân, Comment; phân quyền theo role cho các module P0 | Bảng quyền spec project mục 4.2 được phủ |
| **3. P2 và xuyên suốt** | Dashboard, User & Profile; chạy lại luồng P0 ở `en`; viewport mobile | Bộ hồi quy đầy đủ |

## 4. Kỹ thuật thiết kế test case

| Kỹ thuật | Áp dụng cho | Ví dụ |
|---|---|---|
| **Bảng quyết định** | Phân quyền theo role | Mỗi hành động × 4 vai trò (`owner`, `manager`, `member`, người ngoài) → thấy / không thấy nút, thao tác thành công / bị từ chối |
| **Chuyển trạng thái** | Trạng thái task, đồng bộ sub-task, timer | Sub-task cuối hoàn thành → task chính hoàn thành; timer: chạy → tạm dừng → chạy tiếp → dừng |
| **Phân tích giá trị biên** | Các giới hạn số | 30 / 31 sub-task; ghi giờ tay 1 và 720 phút; phiên dưới / trên 60 giây; cài đặt `focus_minutes` 1–180 |
| **Phân vùng tương đương** | Dữ liệu nhập | Email mời: tài khoản có sẵn / không tồn tại / đã là thành viên |
| **Kiểm thử luồng** | Luồng người dùng chính | Tạo project → mời thành viên → tạo task → giao việc → bấm giờ → hoàn thành |
| **Kiểm thử khám phá** | Module chưa có spec | Auth, Dashboard, Comment: ghi lại hành vi quan sát được làm căn cứ |

## 5. Dữ liệu và tài khoản test

**Tài khoản theo vai trò.** Mỗi test dùng ít nhất các tài khoản sau, tạo một lần ở bước setup:

| Vai trò | Dùng để |
|---|---|
| `owner` | Người tạo project, có toàn quyền |
| `manager` | Kiểm tra quyền quản lý trừ xóa project và đổi role |
| `member` | Kiểm tra chỉ thấy task được giao hoặc tự tạo |
| Người ngoài | Kiểm tra không thấy project và task |

**Nguyên tắc dữ liệu:**

- **Tạo dữ liệu nền qua API**, không qua click giao diện: project, thành viên, task được tạo bằng `request` của Playwright trong `beforeEach` hoặc fixture. Chỉ thao tác giao diện cho phần đang được test.
- **Mỗi test tự tạo dữ liệu riêng** và đặt tên có hậu tố duy nhất (ví dụ thời gian hoặc chuỗi ngẫu nhiên), để test chạy song song không giẫm lên nhau.
- **Không phụ thuộc dữ liệu seed** ngoài tài khoản đăng nhập.
- **Dọn dữ liệu** sau test bằng API (xóa task trước, rồi project, vì project còn task thì không xóa được). Nếu môi trường cho phép, reset DB trước mỗi lần chạy toàn bộ.
- **Đăng nhập một lần cho mỗi vai trò**, lưu `storageState`, các test dùng lại để không phải đăng nhập lại.

## 6. Môi trường

| Mục | Giá trị |
|---|---|
| Trình duyệt | Chromium: chạy toàn bộ. Firefox, WebKit: chạy các test gắn tag `@smoke` |
| Viewport mobile | 1 thiết bị (ví dụ Pixel 5) cho các test gắn tag `@mobile` |
| Ngôn ngữ | `vi` mặc định; các test gắn tag `@i18n` chạy thêm ở `en` |
| Múi giờ | Cố định `timezoneId` trong cấu hình để hiển thị ngày giờ ổn định (server lưu UTC) |
| Môi trường chạy | Local trước. Staging: **cần chốt** (xem 00-test-object.md, mục 6) |

Cấu hình đọc từ biến môi trường (`BASE_URL`, `API_URL`, tài khoản test) qua file `.env` không commit; thêm `.env.example` liệt kê các biến cần có.

## 7. Lưu ý riêng cho Timer

Timer phụ thuộc thời gian thực và thời gian server, dễ làm test chậm hoặc chập chờn:

- **Không chờ hết phiên 25 phút.** Đặt `focus_minutes = 1` qua API cài đặt timer khi cần test hết phiên (spec timer có sẵn kịch bản "phiên ngắn đặt 1 phút").
- **Không dùng `page.waitForTimeout` cố định.** Chờ theo trạng thái giao diện (`expect(...).toHaveText`, `toBeVisible`) với timeout phù hợp.
- `page.clock` của Playwright chỉ đổi đồng hồ trình duyệt, **không** đổi giờ server. Logic quyết toán theo giờ server để backend test.
- **Dọn timer** sau mỗi test (`DELETE /api/timer`), vì mỗi người chỉ có một timer và timer còn chạy sẽ ảnh hưởng test sau.
- Test nhiều tab dùng 2 `page` trong cùng một `context`.

## 8. Quy ước viết test Playwright

**Cấu trúc thư mục**

```
tests/
  setup/           # đăng nhập theo role, lưu storageState
  auth/
  projects/
  tasks/
  subtasks/
  timer/
  ...              # mỗi module một thư mục
pages/             # Page Object cho từng màn hình
fixtures/          # fixture: tài khoản theo role, helper gọi API tạo dữ liệu
```

**Quy ước**

- **Locator:** ưu tiên `getByRole`, `getByLabel`, `getByText`. Phần tử khó chọn thì đề nghị dev thêm `data-testid`, không dùng CSS hoặc XPath dài.
- **Tên test:** mô tả hành vi mong đợi, gắn mã test case nếu có, ví dụ `TC-PRJ-001: owner mời thành viên bằng email`.
- **Tag:** `@smoke`, `@p0`, `@p1`, `@p2`, `@i18n`, `@mobile`, để chạy theo nhóm bằng `--grep`.
- **Độc lập:** mỗi test chạy được một mình và theo thứ tự bất kỳ.
- **Không sửa test để cho qua:** test fail thì tìm nguyên nhân (lỗi sản phẩm, lỗi test hay môi trường) và ghi lại.

## 9. Tiêu chí bắt đầu và kết thúc

**Bắt đầu kiểm thử một module khi:**

- Có spec, hoặc đã thống nhất căn cứ tạm cho module chưa có spec.
- Code đã merge và deploy lên môi trường test.
- Test backend (PHPUnit) của module đó đang pass.

**Kết thúc một đợt kiểm thử khi:**

- 100% test P0 pass.
- Test P1 pass ít nhất 95%; các test fail còn lại có bug được ghi nhận và chấp nhận.
- Không còn bug mức nghiêm trọng (chặn luồng chính hoặc làm sai dữ liệu) chưa xử lý.
- Báo cáo HTML của Playwright được lưu lại.

## 10. CI và báo cáo

- Workflow `.github/workflows/playwright.yml` chạy khi push và mở pull request vào `main`. Cần bổ sung bước dựng hoặc trỏ tới môi trường có FE và BE đang chạy, hiện workflow chưa có bước này.
- Trên CI bật `retries: 2`, `trace: 'on-first-retry'`, chụp ảnh khi fail để dễ điều tra.
- Báo cáo: báo cáo HTML của Playwright (lưu dưới dạng artifact 30 ngày). Bug ghi kèm bước tái hiện, trace hoặc ảnh chụp.

## 11. Rủi ro và cách giảm

| Rủi ro | Cách giảm |
|---|---|
| Test chập chờn do timer và thời gian | Rút ngắn phiên qua cài đặt, chờ theo trạng thái, dọn timer sau mỗi test |
| Dữ liệu giữa các test chạy song song ảnh hưởng nhau | Mỗi test tự tạo dữ liệu với tên duy nhất, dọn sau test |
| Module chưa có spec nên khó xác định đúng/sai | Ghi lại hành vi hiện tại, xác nhận với dev/PO trước khi tự động hóa |
| Giao diện đổi thường xuyên làm hỏng locator | Dùng locator theo role và nhãn, Page Object để sửa một chỗ |
| CI chưa có môi trường chạy ứng dụng | Chốt môi trường (00-test-object.md, mục 6) trước giai đoạn 0 |
| Template Playwright còn sót (`example.spec.ts`, script `test:prod` dùng `TOOLSHOP_ENV`) | Dọn trong giai đoạn 0 |
