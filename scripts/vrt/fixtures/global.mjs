import { PermissionTypes } from '../../../src/constants/PermissionTypes.ts';
import { formatPermission } from '../../../src/utils/formatPermission.ts';
import { vrtMockImageUrls } from './images.mjs';

export const MODERATION_LABEL = 'vrt-mock-moderatie';

const moderationRolePermissions = [
  PermissionTypes.AANBOD_MODEREREN,
  PermissionTypes.AANBOD_BEWERKEN,
  PermissionTypes.AANBOD_HISTORIEK,
  PermissionTypes.AANBOD_VERWIJDEREN,
];

// What an offer carrying MODERATION_LABEL earns, in the display format the
// offer-permissions endpoint answers with.
export const moderatedOfferPermissionsFixture = {
  permissions: moderationRolePermissions.map(formatPermission),
};

const globalUserPermissionsFixture = [
  'AANBOD_BEWERKEN',
  'AANBOD_MODEREREN',
  'AANBOD_VERWIJDEREN',
  'AANBOD_HISTORIEK',
  'ORGANISATIES_BEWERKEN',
  'ORGANISATIES_BEHEREN',
  'LABELS_BEHEREN',
  'VOORZIENINGEN_BEWERKEN',
  'PRODUCTIES_AANMAKEN',
  'FILMS_AANMAKEN',
  'MEDIA_UPLOADEN',
];

const globalUserRolesFixture = [
  {
    uuid: 'vrt-mock-role-1',
    name: 'VRT mock rol — zonder constraint',
    permissions: ['PRODUCTIES_AANMAKEN', 'FILMS_AANMAKEN'],
  },
  {
    uuid: 'vrt-mock-role-2',
    name: 'VRT mock rol — organisatie',
    permissions: ['ORGANISATIES_BEWERKEN', 'AANBOD_BEWERKEN'],
    constraints: {
      v3: '(id:vrt-mock-organizer-1 OR (organizer.id:vrt-mock-organizer-1 AND _type:event))',
    },
  },
  {
    uuid: 'vrt-mock-role-3',
    name: 'VRT mock rol — tweede organisatie',
    permissions: ['ORGANISATIES_BEWERKEN', 'AANBOD_BEWERKEN'],
    constraints: {
      v3: '(id:vrt-mock-organizer-2 OR (organizer.id:vrt-mock-organizer-2 AND _type:event))',
    },
  },
  {
    uuid: 'vrt-mock-role-4',
    name: 'VRT mock rol — moderatie',
    permissions: moderationRolePermissions,
    constraints: { v3: `label:${MODERATION_LABEL}` },
  },
];

const globalEventsToModerateFixture = {
  '@context': 'http://www.w3.org/ns/hydra/context.jsonld',
  '@type': 'PagedCollection',
  itemsPerPage: 1,
  totalItems: 3,
  member: [],
};

const globalAnnouncementsFixture = {
  data: [
    {
      uid: 'vrt-mock-announcement-1',
      title: 'VRT mock nieuwigheid — actief',
      body: '<p>VRT mock nieuwigheid met <strong>vetgedrukte tekst</strong> en een <a href="https://vrt-mock.example/nieuws">link</a>.</p><ul><li>VRT mock eerste punt</li><li>VRT mock tweede punt</li></ul>',
      image: vrtMockImageUrls.landscape,
      callToAction: 'https://vrt-mock.example/probeer',
      callToActionLabel: 'VRT mock probeer het',
    },
    {
      uid: 'vrt-mock-announcement-2',
      title: 'VRT mock nieuwigheid — niet gezien',
    },
  ],
};

export const globalApiFixtures = [
  {
    method: 'GET',
    path: '/user/permissions/',
    response: globalUserPermissionsFixture,
  },
  {
    method: 'GET',
    path: '/user/roles/',
    response: globalUserRolesFixture,
  },
  {
    method: 'GET',
    path: '/events/',
    query: (params) => params.get('workflowStatus') === 'READY_FOR_VALIDATION',
    response: globalEventsToModerateFixture,
  },
];

export const globalAnnouncementsFixtures = [
  {
    method: 'GET',
    path: '/uitdatabank/articles.json',
    response: globalAnnouncementsFixture,
  },
];
