# Chiến lược kiểm thử (Test Strategy)

> Cập nhật: 21/12/2026 (múi giờ ứng dụng, module Việc hằng ngày, Thông báo và Tài khoản đã có code).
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
| **0. Nền tảng** | Cấu hình `baseURL`, fixture đăng nhập theo role, helper tạo dữ liệu qua API, 1 smoke test: đăng nhập → tạo project → tạo task; dọn template theo checklist bên dưới | Pipeline chạy xanh trên local và CI |
| **1. P0** | Auth, Project, Thành viên & Role, Task lõi, Giao task, Sub-task, Timer | Có test cho các kịch bản e2e trong spec và luồng chính |
| **2. P1** | Ghi giờ, View task cá nhân, Comment, Việc hằng ngày, Thông báo (chuông, nhắc hạn), Tài khoản (đổi tên, đổi mật khẩu); phân quyền theo role cho các module P0 | Bảng quyền spec project mục 4.2 được phủ theo nhóm hành động (xem mục 4) |
| **3. P2 và xuyên suốt** | Dashboard; chạy lại luồng P0 ở `en`; viewport mobile | Bộ hồi quy đầy đủ |

**Checklist giai đoạn 0** (repo hiện mới là template Playwright mặc định):

- [ ] `playwright.config.ts`: đặt `baseURL`, `locale: 'vi-VN'`, `timezoneId`, `screenshot: 'only-on-failure'` (hiện chỉ có `trace`); bật `dotenv` (đang bị comment).
- [ ] `projects`: Firefox, WebKit chỉ chạy `@smoke` (`grep`), thêm project mobile cho `@mobile`. Hiện cả 3 trình duyệt chạy mọi test, project mobile đang bị comment.
- [ ] Thêm `.env` vào `.gitignore` và tạo `.env.example` (`BASE_URL`, `API_URL`), cả hai hiện chưa có. Quy ước `API_URL` ở mục 6.
- [ ] Workflow CI: có môi trường FE và BE, truyền `BASE_URL`, `API_URL` (mục 10).
- [ ] `npm run lint` đang lỗi vì thiếu `eslint.config.*`: thêm file cấu hình (`eslint`, `typescript-eslint`, `eslint-plugin-playwright` đã có trong `devDependencies`).
- [ ] Dọn template: đổi `name` `playwright-toolshop` trong `package.json`, xóa script `test:prod` (dùng `TOOLSHOP_ENV`, không nơi nào đọc biến này), xóa `tests/example.spec.ts` (gọi `https://playwright.dev` nên CI phụ thuộc mạng ngoài).
- [ ] Fixture: tài khoản theo role và user riêng cho test timer (mục 5).

## 4. Kỹ thuật thiết kế test case

| Kỹ thuật | Áp dụng cho | Ví dụ |
|---|---|---|
| **Bảng quyết định** | Phân quyền theo role | Mỗi hành động × 4 vai trò (`owner`, `manager`, `member`, người ngoài) → thấy / không thấy nút, thao tác thành công / bị từ chối |
| **Chuyển trạng thái** | Trạng thái task, đồng bộ sub-task, timer | Sub-task cuối hoàn thành → task chính hoàn thành; timer: chạy → tạm dừng → chạy tiếp → dừng |
| **Phân tích giá trị biên** | Các giới hạn số | 30 / 31 sub-task; ghi giờ tay 1 và 720 phút; phiên dưới / trên 60 giây; cài đặt `focus_minutes` 1–180 |
| **Phân vùng tương đương** | Dữ liệu nhập | Email mời: tài khoản có sẵn / không tồn tại / đã là thành viên |
| **Kiểm thử luồng** | Luồng người dùng chính | Tạo project → mời thành viên → tạo task → giao việc → bấm giờ → hoàn thành |
| **Kiểm thử khám phá** | Module chưa có spec | Auth, Dashboard, Comment: ghi lại hành vi quan sát được làm căn cứ |

