import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TimeTreeClient, toGladysEvent } from '../src/timetree.js';

const id = (x) => `ext:s:u:${x}`;

test('toGladysEvent maps a timed event', () => {
  const e = toGladysEvent(
    {
      id: 'a',
      title: 'Dentist',
      start_at: Date.UTC(2026, 0, 5, 9),
      end_at: Date.UTC(2026, 0, 5, 10),
      location: 'Town',
      note: 'n',
      url: 'https://x.io',
    },
    id,
  );
  assert.equal(e.external_id, 'ext:s:u:a');
  assert.equal(e.start, '2026-01-05T09:00:00.000Z');
  assert.equal(e.end, '2026-01-05T10:00:00.000Z');
  assert.equal(e.full_day, false);
  assert.equal(e.url, 'https://x.io');
});

test('toGladysEvent makes the end of an all-day event exclusive', () => {
  const e = toGladysEvent(
    {
      id: 'b',
      title: 'Trip',
      all_day: true,
      start_at: Date.UTC(2026, 0, 5),
      end_at: Date.UTC(2026, 0, 6),
    },
    id,
  );
  assert.equal(e.start, '2026-01-05');
  assert.equal(e.end, '2026-01-07');
  assert.equal(e.full_day, true);
});

test('toGladysEvent skips deleted or invalid events and bad urls', () => {
  assert.equal(toGladysEvent({ id: 'c', deactivated_at: 1, start_at: 1 }, id), null);
  assert.equal(toGladysEvent({ id: 'd' }, id), null);
  assert.equal(toGladysEvent({ id: 'e', start_at: 1, url: 'javascript:1' }, id).url, undefined);
});

function fakeFetch(routes) {
  const calls = [];
  const impl = async (url, init = {}) => {
    calls.push({ url, init });
    const route = routes.find((r) => url.includes(r.match));
    const status = route.status ?? 200;
    return {
      ok: status < 400,
      status,
      headers: { getSetCookie: () => route.cookies ?? [] },
      json: async () => route.body,
    };
  };
  return { impl, calls };
}

test('the client signs in, then lists calendars and pages through events', async () => {
  let page = 0;
  const { impl, calls } = fakeFetch([
    { match: '/auth/email/signin', cookies: ['_session_id=abc; Path=/'], body: {} },
    {
      match: '/calendars',
      body: {
        calendars: [
          { id: 1, name: 'Family', color: '#112233' },
          { id: 2, name: 'Old', deactivated_at: 5 },
        ],
      },
    },
  ]);
  const client = new TimeTreeClient({ email: 'a@b.c', password: 'pw' }, { fetchImpl: impl });
  assert.deepEqual(await client.calendars(), [{ id: '1', name: 'Family', color: '#112233' }]);
  assert.equal(calls[0].init.method, 'PUT');
  assert.equal(calls[1].init.headers.Cookie, '_session_id=abc');

  const paged = new TimeTreeClient(
    { email: 'a@b.c', password: 'pw' },
    {
      fetchImpl: async (url, init) => {
        if (url.includes('signin'))
          return fakeFetch([{ match: 'signin', cookies: ['_session_id=z'] }]).impl(url, init);
        page += 1;
        return {
          ok: true,
          status: 200,
          headers: {},
          json: async () =>
            page === 1
              ? { events: [{ id: 1 }], chunk: true, since: 10 }
              : { events: [{ id: 2 }], chunk: false, since: 20 },
        };
      },
    },
  );
  assert.equal((await paged.events('1')).length, 2);
});

test('a failed sign-in throws without leaking the password', async () => {
  const { impl } = fakeFetch([{ match: 'signin', status: 401, body: {} }]);
  const client = new TimeTreeClient({ email: 'a@b.c', password: 'secret-pw' }, { fetchImpl: impl });
  await assert.rejects(
    client.calendars(),
    (err) => err.status === 401 && !err.message.includes('secret-pw'),
  );
});

test('every TimeTree request carries a deadline', async () => {
  const { impl, calls } = fakeFetch([
    { match: '/auth/email/signin', cookies: ['_session_id=abc; Path=/'], body: {} },
    { match: '/calendars', body: { calendars: [] } },
  ]);
  const client = new TimeTreeClient({ email: 'a@b.c', password: 'pw' }, { fetchImpl: impl });
  await client.calendars();
  assert.equal(calls.length, 2);
  for (const call of calls) {
    assert.ok(call.init.signal instanceof AbortSignal, `${call.url} has no deadline`);
  }
});
