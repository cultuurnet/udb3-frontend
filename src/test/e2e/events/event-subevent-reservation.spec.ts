import { faker } from '@faker-js/faker';
import type { Page } from '@playwright/test';
import { expect, test as base } from '@playwright/test';
import { addDays } from 'date-fns';

import { createBasicEvent } from '../helpers/create-basic-event';

type TestFixtures = {
  singleEventId: string;
  multipleEventId: string;
};

const publishAndGetId = async (page: Page) => {
  await page.getByRole('button', { name: 'Publiceren', exact: true }).click();
  await page.waitForURL(/\/events\/[a-f0-9-]+/);
  return page.url().match(/\/events\/([a-f0-9-]+)/)?.[1] ?? '';
};

const sendToApi = async (
  page: Page,
  method: 'PUT' | 'PATCH',
  path: string,
  data: unknown,
) => {
  const token = (await page.context().cookies()).find(
    ({ name }) => name === 'token',
  )?.value;

  const response = await page.request.fetch(
    `${process.env.NEXT_PUBLIC_API_URL}${path}`,
    {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        'X-Api-Key': process.env.NEXT_PUBLIC_API_KEY ?? '',
      },
      data,
    },
  );

  expect(response.ok()).toBe(true);
};

const setGeneralReservationLink = (page: Page, eventId: string, url: string) =>
  sendToApi(page, 'PUT', `/events/${eventId}/bookingInfo`, {
    bookingInfo: {
      url,
      urlLabel: {
        nl: 'Koop tickets',
        fr: 'Achetez des tickets',
        de: 'Tickets kaufen',
        en: 'Buy tickets',
      },
    },
  });

const test = base.extend<TestFixtures>({
  singleEventId: async ({ page, baseURL }, applyFixture) => {
    await createBasicEvent(
      page,
      baseURL!,
      `E2E Single Reservation ${Date.now()}`,
      addDays(new Date(), 1),
    );
    const eventId = await publishAndGetId(page);
    await setGeneralReservationLink(page, eventId, faker.internet.url());
    await applyFixture(eventId);
  },
  multipleEventId: async ({ page, baseURL }, applyFixture) => {
    await createBasicEvent(
      page,
      baseURL!,
      `E2E Multiple Reservation ${Date.now()}`,
      addDays(new Date(), 1),
      [addDays(new Date(), 10)],
    );
    const eventId = await publishAndGetId(page);
    await setGeneralReservationLink(page, eventId, faker.internet.url());
    await applyFixture(eventId);
  },
});

const openReservationTab = (page: Page) =>
  page.getByRole('tab', { name: 'Reservatie' }).click();

const waitForSubEventsPatch = (page: Page) =>
  page.waitForResponse(
    (response) =>
      response.url().includes('/sub-events') &&
      response.request().method() === 'PATCH',
  );

const ticketmaticHost =
  process.env.NEXT_PUBLIC_TICKETMATIC_RESERVATION_LINK_HOSTS?.split(
    ',',
  )[0]?.trim();

const recordSubEventsPatches = (page: Page) => {
  const bodies: unknown[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/sub-events') && request.method() === 'PATCH') {
      bodies.push(request.postDataJSON());
    }
  });
  return bodies;
};

const waitForBookingInfoPut = (page: Page) =>
  page.waitForResponse(
    (response) =>
      response.url().includes('/bookingInfo') &&
      response.request().method() === 'PUT',
  );

const waitForCalendarPut = (page: Page) =>
  page.waitForResponse(
    (response) =>
      response.url().includes('/calendar') &&
      response.request().method() === 'PUT',
  );

const dayRows = (page: Page) =>
  page.locator('li').filter({
    has: page.locator(
      '[id^="calendar-step-day-day-"][id$="date-period-picker-start"]',
    ),
  });

const setWaitingListUrl = async (page: Page, id: string, url: string) => {
  await page.locator(id).fill(url);
  const patch = waitForSubEventsPatch(page);
  await page.locator(id).blur();
  return (await patch).request();
};

