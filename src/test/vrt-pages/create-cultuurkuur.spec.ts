import { expect, type Page } from '@playwright/test';

import { formStep } from './interactions';
import { screenshotPages } from './support';

const CREATE_EVENT_PATH = '/create?scope=events';

const SCOPE_STEP_NUMBER = 1;
const CALENDAR_STEP_NUMBER = 3;
const LOCATION_STEP_NUMBER = 4;

const scopeStep = formStep(SCOPE_STEP_NUMBER);
const calendarStep = formStep(CALENDAR_STEP_NUMBER);
const locationStep = formStep(LOCATION_STEP_NUMBER);

const switchToCultuurkuur = async (page: Page) => {
  const educationSwitch = page.getByLabel(
    'Dit is een cultuureducatieve activiteit',
  );
  await educationSwitch.click();
  await expect(educationSwitch).toBeChecked();
  await educationSwitch.blur();
  await page
    .getByText(
      'Je activiteit zal verschijnen op cultuurkuur.be, het platform voor onderwijs & cultuur',
    )
    .waitFor();
};

const chooseCultuurkuurType = async (page: Page) => {
  await switchToCultuurkuur(page);
  await page
    .getByRole('button', { name: 'Theatervoorstelling', exact: true })
    .click();
};

screenshotPages([
  {
    title: 'create cultuurkuur scope',
    path: CREATE_EVENT_PATH,
    locator: scopeStep,
    fitContent: true,
    beforeScreenshot: switchToCultuurkuur,
  },
  {
    title: 'create cultuurkuur location',
    path: CREATE_EVENT_PATH,
    locator: locationStep,
    fitContent: true,
    beforeScreenshot: async (page) => {
      await chooseCultuurkuurType(page);
      await locationStep(page)
        .getByRole('button', {
          name: 'Op een locatie in overleg met de school',
        })
        .waitFor();
      await locationStep(page)
        .getByText('VRT mock locatie — cultuurcentrum', { exact: true })
        .waitFor();
    },
  },
  {
    title: 'create cultuurkuur calendar',
    path: CREATE_EVENT_PATH,
    locator: calendarStep,
    fitContent: true,
    beforeScreenshot: async (page) => {
      await chooseCultuurkuurType(page);
      await calendarStep(page)
        .getByRole('button', { name: 'Tijdstip in overleg met de school' })
        .waitFor();
    },
  },
]);
