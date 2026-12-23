import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { syncUser, syncWindow } from '../src/sync.js';
import { createService } from '../src/service.js';

const user = { selector: 'alice', first_name: 'Alice', language: 'en' };
const config = { email: 'a@b.c', password: 'pw' };
const NOW = new Date(Date.UTC(2026, 5, 15));

const clientFor = () => ({
  calendars: async () => [{ id: '1', name: 'Family', color: '#112233' }],
  events: async () => [
    {
      id: 'e1',
      title: 'Dinner',
      start_at: Date.UTC(2026, 5, 20, 18),
      end_at: Date.UTC(2026, 5, 20, 20),
    },
    { id: 'old', title: 'Ancient', start_at: Date.UTC(2020, 0, 1), end_at: Date.UTC(2020, 0, 1) },
    { id: 'gone', title: 'Deleted', deactivated_at: 1, start_at: Date.UTC(2026, 5, 21) },
  ],
});

test('syncUser publishes the calendars and the events inside the window', async () => {
  const gladys = createFakeGladys({ calendarAccounts: [{ user, config }] });
  await gladys.connect();
  const result = await syncUser(gladys, { user, config }, { createClient: clientFor, now: NOW });
  assert.deepEqual(result, { calendars: 1, events: 1 });
  assert.equal(gladys.fake.calendars.length, 1);
  assert.equal(gladys.fake.calendars[0].name, 'Family');
  const events = Object.values(gladys.fake.calendarEvents).flat();
  assert.equal(events.length, 1);
  assert.equal(events[0].name, 'Dinner');
  await gladys.disconnect?.();
});

test('syncUser refuses an account without credentials', async () => {
  const gladys = createFakeGladys();
  await assert.rejects(syncUser(gladys, { user, config: {} }), /Missing/);
});

test('syncWindow spans last month to 12 months ahead', () => {
  const { from, to } = syncWindow(NOW);
  assert.equal(from.toISOString(), '2026-05-01T00:00:00.000Z');
  assert.equal(to.toISOString(), '2027-06-01T00:00:00.000Z');
});

test('the service syncs enabled users and stops the loop of a disabled one', async () => {
  const gladys = createFakeGladys({ calendarAccounts: [{ user, config }] });
  await gladys.connect();
  const timers = [];
  const service = createService(gladys, {
    createClient: clientFor,
    log: { info() {}, error() {} },
    setTimer: (fn) => {
      timers.push(fn);
      return {};
    },
    clearTimer() {},
  });
  assert.equal(await service.syncAll(), true);
  assert.equal(service.loopCount(), 1);
  gladys.fake.calendarAccounts.length = 0;
  await service.onAccountUpdated('alice');
  assert.equal(service.loopCount(), 0);
  service.stopAll();
});

test('a failing sync is reported, not thrown', async () => {
  const gladys = createFakeGladys({ calendarAccounts: [{ user, config: {} }] });
  await gladys.connect();
  const service = createService(gladys, {
    log: { info() {}, error() {} },
    setTimer: () => ({}),
    clearTimer() {},
  });
  assert.equal(await service.syncAll(), false);
});

test('a Gladys error in the periodic sync does not escape its timer', async () => {
  const gladys = createFakeGladys({ calendarAccounts: [{ user, config }] });
  await gladys.connect();
  const timers = [];
  const errors = [];
  const service = createService(gladys, {
    createClient: clientFor,
    log: { info() {}, error: (message) => errors.push(message) },
    setTimer: (fn) => {
      timers.push(fn);
      return {};
    },
    clearTimer() {},
  });
  await service.syncAll();
  gladys.getCalendarAccounts = async () => {
    throw new Error('GET /calendar/account failed (503)');
  };
  // Nobody awaits a timer callback: it must settle without rejecting.
  await timers[0]();
  assert.equal(errors.length, 1);
  assert.match(errors[0], /503/);
  assert.equal(service.loopCount(), 1, 'the loop keeps going');
  service.stopAll();
});
