import { OrganizerFormSteps } from './constants';
import { formStep, waitForText } from './interactions';
import { screenshotPages } from './support';

const ORGANIZER_EDIT_PATH = '/organizers/vrt-mock-organizer-1/edit';
const CULTUURKUUR_ORGANIZER_EDIT_PATH = '/organizers/vrt-mock-organizer-3/edit';

const additionalInformationStep = formStep(
  OrganizerFormSteps.ADDITIONAL_INFORMATION,
);

const additionalInformationTab = {
  locator: additionalInformationStep,
  fitContent: true,
};

screenshotPages([
  {
    title: 'organizer edit contact info',
    path: ORGANIZER_EDIT_PATH,
    ...additionalInformationTab,
  },
  {
    title: 'organizer edit description',
    path: `${ORGANIZER_EDIT_PATH}#description`,
    ...additionalInformationTab,
    beforeScreenshot: waitForText('VRT mock beschrijving van de organisatie'),
  },
  {
    title: 'organizer edit media',
    path: `${ORGANIZER_EDIT_PATH}#media`,
    ...additionalInformationTab,
  },
  {
    title: 'organizer edit location',
    path: `${ORGANIZER_EDIT_PATH}#location`,
    ...additionalInformationTab,
  },
  {
    title: 'organizer edit cultuurkuur',
    path: `${CULTUURKUUR_ORGANIZER_EDIT_PATH}#cultuurkuur`,
    ...additionalInformationTab,
    beforeScreenshot: waitForText("1 werkingsregio's"),
  },
]);
