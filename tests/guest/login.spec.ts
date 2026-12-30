import {test, expect} from '@playwright/test';
import { accounts } from "@/config/env";

test('login', async ({page}) => {
    await page.goto('/vi/login');

    await page.getByLabel('Địa chỉ Email').fill(accounts.user.email);
    await page.getByLabel('Mật khẩu').first().fill(accounts.user.password);

    await page.getByRole('button', { name: 'Đăng nhập' }).click();

    await expect(page).toHaveURL('/vi');
    await expect(page.getByRole('heading', { name: /Task Vibe/ })).toBeVisible();
});
