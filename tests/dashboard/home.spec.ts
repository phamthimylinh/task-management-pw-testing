import {test, expect} from '@playwright/test';
import { AUTH_FILES } from '@/config/paths';
import { accounts } from '@/config/env';

test.use({ storageState: AUTH_FILES.user }); 

test('Go to home page', async ({page}) => {
    await page.goto('/vi');

    await expect(page).toHaveURL('/vi');
    await expect(page.getByRole('heading', { name: /Task Vibe/ })).toBeVisible();

    // sidebar
    // await expect(page.getByText(accounts.user.email).filter({ visible: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Quản trị', exact: true })).toHaveCount(0);
})
