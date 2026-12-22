export const CREATE_EVENT_PATH = '/create?scope=events';

export const OfferFormSteps = {
  SCOPE: 1,
  TYPE: 2,
  CALENDAR: 3,
  LOCATION: 4,
  NAME_AND_AGE: 5,
  ADDITIONAL_INFORMATION: 6,
} as const;

export const OrganizerFormSteps = {
  NAME_AND_URL: 1,
  ADDITIONAL_INFORMATION: 2,
} as const;
