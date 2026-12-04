import type { Page } from '@playwright/test';

import { screenshotPages } from './support';

const waitForSuggestions = async (page: Page) => {
  await page
    .getByRole('heading', {
      name: 'Organisaties waarvoor je eerder al invoerde',
    })
    .waitFor();
};

screenshotPages([
  {
    title: 'dashboard events overview',
    path: '/dashboard',
    fitContent: true,
  },
  {
    title: 'dashboard places overview',
    path: '/dashboard?tab=places',
    fitContent: true,
  },
  {
    title: 'dashboard organizers overview',
    path: '/dashboard?tab=organizers',
    beforeScreenshot: waitForSuggestions,
    fitContent: true,
  },
]);
