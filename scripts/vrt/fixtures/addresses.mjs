const STREET_TYPEAHEAD_POSTAL_CODE = '1000';
export const STREET_TYPEAHEAD_SEARCH = 'Wet';
export const DUPLICATE_CHECK_STREET = 'Wetstraat';
export const EXISTING_PLACES_STREET = 'Wetenschapsstraat';
export const EXISTING_PLACE_NAME = 'VRT mock locatie — bestaand adres';

const streetsFixture = [
  EXISTING_PLACES_STREET,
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
