import { CREATE_EVENT_PATH, OfferFormSteps } from './constants';
import { formStep, selectType, turnOnSwitch } from './interactions';
import { screenshotPages } from './support';

const calendarStep = formStep(OfferFormSteps.CALENDAR);

screenshotPages([
  {
    title: 'create calendar overnight',
    path: CREATE_EVENT_PATH,
    locator: calendarStep,
    fitContent: true,
    beforeScreenshot: async (page) => {
      await selectType(page, 'Kamp of vakantie');
      await turnOnSwitch(calendarStep(page).getByLabel('Met overnachting'));
    },
  },
]);
