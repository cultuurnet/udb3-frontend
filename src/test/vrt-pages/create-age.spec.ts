import { expect, type Page } from '@playwright/test';

import { screenshotPages } from './support';

const CREATE_EVENT_PATH = '/create?scope=events';

const NAME_AND_AGE_STEP_NUMBER = 5;

const formStep = (stepNumber: number) => (page: Page) =>
  page.getByTestId(`step-${stepNumber}`);

const nameAndAgeStep = formStep(NAME_AND_AGE_STEP_NUMBER);

const openNameAndAgeStep = async (page: Page) => {
  await page.getByRole('button', { name: 'Concert', exact: true }).click();
  await page.getByRole('button', { name: 'Online', exact: true }).click();
  await nameAndAgeStep(page).waitFor();
};

const fillAgeRange = async (
  page: Page,
  { min, max }: { min: string; max: string },
) => {
  const step = nameAndAgeStep(page);
  await step.getByLabel('Van', { exact: true }).fill(min);
  await step.getByLabel('Tot', { exact: true }).fill(max);
  await step.getByLabel('Tot', { exact: true }).blur();
};

const fillBirthdate = async (
  page: Page,
  { id, date }: { id: string; date: string },
) => {
  const input = page.locator(`#${id}`);
  await input.fill(date);
  await input.press('Escape');
  await expect(input).toBeFocused();
  await input.blur();
};

const presetsHint = (page: Page) =>
  nameAndAgeStep(page).getByText('Of kies een leeftijdscategorie', {
    exact: true,
  });

screenshotPages([
  {
    title: 'create age default',
    path: CREATE_EVENT_PATH,
    locator: nameAndAgeStep,
    fitContent: true,
    beforeScreenshot: async (page) => {
      await openNameAndAgeStep(page);
      await presetsHint(page).waitFor();
    },
  },
  {
    title: 'create age preset',
    path: CREATE_EVENT_PATH,
    locator: nameAndAgeStep,
    fitContent: true,
    beforeScreenshot: async (page) => {
      await openNameAndAgeStep(page);
      await nameAndAgeStep(page)
        .getByRole('button', { name: /^Volwassenen/ })
        .click();
      await nameAndAgeStep(page)
        .getByRole('button', { name: 'Wijzig leeftijd', exact: true })
        .waitFor();
    },
  },
  {
    title: 'create age birthdate range',
    path: CREATE_EVENT_PATH,
    locator: nameAndAgeStep,
    fitContent: true,
    beforeScreenshot: async (page) => {
      await openNameAndAgeStep(page);
      await page.getByTestId('age-input-mode-date_of_birth').click();
      await fillBirthdate(page, {
        id: 'age-birth-date-min',
        date: '01/01/1980',
      });
      await fillBirthdate(page, {
        id: 'age-birth-date-max',
        date: '01/01/1990',
      });
      await expect(page.locator('#age-birth-date-max')).toHaveValue(
        '01/01/1990',
      );
      await expect(page.getByRole('dialog')).toHaveCount(0);
    },
  },
  {
    title: 'create age children only',
    path: CREATE_EVENT_PATH,
    locator: nameAndAgeStep,
    fitContent: true,
    beforeScreenshot: async (page) => {
      await openNameAndAgeStep(page);
      await fillAgeRange(page, { min: '6', max: '12' });
      await nameAndAgeStep(page)
        .getByText('Voor wie is deze activiteit?', { exact: true })
        .waitFor();
    },
  },
]);
