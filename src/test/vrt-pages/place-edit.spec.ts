import type { Page } from '@playwright/test';

import { screenshotPages } from './support';

const PLACE_EDIT_PATH = '/places/vrt-mock-place-1/edit';

const ADDITIONAL_INFORMATION_STEP_NUMBER = 6;

const additionalInformationStep = (page: Page) =>
  page.getByTestId(`step-${ADDITIONAL_INFORMATION_STEP_NUMBER}`);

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
]);
