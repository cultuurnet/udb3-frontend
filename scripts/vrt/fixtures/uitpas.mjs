import { UITPAS_ORGANIZER_LABEL } from './organizers.mjs';

// events.mjs builds the event from this id, so both sides name the same one.
export const UITPAS_EVENT_ID = 'vrt-mock-event-7';

// An organizer counts as a UiTPAS one when one of its labels matches a value
// here; the app only ever reads Object.values().
const uitpasLabelsFixture = {
  'vrt-mock-uitpas-1': UITPAS_ORGANIZER_LABEL,
  'vrt-mock-uitpas-2': 'vrt-mock-uitpas-regio',
};

// The event answers with every card system of its organizer in a map keyed by
// card system id, each one saying whether it is enabled for this event.
const UITPAS_CARD_SYSTEM = {
  id: 5,
  name: 'VRT mock kaartsysteem',
};

const cardSystemsForEventFixture = {
  [UITPAS_CARD_SYSTEM.id]: {
    ...UITPAS_CARD_SYSTEM,
    enabled: true,
    distributionKeys: {
      44: { id: 44, name: 'VRT mock verdeelsleutel', enabled: true },
    },
  },
};

// UiTPAS derives this from the card system and the base price and embeds it in
// the offer's priceInfo; the form renders it read-only. Dutch only, as recorded.
export const uitpasPriceInfo = {
  category: 'uitpas',
  name: { nl: `Kansentarief met ${UITPAS_CARD_SYSTEM.name}` },
  price: 3,
  priceCurrency: 'EUR',
};

export const uitpasApiFixtures = [
  {
    method: 'GET',
    path: '/uitpas/labels',
    response: uitpasLabelsFixture,
  },
  {
    method: 'GET',
    path: `/uitpas/events/${UITPAS_EVENT_ID}/cardSystems/`,
    response: cardSystemsForEventFixture,
  },
];
