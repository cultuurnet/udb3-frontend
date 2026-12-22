import { expect, type Locator, type Page } from '@playwright/test';

import type { Values } from '../../types/Values';
import { OfferFormSteps, OrganizerFormSteps } from './constants';

type FormStepNumber =
  | Values<typeof OfferFormSteps>
  | Values<typeof OrganizerFormSteps>;

export const formStep = (stepNumber: FormStepNumber) => (page: Page) =>
  page.getByTestId(`step-${stepNumber}`);

export const typeButton = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true });

export const selectType = async (page: Page, name: string) => {
  await typeButton(page, name).click();
  await formStep(OfferFormSteps.CALENDAR)(page).waitFor();
};

export const turnOnSwitch = async (switchControl: Locator) => {
  await switchControl.click();
  await expect(switchControl).toBeChecked();
  await switchControl.blur();
};

export const switchToCultuurkuur = async (page: Page) => {
  await turnOnSwitch(
    page.getByLabel('Dit is een cultuureducatieve activiteit'),
  );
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

export const chooseMunicipality = async (
  page: Page,
  { search, municipality }: { search: string; municipality: string },
) => {
  await page.getByLabel('Gemeente', { exact: true }).fill(search);
  await page.getByRole('option', { name: municipality, exact: true }).click();
  await page
    .getByRole('button', { name: 'Wijzig gemeente', exact: true })
    .waitFor();
};

export const chooseStreet = async (
  page: Page,
  { search, street }: { search: string; street: string },
) => {
  const streetInput = page.getByLabel('Straat en nummer', { exact: true });
  await streetInput.fill(search);
  await page.getByRole('option', { name: street, exact: true }).click();
  await streetInput.blur();
  await page
    .getByRole('button', { name: 'Wijzig straat en nummer', exact: true })
    .waitFor();
};

export const waitForText =
  (text: string | RegExp, options?: Parameters<Page['getByText']>[1]) =>
  async (page: Page) => {
    await page.getByText(text, options).waitFor();
  };

// Common beforeScreenshot case: type into a search box, wait for the matching result to appear.
export const fillAndWaitForText =
  ({
    placeholder,
    value,
    expectedText,
  }: {
    placeholder: string;
    value: string;
    expectedText: string;
  }) =>
  async (page: Page) => {
    await page.getByPlaceholder(placeholder).fill(value);
    await page.getByText(expectedText).waitFor();
  };
