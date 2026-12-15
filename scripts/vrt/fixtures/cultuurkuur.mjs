import educationLevelsFixture from './reference-data/cultuurkuur-education-levels.json' with { type: 'json' };
import regionsFixture from './reference-data/cultuurkuur-regions.json' with { type: 'json' };

export const cultuurkuurApiFixtures = [
  {
    method: 'GET',
    path: '/cultuurkuur/regions',
    response: regionsFixture,
  },
  {
    method: 'GET',
    path: '/cultuurkuur/education-levels',
    response: educationLevelsFixture,
  },
];
