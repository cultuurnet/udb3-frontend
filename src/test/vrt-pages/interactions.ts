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
