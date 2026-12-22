import { expect, type Locator, type Page } from '@playwright/test';

export const formStep = (stepNumber: number) => (page: Page) =>
  page.getByTestId(`step-${stepNumber}`);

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