**Áp dụng theo tầng** (theo nguyên tắc mục 2): các ví dụ trên dùng để thiết kế test cho cả hai tầng, nhưng mỗi quy tắc chỉ kiểm tra chi tiết ở một tầng. Ma trận quyền đầy đủ và các ca vượt giới hạn đã có ở PHPUnit: role × hành động ở `ProjectTest`, `ProjectMemberTest`, `TaskAuthorizationTest`; sub-task thứ 31 (`SubTaskTest`), ghi giờ tay 0 và 721 phút (`TimeLogTest`), `focus_minutes` 0 và 181, phiên 59 giây không ghi giờ (`TimerTest`). Ở E2E chỉ chọn:

- **Bảng quyết định:** nút và menu hiện hoặc ẩn đúng theo role, cộng 1 thao tác bị từ chối đại diện cho mỗi nhóm hành động (project, thành viên, task). Chi tiết `403`/`404` để PHPUnit.
- **Giá trị biên và phân vùng:** 1 ca đại diện cho mỗi quy tắc để xác nhận giao diện báo lỗi hoặc hiển thị đúng, ví dụ đủ 30 sub-task thì ô thêm báo giới hạn, mời email không tồn tại.
- PHPUnit chưa có các giá trị hợp lệ sát biên (ghi giờ 1 và 720 phút, `focus_minutes` 1 và 180, phiên đúng 60 giây): đề nghị dev bổ sung. Riêng phiên `focus_minutes = 1` ở mục 7 đã chạm cả `focus_minutes` nhỏ nhất lẫn ngưỡng đúng 60 giây.

## 5. Dữ liệu và tài khoản test

**Tài khoản theo vai trò.** Mỗi test dùng ít nhất các tài khoản sau, tạo một lần ở bước setup:

| Vai trò | Dùng để |
|---|---|
| `owner` | Người tạo project, có toàn quyền |
| `manager` | Kiểm tra quyền quản lý trừ xóa project và đổi role |
| `member` | Kiểm tra chỉ thấy task được giao hoặc tự tạo |
| Người ngoài | Kiểm tra không thấy project và task |

Role `owner`, `manager`, `member` là role **trong từng project**, không gắn với tài khoản: mỗi test tạo project riêng rồi thêm từng người với role tương ứng. Dữ liệu seed chỉ có 2 tài khoản biết trước (`admin@example.com`, `user@example.com`), không đủ 4 vai trò, nên tài khoản test tự tạo bằng `POST /api/auth/register`. Mật khẩu gửi lên là mật khẩu thật (`UserService::create`), đăng nhập được ngay bằng `POST /api/auth/login`.

**Nguyên tắc dữ liệu:**

