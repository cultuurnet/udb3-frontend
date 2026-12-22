import { expect, type Page } from '@playwright/test';

import { screenshotPages } from './support';

const PARTLY_TRANSLATED_EVENT_PATH = '/events/vrt-mock-event-14/translate';
const TITLE_ONLY_EVENT_PATH = '/events/vrt-mock-event-15/translate';

const EDITABLE_TRANSLATION_COUNT = 3;

const selectTab = async (page: Page, name: string) => {
  const tab = page.getByRole('tab', { name });
  await tab.click();
  await page.mouse.move(0, 0);
  await expect(tab).toHaveAttribute('aria-selected', 'true');
  await expect(
    page.getByRole('tabpanel').getByRole('textbox', { name: 'rdw-editor' }),
  ).toHaveCount(EDITABLE_TRANSLATION_COUNT);
};

screenshotPages([
  {
    title: 'event translate title',
    path: PARTLY_TRANSLATED_EVENT_PATH,
    fitContent: true,
    beforeScreenshot: async (page) => {
      await expect(page.getByPlaceholder('Vertaal titel in fr')).toHaveValue(
        'VRT mock évènement — partiellement traduit',
      );
    },
  },
  {
    title: 'event translate description',
    path: PARTLY_TRANSLATED_EVENT_PATH,
    fitContent: true,
    beforeScreenshot: (page) => selectTab(page, 'Beschrijving'),
  },
  {
    title: 'event translate faq',
    path: PARTLY_TRANSLATED_EVENT_PATH,
    fitContent: true,
    beforeScreenshot: (page) => selectTab(page, 'FAQ'),
  },
  {
    title: 'event translate title only',
    path: TITLE_ONLY_EVENT_PATH,
    fitContent: true,
    beforeScreenshot: async (page) => {
      await expect(page.getByRole('tab')).toHaveCount(1);
      await expect(
        page.getByText('VRT mock evenement — enkel een titel', { exact: true }),
      ).toBeVisible();
    },
  },
]);
