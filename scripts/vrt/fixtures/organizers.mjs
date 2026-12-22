import {
  CULTUURKUUR_ON_SITE_LABEL,
  CULTUURKUUR_TAILORED_LABEL,
} from '../../../src/constants/Cultuurkuur.ts';
import { PermissionTypes } from '../../../src/constants/PermissionTypes.ts';
import { formatPermission } from '../../../src/utils/formatPermission.ts';
import { CULTUURKUUR_ORGANIZER_LABEL } from '../../../src/utils/hasCultuurkuurOrganizerLabel.ts';
import { parseOfferId } from '../../../src/utils/parseOfferId.js';
import { vrtDaysFromNow } from '../pins/clock.mjs';
import { vrtMockImageUrls } from './images.mjs';
import { MOCK_API_ORIGIN, pagedCollection } from './mock-api.mjs';

const ORGANIZER_WITHOUT_OWNERSHIPS_ID = 'vrt-mock-organizer-2';
// global.mjs constrains ORGANISATIES_BEWERKEN to these two ids, so a third
// organizer renders the preview without its edit button.
const OWNED_ORGANIZER_IDS = [
  'vrt-mock-organizer-1',
  ORGANIZER_WITHOUT_OWNERSHIPS_ID,
];
const SUGGESTED_ORGANIZER_ID = 'vrt-mock-organizer-3';
const UITPAS_ORGANIZER_ID = 'vrt-mock-organizer-4';

// What makes an organizer a UiTPAS one: uitpas.mjs seeds /uitpas/labels with it.
export const UITPAS_ORGANIZER_LABEL = 'vrt-mock-uitpas-gent';

const organizerUri = (id) => `${MOCK_API_ORIGIN}/organizers/${id}`;

// Derived per id, never shared: a repeated url is what both create flows flag
// as a duplicate, so two organizers carrying one is data the API cannot return.
const siteOf = (id) => `https://${id}.example.com`;

const organizerImages = [
  {
    '@id': `${MOCK_API_ORIGIN}/images/vrt-mock-image-3`,
    '@type': 'schema:ImageObject',
    contentUrl: vrtMockImageUrls.landscape,
    thumbnailUrl: vrtMockImageUrls.landscape,
    description: 'VRT mock afbeelding — organisatie',
    copyrightHolder: 'VRT mock rechthebbende',
    inLanguage: 'nl',
  },
  {
    '@id': `${MOCK_API_ORIGIN}/images/vrt-mock-image-4`,
    '@type': 'schema:ImageObject',
    contentUrl: vrtMockImageUrls.portrait,
    thumbnailUrl: vrtMockImageUrls.portrait,
    description: 'VRT mock afbeelding — tweede afbeelding van de organisatie',
    copyrightHolder: 'VRT mock rechthebbende',
    inLanguage: 'nl',
  },
  {
    '@id': `${MOCK_API_ORIGIN}/images/vrt-mock-image-5`,
    '@type': 'schema:ImageObject',
    contentUrl: vrtMockImageUrls.square,
    thumbnailUrl: vrtMockImageUrls.square,
    description: 'VRT mock afbeelding — derde afbeelding van de organisatie',
    copyrightHolder: 'VRT mock rechthebbende',
    inLanguage: 'nl',
  },
];

// One ratio each, so a row or card rendering the wrong organizer's image is
// visible. Three identical thumbnails would hide it.
const [landscapeImage, portraitImage, squareImage] = organizerImages;

// The preview badges the main image by comparing mainImage against
// thumbnailUrl, never against contentUrl.
const withImages = (images) => ({ images, mainImage: images[0].thumbnailUrl });

const NO_IMAGES = { images: [], mainImage: undefined };

const NO_CONTACT = { phone: [], email: [], url: [] };