- **Tạo dữ liệu nền qua API**, không qua click giao diện: project, thành viên, task được tạo bằng `request` của Playwright trong `beforeEach` hoặc fixture. Chỉ thao tác giao diện cho phần đang được test.
- **Mỗi test tự tạo dữ liệu riêng** và đặt tên có hậu tố duy nhất (ví dụ thời gian hoặc chuỗi ngẫu nhiên), để test chạy song song không giẫm lên nhau.
- **Dữ liệu gắn với user thì dùng user riêng cho mỗi test.** Tên duy nhất chưa đủ: mỗi user chỉ có một timer đang chạy và một bộ cài đặt timer (spec timer mục 3), nên hai test timer chạy song song bằng cùng một tài khoản sẽ dừng timer của nhau (bắt đầu timer mới tự dừng timer cũ, `DELETE /api/timer` xóa timer của test kia). Dashboard và `/tasks` cũng gộp task của cả tài khoản. Áp dụng cho test timer và test đếm hoặc tổng hợp (Dashboard, danh sách task cá nhân): đăng ký user bằng `POST /api/auth/register`, lấy token bằng `POST /api/auth/login` (trả `{ token }`, không bọc trong `data`) rồi nạp vào trình duyệt như bullet đăng nhập bên dưới. Chọn cách này thay vì cho test timer chạy tuần tự (`workers: 1` cho project timer, Playwright có hỗ trợ), vì mỗi test chờ ≥ 60 giây nên tuần tự rất chậm, và cài đặt timer của test trước vẫn còn lại.
- **Test Tài khoản dùng user riêng và không lặp lại mật khẩu sai quá 5 lần trong một phút.** Đổi mật khẩu xóa mọi token khác của user đó (giữ token đang dùng), nên test đổi mật khẩu phải có user riêng và đăng nhập lại bằng mật khẩu mới để kiểm chứng. `PUT /api/profile/password` bị giới hạn 5 lần mỗi phút mỗi user (`429`). Sai mật khẩu hiện tại trả `422` chứ không phải `401`, nên không bị FE đẩy về `/login`.
- **Không phụ thuộc dữ liệu seed**, kể cả tài khoản (xem trên). Mỗi lần đăng ký BE đưa một email vào hàng đợi, nên để `MAIL_MAILER=log` ở môi trường test để không gửi mail thật.
- **Ngoại lệ: dữ liệu cần ngày tạo (`created_at`) tường minh.** Màn Việc hằng ngày (đã có code, chưa có test Playwright, xem [02-test-design-daily-todo.md](test-design/02-test-design-daily-todo.md)) gom task theo ngày tạo, nhưng `created_at` do server đóng dấu và không API nào đặt được. Test cần một ngày cũ dùng việc tạo bằng API với đồng hồ thật rồi dời đồng hồ **trình duyệt** (`page.clock`), không cần seed. Test nhiều ngày cũ và phân trang cần helper seed trực tiếp vào DB (**chưa có**: kế hoạch triển khai của PM đề xuất lệnh artisan phía BE và helper phía Playwright; dev và test lead chốt, xem 00-test-object.md, mục 6, câu 7). Test dùng đồng hồ thật, test dời đồng hồ trình duyệt và test dùng dữ liệu seed viết ở tệp riêng, không trộn trong một test (02-test-design-daily-todo.md, mục 4.2).
- **Dọn dữ liệu** sau test bằng API: xóa task trước, rồi project. Xóa project còn task không bị chặn, nhưng task (cả sub-task) được giữ lại với `project_id = null` và thành task cá nhân của người tạo hoặc người được giao, tức là lẫn vào `/tasks` và Dashboard của tài khoản dùng chung. Xóa task trước thì không để lại task mồ côi nào hiển thị. Luồng "xóa project còn task" (hộp thoại báo số task được giữ lại, task vẫn còn ở `/tasks` của người tạo) là một kịch bản E2E riêng; test này phải tự xóa các task còn lại sau khi kiểm tra. Nếu môi trường cho phép, reset DB trước mỗi lần chạy toàn bộ.
- **Đăng nhập một lần cho mỗi tài khoản**, lưu `storageState`, các test dùng lại để không phải đăng nhập lại. FE giữ token ở cookie `access_token` (không phải localStorage), nên có thể đăng nhập bằng API rồi `context.addCookies` thay vì qua form. Test của chính module Auth thì không dùng `storageState`.

## 6. Môi trường

