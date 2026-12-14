import type { Page } from '@playwright/test';

import { screenshotPages } from './support';

const announcementsModal = (page: Page) =>
  page
    .getByRole('dialog')
    .filter({ hasText: 'Nieuw in UiTdatabank' })
    .locator('.modal-content');

screenshotPages([
  {
    title: 'announcements',
    path: '/manage/labels',
    locator: announcementsModal,
    beforeScreenshot: (page) =>
      page.getByRole('button', { name: /^Nieuwigheden \d+$/ }).click(),
  },
]);