test.describe('Single-date event reservation', () => {
  test('stores a waiting list url on the subEvent level', async ({
    page,
    baseURL,
    singleEventId,
  }) => {
    const url = faker.internet.url();

    await page.goto(`${baseURL}/events/${singleEventId}/edit`);
    await openReservationTab(page);

    await setWaitingListUrl(page, '#subevent-0-waiting-list-url', url);

    await page.reload();
    await openReservationTab(page);

    await expect(page.locator('#subevent-0-waiting-list-url')).toHaveValue(url);
  });

  test('stores the reservation link on the subEvent level', async ({
    page,
    baseURL,
    singleEventId,
  }) => {
    const url = faker.internet.url();

    await page.goto(`${baseURL}/events/${singleEventId}/edit`);
    await openReservationTab(page);

    const patch = waitForSubEventsPatch(page);
    await page.locator('#subevent-0-link').fill(url);
    await page.locator('#subevent-0-link').blur();
    const request = (await patch).request();

    expect(request.postDataJSON()).toEqual([
      expect.objectContaining({
        id: 0,
        bookingInfo: expect.objectContaining({ url }),
      }),
    ]);

    await page.reload();
    await openReservationTab(page);

    await expect(page.locator('#subevent-0-link')).toHaveValue(url);
  });
});

