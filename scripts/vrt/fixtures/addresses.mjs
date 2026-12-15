const STREET_TYPEAHEAD_POSTAL_CODE = '1000';
export const STREET_TYPEAHEAD_SEARCH = 'Wet';
export const DUPLICATE_CHECK_STREET = 'Wetstraat';

const streetsFixture = [
  'Wetenschapsstraat',
  'Wethoudersstraat',
  DUPLICATE_CHECK_STREET,
];

export const addressesApiFixtures = [
  {
    method: 'GET',
    path: '/addresses/streets',
    query: (params) =>
      params.get('postalCode') === STREET_TYPEAHEAD_POSTAL_CODE &&
      params.get('query') === STREET_TYPEAHEAD_SEARCH,
    response: streetsFixture,
  },
];
