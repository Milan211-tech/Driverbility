import test from 'node:test';
import assert from 'node:assert/strict';
import { config } from '../src/config.js';
import { drainGasWhileMoving, getStartingGas, isPickupType, refillGas, resetPickupsForRespawn, vehicleTouchesPickup } from '../src/tracks/pickups.js';

test('spring, ghost device and gas can are recognized as collectible track objects', () => {
  assert.equal(isPickupType('spring'), true);
  assert.equal(isPickupType('ghost'), true);
  assert.equal(isPickupType('gas'), true);
  assert.equal(isPickupType('platform'), false);
});

test('pickup overlap includes the car chassis and wheels', () => {
  const vehicle = {
    chassis: { bounds: { min: { x: 100, y: 100 }, max: { x: 140, y: 140 } } },
    wheels: [{ position: { x: 80, y: 120 } }],
  };
  assert.equal(vehicleTouchesPickup(vehicle, { x: 120, y: 120 }), true);
  assert.equal(vehicleTouchesPickup(vehicle, { x: 80, y: 120 }), true);
  assert.equal(vehicleTouchesPickup(vehicle, { x: 250, y: 250 }), false);
  assert.equal(config.powerups.maxGas, 100);
});

test('tutorial starts full while custom tracks use the selected starting gas', () => {
  assert.equal(getStartingGas(true, 20), 100);
  assert.equal(getStartingGas(false, 35), 35);
  assert.equal(getStartingGas(false, 150), 100);
  assert.equal(getStartingGas(false, -10), 0);
  assert.equal(getStartingGas(false, undefined), config.powerups.startingGas);
});

test('every collected pickup becomes available again after respawning', () => {
  const pickups = ['spring', 'ghost', 'gas'].map(type => ({
    type,
    collected: true,
    visible: false,
    visual: { setVisible(value) { this.visible = value; } },
  }));

  resetPickupsForRespawn(pickups);

  assert.ok(pickups.every(pickup => !pickup.collected && pickup.visual.visible));
});

test('one gas can refills half a tank and never goes above full', () => {
  assert.equal(config.powerups.gasCanAmount, 50);
  assert.equal(refillGas(0), 50);
  assert.equal(refillGas(25), 75);
  assert.equal(refillGas(75), 100);
  assert.equal(refillGas(100), 100);
});

test('fuel drains slowly only while the car is moving', () => {
  const gas = 60;
  assert.equal(drainGasWhileMoving(gas, 1000, 0), gas);
  assert.equal(drainGasWhileMoving(gas, 1000, config.powerups.gasMovementThreshold), gas);
  assert.equal(drainGasWhileMoving(gas, 1000, 1), gas - config.powerups.driveGasUsePerSecond);
  assert.equal(drainGasWhileMoving(1, 2000, 1), 0);
});

test('engine choices trade speed for fuel use', () => {
  const { economy, standard, sport } = config.engines;
  assert.ok(economy.maxWheelSpeed < standard.maxWheelSpeed);
  assert.ok(standard.maxWheelSpeed < sport.maxWheelSpeed);
  assert.ok(economy.driveGasUsePerSecond < standard.driveGasUsePerSecond);
  assert.ok(standard.driveGasUsePerSecond < sport.driveGasUsePerSecond);
  assert.equal(drainGasWhileMoving(100, 1000, 1, economy.driveGasUsePerSecond), 99.5);
  assert.equal(drainGasWhileMoving(100, 1000, 1, sport.driveGasUsePerSecond), 97);
});
