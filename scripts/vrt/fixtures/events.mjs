import { AgeRanges } from '../../../src/constants/AgeRange.ts';
import { EventTypes } from '../../../src/constants/EventTypes.ts';
import { parseOfferId } from '../../../src/utils/parseOfferId.js';
import { vrtDaysFromNow } from '../pins/clock.mjs';
import {
  MODERATION_LABEL,
  moderatedOfferPermissionsFixture,
} from './global.mjs';
import { vrtMockImageUrls } from './images.mjs';
import { MOCK_API_ORIGIN, pagedCollection } from './mock-api.mjs';
import { vrtMockOrganizers } from './organizers.mjs';
import { vrtMockPlace } from './places.mjs';
import { UITPAS_EVENT_ID, uitpasPriceInfo } from './uitpas.mjs';

const EVENT_ID = 'vrt-mock-event-1';

// A real id, unlike the rest here; themes have no constant of their own.
const CLASSICAL_MUSIC_THEME_ID = '1.8.1.0.0';

const vrtDayAtUtcTime = (days, utcHours, utcMinutes = 0) => {
  const moment = vrtDaysFromNow(days);
  moment.setUTCHours(utcHours, utcMinutes, 0, 0);
  return moment.toISOString();
};

const eventSubEvents = [
  {
    '@type': 'Event',
    startDate: vrtDayAtUtcTime(30, 20),
    endDate: vrtDayAtUtcTime(30, 22, 30),
    status: { type: 'Available' },
    bookingAvailability: { type: 'Unavailable' },
  },
  {
    '@type': 'Event',
    startDate: vrtDayAtUtcTime(32, 20),
    endDate: vrtDayAtUtcTime(32, 22, 30),
    status: {
      type: 'TemporarilyUnavailable',
      reason: { nl: 'VRT mock reden — tweede datum uitgesteld' },
    },
    bookingAvailability: { type: 'Available' },
  },
];

// Every summary in this file is copied from a real response, never generated:
// the API writes them server side, down to the notes above, and Intl
// reproduces none of that.
const eventCalendarSummary = {
  lg: 'Woensdag 15 juli 2026 (Volzet of uitverkocht)\nVrijdag 17 juli 2026 (uitgesteld)',
  md: 'Wo 15 juli 2026 (Volzet of uitverkocht)\nVr 17 juli 2026 (uitgesteld)',
  sm: 'Wo 15 jul - vr 17 jul',
  xs: '15 jul - 17 jul',
};

const firstSubEvent = eventSubEvents[0];
const lastSubEvent = eventSubEvents.at(-1);

const calendarTypeFor = (subEvents) =>
  subEvents.length > 1 ? 'multiple' : 'single';

const availableSubEventsOn = (dayOffsets) =>
  dayOffsets.map((days) => ({
    '@type': 'Event',
    startDate: vrtDayAtUtcTime(days, 20),
    endDate: vrtDayAtUtcTime(days, 22, 30),
    status: { type: 'Available' },
    bookingAvailability: { type: 'Available' },
  }));

// Only the calsum endpoint serves md; the list request asks for lg/sm/xs.
const withoutMediumFormat = ({ md, ...text }) => text;

const eventMediaObjects = [
  {
    '@id': `${MOCK_API_ORIGIN}/images/vrt-mock-image-1`,
    '@type': 'schema:ImageObject',
    contentUrl: vrtMockImageUrls.square,
    thumbnailUrl: vrtMockImageUrls.square,
    description: 'VRT mock afbeelding — hoofdafbeelding',
    copyrightHolder: 'VRT mock rechthebbende',
    inLanguage: 'nl',
  },
  {
    '@id': `${MOCK_API_ORIGIN}/images/vrt-mock-image-2`,
    '@type': 'schema:ImageObject',
    contentUrl: vrtMockImageUrls.portrait,
    thumbnailUrl: vrtMockImageUrls.portrait,
    description: 'VRT mock afbeelding — tweede afbeelding',
    copyrightHolder: 'VRT mock rechthebbende',
    inLanguage: 'nl',
  },
];

