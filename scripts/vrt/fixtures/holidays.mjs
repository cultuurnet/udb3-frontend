import holidaysFixture from './reference-data/holidays.json' with { type: 'json' };

export const holidaysApiFixtures = [
  {
    method: 'GET',
    path: '/holidays/',
    response: holidaysFixture,
  },
];
