import { expect, type Locator, type Page } from '@playwright/test';
import { format } from 'date-fns';

import {
  EXISTING_PLACE_NAME,
  EXISTING_PLACES_STREET,
  STREET_TYPEAHEAD_SEARCH,
} from '../../../scripts/vrt/fixtures/addresses.mjs';
import { vrtDaysFromNow } from '../../../scripts/vrt/pins/clock.mjs';
import { screenshotPages } from './support';

const CREATE_PLACE_PATH = '/create?scope=places';

const SCOPE_STEP_NUMBER = 1;
const TYPE_STEP_NUMBER = 2;
const CALENDAR_STEP_NUMBER = 3;
const ADDRESS_STEP_NUMBER = 4;
const NAME_AND_AGE_STEP_NUMBER = 5;

const PLACE_TYPE = 'Bioscoop';

const MUNICIPALITY_SEARCH = '1000';
const MUNICIPALITY = '1000 Brussel';

const OPENING_DAYS = ['Ma', 'Wo', 'Vr'];

const PERIODIC_LENGTH_IN_DAYS = 21;

const PERIODIC_END_DATE = format(
  vrtDaysFromNow(PERIODIC_LENGTH_IN_DAYS),
  'dd/MM/yyyy',
);

const formStep = (stepNumber: number) => (page: Page) =>
  page.getByTestId(`step-${stepNumber}`);

const calendarStep = formStep(CALENDAR_STEP_NUMBER);
const addressStep = formStep(ADDRESS_STEP_NUMBER);
const nameAndAgeStep = formStep(NAME_AND_AGE_STEP_NUMBER);

const typeButton = (page: Page) =>
  page.getByRole('button', { name: PLACE_TYPE, exact: true });

const selectType = async (page: Page) => {
  await typeButton(page).click();
  await calendarStep(page).waitFor();
};

const addOpeningHours = async (page: Page) => {
  await calendarStep(page)
    .getByRole('button', { name: 'Uren toevoegen' })
    .click();
  const modal = page.getByRole('dialog');
  await modal.getByRole('button', { name: 'Selecteer dag(en)' }).click();
  for (const day of OPENING_DAYS) {
    await modal.getByRole('checkbox', { name: day }).click();
  }
  await modal.getByRole('button', { name: 'Opslaan' }).click();
  await calendarStep(page).getByText('Wekelijks op:').waitFor();
};

const fillDatePicker = async (input: Locator, date: string) => {
  await input.fill(date);
  await input.press('Escape');
  await expect(input).toBeFocused();
  await input.blur();
  await expect(input).toHaveValue(date);
};

const fillAddress = async (page: Page) => {
  const step = addressStep(page);
  await step.getByLabel('Gemeente', { exact: true }).fill(MUNICIPALITY_SEARCH);
  await page.getByRole('option', { name: MUNICIPALITY, exact: true }).click();
  const streetInput = step.getByLabel('Straat en nummer', { exact: true });
  await streetInput.fill(STREET_TYPEAHEAD_SEARCH);
  await page
    .getByRole('option', { name: EXISTING_PLACES_STREET, exact: true })
    .click();
  await streetInput.blur();
  await step.getByText(EXISTING_PLACE_NAME).waitFor();
};

screenshotPages([
  {
    title: 'create scope place',
    path: CREATE_PLACE_PATH,
    locator: formStep(SCOPE_STEP_NUMBER),
    fitContent: true,
    beforeScreenshot: async (page) => {
      await typeButton(page).waitFor();
    },
  },
  {
    title: 'create place type list',
    path: CREATE_PLACE_PATH,
    locator: formStep(TYPE_STEP_NUMBER),
    fitContent: true,
    beforeScreenshot: async (page) => {
      await typeButton(page).waitFor();
    },
  },
  {
    title: 'create place calendar permanent',
    path: CREATE_PLACE_PATH,
    locator: calendarStep,
    fitContent: true,
    beforeScreenshot: async (page) => {
      await selectType(page);
      await addOpeningHours(page);
    },
  },
  {
    title: 'create place calendar periodic',
    path: CREATE_PLACE_PATH,
    locator: calendarStep,
    fitContent: true,
    beforeScreenshot: async (page) => {
      await selectType(page);
      await calendarStep(page)
        .getByRole('radio', { name: 'Met start-en einddatum' })
        .click();
      await fillDatePicker(
        calendarStep(page).getByLabel('Einde', { exact: true }),
        PERIODIC_END_DATE,
      );
      await addOpeningHours(page);
    },
  },
  {
    title: 'create place address',
    path: CREATE_PLACE_PATH,
    locator: addressStep,
    fitContent: true,
    beforeScreenshot: async (page) => {
      await selectType(page);
      await fillAddress(page);
    },
  },
  {
    title: 'create place name',
    path: CREATE_PLACE_PATH,
    locator: nameAndAgeStep,
    fitContent: true,
    beforeScreenshot: async (page) => {
      await selectType(page);
      await fillAddress(page);
      await nameAndAgeStep(page)
        .getByLabel('Naam van de locatie', { exact: true })
        .waitFor();
    },
  },
]);