const vrtMockEvent = {
  '@id': `${MOCK_API_ORIGIN}/events/${EVENT_ID}`,
  '@context': '/contexts/event',
  mainLanguage: 'nl',
  name: {
    nl: 'VRT mock evenement — concert',
    fr: 'VRT mock évènement — concert',
  },
  description: {
    nl: 'VRT mock beschrijving van het evenement, lang genoeg om over meer dan één regel te lopen.',
    fr: "VRT mock description de l'évènement, assez longue pour dépasser une seule ligne.",
  },
  terms: [
    {
      id: EventTypes.Concert,
      domain: 'eventtype',
      label: 'VRT mock type — concert',
    },
    {
      id: CLASSICAL_MUSIC_THEME_ID,
      domain: 'theme',
      label: 'VRT mock thema — klassieke muziek',
    },
  ],
  status: { type: 'Available' },
  workflowStatus: 'APPROVED',
  availableFrom: vrtDaysFromNow(-30).toISOString(),
  availableTo: lastSubEvent.endDate,
  created: vrtDaysFromNow(-120).toISOString(),
  modified: vrtDaysFromNow(-14).toISOString(),
  creator: 'vrt-mock-user-1',
  calendarType: calendarTypeFor(eventSubEvents),
  startDate: firstSubEvent.startDate,
  endDate: lastSubEvent.endDate,
  subEvent: eventSubEvents,
  openingHours: [],
  location: vrtMockPlace,
  organizer: vrtMockOrganizers.owned,
  attendanceMode: 'offline',
  audience: { audienceType: 'everyone' },
  typicalAgeRange: '12-15',
  childrenOnly: false,
  labels: ['vrt-mock-label-evenement', MODERATION_LABEL],
  hiddenLabels: [],
  languages: ['nl', 'fr'],
  completedLanguages: ['nl'],
  completeness: 96,
  contactPoint: {
    phone: ['+32 2 000 00 02'],
    email: ['vrt-mock-contact@example.com'],
    url: ['https://vrt-mock-evenement.example.com'],
  },
  bookingInfo: {
    availabilityStarts: vrtDayAtUtcTime(-10, 9),
    availabilityEnds: vrtDayAtUtcTime(25, 17),
    url: 'https://vrt-mock-tickets.example.com',
    urlLabel: {
      nl: 'VRT mock reservatielabel',
      fr: 'VRT mock label de réservation',
      de: 'VRT mock Reservierungslabel',
      en: 'VRT mock booking label',
    },
    email: 'vrt-mock-reservatie@example.com',
    phone: '+32 2 000 00 03',
  },
  bookingAvailability: { type: 'Available' },
  priceInfo: [
    {
      category: 'base',
      name: { nl: 'Basistarief', fr: 'Tarif de base', de: 'Basisrate' },
      price: 12,
      priceCurrency: 'EUR',
    },
    {
      category: 'tariff',
      name: {
        nl: 'VRT mock tarief — korting',
        fr: 'VRT mock tarif — réduction',
      },
      price: 8,
      priceCurrency: 'EUR',
    },
  ],
  faqs: [
    {
      nl: {
        question: 'VRT mock vraag — is er een pauze?',
        answer: '<p>VRT mock antwoord op de eerste vraag.</p>',
      },
      fr: {
        question: 'VRT mock question — y a-t-il une pause ?',
        answer: '<p>VRT mock réponse à la première question.</p>',
      },
    },
  ],
  mediaObject: eventMediaObjects,
  image: eventMediaObjects[0].contentUrl,
  videos: [],
};

const NO_IMAGE = { image: undefined, mediaObject: [] };

const eventListMember = ({ id, nameNl, subEvents, summary, ...overrides }) => ({
  ...vrtMockEvent,
  '@id': `${MOCK_API_ORIGIN}/events/${id}`,
  name: { nl: nameNl },
  subEvent: subEvents,
  calendarType: calendarTypeFor(subEvents),
  startDate: subEvents[0].startDate,
  endDate: subEvents.at(-1).endDate,
  availableTo: subEvents.at(-1).endDate,
  calendarSummary: { nl: { text: withoutMediumFormat(summary) } },
  ...overrides,
});

