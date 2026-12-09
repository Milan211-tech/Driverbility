import test from 'node:test';
import assert from 'node:assert/strict';
import { config } from '../src/config.js';
import { createCustomTrack, getRampSegments } from '../src/tracks/customTrack.js';

test('custom tracks include a playable start pad and the selected sections', () => {
  const rectangles = [];
  const graphics = {
    save() {}, translateCanvas() {}, rotateCanvas() {}, fillStyle() { return this; },
    fillRect() { return this; }, restore() {},
  };
  const scene = {
    matter: { add: { rectangle: (...args) => rectangles.push(args) } },
    add: { graphics: () => graphics },
  };
  const ramp = { type: 'ramp', x: 10, y: 8 };
  const track = createCustomTrack(scene, [ramp]);
  const rampSegments = getRampSegments(ramp);
  assert.equal(track.width, config.trackEditorWidth);
  assert.equal(track.height, config.trackEditorHeight + 240);
  assert.equal(rectangles.length, 3 + rampSegments.length);
  assert.deepEqual(rectangles[0].slice(0, 4), [240, 560, 440, config.gridSize]);
  assert.equal(rectangles[1][4].angle, rampSegments[0].angle);
  assert.equal(rectangles.at(-1)[0], config.trackEditorWidth + 30);
});

test('curving a ramp changes its physics segment positions', () => {
  const straight = getRampSegments({ type: 'ramp', x: 10, y: 8, curve: 0 });
  const curved = getRampSegments({ type: 'ramp', x: 10, y: 8, curve: 0.8 });
  assert.equal(straight.length, curved.length);
  assert.notDeepEqual(curved.map(segment => segment.y), straight.map(segment => segment.y));
});