test.describe('Multiple-date event reservation', () => {
  test('sets a reservation link per subEvent', async ({
    page,
    baseURL,
    multipleEventId,
  }) => {
    const urls = [faker.internet.url(), faker.internet.url()];

    await page.goto(`${baseURL}/events/${multipleEventId}/edit`);
    await openReservationTab(page);

    for (const [index, url] of urls.entries()) {
      const id = `#subevent-${index}-link`;
      await page.locator(id).fill(url);
      const patch = waitForSubEventsPatch(page);
      await page.locator(id).blur();
      const request = (await patch).request();

      expect(request.postDataJSON()).toEqual([
        expect.objectContaining({
          id: index,
          bookingInfo: expect.objectContaining({ url }),
        }),
      ]);
    }

    await page.reload();
    await openReservationTab(page);

    for (const [index, url] of urls.entries()) {
      await expect(page.locator(`#subevent-${index}-link`)).toHaveValue(url);
    }
  });

  test('saves a button label per subEvent', async ({
    page,
    baseURL,
    multipleEventId,
  }) => {
    const url = faker.internet.url();

    await page.goto(`${baseURL}/events/${multipleEventId}/edit`);
    await openReservationTab(page);

    await page.locator('#subevent-1-link').fill(url);
    const linkPatch = waitForSubEventsPatch(page);
    await page.locator('#subevent-1-link').blur();
    await linkPatch;

    const labelPatch = waitForSubEventsPatch(page);
    await page.locator('#subevent-1-url-label').selectOption('buy');
    const request = (await labelPatch).request();

    expect(request.postDataJSON()).toEqual([
      expect.objectContaining({
        id: 1,
        bookingInfo: expect.objectContaining({
          url,
          urlLabel: expect.objectContaining({ en: 'Buy tickets' }),
        }),
      }),
    ]);

    await page.reload();
    await openReservationTab(page);

    await expect(page.locator('#subevent-1-url-label')).toHaveValue('buy');
  });

  test('removes the reservation link of one date by saving the calendar', async ({
    page,
    baseURL,
    multipleEventId,
  }) => {
    const urls = [faker.internet.url(), faker.internet.url()];

    await page.goto(`${baseURL}/events/${multipleEventId}/edit`);
    await openReservationTab(page);

    for (const [index, url] of urls.entries()) {
      const id = `#subevent-${index}-link`;
      await page.locator(id).fill(url);
      const patch = waitForSubEventsPatch(page);
      await page.locator(id).blur();
      await patch;
    }

    await page.locator('#subevent-0-link').fill('');
    const calendarPut = waitForCalendarPut(page);
    await page.locator('#subevent-0-link').blur();
    const { subEvent } = (await calendarPut).request().postDataJSON();

    expect(subEvent[0].bookingInfo).toBeUndefined();
    expect(subEvent[1].bookingInfo).toEqual(
      expect.objectContaining({ url: urls[1] }),
    );

    await page.reload();
    await openReservationTab(page);

    await expect(page.locator('#subevent-0-link')).toHaveValue('');
    await expect(page.locator('#subevent-1-link')).toHaveValue(urls[1]);
  });

  test('sets a waiting list url per subEvent', async ({
    page,
    baseURL,
    multipleEventId,
  }) => {
    const urls = [faker.internet.url(), faker.internet.url()];

    await page.goto(`${baseURL}/events/${multipleEventId}/edit`);
    await openReservationTab(page);

    for (const [index, url] of urls.entries()) {
      await setWaitingListUrl(page, `#subevent-${index}-waiting-list-url`, url);
    }

    await page.reload();
    await openReservationTab(page);

    for (const [index, url] of urls.entries()) {
      await expect(
        page.locator(`#subevent-${index}-waiting-list-url`),
      ).toHaveValue(url);
    }
  });

  test('removes a waiting list url when it is cleared', async ({
    page,
    baseURL,
    multipleEventId,
  }) => {
    await page.goto(`${baseURL}/events/${multipleEventId}/edit`);
    await openReservationTab(page);

    await setWaitingListUrl(
      page,
      '#subevent-0-waiting-list-url',
      faker.internet.url(),
    );

    const request = await setWaitingListUrl(
      page,
      '#subevent-0-waiting-list-url',
      '',
    );
    expect(request.postDataJSON()[0].bookingAvailability.waitingListUrl).toBe(
      '',
    );

    await page.reload();
    await openReservationTab(page);

    await expect(page.locator('#subevent-0-waiting-list-url')).toHaveValue('');
  });

  test('does not save an invalid waiting list url', async ({
    page,
    baseURL,
    multipleEventId,
  }) => {
    await page.goto(`${baseURL}/events/${multipleEventId}/edit`);
    await openReservationTab(page);

    await page.locator('#subevent-0-waiting-list-url').fill('not-a-url');
    await page.locator('#subevent-0-waiting-list-url').blur();

    await expect(page.getByText('Geen geldige url')).toBeVisible();

    await page.reload();
    await openReservationTab(page);

    await expect(page.locator('#subevent-0-waiting-list-url')).toHaveValue('');
  });

  test('keeps a status per date', async ({
    page,
    baseURL,
    multipleEventId,
  }) => {
    await page.goto(`${baseURL}/events/${multipleEventId}/edit`);
    await openReservationTab(page);

    const patch = waitForSubEventsPatch(page);
    await page.locator('#subevent-1-status').selectOption('Unavailable');
    const request = (await patch).request();

    expect(request.postDataJSON()).toEqual([
      { id: 1, bookingAvailability: { type: 'Unavailable' } },
    ]);

    await page.reload();
    await openReservationTab(page);

    await expect(page.locator('#subevent-0-status')).toHaveValue('Available');
    await expect(page.locator('#subevent-1-status')).toHaveValue('Unavailable');
  });
});

