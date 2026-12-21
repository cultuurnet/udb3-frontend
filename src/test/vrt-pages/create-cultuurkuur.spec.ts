import { expect, type Page } from '@playwright/test';

import { screenshotPages } from './support';

const CREATE_EVENT_PATH = '/create?scope=events';

const SCOPE_STEP_NUMBER = 1;
const CALENDAR_STEP_NUMBER = 3;
const LOCATION_STEP_NUMBER = 4;

const formStep = (stepNumber: number) => (page: Page) =>
  page.getByTestId(`step-${stepNumber}`);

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
    locator: formStep(SCOPE_STEP_NUMBER),
    fitContent: true,
    beforeScreenshot: switchToCultuurkuur,
  },
  {
    title: 'create cultuurkuur location',
    path: CREATE_EVENT_PATH,
    locator: formStep(LOCATION_STEP_NUMBER),
    fitContent: true,
    beforeScreenshot: async (page) => {
      await chooseCultuurkuurType(page);
      await formStep(LOCATION_STEP_NUMBER)(page)
        .getByRole('button', {
          name: 'Op een locatie in overleg met de school',
        })
        .waitFor();
      await formStep(LOCATION_STEP_NUMBER)(page)
        .getByText('VRT mock locatie — cultuurcentrum', { exact: true })
        .waitFor();
    },
  },
  {
    title: 'create cultuurkuur calendar',
    path: CREATE_EVENT_PATH,
    locator: formStep(CALENDAR_STEP_NUMBER),
    fitContent: true,
    beforeScreenshot: async (page) => {
      await chooseCultuurkuurType(page);
      await formStep(CALENDAR_STEP_NUMBER)(page)
        .getByRole('button', { name: 'Tijdstip in overleg met de school' })
        .waitFor();
    },
  },
]);