| Mục | Giá trị |
|---|---|
| Trình duyệt | Chromium: chạy toàn bộ. Firefox, WebKit: chạy các test gắn tag `@smoke` |
| Viewport mobile | 1 thiết bị (ví dụ Pixel 5) cho các test gắn tag `@mobile` |
| Ngôn ngữ | `vi` mặc định, đặt `locale: 'vi-VN'` trong cấu hình (khi chưa có cookie `NEXT_LOCALE`, FE chọn ngôn ngữ theo `Accept-Language` của trình duyệt, nên nếu không đặt thì kết quả phụ thuộc máy chạy test); các test gắn tag `@i18n` chạy thêm ở `en` |
| Múi giờ | **FE và BE chạy theo một múi giờ ứng dụng cố định** (`APP_TASK_TIMEZONE` ở BE, `NEXT_PUBLIC_APP_TIMEZONE` ở FE, mặc định `Asia/Ho_Chi_Minh`, hai giá trị phải bằng nhau; `src/lib/time.ts`), **không theo múi giờ của trình duyệt**. Hạn task (`due_date`), "hôm nay", `utc_offset` mà màn Việc hằng ngày và Dashboard gửi lên, giờ hiển thị đều lấy từ đây, nên `timezoneId` của Playwright **không** đổi việc nằm ở thẻ ngày nào. Vẫn đặt `timezoneId: 'Asia/Ho_Chi_Minh'` trong cấu hình cho khớp, và dùng đúng một ca đặt `timezoneId` khác để xác nhận ngày không đổi theo trình duyệt. `page.clock` vẫn dời được "hôm nay" của FE (FE đọc `Date` của trình duyệt rồi đổi sang múi giờ ứng dụng) nhưng không dời giờ server |
| Dịch vụ phụ | **Scheduler** (`php artisan schedule:work`, hoặc cron mỗi phút) cần cho test thông báo nhắc hạn: không có thì không có thông báo nào. **Reverb** không bắt buộc: không cấu hình thì chuông hỏi lại mỗi 30 giây. Không cần queue worker. Xem `task-management-be/docs/REALTIME_SETUP.md` |
| Môi trường chạy | Local trước. Staging: **cần chốt** (xem 00-test-object.md, mục 6) |

Cấu hình đọc từ biến môi trường (`BASE_URL`, `API_URL`) qua file `.env` không commit; `.env.example` liệt kê các biến cần có. Hiện `.gitignore` chưa có `.env`, chưa có `.env.example` và `dotenv` đang bị comment (xem checklist giai đoạn 0, mục 3). Tài khoản test tạo lúc chạy (mục 5) nên không cần khai báo trong `.env`.

**Quy ước `API_URL`:** gồm tiền tố `/api` (giống `NEXT_PUBLIC_BASE_URL` của FE) và dấu `/` cuối (chỉ Playwright cần, xem bên dưới; FE thì không), ví dụ `http://localhost:8000/api/`. `BASE_URL` là địa chỉ FE, ví dụ `http://localhost:3000`. Helper gọi API dùng `APIRequestContext` riêng với `baseURL: API_URL` và viết đường dẫn tương đối, **không** có `/` đầu (`auth/login`, `timer/start`): Playwright ghép bằng `new URL(đường dẫn, baseURL)`, nên `/auth/login` sẽ bỏ mất `/api` và gọi sai địa chỉ.

## 7. Lưu ý riêng cho Timer

Timer phụ thuộc thời gian thực và thời gian server, dễ làm test chậm hoặc chập chờn:

- **Không chờ hết phiên 25 phút.** Đặt độ dài cho riêng phiên đó: ô "số phút phiên này" trong popover bắt đầu, hoặc `focus_minutes: 1` trong `POST /api/timer/start` (1–180). Không đổi cài đặt timer dùng chung (`PUT /api/timer/settings`), vì cài đặt theo từng user và đổi xong còn ảnh hưởng test sau (spec timer có sẵn kịch bản "phiên ngắn đặt 1 phút").
- **Mỗi test chờ hết phiên tốn ít nhất 60 giây.** Phiên ngắn nhất là 1 phút, và phiên dưới 60 giây không được ghi giờ (spec timer mục 4.4) nên không thể ngắn hơn. Con số này vượt timeout mặc định 30 giây của Playwright: đặt `test.setTimeout` (ví dụ 120 giây) và `timeout` riêng cho `expect` chờ hết phiên. Gắn tag `@slow`, không đưa vào `@smoke`.
- **Không dùng `page.waitForTimeout` cố định.** Chờ theo trạng thái giao diện (`expect(...).toHaveText`, `toBeVisible`) với timeout phù hợp.
- `page.clock` của Playwright chỉ đổi đồng hồ trình duyệt, **không** đổi giờ server. FE chỉ hiển thị đếm ngược từ `run_seconds` server trả về, còn hết phiên do server quyết khi FE gọi lại `GET /api/timer`, nên `page.clock` chỉ dùng được để kiểm tra hiển thị đếm ngược, không làm phiên hết thật. Logic quyết toán theo giờ server để backend test.
- **Test timer dùng user riêng** (mục 5), nên không cần dọn timer sau test. Nếu cần dọn bằng `DELETE /api/timer` thì lưu ý API trả `404` khi không có timer đang chạy.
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
- **Tag:** `@smoke`, `@p0`, `@p1`, `@p2`, `@i18n`, `@mobile`, `@slow` (test phải chờ hết phiên timer thật, ≥ 60 giây), để chạy theo nhóm bằng `--grep`.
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

