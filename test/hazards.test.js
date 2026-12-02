import test from 'node:test';
import assert from 'node:assert/strict';
import { createHazards, getHazardStatus, vehicleTouchesHazard } from '../src/tracks/hazards.js';

const hazards = createHazards();
const laser = hazards.find(hazard => hazard.type === 'laser');
const lightning = hazards.find(hazard => hazard.type === 'lightning');

test('laser switches off so it can be crossed safely', () => {
  assert.equal(getHazardStatus(laser, 0).active, true);
  assert.equal(getHazardStatus(laser, laser.activeDuration).active, false);
  assert.equal(getHazardStatus(laser, laser.period).active, true);
});

test('lightning warns before each strike', () => {
  const warningStart = lightning.period - lightning.strikeDuration - lightning.warningDuration;
  const strikeStart = lightning.period - lightning.strikeDuration;
  assert.equal(getHazardStatus(lightning, warningStart).warning, true);
  assert.equal(getHazardStatus(lightning, strikeStart - 1).active, false);
  assert.equal(getHazardStatus(lightning, strikeStart).active, true);
});

test('hazards detect overlap with the car chassis and wheels', () => {
  const vehicle = {
    chassis: { bounds: { min: { x: 100, y: 100 }, max: { x: 140, y: 140 } } },
    wheels: [{ position: { x: 80, y: 120 } }],
  };
  assert.equal(vehicleTouchesHazard(vehicle, { x: 120, y: 120, width: 10, height: 10 }), true);
  assert.equal(vehicleTouchesHazard(vehicle, { x: 80, y: 120, width: 10, height: 10 }), true);
  assert.equal(vehicleTouchesHazard(vehicle, { x: 200, y: 200, width: 10, height: 10 }), false);
});
