import { expect, type Locator, type Page } from '@playwright/test';
import { format } from 'date-fns';

import { vrtDaysFromNow } from '../../../scripts/vrt/pins/clock.mjs';
import { screenshotPages } from './support';

const CREATE_EVENT_PATH = '/create?scope=events';

const CALENDAR_STEP_NUMBER = 3;

const MULTIPLE_DAYS_COUNT = 3;

const PERIODIC_LENGTH_IN_DAYS = 21;

const PERIODIC_END_DATE = format(
  vrtDaysFromNow(PERIODIC_LENGTH_IN_DAYS),
  'dd/MM/yyyy',
);

const formStep = (stepNumber: number) => (page: Page) =>
  page.getByTestId(`step-${stepNumber}`);

const calendarStep = formStep(CALENDAR_STEP_NUMBER);

const openCalendarStep = async (page: Page) => {
  await page.getByRole('button', { name: 'Concert', exact: true }).click();
  await calendarStep(page).waitFor();
};

const chooseFixedDays = (page: Page) =>
  calendarStep(page)
    .getByRole('button', {
      name: 'Op vaste wekelijkse momenten of doorlopend',
    })
    .click();

const addDayButton = (page: Page) =>
  calendarStep(page).getByRole('button', { name: 'Dag toevoegen' });

const dateInputs = (page: Page, label: string) =>
  calendarStep(page).getByLabel(label, { exact: true });

const fillDatePicker = async (input: Locator, date: string) => {
  await input.fill(date);
  await input.press('Escape');
  await expect(input).toBeFocused();
  await input.blur();
  await expect(input).toHaveValue(date);
};

screenshotPages([
  {
    title: 'create calendar single',
    path: CREATE_EVENT_PATH,
    locator: calendarStep,
    fitContent: true,
    beforeScreenshot: async (page) => {
      await openCalendarStep(page);
      await addDayButton(page).waitFor();
    },
  },
  {
    title: 'create calendar multiple',
    path: CREATE_EVENT_PATH,
    locator: calendarStep,
    fitContent: true,
    beforeScreenshot: async (page) => {
      await openCalendarStep(page);
      for (let day = 1; day < MULTIPLE_DAYS_COUNT; day++) {
        await addDayButton(page).click();
      }
      await expect(dateInputs(page, 'Start')).toHaveCount(MULTIPLE_DAYS_COUNT);
    },
  },
  {
    title: 'create calendar periodic',
    path: CREATE_EVENT_PATH,
    locator: calendarStep,
    fitContent: true,
    beforeScreenshot: async (page) => {
      await openCalendarStep(page);
      await chooseFixedDays(page);
      await fillDatePicker(dateInputs(page, 'Einde'), PERIODIC_END_DATE);
      await expect(
        calendarStep(page).getByText(/korter dan 2 weken/),
      ).toHaveCount(0);
    },
  },
  {
    title: 'create calendar permanent',
    path: CREATE_EVENT_PATH,
    locator: calendarStep,
    fitContent: true,
    beforeScreenshot: async (page) => {
      await openCalendarStep(page);
      await chooseFixedDays(page);
      await calendarStep(page)
        .getByRole('radio', { name: 'Permanent' })
        .click();
      await expect(dateInputs(page, 'Start')).toHaveCount(0);
      await calendarStep(page)
        .getByRole('button', { name: 'Uren toevoegen' })
        .waitFor();
    },
  },
]);
