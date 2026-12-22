import {
  DUPLICATE_CHECK_STREET,
  STREET_TYPEAHEAD_SEARCH,
} from '../../../scripts/vrt/fixtures/addresses.mjs';
import { formStep } from './interactions';
import { screenshotPages } from './support';

const PLACE_EDIT_PATH = '/places/vrt-mock-place-1/edit';

const LOCATION_STEP_NUMBER = 4;
const ADDITIONAL_INFORMATION_STEP_NUMBER = 6;

const locationStep = formStep(LOCATION_STEP_NUMBER);
const additionalInformationStep = formStep(ADDITIONAL_INFORMATION_STEP_NUMBER);

const additionalInformationTab = {
  locator: additionalInformationStep,
  fitContent: true,
};

screenshotPages([
  {
    title: 'place edit description',
    path: `${PLACE_EDIT_PATH}#description`,
    ...additionalInformationTab,
  },
  {
    title: 'place edit media',
    path: `${PLACE_EDIT_PATH}#media`,
    ...additionalInformationTab,
  },
  {
    title: 'place edit price info',
    path: `${PLACE_EDIT_PATH}#price_info`,
    ...additionalInformationTab,
  },
  {
    title: 'place edit organizer',
    path: `${PLACE_EDIT_PATH}#organizer`,
    ...additionalInformationTab,
  },
  {
    title: 'place edit duplicate location',
    path: PLACE_EDIT_PATH,
    locator: locationStep,
    fitContent: true,
    beforeScreenshot: async (page) => {
      await page
        .getByRole('button', { name: 'Wijzig straat en nummer', exact: true })
        .click();
      const streetInput = page.getByLabel('Straat en nummer', { exact: true });
      await streetInput.fill(STREET_TYPEAHEAD_SEARCH);
      await page
        .getByRole('option', { name: DUPLICATE_CHECK_STREET, exact: true })
        .click();
      await streetInput.blur();
      await page.getByTestId('alert-danger').waitFor();
    },
  },
]);
