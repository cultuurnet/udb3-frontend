import { screenshotPages } from './support';

screenshotPages([
  {
    title: 'dashboard events overview',
    path: '/dashboard',
    fitContent: true,
  },
  {
    title: 'dashboard places overview',
    path: '/dashboard?tab=places',
    fitContent: true,
  },
]);
