import { expect, type Page } from '@playwright/test';

import { screenshotPages } from './support';

const CREATE_EVENT_PATH = '/create?scope=events';

const SCOPE_STEP_NUMBER = 1;
const TYPE_AND_THEME_STEP_NUMBER = 2;
const LOCATION_STEP_NUMBER = 4;

const PLACE_TYPEAHEAD_SEARCH = 'VRT';

const formStep = (stepNumber: number) => (page: Page) =>
  page.getByTestId(`step-${stepNumber}`);

const typeButton = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true });

const selectType = (page: Page, name: string) => typeButton(page, name).click();

const themesLabel = (page: Page) => page.getByText('Verfijn', { exact: true });

screenshotPages([
  {
    title: 'create scope event',
    path: CREATE_EVENT_PATH,
    locator: formStep(SCOPE_STEP_NUMBER),
    fitContent: true,
  },
  {
    title: 'create type list',
    path: CREATE_EVENT_PATH,
    locator: formStep(TYPE_AND_THEME_STEP_NUMBER),
    fitContent: true,
    beforeScreenshot: async (page) => {
      await typeButton(page, 'Concert').waitFor();
    },
  },
  {
    title: 'create themes',
    path: CREATE_EVENT_PATH,
    locator: formStep(TYPE_AND_THEME_STEP_NUMBER),
    fitContent: true,
    beforeScreenshot: async (page) => {
      await selectType(page, 'Concert');
      await themesLabel(page).waitFor();
    },
  },
  {
    title: 'create type without themes',
    path: CREATE_EVENT_PATH,
    locator: formStep(TYPE_AND_THEME_STEP_NUMBER),
    fitContent: true,
    beforeScreenshot: async (page) => {
      await selectType(page, 'Party of fuif');
      await page.getByRole('button', { name: 'Wijzig type' }).waitFor();
      await expect(themesLabel(page)).toHaveCount(0);
    },
  },
  {
    title: 'create location place typeahead',
    path: CREATE_EVENT_PATH,
    locator: formStep(LOCATION_STEP_NUMBER),
    fitContent: true,
    beforeScreenshot: async (page) => {
      await selectType(page, 'Concert');
      await page.getByLabel('Gemeente', { exact: true }).fill('9000');
      await page.getByRole('option', { name: '9000 Gent' }).click();
      await page
        .getByLabel('Kies een locatie', { exact: true })
        .fill(PLACE_TYPEAHEAD_SEARCH);
      await page
        .getByRole('option', { name: 'VRT mock locatie — zaal' })
        .waitFor();
      await page
        .getByText('VRT mock locatie — cultuurcentrum', { exact: true })
        .waitFor();
    },
  },
  {
    title: 'create location online',
    path: CREATE_EVENT_PATH,
    locator: formStep(LOCATION_STEP_NUMBER),
    fitContent: true,
    beforeScreenshot: async (page) => {
      await selectType(page, 'Concert');
      await page.getByRole('button', { name: 'Online', exact: true }).click();
      await page.getByLabel('Deelnamelink').waitFor();
    },
  },
]);
