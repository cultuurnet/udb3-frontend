import { expect, type Page } from '@playwright/test';

import { CREATE_EVENT_PATH, OfferFormSteps } from './constants';
import { formStep } from './interactions';
import { screenshotPages } from './support';

const calendarStep = formStep(OfferFormSteps.CALENDAR);

const openCalendarStep = async (page: Page) => {
  await page
    .getByRole('button', { name: 'Kamp of vakantie', exact: true })
    .click();
  await calendarStep(page).waitFor();
};

screenshotPages([
  {
    title: 'create calendar overnight',
    path: CREATE_EVENT_PATH,
    locator: calendarStep,
    fitContent: true,
    beforeScreenshot: async (page) => {
      await openCalendarStep(page);
      const overnightSwitch = calendarStep(page).getByLabel('Met overnachting');
      await overnightSwitch.click();
      await expect(overnightSwitch).toBeChecked();
      await overnightSwitch.blur();
    },
  },
]);