- Workflow `.github/workflows/playwright.yml` chạy khi push và mở pull request vào `main` hoặc `master`, chạy `npx playwright test` (mọi project trình duyệt). Cần bổ sung bước dựng hoặc trỏ tới môi trường có FE và BE đang chạy, và truyền `BASE_URL`, `API_URL`; hiện workflow chưa có các bước này.
- Cấu hình hiện có trong `playwright.config.ts`: trên CI `retries: 2` và `workers: 1` (chạy tuần tự), `trace: 'on-first-retry'`. Chưa có chụp ảnh khi fail: thêm `screenshot: 'only-on-failure'` (checklist giai đoạn 0, mục 3). Vì CI chạy 1 worker, lỗi giẫm chân giữa các test song song chỉ lộ khi chạy local (số worker mặc định theo số CPU).
- Báo cáo: báo cáo HTML của Playwright (lưu dưới dạng artifact 30 ngày). Bug ghi kèm bước tái hiện, trace hoặc ảnh chụp.

## 11. Rủi ro và cách giảm

| Rủi ro | Cách giảm |
|---|---|
| Test chập chờn do timer và thời gian | Rút ngắn từng phiên bằng `focus_minutes`, chờ theo trạng thái, test timer dùng user riêng (mục 7) |
| Dữ liệu giữa các test chạy song song ảnh hưởng nhau | Mỗi test tự tạo dữ liệu với tên duy nhất, dọn sau test; dữ liệu gắn với user (timer, Dashboard) thì dùng user riêng |
| Module chưa có spec nên khó xác định đúng/sai | Ghi lại hành vi hiện tại, xác nhận với dev/PO trước khi tự động hóa |
| Giao diện đổi thường xuyên làm hỏng locator | Dùng locator theo role và nhãn, Page Object để sửa một chỗ |
| CI chưa có môi trường chạy ứng dụng | Chốt môi trường (00-test-object.md, mục 6) trước giai đoạn 0 |
| Test chuông và nhắc hạn cần scheduler chạy mỗi phút, và hạn phải nằm trong cửa sổ nhắc (mặc định 5 phút trước hạn): dễ chập chờn nếu chờ cron thật | Đặt hạn còn 2 đến 3 phút, gọi `php artisan notifications:send-due-reminders` trực tiếp thay vì chờ cron (cần chốt cách gọi, 00-test-object.md câu hỏi 11); user riêng để chuông và hộp thư không lẫn |
| Test dựa vào múi giờ trình duyệt cho ngày giờ của app (docs cũ) cho kết quả sai vì FE đã cố định múi giờ ứng dụng | Không dựa vào `timezoneId` để tạo biên ngày; biên múi giờ để PHPUnit (`DailyTaskTest::test_the_day_follows_utc_offset`) |
| BE có 3 test đang fail sẵn ở nhóm đăng ký (xem project-overview.md, mục 7) làm tiêu chí "PHPUnit đang pass" không đạt cho Auth | Ghi nhận là ngoại lệ đã biết, hỏi dev (00-test-object.md câu hỏi 12), không chờ cả bộ xanh mới viết test Auth |
| Template Playwright còn sót và cấu hình chưa khớp chiến lược: `example.spec.ts` gọi `https://playwright.dev`, script `test:prod` dùng `TOOLSHOP_ENV`, `name` là `playwright-toolshop`, `npm run lint` lỗi thiếu `eslint.config.*`, chưa có `.env` trong `.gitignore`, chưa chụp ảnh khi fail, Firefox và WebKit đang chạy mọi test | Làm hết checklist giai đoạn 0 (mục 3) |