const vrtMockOrganizer = {
  '@id': organizerUri(OWNED_ORGANIZER_IDS[0]),
  '@context': '/contexts/organizer',
  mainLanguage: 'nl',
  name: { nl: 'VRT mock organisatie' },
  description: {
    nl: 'VRT mock beschrijving van de organisatie, lang genoeg om over meer dan één regel te lopen.',
  },
  url: siteOf(OWNED_ORGANIZER_IDS[0]),
  address: {
    nl: {
      addressCountry: 'BE',
      addressLocality: 'VRT mock gemeente',
      postalCode: '1000',
      streetAddress: 'VRT mock straat 2',
    },
  },
  contactPoint: {
    phone: ['+32 2 000 00 04'],
    email: ['vrt-mock-organisatie@example.com'],
    url: [`${siteOf(OWNED_ORGANIZER_IDS[0])}/contact`],
  },
  labels: ['vrt-mock-label-organisatie'],
  hiddenLabels: [],
  creator: 'vrt-mock-user-1',
  modified: vrtDaysFromNow(-14).toISOString(),
  // name 20 + url 20 + contact 20 + description 15 + media 15 + location 10,
  // so every completeness below says which of those the record drops.
  completeness: 100,
  ...withImages(organizerImages),
};

const organizerVariant = ({ id, nameNl, ...overrides }) => ({
  ...vrtMockOrganizer,
  '@id': organizerUri(id),
  name: { nl: nameNl },
  url: siteOf(id),
  contactPoint: {
    ...vrtMockOrganizer.contactPoint,
    url: [`${siteOf(id)}/contact`],
  },
  ...overrides,
});

const ownedOrganizers = [
  vrtMockOrganizer,
  organizerVariant({
    id: OWNED_ORGANIZER_IDS[1],
    nameNl: 'VRT mock organisatie — zonder afbeelding',
    completeness: 85,
    ...NO_IMAGES,
  }),
];

const WEST_FLANDERS_REGION_LABEL = 'cultuurkuur_werkingsregio_nis-30000';
const WERVIK_REGION_LABEL = 'cultuurkuur_werkingsregio_nis-33029';

// Carries the Cultuurkuur badge and the second address for the picker's cards.
const suggestedOrganizer = organizerVariant({
  id: SUGGESTED_ORGANIZER_ID,
  nameNl: 'VRT mock organisatie — van een andere gebruiker',
  creator: 'vrt-mock-user-2',
  address: {
    nl: {
      addressCountry: 'BE',
      addressLocality: 'VRT mock tweede gemeente',
      postalCode: '9000',
      streetAddress: 'VRT mock straat 3',
    },
  },
  hiddenLabels: [
    CULTUURKUUR_ORGANIZER_LABEL,
    CULTUURKUUR_TAILORED_LABEL,
    CULTUURKUUR_ON_SITE_LABEL,
    WEST_FLANDERS_REGION_LABEL,
    WERVIK_REGION_LABEL,
  ],
  educationalDescription: {
    nl: '<p>VRT mock beschrijving voor scholen, lang genoeg om over meer dan één regel te lopen.</p>',
  },
  description: undefined,
  contactPoint: NO_CONTACT,
  completeness: 65,
  ...withImages([portraitImage, landscapeImage]),
});

const uitpasOrganizer = organizerVariant({
  id: UITPAS_ORGANIZER_ID,
  nameNl: 'VRT mock organisatie — UiTPAS',
  creator: 'vrt-mock-user-2',
  labels: [UITPAS_ORGANIZER_LABEL],
  ...withImages([squareImage]),
});

const allOrganizers = [...ownedOrganizers, suggestedOrganizer, uitpasOrganizer];

// offers.mjs embeds these, which is what puts them in front of the dashboard
// suggestions and the picker's recently-used cards.
export const vrtMockOrganizers = {
  owned: vrtMockOrganizer,
  suggested: suggestedOrganizer,
  uitpas: uitpasOrganizer,
};

const organizersByCreatorFixture = pagedCollection(ownedOrganizers, 14);

// The dashboard asks `id:… NOT creator:"<the user>"` for the organizers on its
// recent offers. These are the two in offers.mjs that somebody else created.
const suggestedOrganizersFixture = pagedCollection([
  suggestedOrganizer,
  uitpasOrganizer,
]);

// Every typeahead keystroke lands here. Keyed on one search string instead,
// any other input would fall through to the real backend unnoticed.
const organizerSearchFixture = pagedCollection(allOrganizers);

// Both create flows read member[0] of a website search as "this url is already
// taken" and put the form in an error state. Empty keeps the url free; a taken
// one belongs on a fixed url, the way labels.mjs narrows its no-results query.
const organizerWebsiteFixture = pagedCollection([]);

export const TAKEN_ORGANIZER_WEBSITE = vrtMockOrganizer.url;

const takenOrganizerWebsiteFixture = pagedCollection([vrtMockOrganizer]);

