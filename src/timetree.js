// -----------------------------------------------------------------------------
// TimeTree cloud client.
//
// TimeTree closed its public API in 2023: this client talks to the web
// application's private endpoints (sign-in with e-mail and password, then a
// session cookie), like the community exporters do. They can change without
// notice. Read-only: nothing is ever written back to TimeTree.
// -----------------------------------------------------------------------------

import { randomUUID } from 'node:crypto';

const BASE_URL = 'https://timetreeapp.com/api/v1';
const CLIENT_HEADER = 'web/2.1.0/en';
// `fetch` alone waits up to 5 minutes for a silent server: give every request
// a deadline.
const REQUEST_TIMEOUT_MS = 15_000;

export class TimeTreeError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'TimeTreeError';
    this.status = status;
  }
}

export class TimeTreeClient {
  /**
   * @param {{ email: string, password: string }} credentials
   * @param {{ fetchImpl?: typeof fetch }} [options] injectable for the tests
   */
  constructor({ email, password }, { fetchImpl = fetch } = {}) {
    this.email = email;
    this.password = password;
    this.fetch = fetchImpl;
    this.uuid = randomUUID().replaceAll('-', '');
    this.session = null;
  }

  headers(extra = {}) {
    return {
      'Content-Type': 'application/json',
      'X-Timetreea': CLIENT_HEADER,
      ...(this.session ? { Cookie: this.session } : {}),
      ...extra,
    };
  }

  async signIn() {
    const response = await this.fetch(`${BASE_URL}/auth/email/signin`, {
      method: 'PUT',
      headers: this.headers(),
      body: JSON.stringify({ uid: this.email, password: this.password, uuid: this.uuid }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) {
      throw new TimeTreeError(`TimeTree sign-in failed (HTTP ${response.status})`, response.status);
    }
    const cookies =
      typeof response.headers.getSetCookie === 'function' ? response.headers.getSetCookie() : [];
    const session = cookies.map((c) => c.split(';')[0]).find((c) => c.startsWith('_session_id='));
    if (!session) {
      throw new TimeTreeError('TimeTree sign-in returned no session', 401);
    }
    this.session = session;
  }

  async get(path) {
    if (!this.session) {
      await this.signIn();
    }
    let response = await this.fetch(`${BASE_URL}${path}`, {
      headers: this.headers(),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (response.status === 401) {
      // Expired session: sign in again once.
      this.session = null;
      await this.signIn();
      response = await this.fetch(`${BASE_URL}${path}`, {
        headers: this.headers(),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    }
    if (!response.ok) {
      throw new TimeTreeError(`TimeTree request failed (HTTP ${response.status})`, response.status);
    }
    return response.json();
  }

  /** @returns {Promise<Array<{ id: string, name: string, color?: string }>>} */
  async calendars() {
    const data = await this.get('/calendars?since=0');
    return (data.calendars ?? [])
      .filter((c) => !c.deactivated_at)
      .map((c) => ({ id: String(c.id), name: c.name || String(c.id), color: toHexColor(c.color) }));
  }

  /** All the events of a calendar (the sync endpoint pages with `chunk`). */
  async events(calendarId) {
    const events = [];
    let since = 0;
    for (let page = 0; page < 100; page += 1) {
      const data = await this.get(
        `/calendar/${encodeURIComponent(calendarId)}/events/sync?since=${since}`,
      );
      events.push(...(data.events ?? []));
      if (!data.chunk || !data.since || data.since === since) {
        break;
      }
      since = data.since;
    }
    return events;
  }
}

function toHexColor(color) {
  return typeof color === 'string' && /^#[0-9a-fA-F]{6}$/.test(color) ? color : undefined;
}

const truncate = (value, max) => (value ? String(value).slice(0, max) : undefined);

/**
 * Map a TimeTree event to a Gladys calendar event, or null when it must be
 * skipped (deleted, or without a usable start).
 * Recurring events are published as their first occurrence only.
 */
export function toGladysEvent(raw, externalId) {
  if (!raw || raw.deactivated_at || !Number.isFinite(raw.start_at)) {
    return null;
  }
  const allDay = Boolean(raw.all_day);
  const startMs = raw.start_at;
  const endMs = Number.isFinite(raw.end_at) && raw.end_at >= startMs ? raw.end_at : startMs;
  let start;
  let end;
  if (allDay) {
    // TimeTree stores all-day events at UTC midnight; the end is inclusive,
    // Gladys wants the iCalendar exclusive end date.
    start = new Date(startMs).toISOString().slice(0, 10);
    end = new Date(endMs + 24 * 3600 * 1000).toISOString().slice(0, 10);
  } else {
    start = new Date(startMs).toISOString();
    end = new Date(endMs).toISOString();
  }
  const url = typeof raw.url === 'string' && /^https?:\/\//.test(raw.url) ? raw.url : undefined;
  return {
    external_id: externalId(String(raw.id)),
    name: truncate(raw.title, 200) || '(untitled)',
    start,
    end,
    full_day: allDay,
    location: truncate(raw.location, 500),
    description: truncate(raw.note, 1000),
    url: truncate(url, 500),
  };
}
