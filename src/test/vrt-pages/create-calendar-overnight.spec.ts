import { expect, type Page } from '@playwright/test';

import { screenshotPages } from './support';

const CREATE_EVENT_PATH = '/create?scope=events';

const CALENDAR_STEP_NUMBER = 3;

const formStep = (stepNumber: number) => (page: Page) =>
  page.getByTestId(`step-${stepNumber}`);

const calendarStep = formStep(CALENDAR_STEP_NUMBER);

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
