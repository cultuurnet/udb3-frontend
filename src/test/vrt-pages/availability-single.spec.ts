import { expect } from '@playwright/test';

import { screenshotPages } from './support';

const SINGLE_CALENDAR_EVENT_AVAILABILITY_PATH =
  '/events/vrt-mock-event-4/availability';
const PERMANENT_PLACE_AVAILABILITY_PATH =
  '/places/vrt-mock-place-1/availability';

screenshotPages([
  {
    title: 'availability single',
    path: SINGLE_CALENDAR_EVENT_AVAILABILITY_PATH,
    fitContent: true,
    beforeScreenshot: async (page) => {
      const postponed = page.getByRole('radio', { name: 'Uitgesteld' });
      await postponed.check();
      await postponed.blur();
      await expect(page.getByLabel('Reden')).toBeEnabled();
    },
  },
  {
    title: 'availability single without booking',
    path: PERMANENT_PLACE_AVAILABILITY_PATH,
    fitContent: true,
  },
]);
