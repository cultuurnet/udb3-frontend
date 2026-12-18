import type { Page } from '@playwright/test';

import { TAKEN_ORGANIZER_WEBSITE } from '../../../scripts/vrt/fixtures/organizers.mjs';
import { screenshotPages } from './support';

const CREATE_ORGANIZER_PATH = '/organizers/create';

const NAME_AND_URL_STEP_NUMBER = 1;

const FREE_ORGANIZER_WEBSITE = 'https://vrt-mock-vrije-website.example.com';
const INVALID_ORGANIZER_WEBSITE = 'vrt-mock-geen-url';

const formStep = (stepNumber: number) => (page: Page) =>
  page.getByTestId(`step-${stepNumber}`);

const nameAndUrlStep = formStep(NAME_AND_URL_STEP_NUMBER);

const fillWebsite = async (
  page: Page,
  website: string,
  expectedText: string,
) => {
  const input = nameAndUrlStep(page).getByLabel('Website', { exact: true });
  await input.fill(website);
  await input.blur();
  await nameAndUrlStep(page).getByText(expectedText).waitFor();
};

const fillTakenWebsite = (page: Page) =>
  fillWebsite(page, TAKEN_ORGANIZER_WEBSITE, 'Dit adres wordt al gebruikt');

const fillFreeWebsite = (page: Page) =>
  fillWebsite(
    page,
    FREE_ORGANIZER_WEBSITE,
    'Dit is een geldige en unieke url.',
  );

screenshotPages([
  {
    title: 'organizer create',
    path: CREATE_ORGANIZER_PATH,
    locator: nameAndUrlStep,
    fitContent: true,
  },
  {
    title: 'organizer create invalid url',
    path: CREATE_ORGANIZER_PATH,
    locator: nameAndUrlStep,
    fitContent: true,
    beforeScreenshot: (page) =>
      fillWebsite(page, INVALID_ORGANIZER_WEBSITE, 'Ongeldige url'),
  },
  {
    title: 'organizer create url taken',
    path: CREATE_ORGANIZER_PATH,
    locator: nameAndUrlStep,
    fitContent: true,
    beforeScreenshot: fillTakenWebsite,
  },
  {
    title: 'organizer create url free',
    path: CREATE_ORGANIZER_PATH,
    locator: nameAndUrlStep,
    fitContent: true,
    beforeScreenshot: async (page) => {
      await fillTakenWebsite(page);
      await fillFreeWebsite(page);
    },
  },
  {
    title: 'organizer create cultuurkuur',
    path: CREATE_ORGANIZER_PATH,
    locator: nameAndUrlStep,
    fitContent: true,
    beforeScreenshot: async (page) => {
      const cultuurkuurSwitch = nameAndUrlStep(page).getByLabel(
        'Deze organisatie heeft ook aanbod voor scholen',
      );
      await cultuurkuurSwitch.click();
      await cultuurkuurSwitch.blur();
      await nameAndUrlStep(page)
        .getByText('Je organisatie zal verschijnen op cultuurkuur.be')
        .waitFor();
    },
  },
]);
