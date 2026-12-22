import { waitForText } from './interactions';
import { screenshotPages } from './support';

const PUBLISHED_EVENT_PATH = '/events/vrt-mock-event-1';
const DRAFT_EVENT_PATH = '/events/vrt-mock-event-5';
const REJECTED_EVENT_PATH = '/events/vrt-mock-event-6';
const DELETED_EVENT_PATH = '/events/vrt-mock-event-12';

screenshotPages([
  {
    title: 'event preview published',
    path: PUBLISHED_EVENT_PATH,
    fitContent: true,
    beforeScreenshot: waitForText(/^Gepubliceerd op /),
  },
  {
    title: 'event preview draft',
    path: DRAFT_EVENT_PATH,
    fitContent: true,
    beforeScreenshot: waitForText('Kladversie', { exact: true }),
  },
  {
    title: 'event preview rejected',
    path: REJECTED_EVENT_PATH,
    fitContent: true,
    beforeScreenshot: waitForText('Publicatie afgewezen', { exact: true }),
  },
  {
    title: 'event preview deleted',
    path: DELETED_EVENT_PATH,
    fitContent: true,
    beforeScreenshot: waitForText('Verwijderd', { exact: true }),
  },
]);
