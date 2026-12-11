import termsFixture from './reference-data/terms.json' with { type: 'json' };

export const termsTaxonomyFixtures = [
  {
    method: 'GET',
    path: /^\/+terms$/,
    response: termsFixture,
  },
];
