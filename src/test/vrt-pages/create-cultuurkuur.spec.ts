import { CREATE_EVENT_PATH, OfferFormSteps } from './constants';
import {
  chooseCultuurkuurType,
  formStep,
  switchToCultuurkuur,
} from './interactions';
import { screenshotPages } from './support';

const CULTUURKUUR_TYPE = 'Theatervoorstelling';

const scopeStep = formStep(OfferFormSteps.SCOPE);
const calendarStep = formStep(OfferFormSteps.CALENDAR);
const locationStep = formStep(OfferFormSteps.LOCATION);

screenshotPages([
  {
    title: 'create cultuurkuur scope',
    path: CREATE_EVENT_PATH,
    locator: scopeStep,
    fitContent: true,
    beforeScreenshot: switchToCultuurkuur,
  },
  {
    title: 'create cultuurkuur location',
    path: CREATE_EVENT_PATH,
    locator: locationStep,
    fitContent: true,
    beforeScreenshot: async (page) => {
      await chooseCultuurkuurType(page, CULTUURKUUR_TYPE);
      await locationStep(page)
        .getByRole('button', {
          name: 'Op een locatie in overleg met de school',
        })
        .waitFor();
      await locationStep(page)
        .getByText('VRT mock locatie — cultuurcentrum', { exact: true })
        .waitFor();
    },
  },
  {
    title: 'create cultuurkuur calendar',
    path: CREATE_EVENT_PATH,
    locator: calendarStep,
    fitContent: true,
    beforeScreenshot: async (page) => {
      await chooseCultuurkuurType(page, CULTUURKUUR_TYPE);
      await calendarStep(page)
        .getByRole('button', { name: 'Tijdstip in overleg met de school' })
        .waitFor();
    },
  },
]);