const eventListVariants = [
  {
    id: 'vrt-mock-event-2',
    nameNl: 'VRT mock evenement — afgelopen zonder afbeelding',
    subEvents: availableSubEventsOn([-40, -38]),
    summary: {
      lg: 'Woensdag 6 mei 2026\nVrijdag 8 mei 2026',
      md: 'Wo 6 mei 2026\nVr 8 mei 2026',
      sm: 'Wo 6 mei - vr 8 mei',
      xs: '6 mei - 8 mei',
    },
    availableFrom: vrtDaysFromNow(-60).toISOString(),
    completeness: 89,
    // The one offer pointing at an organizer the user does not own, which is
    // what gives the dashboard a suggestion to make. Its own permissions still
    // come from the moderation label, not from this organizer.
    organizer: vrtMockOrganizers.suggested,
    ...NO_IMAGE,
  },
  {
    id: 'vrt-mock-event-3',
    nameNl:
      'VRT mock evenement — zonder afbeelding en met een titel die lang genoeg is om afgekapt te worden',
    subEvents: availableSubEventsOn([60]),
    summary: {
      lg: 'Vrijdag 14 augustus 2026',
      md: 'Vr 14 augustus 2026',
      sm: 'Vr 14 aug',
      xs: '14 aug',
    },
    completeness: 89,
    ...NO_IMAGE,
  },
  {
    id: 'vrt-mock-event-4',
    nameNl: 'VRT mock evenement — gepland en volledig',
    subEvents: availableSubEventsOn([90]),
    summary: {
      lg: 'Zondag 13 september 2026',
      md: 'Zo 13 september 2026',
      sm: 'Zo 13 sep',
      xs: '13 sep',
    },
    availableFrom: vrtDaysFromNow(20).toISOString(),
  },
  {
    id: 'vrt-mock-event-5',
    nameNl: 'VRT mock evenement — concept',
    subEvents: availableSubEventsOn([75]),
    summary: {
      lg: 'Zaterdag 29 augustus 2026',
      md: 'Za 29 augustus 2026',
      sm: 'Za 29 aug',
      xs: '29 aug',
    },
    workflowStatus: 'DRAFT',
  },
  {
    id: 'vrt-mock-event-6',
    nameNl: 'VRT mock evenement — afgewezen',
    subEvents: availableSubEventsOn([45]),
    summary: {
      lg: 'Donderdag 30 juli 2026',
      md: 'Do 30 juli 2026',
      sm: 'Do 30 jul',
      xs: '30 jul',
    },
    workflowStatus: 'REJECTED',
  },
];

const eventListMembers = [
  {
    ...vrtMockEvent,
    calendarSummary: {
      nl: { text: withoutMediumFormat(eventCalendarSummary) },
    },
  },
  ...eventListVariants.map(eventListMember),
];

// Opened by id, and somebody else's, so the by-creator collection stays
// complete without them. Keeps the canonical dates so the calsum catch-all
// answers for them.
const editRouteVariant = ({ id, nameNl, ...overrides }) => ({
  ...vrtMockEvent,
  '@id': `${MOCK_API_ORIGIN}/events/${id}`,
  name: { nl: nameNl },
  creator: 'vrt-mock-user-2',
  ...overrides,
});

const vrtMockUitpasEvent = editRouteVariant({
  id: UITPAS_EVENT_ID,
  nameNl: 'VRT mock evenement — UiTPAS',
  organizer: vrtMockOrganizers.uitpas,
  // Base and UiTPAS, no tariff, and the amounts are one real UiTPAS event's.
  priceInfo: [{ ...vrtMockEvent.priceInfo[0], price: 15 }, uitpasPriceInfo],
});

// Scores 98, not 100: the last two points are a video, and one would send
// MediaStep to img.youtube.com for a thumbnail.
const vrtMockCompleteEvent = editRouteVariant({
  id: 'vrt-mock-event-8',
  nameNl: 'VRT mock evenement — volledig ingevuld',
  description: {
    nl: 'VRT mock beschrijving die lang genoeg is om als volledig te tellen. Ze loopt over meerdere zinnen, want de teller kijkt enkel naar het aantal tekens van de platte tekst en niet naar de inhoud die erin staat.',
  },
  completeness: 98,
});

const vrtMockChildrenOnlyEvent = editRouteVariant({
  id: 'vrt-mock-event-9',
  nameNl: 'VRT mock evenement — enkel voor kinderen',
  childrenOnly: true,
  typicalAgeRange: AgeRanges.KIDS.apiLabel,
});

// The picker only offers its recently-used cards when the offer has none.
const vrtMockWithoutOrganizerEvent = editRouteVariant({
  id: 'vrt-mock-event-10',
  nameNl: 'VRT mock evenement — zonder organisatie',
  organizer: undefined,
});

const vrtMockWithoutFaqEvent = editRouteVariant({
  id: 'vrt-mock-event-11',
  nameNl: 'VRT mock evenement — zonder veelgestelde vragen',
  faqs: [],
});

const vrtMockDeletedEvent = editRouteVariant({
  id: 'vrt-mock-event-12',
  nameNl: 'VRT mock evenement — verwijderd',
  workflowStatus: 'DELETED',
});

