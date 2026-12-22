import { expect } from '@playwright/test';

import { screenshotPages } from './support';

const MULTIPLE_CALENDAR_EVENT_DUPLICATE_PATH =
  '/events/vrt-mock-event-1/duplicate';

const SOURCE_EVENT_DAY_COUNT = 2;

screenshotPages([
  {
    title: 'event duplicate',
    path: MULTIPLE_CALENDAR_EVENT_DUPLICATE_PATH,
    fitContent: true,
    beforeScreenshot: async (page) => {
      await expect(page.getByLabel('Start', { exact: true })).toHaveCount(
        SOURCE_EVENT_DAY_COUNT,
      );
      await page
        .getByRole('button', { name: 'Kopiëren en aanpassen' })
        .waitFor();
    },
  },
]);
