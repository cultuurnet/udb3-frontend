import type { Page } from '@playwright/test';

import nl from '../../../i18n/nl.json';

const calendar = nl.create.calendar;
const fixedDays = calendar.fixed_days;
const openingHoursModal = calendar.opening_hours_modal;

export const addWeeklyOpeningHours = async (page: Page, days: string[]) => {
  await page
    .getByRole('button', {
      name: fixedDays.button_add_hours,
    })
    .click();

  const modal = page.getByRole('dialog');
  await modal
    .getByRole('button', { name: openingHoursModal.select_days })
    .click();
  for (const day of days) {
    await modal.getByRole('checkbox', { name: day }).click();
  }
  await modal
    .getByRole('button', { name: openingHoursModal.button_confirm })
    .click();
};