test.describe('General reservation link', () => {
  test('asks for a general link when only the dates have a link', async ({
    page,
    baseURL,
  }) => {
    const url = faker.internet.url();

    await createBasicEvent(
      page,
      baseURL!,
      `E2E Date Link Only ${Date.now()}`,
      addDays(new Date(), 1),
    );
    const eventId = await publishAndGetId(page);
    await sendToApi(page, 'PATCH', `/events/${eventId}/sub-events`, [
      { id: 0, bookingInfo: { url } },
    ]);

    await page.goto(`${baseURL}/events/${eventId}/edit`);
    await openReservationTab(page);

    await expect(page.getByTestId('alert-warning')).toContainText(
      'Sommige agenda’s tonen maar 1 reservatielink.',
    );
    await expect(
      page.getByText('Vul eerst een algemene reservatielink in.', {
        exact: false,
      }),
    ).toHaveCount(0);
    await expect(page.locator('#subevent-0-link')).toHaveValue(url);
    await expect(page.locator('#subevent-0-link')).toBeDisabled();
  });

  test('locks the dates until the general link is saved', async ({
    page,
    baseURL,
  }) => {
    const url = faker.internet.url();

    await createBasicEvent(
      page,
      baseURL!,
      `E2E General Link First ${Date.now()}`,
      addDays(new Date(), 1),
    );
    const eventId = await publishAndGetId(page);

    await page.goto(`${baseURL}/events/${eventId}/edit`);
    await openReservationTab(page);

    await expect(
      page.getByText('Vul eerst een algemene reservatielink in.', {
        exact: false,
      }),
    ).toBeVisible();
    await expect(page.locator('#subevent-0-link')).toBeDisabled();
    await expect(page.locator('#subevent-0-status')).toBeDisabled();
    await expect(page.locator('#subevent-0-waiting-list-url')).toBeDisabled();
    await expect(page.locator('#offer-url-label')).toHaveValue('reserve');

    await page.locator('#offer-link').focus();
    await page.locator('#offer-link').blur();
    await expect(page.getByRole('dialog')).toBeHidden();

    await page.locator('#offer-link').fill(url);
    const put = waitForBookingInfoPut(page);
    await page.locator('#offer-link').blur();
    const { bookingInfo } = (await put).request().postDataJSON();

    expect(bookingInfo.url).toBe(url);
    expect(bookingInfo.urlLabel.en).toBe('Reserve places');
    await expect(page.locator('#subevent-0-link')).toBeEnabled();
    await expect(page.locator('#subevent-0-status')).toBeEnabled();
    await expect(page.locator('#subevent-0-waiting-list-url')).toBeEnabled();
  });

  test('updates the general link next to the links per date', async ({
    page,
    baseURL,
    multipleEventId,
  }) => {
    const url = faker.internet.url();
    const newUrl = faker.internet.url();

    await setGeneralReservationLink(page, multipleEventId, url);

    await page.goto(`${baseURL}/events/${multipleEventId}/edit`);
    await openReservationTab(page);

    await expect(
      page.getByText('Algemene reservatielink', { exact: true }),
    ).toBeVisible();
    await expect(page.locator('#offer-link')).toHaveValue(url);
    await expect(page.locator('#subevent-0-link')).toBeVisible();
    await expect(page.locator('#subevent-1-link')).toBeVisible();

    await page.locator('#offer-link').fill(newUrl);
    const put = waitForBookingInfoPut(page);
    await page.locator('#offer-link').blur();
    const request = (await put).request();

    expect(request.postDataJSON().bookingInfo.url).toBe(newUrl);

    await page.reload();
    await openReservationTab(page);

    await expect(page.locator('#offer-link')).toHaveValue(newUrl);
  });

  test('asks confirmation before removing the general link and clears the info of every date', async ({
    page,
    baseURL,
    singleEventId,
  }) => {
    const url = faker.internet.url();

    await setGeneralReservationLink(page, singleEventId, url);

    await page.goto(`${baseURL}/events/${singleEventId}/edit`);
    await openReservationTab(page);

    await page.locator('#subevent-0-link').fill(faker.internet.url());
    const linkPatch = waitForSubEventsPatch(page);
    await page.locator('#subevent-0-link').blur();
    await linkPatch;
    await setWaitingListUrl(
      page,
      '#subevent-0-waiting-list-url',
      faker.internet.url(),
    );

    const puts: unknown[] = [];
    page.on('request', (request) => {
      if (
        request.url().includes('/bookingInfo') &&
        request.method() === 'PUT'
      ) {
        puts.push(request.postDataJSON());
      }
    });

    await page.locator('#offer-link').fill('');
    await page.locator('#offer-link').blur();

    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Annuleren' }).click();

    await expect(dialog).toBeHidden();
    await expect(page.locator('#offer-link')).toHaveValue(url);
    expect(puts).toHaveLength(0);

    await page.locator('#offer-link').fill('');
    await page.locator('#offer-link').blur();

    const put = waitForBookingInfoPut(page);
    const calendarPut = waitForCalendarPut(page);
    await dialog.getByRole('button', { name: 'Verwijderen' }).click();
    const request = (await put).request();
    const { subEvent } = (await calendarPut).request().postDataJSON();

    expect(request.postDataJSON().bookingInfo.url).toBeUndefined();
    expect(subEvent[0].bookingInfo).toBeUndefined();
    expect(subEvent[0].bookingAvailability).toEqual({ type: 'Available' });

    await page.reload();
    await openReservationTab(page);

    await expect(page.locator('#offer-link')).toHaveValue('');
    await expect(page.locator('#subevent-0-link')).toBeDisabled();
    await expect(page.locator('#subevent-0-link')).toHaveValue('');
    await expect(page.locator('#subevent-0-waiting-list-url')).toHaveValue('');
    await expect(page.locator('#subevent-0-status')).toHaveValue('Available');
  });

  test('shows the cleared status and waiting list right after removing the general link', async ({
    page,
    baseURL,
    multipleEventId,
  }) => {
    await page.goto(`${baseURL}/events/${multipleEventId}/edit`);
    await openReservationTab(page);

    await setWaitingListUrl(
      page,
      '#subevent-1-waiting-list-url',
      faker.internet.url(),
    );
    const statusPatch = waitForSubEventsPatch(page);
    await page.locator('#subevent-1-status').selectOption('Unavailable');
    await statusPatch;

    await page.locator('#offer-link').fill('');
    await page.locator('#offer-link').blur();

    const clearPatch = waitForSubEventsPatch(page);
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Verwijderen' })
      .click();
    await clearPatch;

    await expect(page.locator('#subevent-1-waiting-list-url')).toHaveValue('');
    await expect(page.locator('#subevent-1-status')).toHaveValue('Available');
  });

  test('removes the general link without touching dates that have nothing filled in', async ({
    page,
    baseURL,
    multipleEventId,
  }) => {
    await page.goto(`${baseURL}/events/${multipleEventId}/edit`);
    await openReservationTab(page);

    const dateRequests: string[] = [];
    page.on('request', (request) => {
      if (
        (request.url().includes('/sub-events') &&
          request.method() === 'PATCH') ||
        (request.url().includes('/calendar') && request.method() === 'PUT')
      ) {
        dateRequests.push(request.url());
      }
    });

    await page.locator('#offer-link').fill('');
    await page.locator('#offer-link').blur();

    const put = waitForBookingInfoPut(page);
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Verwijderen' })
      .click();
    await put;

    await expect(page.locator('#subevent-0-link')).toBeDisabled();
    expect(dateRequests).toHaveLength(0);
  });

  test('keeps the general link and the date info when removing the general link fails', async ({
    page,
    baseURL,
    singleEventId,
  }) => {
    const url = faker.internet.url();
    const dateUrl = faker.internet.url();

    await setGeneralReservationLink(page, singleEventId, url);

    await page.goto(`${baseURL}/events/${singleEventId}/edit`);
    await openReservationTab(page);

    await page.locator('#subevent-0-link').fill(dateUrl);
    const linkPatch = waitForSubEventsPatch(page);
    await page.locator('#subevent-0-link').blur();
    await linkPatch;

    const dateRequests: string[] = [];
    page.on('request', (request) => {
      if (
        (request.url().includes('/sub-events') &&
          request.method() === 'PATCH') ||
        (request.url().includes('/calendar') && request.method() === 'PUT')
      ) {
        dateRequests.push(request.url());
      }
    });
    await page.route('**/bookingInfo', (route) =>
      route.request().method() === 'PUT'
        ? route.fulfill({ status: 500 })
        : route.continue(),
    );

    await page.locator('#offer-link').fill('');
    await page.locator('#offer-link').blur();

    const put = waitForBookingInfoPut(page);
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Verwijderen' })
      .click();
    await put;

    await expect(page.locator('#offer-link')).toHaveValue(url);
    await expect(page.locator('#subevent-0-link')).toBeEnabled();
    await expect(page.locator('#subevent-0-link')).toHaveValue(dateUrl);
    expect(dateRequests).toHaveLength(0);
  });
});

