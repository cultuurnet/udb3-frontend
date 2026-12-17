import { expect, type Page } from '@playwright/test';

import { screenshotPages } from './support';

const CREATE_EVENT_PATH = '/create?scope=events';

const LOCATION_STEP_NUMBER = 4;

const EXPANDED_PROVINCE = 'Provincie Antwerpen';
const EXPANDED_REGION = 'Regio Antwerpen';

const locationStep = (page: Page) =>
  page.getByTestId(`step-${LOCATION_STEP_NUMBER}`);

const regionsModal = (page: Page) =>
  page
    .getByRole('dialog')
    .filter({ has: page.getByText(EXPANDED_PROVINCE, { exact: true }) })
    .locator('.modal-content');

const openRegionsModal = async (page: Page) => {
  const educationSwitch = page.getByLabel(
    'Dit is een cultuureducatieve activiteit',
  );
  await educationSwitch.click();
  await expect(educationSwitch).toBeChecked();
  await page
    .getByRole('button', { name: 'Theatervoorstelling', exact: true })
    .click();
  await locationStep(page)
    .getByRole('button', { name: 'Op een locatie in overleg met de school' })
    .click();
  await locationStep(page)
    .getByRole('button', { name: 'Provincie, regio of gemeente toevoegen' })
    .click();
};

screenshotPages([
  {
    title: 'create cultuurkuur regions modal',
    path: CREATE_EVENT_PATH,
    locator: regionsModal,
    fitModal: true,
    beforeScreenshot: async (page) => {
      await openRegionsModal(page);
      const modal = regionsModal(page);
      await modal.getByText(EXPANDED_REGION, { exact: true }).click();
      await modal.getByRole('button', { name: 'Alles selecteren' }).click();
      await modal.getByRole('button', { name: 'Alles verwijderen' }).waitFor();
      await page.mouse.move(0, 0);
    },
  },
]);
