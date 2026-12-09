import test from 'node:test';
import assert from 'node:assert/strict';
import { config } from '../src/config.js';
import { createCustomTrack } from '../src/tracks/customTrack.js';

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
  const track = createCustomTrack(scene, [{ type: 'ramp', x: 10, y: 8 }]);
  assert.equal(track.width, config.trackEditorWidth);
  assert.equal(track.height, config.trackEditorHeight + 240);
  assert.equal(rectangles.length, 4);
  assert.deepEqual(rectangles[0].slice(0, 4), [240, 560, 440, config.gridSize]);
  assert.equal(rectangles[1][4].angle, -0.22);
  assert.equal(rectangles[3][0], config.trackEditorWidth + 30);
});
