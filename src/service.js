// Per-user sync loops of the calendar integration. Takes the SDK client so the
// tests can drive it with the SDK's fake Gladys.

import { normalizeConfig } from './config.js';
import { syncUser } from './sync.js';

export function createService(
  gladys,
  { log = console, createClient, setTimer = setInterval, clearTimer = clearInterval } = {},
) {
  let config = normalizeConfig();
  const loops = new Map(); // user selector -> timer

  async function safeSync(account) {
    try {
      const result = await syncUser(gladys, account, { createClient });
      log.info?.(
        `TimeTree sync for ${account.user.selector}: ${result.calendars} calendar(s), ${result.events} event(s)`,
      );
      return true;
    } catch (err) {
      // Never log the credentials: only the error message.
      log.error?.(`TimeTree sync failed for ${account.user.selector}: ${err.message}`);
      return false;
    }
  }

  function stopUser(selector) {
    if (loops.has(selector)) {
      clearTimer(loops.get(selector));
      loops.delete(selector);
    }
  }

  function stopAll() {
    for (const selector of [...loops.keys()]) {
      stopUser(selector);
    }
  }

  async function startUser(account) {
    stopUser(account.user.selector);
    const ok = await safeSync(account);
    const timer = setTimer(async () => {
      // Nobody awaits a timer: an error escaping it would stop the container.
      try {
        // Re-read the account each time: credentials may have changed.
        const fresh = (await gladys.getCalendarAccounts()).find(
          (a) => a.user.selector === account.user.selector,
        );
        if (fresh) {
          await safeSync(fresh);
        } else {
          stopUser(account.user.selector);
        }
      } catch (err) {
        // The loop keeps going: the next tick reads the accounts again.
        log.error?.(`TimeTree accounts unavailable for ${account.user.selector}: ${err.message}`);
      }
    }, config.sync_interval * 1000);
    timer.unref?.();
    loops.set(account.user.selector, timer);
    return ok;
  }

  async function syncAll() {
    const accounts = await gladys.getCalendarAccounts();
    const enabled = new Set(accounts.map((a) => a.user.selector));
    for (const selector of [...loops.keys()]) {
      if (!enabled.has(selector)) {
        stopUser(selector);
      }
    }
    const results = [];
    for (const account of accounts) {
      results.push(await startUser(account));
    }
    return results.every(Boolean);
  }

  async function onAccountUpdated(selector) {
    const account = (await gladys.getCalendarAccounts()).find((a) => a.user.selector === selector);
    if (account) {
      await startUser(account);
    } else {
      stopUser(selector);
    }
  }

  return {
    syncAll,
    onAccountUpdated,
    stopAll,
    setConfig(raw) {
      config = normalizeConfig(raw);
    },
    loopCount: () => loops.size,
  };
}