test.describe('Calendar edits preserve subEvent reservation', () => {
  test("preserves a subEvent's status when its date changes", async ({
    page,
    baseURL,
    multipleEventId,
  }) => {
    await page.goto(`${baseURL}/events/${multipleEventId}/edit`);
    await openReservationTab(page);

    const statusPatch = waitForSubEventsPatch(page);
    await page
      .locator('#subevent-0-status')
      .selectOption({ label: 'Volzet of uitverkocht' });
    await statusPatch;

    const startDateInput = page
      .locator('[id^="calendar-step-day-day-"][id$="date-period-picker-start"]')
      .first();
    const calendarPut = waitForCalendarPut(page);
    await startDateInput.fill(
      addDays(new Date(), 5).toLocaleDateString('nl-BE'),
    );
    await startDateInput.press('Enter');
    await calendarPut;

    await page.reload();
    await openReservationTab(page);

    await expect(page.locator('#subevent-0-status')).toHaveValue('Unavailable');
  });

  test("preserves a subEvent's waiting list url when its date changes", async ({
    page,
    baseURL,
    multipleEventId,
  }) => {
    const url = faker.internet.url();

    await page.goto(`${baseURL}/events/${multipleEventId}/edit`);
    await openReservationTab(page);

    await setWaitingListUrl(page, '#subevent-0-waiting-list-url', url);

    const startDateInput = page
      .locator('[id^="calendar-step-day-day-"][id$="date-period-picker-start"]')
      .first();
    const calendarPut = waitForCalendarPut(page);
    await startDateInput.fill(
      addDays(new Date(), 5).toLocaleDateString('nl-BE'),
    );
    await startDateInput.press('Enter');
    await calendarPut;

    await page.reload();
    await openReservationTab(page);

    await expect(page.locator('#subevent-0-waiting-list-url')).toHaveValue(url);
  });

  test('saves the calendar after a waiting list url was cleared', async ({
    page,
    baseURL,
    multipleEventId,
  }) => {
    await page.goto(`${baseURL}/events/${multipleEventId}/edit`);
    await openReservationTab(page);

    await setWaitingListUrl(
      page,
      '#subevent-0-waiting-list-url',
      faker.internet.url(),
    );
    await setWaitingListUrl(page, '#subevent-0-waiting-list-url', '');

    const startDateInput = page
      .locator('[id^="calendar-step-day-day-"][id$="date-period-picker-start"]')
      .first();
    const calendarPut = waitForCalendarPut(page);
    await startDateInput.fill(
      addDays(new Date(), 5).toLocaleDateString('nl-BE'),
    );
    await startDateInput.press('Enter');
    expect((await calendarPut).ok()).toBe(true);

    await page.reload();
    await openReservationTab(page);

    await expect(page.locator('#subevent-0-waiting-list-url')).toHaveValue('');
  });

  test("keeps the survivors' waiting list urls when a middle subEvent is deleted", async ({
    page,
    baseURL,
  }) => {
    await createBasicEvent(
      page,
      baseURL!,
      `E2E Middle Delete ${Date.now()}`,
      addDays(new Date(), 1),
      [addDays(new Date(), 10), addDays(new Date(), 20)],
    );
    const eventId = await publishAndGetId(page);
    await setGeneralReservationLink(page, eventId, faker.internet.url());

    const urls = [
      faker.internet.url(),
      faker.internet.url(),
      faker.internet.url(),
    ];

    await page.goto(`${baseURL}/events/${eventId}/edit`);
    await openReservationTab(page);

    for (const [index, url] of urls.entries()) {
      await setWaitingListUrl(page, `#subevent-${index}-waiting-list-url`, url);
    }

    const calendarPut = waitForCalendarPut(page);
    await dayRows(page)
      .nth(1)
      .locator('button:has(svg.lucide-trash-2)')
      .click();
    await calendarPut;

    await page.reload();
    await openReservationTab(page);

    await expect(page.locator('#subevent-2-waiting-list-url')).toHaveCount(0);
    await expect(page.locator('#subevent-0-waiting-list-url')).toHaveValue(
      urls[0],
    );
    await expect(page.locator('#subevent-1-waiting-list-url')).toHaveValue(
      urls[2],
    );
  });

  test('keeps the surviving waiting list url when reduced to a single date', async ({
    page,
    baseURL,
    multipleEventId,
  }) => {
    const urls = [faker.internet.url(), faker.internet.url()];

    await page.goto(`${baseURL}/events/${multipleEventId}/edit`);
    await openReservationTab(page);

    for (const [index, url] of urls.entries()) {
      await setWaitingListUrl(page, `#subevent-${index}-waiting-list-url`, url);
    }

    // Delete the last date, collapsing to a single-date event.
    const calendarPut = waitForCalendarPut(page);
    await dayRows(page)
      .last()
      .locator('button:has(svg.lucide-trash-2)')
      .click();
    await calendarPut;

    await page.reload();
    await openReservationTab(page);

    await expect(page.locator('#subevent-1-waiting-list-url')).toHaveCount(0);
    await expect(page.locator('#subevent-0-waiting-list-url')).toHaveValue(
      urls[0],
    );
  });
});

