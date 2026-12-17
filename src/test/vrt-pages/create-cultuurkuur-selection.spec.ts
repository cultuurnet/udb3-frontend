import { expect, type Page } from '@playwright/test';

import { screenshotPages } from './support';

const CREATE_EVENT_PATH = '/create?scope=events';

const LOCATION_STEP_NUMBER = 4;
const NAME_AND_AGE_STEP_NUMBER = 5;

const EDUCATION_LEVELS_MODAL_TITLE = 'Onderwijsniveaus toevoegen';

const formStep = (stepNumber: number) => (page: Page) =>
  page.getByTestId(`step-${stepNumber}`);

const locationStep = formStep(LOCATION_STEP_NUMBER);
const nameAndAgeStep = formStep(NAME_AND_AGE_STEP_NUMBER);

const educationLevelsModal = (page: Page) =>
  page
    .getByRole('dialog')
    .filter({
      has: page.getByText(EDUCATION_LEVELS_MODAL_TITLE, { exact: true }),
    })
    .locator('.modal-content');

const chooseCultuurkuurType = async (page: Page) => {
  const educationSwitch = page.getByLabel(
    'Dit is een cultuureducatieve activiteit',
  );
  await educationSwitch.click();
  await expect(educationSwitch).toBeChecked();
  await page.getByRole('button', { name: 'Spel of quiz', exact: true }).click();
};

const chooseSchoolLocation = async (page: Page) => {
  await chooseCultuurkuurType(page);
  await locationStep(page)
    .getByRole('button', { name: 'Op een locatie in overleg met de school' })
    .click();
};

const saveWithoutSelections = async (page: Page) => {
  await chooseSchoolLocation(page);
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
      await chooseSchoolLocation(page);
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
