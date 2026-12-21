# Thiết kế test: Auth (đăng ký, đăng nhập, đăng xuất, bảo vệ route)

> Cập nhật: 21/12/2026, theo code BE `762e04b` và FE `6978a86` cộng phần chưa commit của module Tài khoản.
> Đọc trước: [project-overview.md](../project-overview.md) (tổng quan), [00-test-object.md](../00-test-object.md) (phạm vi), [01-test-strategy.md](../01-test-strategy.md) (chiến lược, quy ước), [00-overview.md](../test-case-automation/00-overview.md) (mục #1 là mục này).
> **Auth chưa có spec.** Mọi "kết quả mong đợi" dưới đây rút từ **đọc code** (kiểm thử khám phá, 01-test-strategy mục 4), **chưa chạy trên trình duyệt** và **chưa chạy PHPUnit**. Chỗ code trông sai thì không coi là mong đợi: ghi vào mục 8 (G1 đến G13) để hỏi dev hoặc chủ sản phẩm, và test case ghi rõ đang tả hành vi hiện tại hay hành vi cần có.
> Code đã đọc: BE `routes/api.php`, `Api/AuthController`, `UserRequest`, `Api/LoginRequest`, `UserService`, `config/sanctum.php`, mẫu email `user-registration`; FE `middleware.ts`, `route.ts`, `(guard)/login`, `(guard)/register`, `components/auth/*`, `lib/api/auth.ts`, `lib/api/axios.ts`, `Header.tsx`, `context/QueryProvider.tsx`, `messages/{vi,en}/{login,register,common}.json`.
> Quy ước ID: `TC-AUT-001` đến `016` là E2E (Playwright); `TC-AUT-101` đến `110` là đề xuất PHPUnit cho dev.

## 1. Mục đích, căn cứ, phạm vi

### 1.1. Mục đích

Thiết kế bộ test E2E cho cổng vào hệ thống: người dùng đăng ký, đăng nhập, ở lại trong phiên, đăng xuất, và người chưa đăng nhập không vào được trang riêng tư. Lỗi ở đây chặn **mọi** module khác (P0 theo 00-test-object mục 3.1), và mọi test khác đều dựa vào cookie `access_token` do module này đặt.

File này chỉ là thiết kế: điều kiện test, dữ liệu, test case, kế hoạch. Code Playwright viết sau.

### 1.2. Cách Auth hoạt động (rút từ code)

| Thành phần | Hành vi |
|---|---|
| API | `POST /api/auth/register` (201, không trả token) và `POST /api/auth/login` (200 `{token}`, không bọc `data`). Chỉ hai route này công khai; mọi route khác qua `auth:sanctum` |
| Token | Sanctum personal access token, **không hết hạn** (`expiration: null`). Mỗi lần đăng nhập tạo token mới. **Không có endpoint đăng xuất** |
| Lưu phiên | FE đặt cookie `access_token` bằng JS (`js-cookie`, `expires: 7` ngày, `path: /`; không `HttpOnly`, không `Secure`). Axios gắn `Authorization: Bearer` từ cookie |
| Chặn route | `middleware.ts` chỉ kiểm **cookie có mặt và không rỗng**, không kiểm giá trị. Trang công khai chỉ có `/login`, `/register`. Chưa đăng nhập thì chuyển tới `/{locale}/login` (không có tiền tố ngôn ngữ thì luôn là `/vi/login`) |
| Phiên hết hạn | Axios nhận `401` ở API **không** thuộc `auth/*` thì xóa cookie và `window.location.href = "/login"`. `401` của `auth/*` (sai mật khẩu) để form tự hiện lỗi |
| Đăng nhập | Form 2 ô, `required` của trình duyệt, không kiểm định dạng ở FE. Thành công: đặt cookie, toast, `router.push('/')` (về trang chủ, không quay lại trang đang xin). **Mọi** lỗi (401, 422, 500, mất mạng) hiện cùng một Alert `invalidCredentials` |
| Đăng ký | Form họ tên, email, mật khẩu, ô đồng ý điều khoản. Nút khóa tới khi tick. `agree_terms` chỉ ở FE. Thành công: toast, chuyển `/login` (**không** tự đăng nhập). `422` hiện lỗi dưới từng ô; lỗi khác thì **không hiện gì** |
| Luật dữ liệu | Đăng nhập: `email` bắt buộc đúng định dạng, `password` bắt buộc `min:6`. Đăng ký: `name`, `email` (định dạng), `password` bắt buộc, mỗi cái `max:255`; **không có** `min` cho mật khẩu, **không có** `unique` cho email (G1, G2) |
| Đăng xuất | Menu avatar → `Đăng xuất`: chỉ xóa cookie rồi `router.push('/login')`. Không gọi BE, không xóa cache React Query (G6, G11) |
| Ngôn ngữ | `vi` mặc định, `en` qua tiền tố URL. Trang Auth không có nút đổi ngôn ngữ |

### 1.3. Phạm vi

| Trong phạm vi (E2E) | Ngoài phạm vi (và ai phụ trách) |
|---|---|
| Form đăng ký và đăng nhập: luồng đúng, lỗi hiển thị, khóa nút, trạng thái đang gửi | Ma trận `401`/`422` và biên độ dài của hai API: **PHPUnit** (mục 5.8). Hiện **chưa có** `AuthTest` nào |
| Chặn route theo cookie, `401` giữa phiên, đăng xuất, hai tab | Đăng ký email trùng: BE chưa trả `422` (G1) nên chưa có test E2E |
| Không lẫn dữ liệu giữa hai người dùng trong cùng tab | Đổi mật khẩu, đổi tên, `429`: module Tài khoản (#20) |
| Chữ `vi` và `en` của hai trang Auth | Mobile của trang Auth: gộp vào #25 (Pixel 5). Quên mật khẩu, xác minh email, đăng nhập mạng xã hội: **không có** trong hệ thống |
| | Hết hạn token theo thời gian: token không hết hạn (`expiration: null`); cookie 7 ngày không dời được bằng `page.clock` một cách tin cậy |
| | Chống XSS ở tên người dùng: React tự thoát ký tự, FE không dùng `dangerouslySetInnerHTML` cho tên (chỉ cho mô tả project, đã qua `sanitizeHtml`): không đáng một test riêng |
| | Giới hạn tần suất đăng nhập: không có (G8) |

## 2. Phân tầng test

Theo nguyên tắc một quy tắc một tầng (01-test-strategy mục 2). Điểm khác thường: **PHPUnit không có test cho hai API Auth** (chỉ `ProfileTest` gọi `auth/login` để kiểm đổi mật khẩu; `UserRegistrationTest` gọi nhầm `/api/users`, đang fail theo `account-requirements.md` mục 9 và 10, chưa chạy lại). Phần luật API vì vậy chưa có tầng nào phủ, và mục 5.8 đề nghị dev bổ sung.

| Quy tắc | PHPUnit (dev) | Playwright (test lead) |
|---|---|---|
| Đăng nhập đúng trả token, sai trả `401` cùng một câu cho email lạ và mật khẩu sai | **Toàn bộ** (TC-AUT-101, 102) | 1 ca xem giao diện báo lỗi (TC-AUT-003) |
| Biên `min:6` của mật khẩu, định dạng email | **Tầng duy nhất** (TC-AUT-103) | 1 ca xem giao diện báo lỗi (TC-AUT-011) |
| Đăng ký: dữ liệu lưu, mật khẩu băm, `422` từng trường, biên 255/256 | **Toàn bộ** (TC-AUT-105, 106) | 1 ca xem lỗi hiện dưới đúng ô (TC-AUT-010) |
| Email trùng, mật khẩu ngắn, chữ hoa/thường của email | **Tầng duy nhất** (TC-AUT-107 đến 109), chờ quyết định G1, G2, G13 | Không |
| Mỗi lần đăng nhập một token; nhiều tab dùng chung cookie | TC-AUT-104 | TC-AUT-007 (hành vi hai tab) |
| Chặn route khi chưa có cookie | Không áp dụng (middleware của FE) | **Tầng duy nhất** (TC-AUT-004) |
| `401` giữa phiên thì FE xóa cookie và về login | `401` của API đã có ở `ProjectTest`, `DashboardTest`, `DailyTaskTest`, `ProfileTest` | **Tầng duy nhất** cho phần FE (TC-AUT-006) |
| Khóa nút đồng ý điều khoản, trạng thái đang gửi, cache lẫn người dùng, đăng xuất | Không áp dụng | **Tầng duy nhất** (TC-AUT-005, 008, 009, 012) |

## 3. Kỹ thuật thiết kế và test condition

### 3.1. Bảng quyết định: chặn route (`middleware.ts`)

| Cookie `access_token` | Trang | Kết quả theo code | Test |
|---|---|---|---|
| Không có | Riêng tư (`/`, `/tasks`, `/daily`, `/projects/x`, `/settings/*`) | Chuyển tới `/{locale}/login`; locale lấy từ URL, không có tiền tố thì `vi` | TC-AUT-004 |
| Rỗng (`access_token=`) | Riêng tư | Như dòng trên (`token?.value` rỗng) | TC-AUT-004 |
| Giá trị rác hoặc token đã bị thu hồi | Riêng tư | **Middleware cho qua**; trang tải, API trả `401`, FE xóa cookie và về `/login` | TC-AUT-006 |
| Hợp lệ | Riêng tư | Hiện trang | TC-AUT-002, 005 |
| Không có | `/login`, `/register` | Hiện trang | TC-AUT-004 |
| Hợp lệ | `/login`, `/register` | **Vẫn hiện form** (không chuyển đi). Chưa rõ có mong muốn không (G9) | Không có test tới khi chốt |

### 3.2. Phân vùng đầu vào

| Ô | Phân vùng | Kết quả theo code | Test |
|---|---|---|---|
| Đăng nhập: cặp email và mật khẩu | Đúng / sai mật khẩu / email không tồn tại | `200` / `401` / `401` (cùng một Alert, không lộ email có tồn tại) | TC-AUT-002, 003 |
| Đăng nhập: định dạng | Email thiếu `@` / mật khẩu 5 ký tự / ô trống | `422` → cùng Alert / `422` → cùng Alert / trình duyệt chặn, không có request | TC-AUT-011 |
| Đăng ký: ba ô | Hợp lệ / quá 255 ký tự / email sai định dạng / ô trống | `201` / `422` dưới từng ô / `422` dưới ô email / trình duyệt chặn | TC-AUT-001, 009, 010 |
| Đăng ký: điều khoản | Chưa tick / đã tick | Nút khóa / nút mở | TC-AUT-009 |
| Đăng ký: mật khẩu 1 đến 5 ký tự | Chấp nhận | Tạo được tài khoản **không đăng nhập được** (G2) | PHPUnit TC-AUT-108 |
| Đăng ký: email đã tồn tại | Trùng | `500` (G1) | PHPUnit TC-AUT-107 |

### 3.3. Chuyển trạng thái của phiên

`Ẩn danh` → (đăng nhập `200`) → `Đã đăng nhập` → (đăng xuất, hoặc API trả `401`, hoặc xóa cookie) → `Ẩn danh`. Cạnh nào cũng có test: đăng nhập (TC-AUT-001, 002), sai thông tin giữ ở `Ẩn danh` (003, 011), đăng xuất (005, 007), `401` (006), đăng xuất rồi đăng nhập người khác (008).

## 4. Dữ liệu test và locator

### 4.1. Dữ liệu

- **Không dùng `storageState`** cho test Auth (01-test-strategy mục 5). Test cần phiên có sẵn thì tạo user bằng API rồi nạp cookie bằng `context.addCookies` (đúng chỗ FE đọc), không đi qua form.
- **User tạo bằng API** (`POST auth/register`): email duy nhất `auth-{thời gian}-{ngẫu nhiên}@example.test`, mật khẩu `Passw0rd!x` (10 ký tự). Chỉ TC-AUT-001, 010, 012 (dòng b), 013 (dòng b), 014 đăng ký bằng form. Các test khác dùng user tạo bằng API.
- **Mỗi test một user riêng**; không dùng lại email giữa các test (BE chưa chặn trùng email bằng `422`, G1).
- **Không phụ thuộc đồng hồ, múi giờ hay dữ liệu seed**: toàn bộ test Auth là loại `A` (đồng hồ thật), xác định được. Duy nhất chỗ có thời gian là hạn cookie ở TC-AUT-002 (kiểm trong khoảng).
- **Không có hạn mức gọi**: `auth/login` và `auth/register` không bị `throttle` (G8), nên chạy song song không bị `429`. Riêng TC-AUT-006 dòng (b) gọi `PUT profile/password` một lần (giới hạn 5 lần mỗi phút mỗi user).
- Môi trường test để `MAIL_MAILER=log`: mỗi lần đăng ký BE đưa một email vào hàng đợi (01-test-strategy mục 5).

### 4.2. Giả lập

| Nhu cầu | Cách làm |
|---|---|
| Làm chậm phản hồi để quan sát trạng thái đang gửi, hoặc lỗi "thoáng qua" (TC-AUT-008, 012) | `page.route('**/api/auth/login', …)` hoặc `**/api/profile`: chờ rồi `route.fetch()` và `route.fulfill()`; đếm request bằng `page.on('request')` |
| Lỗi máy chủ (TC-AUT-013) | `route.fulfill({ status: 500 })` lần đầu, `route.continue()` lần sau |
| Phiên có sẵn | Đăng nhập bằng `request` (`auth/login`), `context.addCookies([{ name: 'access_token', value: token, url: baseURL }])` |
| Hai tab (TC-AUT-007) | Hai `page` trong **một** `context` (chung cookie) |

### 4.3. Locator và những cái bẫy

Hai trang Auth **không có `data-testid`**. Ô nhập có `id` và `name` ổn định (`email`, `password`, `name`). Dùng locator theo role và nhãn, như quy ước (01-test-strategy mục 8); chỗ nào bẫy thì ghi ở cột phải.

| Phần tử | Locator (vi) | Ghi chú và bẫy |
|---|---|---|
| Ô email | `getByLabel('Địa chỉ Email')` | Ô là `text`, không phải `type="email"` nên trình duyệt không kiểm định dạng |
| Ô mật khẩu | `getByLabel('Mật khẩu', { exact: true })` | **Bẫy:** không có `exact` thì khớp cả nút `Hiện mật khẩu` (khớp chuỗi con, không phân biệt hoa thường) và lỗi strict mode. Nhãn MUI có dấu `*`; nếu `exact` không khớp thì dùng `#password`. Xác nhận khi viết test |
| Họ tên (đăng ký) | `getByLabel('Họ và tên')` | |
| Ô đồng ý | `getByRole('checkbox', { name: 'Tôi đồng ý với các điều khoản và điều kiện' })` | |
| Nút gửi (đăng nhập) | `getByRole('button', { name: 'Đăng nhập', exact: true })` | **Bẫy:** khi đang gửi, nút đổi thành `Đang đăng nhập...`, còn `Đăng nhập` (không `exact`) khớp cả hai trạng thái. Tiêu đề trang cũng là `Đăng nhập` nhưng là `heading`, không lẫn |
| Nút gửi (đăng ký) | `getByRole('button', { name: 'Tạo tài khoản', exact: true })` | Tương tự; đang gửi là `Đang tạo tài khoản...` |
| Alert lỗi đăng nhập | `getByRole('alert').filter({ hasText: 'Email hoặc mật khẩu không hợp lệ' })` | **Bẫy:** toast `react-toastify` cũng có `role="alert"`; chỉ lọc theo chữ mới tách được. Toast lỗi là chữ tiếng Anh của BE (G5) nên không lẫn với chữ này |
| Lỗi dưới ô (đăng ký) | `#name-helper-text`, `#email-helper-text`, `#password-helper-text`; ô có `aria-invalid="true"` | MUI sinh `{id}-helper-text`. Chữ lỗi là tiếng Anh của BE: chỉ kiểm không rỗng |
| Nút hiện/ẩn mật khẩu | `getByRole('button', { name: 'Hiện mật khẩu' })` ↔ `Ẩn mật khẩu` | Có `onMouseDown preventDefault` để ô mật khẩu giữ focus |
| Đã vào ứng dụng | `getByRole('button', { name: 'account of current user' })` và URL `/vi` | `aria-label` của nút avatar là chữ tiếng Anh cố định, không dịch |
| Menu người dùng | Tên và email trong popover; mục `getByRole('menuitem', { name: 'Đăng xuất' })` | Popover có `keepMounted`: tên và email có sẵn trong DOM khi menu đóng, nên phải **mở menu** rồi kiểm tra hiển thị. Chữ cái avatar là `name.charAt(0)`, và là `A` khi chưa có dữ liệu |
| Chuyển hướng | `expect(page).toHaveURL(/\/vi\/login$/)` | URL luôn có tiền tố ngôn ngữ |

**Đề nghị dev (không chặn):** thêm `data-testid` cho Alert lỗi đăng nhập (`login-error`), nút avatar (`user-menu`) và mục đăng xuất (`logout`); đổi `aria-label="account of current user"` thành chữ đã dịch.

## 5. Bảng test case

**Cách đọc.** "Ưu tiên · Tầng · Tag" theo 01-test-strategy mục 8. `U` là user tạo bằng API (mục 4.1). "Hành vi hiện tại" nghĩa là kết quả rút từ code chứ chưa có spec. **Không kiểm chữ toast** (đăng nhập và đăng ký thành công đều có toast tiếng Việt cố định; lỗi là chữ tiếng Anh của BE): bằng chứng là URL, cookie và phần tử trên trang.

### 5.1. Luồng chính

| ID | Tên (hành vi mong đợi) | Ưu tiên · Tầng · Tag | Dữ liệu / tiền điều kiện | Các bước | Kết quả mong đợi | Tham chiếu | Ghi chú |
|---|---|---|---|---|---|---|---|
| TC-AUT-001 | Đăng ký bằng form rồi đăng nhập bằng đúng tài khoản đó | P0 · E2E<br>`@smoke @p0` | Chưa có user. Tên `Nguyễn Thị Ánh`, email duy nhất, mật khẩu `Passw0rd!x` | (1) Mở `/vi/register`. (2) Điền ba ô, tick ô đồng ý. (3) Bấm `Tạo tài khoản`. (4) Ở trang đăng nhập, nhập đúng email và mật khẩu vừa đăng ký, bấm `Đăng nhập`. (5) Mở menu avatar | (1) Form hiện, nút `Tạo tài khoản` đang khóa. (3) Đúng 1 request `POST auth/register` trả `201`; URL `/vi/login`; ô email và mật khẩu **trống** (không điền sẵn). (4) `POST auth/login` `200`; URL `/vi`; nút avatar hiện. (5) Menu hiện `Nguyễn Thị Ánh` và email vừa đăng ký; chữ trong avatar là `N` | Hành vi hiện tại (`register/page.tsx`, `login/page.tsx`) | Test **duy nhất** đăng ký bằng form ở đường đúng. Kiểm mật khẩu đã đăng ký đăng nhập được thật (G2, G3 là hai chỗ có thể làm vỡ). Đăng ký không tự đăng nhập: nếu FE đổi thì sửa bước (4). Tên có dấu để kiểm giá trị hiển thị |
| TC-AUT-002 | Đăng nhập thành công: về trang chủ, có cookie, phiên sống qua tải lại | P0 · E2E<br>`@smoke @p0` | `U` (tên `Mai Khanh`) | (1) Mở `/login` (không tiền tố). (2) Nhập email, mật khẩu; nhấn **Enter** ở ô mật khẩu. (3) Đọc cookie của context. (4) Tải lại trang. (5) Mở menu avatar | (1) Chuyển tới `/vi/login`. (2) `POST auth/login` `200`; URL `/vi` (không phải `/vi/tasks`); nút avatar hiện. (3) Có cookie `access_token`: `path=/`, giá trị không rỗng, `expires` cách hiện tại từ 6,9 đến 7,1 ngày. (4) Vẫn ở `/vi`, không về `/vi/login`. (5) Menu hiện `Mai Khanh` và email của `U` | `lib/api/auth.ts` (`Cookies.set`, `expires: 7`) | Enter kiểm form gửi bằng bàn phím. Đích luôn là trang chủ, không quay lại trang đang xin (G10). Không khẳng định `HttpOnly`/`Secure` (cookie do JS đặt, G6) |
| TC-AUT-003 | Đăng nhập sai: mật khẩu sai và email lạ báo cùng một lỗi, ở lại form, không có phiên; sửa lại thì vào được | P0 · E2E<br>`@p0` | `U`. Bảng: (a) email của `U` + mật khẩu sai `Wrong-pass1`; (b) email không tồn tại + mật khẩu `Passw0rd!x` | Với mỗi dòng: (1) Mở `/vi/login`. (2) Nhập, bấm `Đăng nhập`. Sau dòng (a): (3) Sửa ô mật khẩu thành đúng, bấm lại | (2) `POST auth/login` `401`. Alert `Email hoặc mật khẩu không hợp lệ. Vui lòng thử lại.` hiện; URL vẫn `/vi/login`; **ô email còn nguyên chữ đã nhập** (trang không tải lại); không có cookie `access_token`. Chữ Alert của (a) và (b) **giống hệt** (không lộ email có tồn tại hay không). (3) Alert biến mất, URL `/vi` | `axios.ts` (`401` của `auth/*` không bị coi là phiên hết hạn), `AuthController::login` | Ô email còn nguyên là bằng chứng interceptor không gọi `window.location.href`. Không kiểm toast `Invalid credentials` (tiếng Anh, G5) |

### 5.2. Chặn route và phiên

| ID | Tên (hành vi mong đợi) | Ưu tiên · Tầng · Tag | Dữ liệu / tiền điều kiện | Các bước | Kết quả mong đợi | Tham chiếu | Ghi chú |
|---|---|---|---|---|---|---|---|
| TC-AUT-004 | Chưa đăng nhập: trang riêng tư đưa về login, trang công khai vào được | P0 · E2E<br>`@p0` | Context mới, không cookie. Bảng riêng tư: `/vi`, `/vi/tasks`, `/vi/daily`, `/vi/projects/1`, `/vi/settings/account`, `/en/tasks`, `/tasks`, `/`; thêm dòng cookie **rỗng** (`access_token=`) với `/vi/tasks`. Bảng công khai: `/vi/login`, `/vi/register`, `/en/login` | (1) Với mỗi đường dẫn riêng tư: `goto`. (2) Với mỗi đường dẫn công khai: `goto` | (1) URL cuối là `/vi/login`; riêng `/en/tasks` là `/en/login`. Form đăng nhập hiện. **Không** có request nào tới `GET …/profile` (trang riêng tư không được tải). (2) Ở nguyên URL; form tương ứng hiện | `middleware.ts` | Một test chạy theo bảng. `/vi/projects/1` không cần tồn tại: middleware chặn trước. URL không có tiền tố (`/tasks`, `/`) luôn về `/vi/login`, không theo `Accept-Language`. Chặn nằm ở server nên chạy Chromium là đủ. Nếu Playwright không cho cookie rỗng thì bỏ dòng đó |
| TC-AUT-005 | Đăng xuất: về login, mất cookie, vào lại trang riêng tư bị chặn | P0 · E2E<br>`@p0` | `U`, cookie nạp bằng API | (1) Mở `/vi/tasks`. (2) Mở menu avatar, bấm `Đăng xuất`. (3) Đọc cookie. (4) `goto` `/vi/tasks`, rồi `/vi` | (1) Trang `/vi/tasks` hiện. (2) URL `/vi/login`, form đăng nhập hiện. (3) Không còn cookie `access_token`. (4) Cả hai về `/vi/login` | `Header.tsx` (`handleLogout`), `lib/api/auth.ts` (`logoutUser`) | Đăng xuất **chỉ xóa cookie**, không gọi BE (G6): test không kiểm token đã bị thu hồi. Nếu BE thêm `POST auth/logout`, thêm bước gọi `GET profile` bằng token cũ, mong đợi `401` |
| TC-AUT-006 | Token không còn hợp lệ giữa phiên: FE xóa cookie và đưa về login | P0 · E2E<br>`@p0` | Bảng: (a) cookie `access_token=invalid-token`; (b) token thật đã bị thu hồi: `U` đăng nhập hai lần bằng API lấy `T1`, `T2`; gọi `PUT profile/password` bằng `T2` với `current_password`, `password`, `password_confirmation` (đổi mật khẩu xóa token khác), rồi nạp `T1` vào cookie | (1) Nạp cookie. (2) Mở `/vi/tasks` | (2) URL cuối `/vi/login` và **ổn định** (không vòng lặp chuyển hướng); cookie `access_token` đã bị xóa; request `GET profile` trả `401`; form đăng nhập hiện | `axios.ts` (interceptor), `routes/api.php` (`profile/password`) | Đường đi: middleware cho qua (có cookie) → trang tải → API `401` → interceptor xóa cookie → `window.location.href = "/login"` → next-intl đưa tới `/vi/login`. Chỉ kiểm `vi`; với `en` đích có thể mất ngôn ngữ (G12), chưa quan sát nên chưa có test. Dòng (b) tiêu thụ 1 trong 5 lần `PUT profile/password` mỗi phút |
| TC-AUT-007 | Đăng xuất ở tab 1 thì tab 2 bị đưa về login ở thao tác kế tiếp | P1 · E2E<br>`@p1` | `U`, cookie nạp bằng API; hai `page` trong **một** context | (1) Tab 1 và tab 2 cùng mở `/vi/tasks`. (2) Tab 1: đăng xuất. (3) Tab 2: bấm mục `Việc hằng ngày` trên sidebar | (2) Tab 1 ở `/vi/login`. (3) Tab 2 kết thúc ở `/vi/login` trong vài giây; không kẹt ở màn trống hoặc dòng `Error: …` của Header | `Header.tsx` (trả `<p>Error: …</p>` khi `profile` lỗi), `axios.ts` | Hai tab dùng chung cookie nên tab 2 mất phiên ngay khi tab 1 đăng xuất. Nếu bấm sidebar không gọi API ngay thì dùng `reload`; chốt khi viết |
| TC-AUT-008 | Đăng xuất rồi đăng nhập **người khác** trong cùng tab: không thấy tên hay dữ liệu của người trước, kể cả thoáng qua | P1 · E2E<br>`@p1` | Hai user. `A`: tên `Minh Anh` (chữ đầu `M`), có task `Việc riêng của A` (API). `B`: tên `Khoa Bảo` (chữ đầu `K`), chưa có task. Chữ đầu của cả hai **khác `A`** (chữ mặc định của avatar khi chưa có dữ liệu) | (1) Đăng nhập `A` bằng form, mở `/vi/tasks` (thấy task), đăng xuất. (2) Cài `page.route` giữ `GET profile` 2 giây. (3) Đăng nhập `B` bằng form. (4) Ngay khi URL là `/vi`, lúc `profile` còn đang chờ, đọc chữ trong avatar và nội dung menu. (5) Chờ `profile` trả. (6) Mở menu, rồi mở `/vi/tasks` | (4) Avatar **không** là `M`; menu không chứa `Minh Anh` hay email của `A`. (5) Avatar là `K`. (6) Menu hiện `Khoa Bảo` và email `B`; `/vi/tasks` không có `Việc riêng của A` | `QueryProvider.tsx`, `Header.tsx` (`useQuery(['userInfo'])`), `lib/api/auth.ts` (`logoutUser`), G11 | Đăng nhập và đăng xuất dùng `router.push`, trang không tải lại, nên cache React Query của `A` còn nguyên khi `B` vào. **Theo code, bước (4) nhiều khả năng fail** (cache cũ hiện ra tức thì, `staleTime` mặc định là 0 chỉ làm nó tải lại nền). Fail thì là bug thật: sửa bằng `queryClient.clear()` khi đăng xuất. Giữ test để chặn hồi quy. Làm chậm `profile` là cách duy nhất làm lỗi "thoáng qua" ổn định |

### 5.3. Form đăng ký

| ID | Tên (hành vi mong đợi) | Ưu tiên · Tầng · Tag | Dữ liệu / tiền điều kiện | Các bước | Kết quả mong đợi | Tham chiếu | Ghi chú |
|---|---|---|---|---|---|---|---|
| TC-AUT-009 | Nút đăng ký khóa tới khi đồng ý điều khoản; ô trống không gửi được | P1 · E2E<br>`@p1` | Chưa có user. Theo dõi request `auth/register`. Bảng ô trống: thiếu họ tên / thiếu email / thiếu mật khẩu | (1) Mở `/vi/register`, điền đủ ba ô, **chưa** tick. (2) Tick. (3) Bỏ tick. (4) Với mỗi dòng của bảng: tick, để trống đúng một ô, bấm `Tạo tài khoản` | (1) Nút `Tạo tài khoản` khóa (`disabled`). (2) Mở khóa. (3) Khóa lại. (4) Không có request `auth/register`; URL vẫn `/vi/register`; ô để trống ở trạng thái `validity.valueMissing` | `register/page.tsx` (`disabled={!agree_terms}`; `required` của `AuthField`) | `agree_terms` chỉ ở FE, không gửi lên BE. Ô email là `text` nên định dạng sai chỉ bị BE bắt (TC-AUT-010) |
| TC-AUT-010 | Đăng ký bị `422`: lỗi hiện dưới đúng từng ô, giữ nguyên chữ đã nhập; sửa lại rồi đăng ký được | P1 · E2E<br>`@p1` | Dữ liệu sai cả ba ô: họ tên 256 ký tự `a`, email `khong-phai-email`, mật khẩu 256 ký tự. Sau đó: tên `Lan Hương`, email duy nhất, mật khẩu `Passw0rd!x` | (1) Điền ba ô sai, tick, bấm `Tạo tài khoản`. (2) Sửa ba ô thành dữ liệu hợp lệ, bấm lại | (1) `POST auth/register` `422`; ở lại `/vi/register`; cả ba ô `aria-invalid="true"` và có chữ lỗi không rỗng ngay dưới từng ô; giá trị đã nhập còn nguyên. (2) `201`, URL `/vi/login` | `register/page.tsx` (`formErrors`), `UserRequest` | Ba lỗi cùng lúc để kiểm ánh xạ lỗi → ô. Chữ lỗi là tiếng Anh của BE (G5): chỉ kiểm không rỗng. Ma trận `422` đầy đủ ở PHPUnit TC-AUT-106 |

### 5.4. Form đăng nhập

| ID | Tên (hành vi mong đợi) | Ưu tiên · Tầng · Tag | Dữ liệu / tiền điều kiện | Các bước | Kết quả mong đợi | Tham chiếu | Ghi chú |
|---|---|---|---|---|---|---|---|
| TC-AUT-011 | Dữ liệu sai định dạng: BE từ chối thì báo cùng một lỗi; ô trống thì trình duyệt chặn | P1 · E2E<br>`@p1` | `U`. Bảng: (a) email `khong-phai-email` + mật khẩu đúng; (b) email của `U` + mật khẩu `Pass1` (5 ký tự, dưới `min:6`); (c) email trống; (d) mật khẩu trống | Với mỗi dòng: nhập, bấm `Đăng nhập` | (a), (b): `POST auth/login` `422`; Alert `Email hoặc mật khẩu không hợp lệ…` hiện; ở `/vi/login`; không cookie. (c), (d): không có request `auth/login`; ô trống `valueMissing`; không có Alert | `Api/LoginRequest`, `login/page.tsx` | FE không kiểm định dạng trước khi gửi nên `422` cũng thành cùng một Alert (G5). Biên 5/6 ký tự chi tiết ở PHPUnit TC-AUT-103; ở đây chỉ xác nhận giao diện báo lỗi |

### 5.5. Trạng thái đang gửi và lỗi máy chủ

| ID | Tên (hành vi mong đợi) | Ưu tiên · Tầng · Tag | Dữ liệu / tiền điều kiện | Các bước | Kết quả mong đợi | Tham chiếu | Ghi chú |
|---|---|---|---|---|---|---|---|
| TC-AUT-012 | Đang gửi thì nút khóa và chỉ có một request (đăng nhập và đăng ký) | P1 · E2E<br>`@p1` | Bảng: (a) đăng nhập bằng `U`; (b) đăng ký user mới. `page.route` giữ phản hồi `auth/login` hoặc `auth/register` 1,5 giây; đếm request | (1) Điền hợp lệ, bấm nút gửi. (2) Trong lúc chờ: đọc nút; bấm lần hai (`click({ force: true })`) | (2) Nút hiện `Đang đăng nhập...` (hoặc `Đang tạo tài khoản...`) và `disabled`; số request đúng **1**. Sau khi có phản hồi: (a) URL `/vi`; (b) URL `/vi/login` | `login/page.tsx`, `register/page.tsx` (MUI `Button loading`) | Đáng làm vì bấm đúp ở đăng ký sẽ gửi hai lần cùng email, và lần hai rơi vào lỗi DB (G1). Nút không khóa khi đang tải là bug |
| TC-AUT-013 | Máy chủ lỗi `500` khi gửi form: không treo, có lỗi, thử lại được | P2 · E2E<br>`@p2` | Bảng: (a) `auth/login` trả `500` lần đầu, lần hai chạy thật; (b) `auth/register` tương tự. Dùng `U` cho (a), user mới cho (b) | (1) Gửi form hợp lệ. (2) Bỏ chặn route, gửi lại | (a) Alert hiện (chữ hiện tại vẫn là `Email hoặc mật khẩu không hợp lệ…`, **ghi nhận chứ không khẳng định là đúng**, G5); nút trở lại `Đăng nhập` (không khóa); ở `/vi/login`; gửi lại thành công. (b) Nút `Tạo tài khoản` mở khóa lại; ở `/vi/register`; gửi lại thành công. **Có thông báo lỗi cho người dùng**: `test.fixme` tới khi dev quyết định (G4; hiện không có gì hiện ra) | `register/page.tsx` (`onError` chỉ xử lý `422`), `lib/api/auth.ts` | Hai dòng khác nhau về chuyện có báo lỗi hay không: tách phần `fixme` bằng một `expect` riêng để phần còn lại chạy được ngay |

### 5.6. Tiếng Anh

| ID | Tên (hành vi mong đợi) | Ưu tiên · Tầng · Tag | Dữ liệu / tiền điều kiện | Các bước | Kết quả mong đợi | Tham chiếu | Ghi chú |
|---|---|---|---|---|---|---|---|
| TC-AUT-014 | Hai trang Auth ở `en`: chữ đúng và đường đi giữ tiền tố `/en` | P1 · E2E<br>`@p1 @i18n` | `U`. Đi bằng URL `/en/…`, không đổi `locale` của trình duyệt | (1) Mở `/en/login`. (2) Đăng nhập sai mật khẩu. (3) Bấm `Register here`. (4) Ở `/en/register` đăng ký user mới. (5) Ở `/en/login` đăng nhập bằng user vừa tạo | (1) Tiêu đề và nút `Sign In`; `Sign in to start your session`; nhãn `Email Address`, `Password`; `Don't have an account? Register here`; nút ẩn hiện mật khẩu tên `Show password`. (2) Alert `Invalid email or password. Please try again.` (3) URL `/en/register`; `Create Account`, `Full Name`, `I agree to the terms and conditions`, `Already have an account? Sign in here`. (4) URL `/en/login`. (5) URL `/en` | `messages/en/login.json`, `register.json`, `common.json` | Không kiểm chữ toast và chữ lỗi của BE (không dịch, G5). `/en/tasks` khi chưa đăng nhập về `/en/login`: đã ở TC-AUT-004 |

### 5.7. Điều khiển phụ

| ID | Tên (hành vi mong đợi) | Ưu tiên · Tầng · Tag | Dữ liệu / tiền điều kiện | Các bước | Kết quả mong đợi | Tham chiếu | Ghi chú |
|---|---|---|---|---|---|---|---|
| TC-AUT-015 | Nút hiện/ẩn mật khẩu đổi kiểu ô, giữ giá trị và focus | P2 · E2E<br>`@p2` | Không cần user. Chạy ở cả `/vi/login` và `/vi/register` | (1) Nhập `Passw0rd!x` vào ô mật khẩu. (2) Bấm `Hiện mật khẩu`. (3) Bấm `Ẩn mật khẩu` | (2) Ô có `type="text"`, giá trị vẫn `Passw0rd!x`, nút đổi tên thành `Ẩn mật khẩu`, ô mật khẩu vẫn giữ focus, không có request nào. (3) `type="password"`, nút tên `Hiện mật khẩu` | `components/auth/auth-field.tsx` | Một component dùng chung nên chạy cả hai trang bằng một vòng lặp |
| TC-AUT-016 | Liên kết chéo giữa đăng nhập và đăng ký | P2 · E2E<br>`@p2` | Không cần user | (1) `/vi/login`: bấm `Đăng ký tại đây`. (2) Ở trang đăng ký: bấm `Đăng nhập tại đây` | (1) URL `/vi/register`; tiêu đề `Tạo tài khoản`. (2) URL `/vi/login`; tiêu đề `Đăng nhập`. Dòng `Task Vibe` hiện ở cả hai trang | `auth-footer.tsx`, `(guard)/layout.tsx` | Rẻ, không phụ thuộc BE |

### 5.8. Đề xuất PHPUnit cho dev

Hiện **không có** test nào cho `POST /api/auth/login` và `POST /api/auth/register` (xem mục 2). Đề nghị thêm `tests/Feature/AuthTest.php`. Các test 107 đến 110 chờ quyết định ở mục 8 trước khi viết, vì mong đợi chưa có trong spec.

| ID | Nội dung | Mong đợi | Trạng thái và ghi chú |
|---|---|---|---|
| TC-AUT-101 | Đăng nhập đúng | `200`, `{ token }` không rỗng, không bọc `data`. Dùng token gọi `GET /api/profile` được `200` đúng user | Chưa có |
| TC-AUT-102 | Đăng nhập sai | Mật khẩu sai và email không tồn tại cùng trả `401` với `message` `Invalid credentials` (không lộ email có tồn tại); không tạo token mới trong `personal_access_tokens` | Chưa có |
| TC-AUT-103 | Đăng nhập `422` và biên | Thiếu email; email sai định dạng; thiếu mật khẩu: `422`. Mật khẩu 5 ký tự `422`, 6 ký tự `200` | Chưa có |
| TC-AUT-104 | Nhiều token | Hai lần đăng nhập cho hai token khác nhau, cả hai dùng được | Chưa có. Cơ sở của nhiều tab và nhiều thiết bị |
| TC-AUT-105 | Đăng ký thành công | `201`; `code`, `message`, `data` gồm `id`, `name`, `email`, `avatar_url`, `created_at`, `updated_at` và **không có** `password`; DB có hàng; `password` đã băm (`Hash::check` đúng mật khẩu gửi lên); đăng nhập được ngay bằng mật khẩu đó | Chưa có (`UserRegistrationTest` gọi nhầm `/api/users`, đang fail) |
| TC-AUT-106 | Đăng ký `422` và biên | Thiếu từng trường; email sai định dạng: `422` với lỗi ở đúng `errors.{trường}`. `name`, `email`, `password` đủ 255 ký tự `201`, 256 ký tự `422` | Chưa có |
| TC-AUT-107 | Đăng ký email trùng | **Mong đợi `422`** với `errors.email` (hiện `500`, G1) | Đang fail, trùng với `UserTest::test_cannot_create_user_with_existing_email`: sửa `UserRequest` một chỗ là hết cả hai |
| TC-AUT-108 | Đăng ký mật khẩu 1 đến 5 ký tự | **Mong đợi `422`** ở `errors.password`, để khớp `min:6` của đăng nhập (G2). Hiện tạo được tài khoản không đăng nhập được | Chờ quyết định |
| TC-AUT-109 | Email chữ hoa/thường và khoảng trắng hai đầu | Đăng ký `A@X.com ` rồi đăng nhập `a@x.com`; đăng ký `a@x.com` sau `A@x.com` (G13) | Chờ quyết định. Kết quả phụ thuộc collation của DB (MySQL `_ci` không phân biệt, SQLite có) nên phải chạy trên cùng loại DB với môi trường thật |
| TC-AUT-110 | Email chào mừng | Mật khẩu in trong email khớp mật khẩu đã đăng ký, hoặc email không in mật khẩu (G3). Dùng `Mail::fake()` | Chờ quyết định. Hiện email in một mật khẩu ngẫu nhiên không phải mật khẩu người dùng đặt |

## 6. Ma trận truy vết

Không có spec nên truy vết theo **hành vi trong code** (mục 1.2).

| Hành vi | Test E2E | Test PHPUnit |
|---|---|---|
| Đăng ký tạo tài khoản dùng được | 001, 010 | 105 |
| Ô đồng ý điều khoản khóa nút | 009 | không áp dụng |
| Đăng ký `422` hiện dưới từng ô | 010 | 106 |
| Đăng nhập thành công, cookie, về trang chủ | 002 | 101 |
| Đăng nhập sai không lộ email có tồn tại | 003 | 102 |
| Đăng nhập sai định dạng | 011 | 103 |
| Chặn route khi không có cookie | 004 | không áp dụng |
| `401` giữa phiên thì xóa cookie, về login | 006 | (đã có ở các test module khác) |
| Đăng xuất | 005, 007 | không áp dụng (không có endpoint) |
| Không lẫn dữ liệu giữa hai người dùng cùng tab | 008 | không áp dụng |
| Đang gửi chỉ một request | 012 | không áp dụng |
| Lỗi máy chủ | 013 | không áp dụng |
| `vi` và `en` | 014, 001 đến 004 (chữ `vi`) | không áp dụng |
| Điều khiển phụ | 015, 016 | không áp dụng |

## 7. Kế hoạch tự động hóa

### 7.1. Phụ thuộc

- **Nền** (00-overview mục 4): `baseURL`, `API_URL`, `locale: 'vi-VN'`, fixture tạo user bằng API và nạp cookie. Auth là nơi viết fixture này nên các test Auth là **test đầu tiên** của cả repo.
- Không cần seed, scheduler, Reverb hay đồng hồ giả. Toàn bộ chạy được với một BE và một FE đang chạy, `MAIL_MAILER=log`.
- `data-testid` không chặn (mục 4.3); chỉ nên hỏi dev trước khi viết.

### 7.2. Thứ tự

1. **Fixture và TC-AUT-002, 003** (đăng nhập bằng form, sai mật khẩu): kiểm tra locator ở mục 4.3 chạy đúng trước khi viết tiếp.
2. **TC-AUT-001, 004, 005, 006**: hoàn tất P0. TC-AUT-001 và 002 gắn `@smoke` (chạy cả 3 trình duyệt); phần còn lại chạy Chromium.
3. **TC-AUT-009 đến 012, 014**, rồi **007, 008**. TC-AUT-008 nên chạy sớm vì có thể lộ lỗi thật (G11).
4. **TC-AUT-013, 015, 016** sau cùng.
5. Song song, dev viết `AuthTest` (mục 5.8); riêng 107 đến 110 chờ mục 8.

### 7.3. Số liệu

| | P0 | P1 | P2 | Tổng |
|---|:-:|:-:|:-:|:-:|
| E2E | 6 (001 đến 006) | 7 (007 đến 012, 014) | 3 (013, 015, 016) | **16** |
| PHPUnit đề xuất | | | | **10** (101 đến 110) |

`@smoke`: 001, 002. `@i18n`: 014. Mỗi test dùng user riêng; test chạy song song không giẫm nhau. Dự kiến TC-AUT-008 và 012 dễ chập chờn nhất (có `page.route` và đo thời điểm); chạy lặp 10 lần trước khi đưa vào CI.

## 8. Phát hiện khi thiết kế và câu hỏi còn mở

Rút từ đọc code, **chưa kiểm chứng trên hệ thống chạy**. "Hỏi" là người cần quyết định.

| # | Phát hiện | Căn cứ | Hỏi / đề nghị | Ảnh hưởng test |
|---|---|---|---|---|
| G1 | Đăng ký email trùng kết thúc bằng lỗi DB (`500`) thay vì `422`; UI không báo gì (G4) | `UserRequest` không có `unique`; cột `email` có `unique` trong migration | Dev: thêm `unique:users,email` (00-test-object câu 12) | TC-AUT-107; không có test E2E tới khi sửa |
| G2 | Đăng ký **không có độ dài tối thiểu** cho mật khẩu, đăng nhập đòi `min:6`. Người đăng ký bằng mật khẩu 1 đến 5 ký tự tạo được tài khoản rồi **không đăng nhập được** (nhận `422`, FE chỉ báo "không hợp lệ") | `UserRequest` và `Api/LoginRequest` | Dev, chủ sản phẩm: thêm `min` cho đăng ký (đề nghị bằng nhau ở hai nơi) | TC-AUT-108. TC-AUT-001 dùng mật khẩu 10 ký tự nên không dính |
| G3 | Email chào mừng in một mật khẩu **ngẫu nhiên** không liên quan mật khẩu người dùng đã đặt: `UserService::create` sinh `$randomPassword` chỉ để gửi mail, còn mật khẩu lưu là mật khẩu gửi lên. Người làm theo email sẽ không đăng nhập được | `UserService::create`, `emails/user-registration.blade.php` | Dev: bỏ khối mật khẩu khỏi email, hoặc bỏ email (có vẻ là di sản của luồng admin tạo user) | TC-AUT-110 |
| G4 | Đăng ký gặp lỗi **không phải** `422` (`500`, mất mạng): không có toast, không có chữ lỗi; người dùng không biết chuyện gì xảy ra | `register/page.tsx` (`onError` chỉ xử lý `422`), `registerUser` không toast lỗi | Dev: thêm thông báo lỗi chung | TC-AUT-013 dòng (b), phần `fixme` |
| G5 | Đăng nhập: mọi lỗi (`401`, `422`, `500`, mất mạng) đều hiện "Email hoặc mật khẩu không hợp lệ", kể cả khi lỗi do máy chủ. Toast lỗi là chữ tiếng Anh của BE (`Invalid credentials`) hoặc `Có lỗi xảy ra`; lỗi `422` ở form đăng ký cũng là tiếng Anh dù giao diện `vi`. Toast thành công cố định tiếng Việt | `login/page.tsx`, `lib/api/auth.ts` | Chủ sản phẩm, dev: phân biệt lỗi máy chủ với sai thông tin; dịch chữ lỗi | Không kiểm chữ toast và chữ lỗi BE (TC-AUT-003, 010, 013, 014) |
| G6 | Đăng xuất chỉ xóa cookie ở trình duyệt. BE không có endpoint đăng xuất, token **không hết hạn**, nên token đã "đăng xuất" vẫn dùng được cho tới khi người dùng đổi mật khẩu. Cookie do JS đặt nên không `HttpOnly` | `lib/api/auth.ts`, `config/sanctum.php` (`expiration: null`) | Chủ sản phẩm, dev: có thêm `POST auth/logout` xóa token, và đặt hạn token không? | TC-AUT-005 ghi chú |
| G7 | `middleware.ts` dòng 30 gọi `console.log(token?.value, …)`: **in token đăng nhập ra log máy chủ ở mọi request** | `middleware.ts` | Dev: xóa dòng này trước khi lên môi trường chung | Không có test |
| G8 | `auth/login` và `auth/register` không giới hạn tần suất (chỉ `profile/password` có `throttle`): dò mật khẩu được | `routes/api.php` | Chủ sản phẩm, dev: thêm `throttle`. Nếu thêm thì test Auth chạy song song có thể dính `429`; tính lại cách tạo user | Không có test |
| G9 | Người đã đăng nhập vẫn mở được `/login`, `/register` (middleware không chuyển đi) | `middleware.ts` | Chủ sản phẩm: mong đợi gì? | Chưa có test (mục 3.1) |
| G10 | Sau đăng nhập luôn về trang chủ, không quay lại trang đang xin | `login/page.tsx` (`router.push(HOME)`) | Chủ sản phẩm: có cần `returnUrl`? | TC-AUT-002, 004 ghi nhận hành vi hiện tại |
| G11 | Đăng xuất không xóa cache React Query (`QueryClient` dùng chung toàn phiên). Đăng nhập người khác trong cùng tab có thể thoáng thấy tên và dữ liệu của người trước | `QueryProvider.tsx`, `logoutUser` | Dev: `queryClient.clear()` khi đăng xuất | TC-AUT-008 (nhiều khả năng fail) |
| G12 | Khi `401`, FE chuyển bằng `window.location.href = "/login"` (không tiền tố ngôn ngữ). Người đang dùng `en` có thể bị đưa tới `/vi/login` | `axios.ts` | Chạy thử rồi hỏi dev | TC-AUT-006 chỉ kiểm `vi` |
| G13 | Email chữ hoa/thường và khoảng trắng: `User::where('email', …)` phụ thuộc collation DB; chưa rõ có được đăng ký `a@x.com` và `A@x.com` cùng lúc, hay đăng nhập khác chữ hoa | `AuthController::login`, `UserRequest` | Dev: chuẩn hóa email về chữ thường khi lưu và khi tra | TC-AUT-109 |

**Điểm cần chốt trước khi viết test:** (1) cách `getByLabel('Mật khẩu', { exact: true })` hoạt động với nhãn có dấu `*` (mục 4.3), (2) TC-AUT-004 với cookie rỗng, (3) đường đi ở bước (3) của TC-AUT-007, (4) có thêm `data-testid` hay không. Bốn điều này xác nhận được trong buổi viết test đầu tiên, không cần hỏi ai.
