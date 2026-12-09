// Global configuration (manifest `config_schema`). Per-user credentials live in
// the manifest `account_schema` and arrive through getCalendarAccounts().

// Must stay consistent with the `default` values of the manifest.
export const DEFAULT_CONFIG = {
  // Seconds between two synchronizations. TimeTree is a cloud service with no
  // official API: stay gentle with it.
  sync_interval: 900,
};

export const MIN_SYNC_INTERVAL = 300;

/**
 * Merge the config received from Gladys with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const interval = Number(raw.sync_interval ?? DEFAULT_CONFIG.sync_interval);
  return {
    sync_interval: Number.isFinite(interval)
      ? Math.max(MIN_SYNC_INTERVAL, interval)
      : DEFAULT_CONFIG.sync_interval,
  };
}