// Derived per id because global.mjs's role constraints name the organizer.
const ORGANISATIES_BEWERKEN = formatPermission(
  PermissionTypes.ORGANISATIES_BEWERKEN,
);

const permissionsFor = (id) => ({
  permissions: OWNED_ORGANIZER_IDS.includes(id) ? [ORGANISATIES_BEWERKEN] : [],
});

// Only the email is pinned; the real account's sub never matches these ids.
const SIGNED_IN_PARTY = {
  ownerId: 'vrt-mock-user-1',
  ownerEmail: 'vrt-mock@example.com',
};
const CO_OWNER_PARTY = {
  ownerId: 'vrt-mock-user-2',
  ownerEmail: 'vrt-mock-mede-beheerder@example.com',
};
const APPLICANT_PARTY = {
  ownerId: 'vrt-mock-user-3',
  ownerEmail: 'vrt-mock-aanvrager@example.com',
};

const organizerCreatorFixture = {
  userId: SIGNED_IN_PARTY.ownerId,
  email: SIGNED_IN_PARTY.ownerEmail,
};

const ownershipOf = (itemId, { ownerId, ownerEmail }) => ({
  id: `vrt-mock-ownership-${itemId}-${ownerId}`,
  itemId,
  itemType: 'organizer',
  ownerId,
  ownerEmail,
  requesterId: ownerId,
});

const approvedOwnership = (itemId, party) => ({
  ...ownershipOf(itemId, party),
  state: 'approved',
  created: vrtDaysFromNow(-60).toISOString(),
  approvedDate: vrtDaysFromNow(-59).toISOString(),
  approvedByEmail: SIGNED_IN_PARTY.ownerEmail,
});

const requestedOwnership = (itemId, party) => ({
  ...ownershipOf(itemId, party),
  state: 'requested',
  created: vrtDaysFromNow(-3).toISOString(),
});

const rejectedOwnership = (itemId, party) => ({
  ...ownershipOf(itemId, party),
  state: 'rejected',
  created: vrtDaysFromNow(-10).toISOString(),
  rejectedDate: vrtDaysFromNow(-9).toISOString(),
  rejectedByEmail: SIGNED_IN_PARTY.ownerEmail,
});

// The page groups on state and renders an approved table and a pending one, so
// one organizer carries both. The approved owner is somebody else because the
// creator row above it comes from /creator and is already the signed-in user.
const ownershipsForOrganizer = (itemId, ownerId) =>
  pagedCollection(
    [
      approvedOwnership(itemId, CO_OWNER_PARTY),
      requestedOwnership(itemId, APPLICANT_PARTY),
    ].filter((ownership) => !ownerId || ownership.ownerId === ownerId),
  );

// The dashboard turns the approved rows into the `OR id:…` half of its list
// query, so only the organizers it should list belong here — owned by the
// signed-in user, since the request narrows on their own id.
const ownedOrganizerOwnershipsFixture = pagedCollection(
  ownedOrganizers.map((organizer) =>
    approvedOwnership(parseOfferId(organizer['@id']), SIGNED_IN_PARTY),
  ),
);

// More than one page (14), so /manage/ownerships renders its pagination.
const MANAGE_REQUESTED_OWNERSHIP_COUNT = 17;

// Clear of vrt-mock-user-1 to -3, the parties above.
const FIRST_MANAGE_APPLICANT_NUMBER = 10;

const allOrganizerIds = allOrganizers.map((organizer) =>
  parseOfferId(organizer['@id']),
);

// ownershipsPage ignores the sort param, so this list is built newest-first to
// match the page's default -created sort. Reordering it reorders the baseline.
const manageRequestedOwnerships = Array.from(
  { length: MANAGE_REQUESTED_OWNERSHIP_COUNT },
  (_, index) => ({
    ...requestedOwnership(allOrganizerIds[index % allOrganizerIds.length], {
      ownerId: `vrt-mock-user-${FIRST_MANAGE_APPLICANT_NUMBER + index}`,
      ownerEmail: `vrt-mock-aanvrager-${FIRST_MANAGE_APPLICANT_NUMBER + index}@example.com`,
    }),
    created: vrtDaysFromNow(-(index + 1)).toISOString(),
  }),
);

const manageApprovedOwnerships = [
  approvedOwnership(OWNED_ORGANIZER_IDS[0], CO_OWNER_PARTY),
  approvedOwnership(SUGGESTED_ORGANIZER_ID, APPLICANT_PARTY),
  approvedOwnership(UITPAS_ORGANIZER_ID, SIGNED_IN_PARTY),
];

