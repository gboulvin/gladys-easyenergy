// -----------------------------------------------------------------------------
// Device registry. Each device lives in its own file and exposes:
//   - key, deviceExternalId(gladys), buildDevice(gladys, config)
//     (every feature carries name, min, max, read_only, has_feedback)
//   - onPoll(gladys, config)  : periodic read (published with a poll_frequency)
//   - sceneTriggers           : keys of the manifest `scene_triggers` it fires
// -----------------------------------------------------------------------------

import { electricity } from './electricity.js';
import { gas } from './gas.js';

export const DEVICE_BLUEPRINTS = [electricity, gas];

// Every scene trigger key the devices fire: each one must be declared in the
// manifest `scene_triggers` field, or the core answers 404 (see the tests).
export const SCENE_TRIGGER_KEYS = DEVICE_BLUEPRINTS.flatMap((bp) => bp.sceneTriggers ?? []);

export function buildDiscoveredDevices(gladys, config) {
  return DEVICE_BLUEPRINTS.map((bp) => bp.buildDevice(gladys, config));
}

/** The blueprint owning a device, from its external_id (routes onPoll). */
export function findBlueprintByDevice(gladys, device) {
  return DEVICE_BLUEPRINTS.find((bp) => bp.deviceExternalId(gladys) === device.external_id);
}
