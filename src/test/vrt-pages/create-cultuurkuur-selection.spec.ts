import type { Page } from '@playwright/test';

import { CREATE_EVENT_PATH, OfferFormSteps } from './constants';
import { chooseSchoolLocation, formStep } from './interactions';
import { screenshotPages } from './support';

const CULTUURKUUR_TYPE = 'Spel of quiz';
const EDUCATION_LEVELS_MODAL_TITLE = 'Onderwijsniveaus toevoegen';

const locationStep = formStep(OfferFormSteps.LOCATION);
const nameAndAgeStep = formStep(OfferFormSteps.NAME_AND_AGE);

const educationLevelsModal = (page: Page) =>
  page
    .getByRole('dialog')
    .filter({
      has: page.getByText(EDUCATION_LEVELS_MODAL_TITLE, { exact: true }),
    })
    .locator('.modal-content');

const saveWithoutSelections = async (page: Page) => {
  await chooseSchoolLocation(page, CULTUURKUUR_TYPE);
  await page
    .getByLabel('Naam van de activiteit')
    .fill('VRT mock cultuurkuur activiteit');
  await page.getByRole('button', { name: 'Opslaan', exact: true }).click();
};

screenshotPages([
  {
    title: 'create cultuurkuur location error',
    path: CREATE_EVENT_PATH,
    locator: locationStep,
    fitContent: true,
    beforeScreenshot: async (page) => {
      await saveWithoutSelections(page);
      await locationStep(page)
        .getByText('Selecteer minstens één werkingsregio')
        .waitFor();
    },
  },
  {
    title: 'create cultuurkuur education levels error',
    path: CREATE_EVENT_PATH,
    locator: nameAndAgeStep,
    fitContent: true,
    beforeScreenshot: async (page) => {
      await saveWithoutSelections(page);
      await nameAndAgeStep(page)
        .getByText('Selecteer minstens één onderwijsniveau')
        .waitFor();
    },
  },
  {
    title: 'create cultuurkuur education levels modal',
    path: CREATE_EVENT_PATH,
    locator: educationLevelsModal,
    fitModal: true,
    beforeScreenshot: async (page) => {
      await chooseSchoolLocation(page, CULTUURKUUR_TYPE);
      await nameAndAgeStep(page)
        .getByRole('button', { name: EDUCATION_LEVELS_MODAL_TITLE })
        .click();
      await educationLevelsModal(page)
        .getByText('Deeltijds kunstonderwijs', { exact: true })
        .waitFor();
      await page.mouse.move(0, 0);
    },
  },
]);
