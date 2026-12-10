import { screenshotPages } from './support';

screenshotPages([
  {
    title: 'place preview',
    path: '/places/vrt-mock-place-1',
    fitContent: true,
    // Calsum row loads separately, only with BOA on.
    beforeScreenshot: async (page) => {
      await page.getByText(/^Maandag van 0:00 tot 23:59/).waitFor();
    },
  },
]);
