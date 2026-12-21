import { expect, type Locator, type Page } from '@playwright/test';

import { screenshotPages } from './support';

const CREATE_EVENT_PATH = '/create?scope=events';

const CALENDAR_STEP_NUMBER = 3;

const ACTIVITY_HOURS = { start: '10:00', end: '16:00' };

const CHILDCARE_OUTSIDE_ACTIVITY = { start: '08:00', end: '18:00' };

const CHILDCARE_INSIDE_ACTIVITY = { start: '11:00', end: '15:00' };

const formStep = (stepNumber: number) => (page: Page) =>
  page.getByTestId(`step-${stepNumber}`);

const calendarStep = formStep(CALENDAR_STEP_NUMBER);

const childcareTimeInput = (page: Page, edge: 'start' | 'end') =>
  calendarStep(page).locator(
    `input[id$="-childcare-time-span-picker-${edge}"]`,
  );

const fillTime = async (input: Locator, time: string) => {
  await input.fill(time);
  await input.press('Escape');
  await input.blur();
  await expect(input).toHaveValue(time);
};

const openCalendarStep = async (page: Page) => {
  await page.getByRole('button', { name: 'Concert', exact: true }).click();
  await calendarStep(page).waitFor();
};

const fillChildcareHours = async (
  page: Page,
  { start, end }: { start: string; end: string },
) => {
  const step = calendarStep(page);
  await fillTime(step.getByLabel('Beginuur'), ACTIVITY_HOURS.start);
  await fillTime(step.getByLabel('Einduur'), ACTIVITY_HOURS.end);
  await step.getByRole('checkbox', { name: 'Vooropvang' }).click();
  await step.getByRole('checkbox', { name: 'Naopvang' }).click();
  await fillTime(childcareTimeInput(page, 'start'), start);
  await fillTime(childcareTimeInput(page, 'end'), end);
  await expect(page.getByRole('listbox')).toHaveCount(0);
};

screenshotPages([
  {
    title: 'create calendar childcare',
    path: CREATE_EVENT_PATH,
    locator: calendarStep,
    fitContent: true,
    beforeScreenshot: async (page) => {
      await openCalendarStep(page);
      await fillChildcareHours(page, CHILDCARE_OUTSIDE_ACTIVITY);
    },
  },
  {
    title: 'create calendar childcare overlap',
    path: CREATE_EVENT_PATH,
    locator: calendarStep,
    fitContent: true,
    beforeScreenshot: async (page) => {
      await openCalendarStep(page);
      await fillChildcareHours(page, CHILDCARE_INSIDE_ACTIVITY);
      await calendarStep(page)
        .getByText('moet voor het startuur van de activiteit liggen')
        .waitFor();
      await calendarStep(page)
        .getByText('moet na het einduur van de activiteit liggen')
        .waitFor();
    },
  },
]);
