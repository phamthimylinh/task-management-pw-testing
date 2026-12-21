# Cấu trúc
```
task-management-pw-testing/
├── playwright.config.ts
├── tsconfig.json              # paths: @pages, @components, @fixtures, @api, @data, @config
├── eslint.config.mjs
├── .env.example               # BASE_URL, API_URL
├── docs/                      # giữ nguyên
├── src/
│   ├── config/env.ts          # đọc và kiểm tra BASE_URL, API_URL
│   ├── api/                   # gọi BE để tạo dữ liệu nền (APIRequestContext)
│   │   ├── api-client.ts      # baseURL = API_URL, tự gắn token
│   │   ├── auth.api.ts        # register, login
│   │   ├── projects.api.ts    # createProject, addMember (gom 1 chỗ), deleteProject
│   │   ├── tasks.api.ts       # task, sub-task, comment
│   │   └── timer.api.ts       # timer, time-log
│   ├── data/factories.ts      # uniqueName(), buildUser(), buildTask()...
│   ├── components/            # UI xuất hiện ở nhiều trang
│   │   ├── header.component.ts        # chuông, mini timer, menu avatar
│   │   ├── sidebar.component.ts
│   │   ├── task-modal.component.ts    # sub-task, comment, ghi giờ, timer
│   │   └── members-dialog.component.ts
│   ├── pages/                 # mỗi route một Page Object
│   │   ├── login.page.ts, register.page.ts, dashboard.page.ts
│   │   ├── tasks.page.ts      # /tasks, /created, /assigned, /completed
│   │   ├── project.page.ts    # /projects/[id]
│   │   ├── daily.page.ts
│   │   └── settings/          # account, timer, notifications, projects
│   └── fixtures/
│       ├── index.ts           # export { test, expect } (test.extend gộp)
│       ├── user.fixture.ts    # 1 user riêng cho mỗi test, page đã đăng nhập
│       ├── team.fixture.ts    # owner, manager, member, outsider và 1 project
│       └── pages.fixture.ts   # loginPage, dailyPage...
└── tests/                     # chỉ có spec, mỗi module một thư mục
    ├── auth/  projects/  members/  tasks/  subtasks/
    ├── timer/  time-logs/  daily/  account/
    └── notifications/  personal-views/  comments/  dashboard/
```
