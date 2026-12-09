// Synchronization of the enabled users' TimeTree calendars into Gladys.

import { TimeTreeClient, toGladysEvent } from './timetree.js';

const MONTHS_BACK = 1;
const MONTHS_AHEAD = 12;
const MAX_EVENTS_PER_REQUEST = 500;

/** Prune window: from the start of last month to 12 months ahead (UTC). */
export function syncWindow(now = new Date()) {
  const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - MONTHS_BACK, 1));
  const to = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + MONTHS_AHEAD, 1));
  return { from, to };
}

/**
 * Sync one enabled user. Resolves `{ calendars, events }` counts.
 * @param {import('@gladysassistant/integration-sdk').GladysIntegration} gladys
 * @param {{ user: { selector: string }, config: Record<string, unknown> }} account
 */
export async function syncUser(gladys, account, { createClient, now = new Date() } = {}) {
  const { user, config } = account;
  if (!config?.email || !config?.password) {
    throw new Error('Missing TimeTree e-mail or password');
  }
  const client = createClient
    ? createClient(config)
    : new TimeTreeClient({ email: config.email, password: config.password });
  const externalId = (id) => gladys.externalId(`${user.selector}:${id}`);
  const calendars = (await client.calendars()).slice(0, 50);

  await gladys.publishCalendars(
    user.selector,
    calendars.map((c) => ({
      external_id: externalId(c.id),
      name: c.name.slice(0, 100),
      color: c.color,
    })),
  );
  const skipped = new Set(
    (await gladys.getCalendars(user.selector)).filter((c) => !c.sync).map((c) => c.external_id),
  );

  const window = syncWindow(now);
  let eventCount = 0;
  for (const calendar of calendars) {
    if (skipped.has(externalId(calendar.id))) {
      continue;
    }
    const events = (await client.events(calendar.id))
      .map((raw) => toGladysEvent(raw, externalId))
      .filter(Boolean)
      // Every pushed event must overlap the prune window.
      .filter((e) => new Date(e.start) < window.to && new Date(e.end ?? e.start) >= window.from)
      // The same TimeTree id must not appear twice in one request.
      .filter((e, i, all) => all.findIndex((o) => o.external_id === e.external_id) === i);
    // One window, one request: beyond 500 events, keep the nearest ones rather
    // than splitting the window (a family calendar rarely gets there).
    events.sort((a, b) => new Date(a.start) - new Date(b.start));
    const batch = events.slice(0, MAX_EVENTS_PER_REQUEST);
    await gladys.publishCalendarEvents(externalId(calendar.id), batch, window);
    eventCount += batch.length;
  }
  return { calendars: calendars.length, events: eventCount };
}