const manageRejectedOwnerships = [
  rejectedOwnership(OWNED_ORGANIZER_IDS[1], APPLICANT_PARTY),
  rejectedOwnership(SUGGESTED_ORGANIZER_ID, CO_OWNER_PARTY),
];

const manageOwnershipsByState = {
  requested: manageRequestedOwnerships,
  approved: manageApprovedOwnerships,
  rejected: manageRejectedOwnerships,
};

const ownershipsPage = (ownerships, params) => {
  const start = Number(params.get('start'));
  const limit = Number(params.get('limit') ?? ownerships.length);
  return {
    ...pagedCollection(ownerships.slice(start, start + limit), limit),
    totalItems: ownerships.length,
  };
};

const ANY_ORGANIZER_PATH = /^\/organizers\/[^/]+$/;
const ANY_ORGANIZER_PERMISSIONS_PATH = /^\/organizers\/[^/]+\/permissions$/;
const ANY_ORGANIZER_CREATOR_PATH = /^\/organizers\/[^/]+\/creator$/;
const ANY_ORGANIZER_VERENIGINGSLOKET_PATH =
  /^\/organizers\/[^/]+\/verenigingsloket$/;

const organizerNotInVerenigingsloketFixture = {
  type: 'https://api.publiq.be/probs/url/not-found',
  title: 'Organizer not found in verenigingsloket.',
  status: 404,
};

const organizerPermissionsFixtures = allOrganizers.map((organizer) => ({
  method: 'GET',
  path: `/organizers/${parseOfferId(organizer['@id'])}/permissions`,
  response: permissionsFor(parseOfferId(organizer['@id'])),
}));

const organizerByIdFixtures = allOrganizers.map((organizer) => ({
  method: 'GET',
  path: `/organizers/${parseOfferId(organizer['@id'])}`,
  response: organizer,
}));

// The by-creator list is the only organizer request with a trailing slash;
// the searches below hit /organizers, which is a different pathname.
export const organizersApiFixtures = [
  {
    method: 'GET',
    path: '/organizers/',
    response: organizersByCreatorFixture,
  },
  {
    method: 'GET',
    path: '/organizers',
    query: (params) => params.has('q'),
    response: suggestedOrganizersFixture,
  },
  {
    method: 'GET',
    path: '/organizers',
    query: (params) => params.get('website') === TAKEN_ORGANIZER_WEBSITE,
    response: takenOrganizerWebsiteFixture,
  },
  {
    method: 'GET',
    path: '/organizers',
    query: (params) => params.has('website'),
    response: organizerWebsiteFixture,
  },
  {
    method: 'GET',
    path: '/organizers',
    response: organizerSearchFixture,
  },
  ...organizerPermissionsFixtures,
  {
    method: 'GET',
    path: ANY_ORGANIZER_PERMISSIONS_PATH,
    response: { permissions: [] },
  },
  {
    method: 'GET',
    path: ANY_ORGANIZER_CREATOR_PATH,
    response: organizerCreatorFixture,
  },
  {
    method: 'GET',
    path: ANY_ORGANIZER_VERENIGINGSLOKET_PATH,
    status: 404,
    response: organizerNotInVerenigingsloketFixture,
  },
  ...organizerByIdFixtures,
  {
    method: 'GET',
    path: ANY_ORGANIZER_PATH,
    response: vrtMockOrganizer,
  },
  {
    method: 'GET',
    path: '/ownerships/',
    query: (params) => params.get('itemId') === ORGANIZER_WITHOUT_OWNERSHIPS_ID,
    response: pagedCollection([]),
  },
  {
    method: 'GET',
    path: '/ownerships/',
    query: (params) => params.has('itemId'),
    response: (params) =>
      ownershipsForOrganizer(params.get('itemId'), params.get('ownerId')),
  },
  {
    method: 'GET',
    path: '/ownerships/',
    query: (params) => params.has('ownerId'),
    response: ownedOrganizerOwnershipsFixture,
  },
  {
    method: 'GET',
    path: '/ownerships/',
    query: (params) =>
      Object.hasOwn(manageOwnershipsByState, params.get('state')),
    response: (params) =>
      ownershipsPage(manageOwnershipsByState[params.get('state')], params),
  },
];
