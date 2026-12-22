import { expect, type Locator, type Page } from '@playwright/test';

import { OfferFormSteps } from './constants';

export const formStep = (stepNumber: number) => (page: Page) =>
  page.getByTestId(`step-${stepNumber}`);

export const typeButton = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true });

export const selectType = async (page: Page, name: string) => {
  await typeButton(page, name).click();
  await formStep(OfferFormSteps.CALENDAR)(page).waitFor();
};

export const switchToCultuurkuur = async (page: Page) => {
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

export const chooseCultuurkuurType = async (page: Page, type: string) => {
  await switchToCultuurkuur(page);
  await selectType(page, type);
};

export const chooseSchoolLocation = async (page: Page, type: string) => {
  await chooseCultuurkuurType(page, type);
  const locationStep = formStep(OfferFormSteps.LOCATION)(page);
  await locationStep
    .getByRole('button', { name: 'Op een locatie in overleg met de school' })
    .click();
  await locationStep
    .getByRole('button', { name: 'Provincie, regio of gemeente toevoegen' })
    .waitFor();
};

export const fillDatePicker = async (input: Locator, date: string) => {
  await input.fill(date);
  await input.press('Escape');
  await expect(input).toBeFocused();
  await input.blur();
  await expect(input).toHaveValue(date);
};

// Common beforeScreenshot case: type into a search box, wait for the matching result to appear.
export const fillAndWaitForText =
  (placeholder: string, value: string, expectedText: string) =>
  async (page: Page) => {
    await page.getByPlaceholder(placeholder).fill(value);
    await page.getByText(expectedText).waitFor();
  };
