const STREET_TYPEAHEAD_POSTAL_CODE = '1000';
const STREET_TYPEAHEAD_SEARCH = 'Wet';

const streetsFixture = ['Wetenschapsstraat', 'Wethoudersstraat', 'Wetstraat'];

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
