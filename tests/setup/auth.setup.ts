import { test as setup, expect } from '@playwright/test';
import { AUTH_FILES } from '@/config/paths';
import { env } from '@/config/env';

setup('authenticate', async ({ page}) => {
    await page.goto('/vi/login');

    await page.getByLabel('Địa chỉ Email').fill('linh.ptm11@gmail.com');
    await page.getByLabel('Mật khẩu').first().fill('12345678');

    await page.getByRole('button', { name: 'Đăng nhập' }).click();

    await expect(page).toHaveURL('/vi');
    await expect(page.getByRole('heading', { name: /Task Vibe/ })).toBeVisible();

    await page.context().storageState({ path: AUTH_FILES['user1'] });
})

setup('authenticate user 2', async ({ request, context}) => {
    const res = await request.post(`${env.apiURL}auth/login`, {
    data: { email: 'linh.ptm11@gmail.com', password: '12345678' },
  });
  expect(res.ok()).toBeTruthy();

  const { token } = await res.json();
  await context.addCookies([{ name: 'access_token', value: token, url: env.baseURL }]);

    await context.storageState({ path: AUTH_FILES['user2'] });
})