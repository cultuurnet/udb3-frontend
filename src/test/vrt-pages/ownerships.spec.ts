import { screenshotPages } from './support';

screenshotPages([
  {
    title: 'ownerships overview',
    path: '/manage/ownerships',
    fitContent: true,
  },
  {
    title: 'ownerships approved',
    path: '/manage/ownerships?state=approved',
    fitContent: true,
  },
  {
    title: 'ownerships rejected',
    path: '/manage/ownerships?state=rejected',
    fitContent: true,
  },
]);
