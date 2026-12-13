// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. Defaults MUST stay consistent with the manifest ones.
// -----------------------------------------------------------------------------

export const DEFAULT_CONFIG = {
  // 'yes': prices include the 21 % Dutch VAT (what a consumer pays).
  include_vat: 'yes',
  // Seconds between two requests to easyEnergy. Gladys polls every minute: the
  // current hour is recomputed from the cached tariffs at each poll.
  refresh_interval: 900,
};

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const interval = Number(raw.refresh_interval ?? DEFAULT_CONFIG.refresh_interval);
  return {
    include_vat: raw.include_vat === 'no' ? 'no' : 'yes',
    refresh_interval: Number.isFinite(interval) ? Math.max(300, interval) : 900,
  };
}
