import test from 'node:test';
import assert from 'node:assert/strict';
import { validateDesign } from '../src/vehicle/design.js';
import { starterDesign } from '../src/vehicle/parts.js';

test('starter can be built', () => {
  assert.equal(validateDesign(starterDesign), null);
});
test('rejects disconnected frames and unsupported wheel attachments', () => {
  assert.match(validateDesign([{ type: 'frame', x: 0, y: 0 }, { type: 'frame', x: 3, y: 0 }]), /Connect/);
  assert.match(validateDesign([{ type: 'frame', x: 0, y: 0 }, { type: 'wheel', x: 2, y: 1 }]), /below a frame/);
});
test('rejects overlaps, malformed data and features not implemented yet', () => {
  assert.ok(validateDesign(null));
  assert.ok(validateDesign([null]));
  assert.ok(validateDesign([...starterDesign, starterDesign[0]]));
  assert.ok(validateDesign([{ type: 'booster', x: 0, y: 0 }]));
});
test('allows a connected slope as part of the frame', () => {
  assert.equal(validateDesign([...starterDesign, { type: 'slope', x: 2, y: 0 }]), null);
  assert.match(validateDesign([...starterDesign, { type: 'slope', x: 5, y: 0 }]), /Connect every frame and slope/);
});
test('allows quarter-turn rotation and rejects unsupported angles', () => {
  assert.equal(validateDesign([...starterDesign, { type: 'slope', x: 2, y: 0, rotation: 90 }]), null);
  assert.match(validateDesign([...starterDesign, { type: 'slope', x: 2, y: 0, rotation: 45 }]), /quarter turns/);
});
test('allows half-block positions while keeping the vehicle connected', () => {
  const shiftedDesign = starterDesign.map(part => ({ ...part, x: part.x + 0.5 }));
  assert.equal(validateDesign(shiftedDesign), null);
  assert.match(validateDesign([...starterDesign, { type: 'frame', x: 0.25, y: 0 }]), /half-block positions/);
});
