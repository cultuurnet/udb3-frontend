import type { Page } from '@playwright/test';
import { format } from 'date-fns';

import {
  EXISTING_PLACE_NAME,
  EXISTING_PLACES_STREET,
  STREET_TYPEAHEAD_SEARCH,
} from '../../../scripts/vrt/fixtures/addresses.mjs';
import { vrtDaysFromNow } from '../../../scripts/vrt/pins/clock.mjs';
import { OfferFormSteps } from './constants';
import {
  chooseMunicipality,
  chooseStreet,
  fillDatePicker,
  formStep,
  selectType,
  typeButton,
} from './interactions';
import { screenshotPages } from './support';

const CREATE_PLACE_PATH = '/create?scope=places';

const PLACE_TYPE = 'Bioscoop';

const MUNICIPALITY_SEARCH = '1000';
const MUNICIPALITY = '1000 Brussel';

const OPENING_DAYS = ['Ma', 'Wo', 'Vr'];

const PERIODIC_LENGTH_IN_DAYS = 21;

const PERIODIC_END_DATE = format(
  vrtDaysFromNow(PERIODIC_LENGTH_IN_DAYS),
  'dd/MM/yyyy',
);

const scopeStep = formStep(OfferFormSteps.SCOPE);
const typeStep = formStep(OfferFormSteps.TYPE);
const calendarStep = formStep(OfferFormSteps.CALENDAR);
const addressStep = formStep(OfferFormSteps.LOCATION);
const nameAndAgeStep = formStep(OfferFormSteps.NAME_AND_AGE);

const addOpeningHours = async (page: Page) => {
  await calendarStep(page)
    .getByRole('button', { name: 'Uren toevoegen' })
    .click();
  const modal = page.getByRole('dialog');
  await modal.getByRole('button', { name: 'Selecteer dag(en)' }).click();
  for (const day of OPENING_DAYS) {
    await modal.getByRole('checkbox', { name: day }).click();
  }
  await modal.getByRole('button', { name: 'Opslaan' }).click();
  await calendarStep(page).getByText('Wekelijks op:').waitFor();
};

const fillAddress = async (page: Page) => {
  await chooseMunicipality(page, {
    search: MUNICIPALITY_SEARCH,
    municipality: MUNICIPALITY,
  });
  await chooseStreet(page, {
    search: STREET_TYPEAHEAD_SEARCH,
    street: EXISTING_PLACES_STREET,
  });
  await addressStep(page).getByText(EXISTING_PLACE_NAME).waitFor();
};

screenshotPages([
  {
    title: 'create scope place',
    path: CREATE_PLACE_PATH,
    locator: scopeStep,
    fitContent: true,
  },
  {
    title: 'create place type list',
    path: CREATE_PLACE_PATH,
    locator: typeStep,
    fitContent: true,
    beforeScreenshot: async (page) => {
      await typeButton(page, PLACE_TYPE).waitFor();
    },
  },
  {
    title: 'create place calendar permanent',
    path: CREATE_PLACE_PATH,
    locator: calendarStep,
    fitContent: true,
    beforeScreenshot: async (page) => {
      await selectType(page, PLACE_TYPE);
      await addOpeningHours(page);
    },
  },
  {
    title: 'create place calendar periodic',
    path: CREATE_PLACE_PATH,
    locator: calendarStep,
    fitContent: true,
    beforeScreenshot: async (page) => {
      await selectType(page, PLACE_TYPE);
      await calendarStep(page)
        .getByRole('radio', { name: 'Met start-en einddatum' })
        .click();
      await fillDatePicker(
        calendarStep(page).getByLabel('Einde', { exact: true }),
        PERIODIC_END_DATE,
      );
      await addOpeningHours(page);
    },
  },
  {
    title: 'create place address',
    path: CREATE_PLACE_PATH,
    locator: addressStep,
    fitContent: true,
    beforeScreenshot: async (page) => {
      await selectType(page, PLACE_TYPE);
      await fillAddress(page);
    },
  },
  {
    title: 'create place name',
    path: CREATE_PLACE_PATH,
    locator: nameAndAgeStep,
    fitContent: true,
    beforeScreenshot: async (page) => {
      await selectType(page, PLACE_TYPE);
      await fillAddress(page);
      await nameAndAgeStep(page)
        .getByLabel('Naam van de locatie', { exact: true })
        .waitFor();
    },
  },
]);