const vrtMockPartlyTranslatedEvent = editRouteVariant({
  id: 'vrt-mock-event-14',
  name: {
    nl: 'VRT mock evenement — deels vertaald',
    fr: 'VRT mock évènement — partiellement traduit',
  },
  description: { nl: vrtMockEvent.description.nl },
});

const vrtMockTitleOnlyEvent = editRouteVariant({
  id: 'vrt-mock-event-15',
  nameNl: 'VRT mock evenement — enkel een titel',
  description: undefined,
  faqs: [],
});

const vrtDateFromNow = (days) =>
  vrtDaysFromNow(days).toISOString().slice(0, 10);

const vrtMockPermanentEvent = editRouteVariant({
  id: 'vrt-mock-event-13',
  nameNl: 'VRT mock evenement — permanent met openingsuren',
  calendarType: 'permanent',
  startDate: undefined,
  endDate: undefined,
  subEvent: [],
  openingHours: [
    {
      dayOfWeek: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
      opens: '09:00',
      closes: '17:00',
      childcare: { start: '08:00', end: '18:00' },
    },
  ],
  openingHoursAdjustedDays: [
    {
      startDate: vrtDateFromNow(7),
      endDate: vrtDateFromNow(12),
      description: { nl: 'VRT mock afwijkende periode — zomeruren' },
      openingHours: [
        {
          dayOfWeek: ['saturday', 'sunday'],
          opens: '10:00',
          closes: '16:00',
          childcare: { start: '09:00' },
        },
      ],
    },
  ],
  openingHoursClosedDays: [
    {
      startDate: vrtDateFromNow(14),
      endDate: vrtDateFromNow(18),
      description: { nl: 'VRT mock sluitingsperiode — onderhoud' },
    },
  ],
});

const eventsServedById = [
  ...eventListMembers,
  vrtMockUitpasEvent,
  vrtMockCompleteEvent,
  vrtMockChildrenOnlyEvent,
  vrtMockWithoutOrganizerEvent,
  vrtMockWithoutFaqEvent,
  vrtMockDeletedEvent,
  vrtMockPermanentEvent,
  vrtMockPartlyTranslatedEvent,
  vrtMockTitleOnlyEvent,
];

const calendarSummaryById = {
  [EVENT_ID]: eventCalendarSummary,
  ...Object.fromEntries(
    eventListVariants.map(({ id, summary }) => [id, summary]),
  ),
};

const eventsByCreatorFixture = pagedCollection(eventListMembers, 14);

const withoutCalendarSummary = ({ calendarSummary, ...event }) => event;

const CALENDAR_SUMMARY_CONTENT_TYPE = 'text/plain; charset=utf-8';

const ANY_EVENT_PATH = /^\/events\/[^/]+$/;
const ANY_EVENT_CALENDAR_SUMMARY_PATH = /^\/events\/[^/]+\/calsum$/;
const ANY_EVENT_PERMISSIONS_PATH = /^\/events\/[^/]+\/permissions$/;

const eventByIdFixtures = eventsServedById.map((member) => ({
  method: 'GET',
  path: `/events/${parseOfferId(member['@id'])}`,
  response: withoutCalendarSummary(member),
}));

const calendarSummaryResponse = (text) => (params) =>
  text[params.get('format')] ?? text.lg;

const eventCalendarSummaryFixtures = eventListMembers.map((member) => ({
  method: 'GET',
  path: `/events/${parseOfferId(member['@id'])}/calsum`,
  contentType: CALENDAR_SUMMARY_CONTENT_TYPE,
  response: calendarSummaryResponse(
    calendarSummaryById[parseOfferId(member['@id'])],
  ),
}));

export const eventsApiFixtures = [
  {
    method: 'GET',
    path: '/events/',
    response: eventsByCreatorFixture,
  },
  ...eventCalendarSummaryFixtures,
  {
    method: 'GET',
    path: ANY_EVENT_CALENDAR_SUMMARY_PATH,
    contentType: CALENDAR_SUMMARY_CONTENT_TYPE,
    response: calendarSummaryResponse(eventCalendarSummary),
  },
  {
    method: 'GET',
    path: ANY_EVENT_PERMISSIONS_PATH,
    response: moderatedOfferPermissionsFixture,
  },
  ...eventByIdFixtures,
  {
    method: 'GET',
    path: ANY_EVENT_PATH,
    response: vrtMockEvent,
  },
];
