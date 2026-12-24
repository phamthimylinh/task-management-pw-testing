import {test, expect} from '@playwright/test';

test('login', async ({page}) => {
    await page.goto('/vi/login');

    await page.getByLabel('Địa chỉ Email').fill('linh.ptm11@gmail.com');
    await page.getByLabel('Mật khẩu').first().fill('12345678');

    await page.getByRole('button', { name: 'Đăng nhập' }).click();

    await expect(page).toHaveURL('/vi');
    await expect(page.getByRole('heading', { name: /Task Vibe/ })).toBeVisible();
});
