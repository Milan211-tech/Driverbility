import test from 'node:test';
import assert from 'node:assert/strict';
import { activateCustomTrack, vehicleFellBelowTrack } from '../src/tracks/trackSession.js';

function registry() {
  const values = new Map();
  return { get: key => values.get(key), set: (key, value) => values.set(key, value), remove: key => values.delete(key) };
}

test('opening or editing a draft does not replace the active track', () => {
  const state = registry();
  state.set('trackDesign', []);
  assert.equal(activateCustomTrack(state), false);
  assert.equal(state.get('activeTrackDesign'), undefined);
  const draft = [{ type: 'ramp', x: 10, y: 12, curve: 0.3 }];
  state.set('trackDesign', draft);
  assert.equal(state.get('activeTrackDesign'), undefined);
  assert.equal(activateCustomTrack(state), true);
  draft[0].curve = 0.9;
  assert.equal(state.get('activeTrackDesign')[0].curve, 0.3);
  assert.equal(activateCustomTrack(state), true);
  assert.equal(state.get('activeTrackDesign')[0].curve, 0.9);
  state.remove('activeTrackDesign');
  assert.equal(state.get('trackDesign')[0].curve, 0.9);
});

test('recover only after the chassis has fallen below the track boundary', () => {
  const vehicle = { chassis: { bounds: { min: { y: 200 } } } };
  assert.equal(vehicleFellBelowTrack(vehicle, 1000), false);
  vehicle.chassis.bounds.min.y = 1001;
  assert.equal(vehicleFellBelowTrack(vehicle, 1000), true);
  vehicle.chassis.bounds.min.y = 440;
  assert.equal(vehicleFellBelowTrack(vehicle, 1000), false);
});
