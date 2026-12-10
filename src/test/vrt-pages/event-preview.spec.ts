import type { Page } from '@playwright/test';

import { screenshotPages } from './support';

const PUBLISHED_EVENT_PATH = '/events/vrt-mock-event-1';
const DRAFT_EVENT_PATH = '/events/vrt-mock-event-5';
const REJECTED_EVENT_PATH = '/events/vrt-mock-event-6';
const DELETED_EVENT_PATH = '/events/vrt-mock-event-12';

const waitForText = (text: string | RegExp) => async (page: Page) => {
  await page.getByText(text, { exact: true }).waitFor();
};

screenshotPages([
  {
    title: 'event preview published',
    path: PUBLISHED_EVENT_PATH,
    fitContent: true,
    beforeScreenshot: waitForText(/^Gepubliceerd op /),
  },
  {
    title: 'event preview draft',
    path: DRAFT_EVENT_PATH,
    fitContent: true,
    beforeScreenshot: waitForText('Kladversie'),
  },
  {
    title: 'event preview rejected',
    path: REJECTED_EVENT_PATH,
    fitContent: true,
    beforeScreenshot: waitForText('Publicatie afgewezen'),
  },
  {
    title: 'event preview deleted',
    path: DELETED_EVENT_PATH,
    fitContent: true,
    beforeScreenshot: waitForText('Verwijderd'),
  },
]);
