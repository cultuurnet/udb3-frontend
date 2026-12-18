import { screenshotPages } from './support';

const MULTIPLE_CALENDAR_EVENT_AVAILABILITY_PATH =
  '/events/vrt-mock-event-1/availability';

const POSTPONED_SUB_EVENT_REASON = 'VRT mock reden — tweede datum uitgesteld';

screenshotPages([
  {
    title: 'availability multiple',
    path: MULTIPLE_CALENDAR_EVENT_AVAILABILITY_PATH,
    fitContent: true,
  },
  {
    title: 'availability multiple rows selected',
    path: MULTIPLE_CALENDAR_EVENT_AVAILABILITY_PATH,
    fitContent: true,
    beforeScreenshot: async (page) => {
      const rowCheckbox = page
        .getByRole('row')
        .filter({ hasText: POSTPONED_SUB_EVENT_REASON })
        .getByRole('checkbox', { name: 'Rij selecteren' });
      await rowCheckbox.check();
      await rowCheckbox.blur();
      await page.mouse.move(0, 0);
      await page.getByText('1 rij geselecteerd').waitFor();
    },
  },
]);
