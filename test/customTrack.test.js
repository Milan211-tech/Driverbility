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

test('curving a ramp changes the collision bodies created for the track', () => {
  const buildRampBodies = curve => {
    const rectangles = [];
    const graphics = {
      save() {}, translateCanvas() {}, rotateCanvas() {}, fillStyle() { return this; },
      fillRect() { return this; }, restore() {},
    };
    createCustomTrack({
      matter: { add: { rectangle: (...args) => rectangles.push(args) } },
      add: { graphics: () => graphics },
    }, [{ type: 'ramp', x: 10, y: 8, curve }]);
    return rectangles.slice(1, -2);
  };
  const straight = buildRampBodies(0);
  const curved = buildRampBodies(0.8);
  assert.equal(straight.length, getRampSegments({ type: 'ramp', x: 10, y: 8 }).length);
  assert.notDeepEqual(curved.map(body => body.slice(0, 4)), straight.map(body => body.slice(0, 4)));
});

test('ramp flips change the segment orientation used by the physics track', () => {
  const ramp = { type: 'ramp', x: 10, y: 8, curve: 0.4 };
  const normal = getRampSegments(ramp);
  const sideways = getRampSegments({ ...ramp, flipX: true });
  const upsideDown = getRampSegments({ ...ramp, flipY: true });
  assert.notDeepEqual(sideways.map(segment => segment.x), normal.map(segment => segment.x));
  assert.notDeepEqual(upsideDown.map(segment => segment.y), normal.map(segment => segment.y));
});

test('custom tracks return collectible objects without making them solid track pieces', () => {
  const rectangles = [];
  const graphics = {
    save() {}, translateCanvas() {}, rotateCanvas() {}, fillStyle() { return this; },
    fillRect() { return this; }, restore() {},
  };
  const track = createCustomTrack({
    matter: { add: { rectangle: (...args) => rectangles.push(args) } },
    add: { graphics: () => graphics },
  }, [{ type: 'gas', x: 8, y: 12 }, { type: 'spring', x: 10, y: 12 }]);

  assert.deepEqual(track.pickups.map(({ type }) => type), ['gas', 'spring']);
  assert.equal(rectangles.length, 3);
});