test.describe('Ticketmatic reservation link', () => {
  test.skip(
    !ticketmaticHost,
    'NEXT_PUBLIC_TICKETMATIC_RESERVATION_LINK_HOSTS is not set',
  );

  const ticketmaticUrl = () => `https://${ticketmaticHost}/event/${Date.now()}`;

  const fillReservationLink = async (page: Page, url: string) => {
    await page.locator('#subevent-0-link').fill(url);
    await page.locator('#subevent-0-link').blur();
  };

  const setReservationLink = async (page: Page, url: string) => {
    const patch = waitForSubEventsPatch(page);
    await fillReservationLink(page, url);
    return (await patch).request();
  };

  const clearedAvailabilityPatch = (url: string) => [
    expect.objectContaining({
      id: 0,
      bookingInfo: expect.objectContaining({ url }),
      bookingAvailability: { type: 'Available', waitingListUrl: '' },
    }),
  ];

  test('disables status and waiting list of a single-date event', async ({
    page,
    baseURL,
    singleEventId,
  }) => {
    const url = ticketmaticUrl();

    await page.goto(`${baseURL}/events/${singleEventId}/edit`);
    await openReservationTab(page);

    await setReservationLink(page, url);

    await page.reload();
    await openReservationTab(page);

    await expect(page.locator('#subevent-0-link')).toHaveValue(url);
    await expect(page.locator('#subevent-0-status')).toBeDisabled();
    await expect(page.locator('#subevent-0-waiting-list-url')).toBeDisabled();
  });

  test('disables status and waiting list of only the date with a Ticketmatic link', async ({
    page,
    baseURL,
    multipleEventId,
  }) => {
    const url = ticketmaticUrl();

    await page.goto(`${baseURL}/events/${multipleEventId}/edit`);
    await openReservationTab(page);

    await page.locator('#subevent-0-link').fill(url);
    const patch = waitForSubEventsPatch(page);
    await page.locator('#subevent-0-link').blur();
    await patch;

    await page.reload();
    await openReservationTab(page);

    await expect(page.locator('#subevent-0-link')).toHaveValue(url);
    await expect(page.locator('#subevent-0-status')).toBeDisabled();
    await expect(page.locator('#subevent-0-waiting-list-url')).toBeDisabled();
    await expect(page.locator('#subevent-1-status')).toBeEnabled();
    await expect(page.locator('#subevent-1-waiting-list-url')).toBeEnabled();
  });

  test('clears availability without confirmation when nothing is filled in', async ({
    page,
    baseURL,
    singleEventId,
  }) => {
    const url = ticketmaticUrl();

    await page.goto(`${baseURL}/events/${singleEventId}/edit`);
    await openReservationTab(page);

    const request = await setReservationLink(page, url);

    await expect(page.getByRole('dialog')).toBeHidden();
    expect(request.postDataJSON()).toEqual(clearedAvailabilityPatch(url));
  });

  test('asks confirmation before clearing a filled in waiting list url', async ({
    page,
    baseURL,
    singleEventId,
  }) => {
    const url = ticketmaticUrl();

    await page.goto(`${baseURL}/events/${singleEventId}/edit`);
    await openReservationTab(page);
    await setWaitingListUrl(
      page,
      '#subevent-0-waiting-list-url',
      faker.internet.url(),
    );
    const patches = recordSubEventsPatches(page);

    await fillReservationLink(page, url);

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    expect(patches).toHaveLength(0);

    const patch = waitForSubEventsPatch(page);
    await dialog.getByRole('button', { name: 'Opslaan' }).click();
    const request = (await patch).request();

    await expect(dialog).toBeHidden();
    expect(request.postDataJSON()).toEqual(clearedAvailabilityPatch(url));

    await page.reload();
    await openReservationTab(page);

    await expect(page.locator('#subevent-0-link')).toHaveValue(url);
    await expect(page.locator('#subevent-0-waiting-list-url')).toHaveValue('');
    await expect(page.locator('#subevent-0-waiting-list-url')).toBeDisabled();
  });

  test('keeps everything as it was when the confirmation is cancelled', async ({
    page,
    baseURL,
    singleEventId,
  }) => {
    const waitingListUrl = faker.internet.url();

    await page.goto(`${baseURL}/events/${singleEventId}/edit`);
    await openReservationTab(page);
    await setWaitingListUrl(
      page,
      '#subevent-0-waiting-list-url',
      waitingListUrl,
    );
    const patches = recordSubEventsPatches(page);

    await fillReservationLink(page, ticketmaticUrl());

    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Annuleren' }).click();

    await expect(dialog).toBeHidden();
    await expect(page.locator('#subevent-0-link')).toHaveValue('');
    expect(patches).toHaveLength(0);

    await page.reload();
    await openReservationTab(page);

    await expect(page.locator('#subevent-0-link')).toHaveValue('');
    await expect(page.locator('#subevent-0-waiting-list-url')).toHaveValue(
      waitingListUrl,
    );
    await expect(page.locator('#subevent-0-waiting-list-url')).toBeEnabled();
  });

  test('keeps status and waiting list for other links', async ({
    page,
    baseURL,
    singleEventId,
  }) => {
    const url = faker.internet.url();

    await page.goto(`${baseURL}/events/${singleEventId}/edit`);
    await openReservationTab(page);

    const request = await setReservationLink(page, url);

    expect(request.postDataJSON()[0].bookingAvailability).toBeUndefined();

    await page.reload();
    await openReservationTab(page);

    await expect(page.locator('#subevent-0-link')).toHaveValue(url);
    await expect(page.locator('#subevent-0-status')).toBeEnabled();
    await expect(page.locator('#subevent-0-waiting-list-url')).toBeEnabled();
  });
});
