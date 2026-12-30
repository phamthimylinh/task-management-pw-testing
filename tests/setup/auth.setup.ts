import { test as setup, expect } from "@playwright/test";
import { AUTH_FILES } from "@/config/paths";
import { env } from "@/config/env";
import { accounts } from "@/config/env";

setup("authenticate user", async ({ request, context }) => {
  const res = await request.post(`${env.apiURL}auth/login`, {
    data: { email: accounts.user.email, password: accounts.user.password },
  });
  expect(res.ok()).toBeTruthy();

  const { token } = await res.json();
  await context.addCookies([
    { name: "access_token", value: token, url: env.baseURL },
  ]);
  await context.storageState({ path: AUTH_FILES.user });

  //   await page.context().storageState({ path: AUTH_FILES.user });
});

setup("authenticate admin", async ({ request, context }) => {
  const res = await request.post(`${env.apiURL}auth/login`, {
    data: { email: accounts.admin.email, password: accounts.admin.password },
  });
  expect(res.ok()).toBeTruthy();

  const { token } = await res.json();
  await context.addCookies([
    { name: "access_token", value: token, url: env.baseURL },
  ]);

  await context.storageState({ path: AUTH_FILES.admin });
});
