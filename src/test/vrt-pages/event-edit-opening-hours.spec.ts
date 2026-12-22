import { expect, type Page } from '@playwright/test';

import { OfferFormSteps } from './constants';
import { formStep } from './interactions';
import { screenshotPages } from './support';

const PERMANENT_EVENT_EDIT_PATH = '/events/vrt-mock-event-13/edit';

const DEVIATING_SECTION = 'Voeg afwijkende uren toe';
const CLOSING_SECTION = 'Voeg sluitingsdagen of -periodes toe';

const calendarStep = formStep(OfferFormSteps.CALENDAR);

const openingHoursModal = (page: Page) =>
  page
    .getByRole('dialog')
    .filter({
      has: page.getByRole('button', { name: DEVIATING_SECTION }),
    })
    .locator('.modal-content');

const openModalWithSection =
  (section: string, description: string) => async (page: Page) => {
    await calendarStep(page)
      .getByRole('button', { name: 'Bewerken', exact: true })
      .click();
    await openingHoursModal(page)
      .getByRole('button', { name: section })
      .click();
    await expect(
      openingHoursModal(page).getByRole('textbox', { name: 'Beschrijving' }),
    ).toHaveValue(description);
  };

screenshotPages([
  {
    title: 'event edit opening hours overview',
    path: PERMANENT_EVENT_EDIT_PATH,
    locator: calendarStep,
    fitContent: true,
    beforeScreenshot: async (page) => {
      await calendarStep(page)
        .getByText('(VRT mock sluitingsperiode — onderhoud)')
        .waitFor();
    },
  },
  {
    title: 'event edit opening hours modal deviating',
    path: PERMANENT_EVENT_EDIT_PATH,
    locator: openingHoursModal,
    fitModal: true,
    beforeScreenshot: openModalWithSection(
      DEVIATING_SECTION,
      'VRT mock afwijkende periode — zomeruren',
    ),
  },
  {
    title: 'event edit opening hours modal closing',
    path: PERMANENT_EVENT_EDIT_PATH,
    locator: openingHoursModal,
    fitModal: true,
    beforeScreenshot: openModalWithSection(
      CLOSING_SECTION,
      'VRT mock sluitingsperiode — onderhoud',
    ),
  },
]);
