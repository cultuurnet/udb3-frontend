import { screenshotPages } from './support';

const OWNED_ORGANIZER_ID = 'vrt-mock-organizer-1';
const ORGANIZER_WITHOUT_OWNERSHIPS_ID = 'vrt-mock-organizer-2';

screenshotPages([
  {
    title: 'organizer preview',
    path: `/organizers/${OWNED_ORGANIZER_ID}/preview`,
    fitContent: true,
  },
  {
    title: 'organizer ownerships',
    path: `/organizers/${OWNED_ORGANIZER_ID}/ownerships`,
    fitContent: true,
  },
  {
    title: 'organizer ownerships empty',
    path: `/organizers/${ORGANIZER_WITHOUT_OWNERSHIPS_ID}/ownerships`,
    fitContent: true,
  },
]);
