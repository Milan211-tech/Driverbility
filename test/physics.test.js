import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createVehicle, resetVehicle } from '../src/vehicle/createVehicle.js';
import { starterDesign } from '../src/vehicle/parts.js';
import { config } from '../src/config.js';

const require = createRequire(import.meta.url);
const base = 'phaser/src/physics/matter-js/lib/';
const Body = require(base + 'body/Body.js');
const Bodies = require(base + 'factory/Bodies.js');
const Engine = require(base + 'core/Engine.js');
const Composite = require(base + 'body/Composite.js');
const Constraint = require(base + 'constraint/Constraint.js');

function makeSimulation(design = starterDesign) {
  const engine = Engine.create({ gravity: { y: config.gravity }, positionIterations: 10, velocityIterations: 8 });
  const add = object => { Composite.add(engine.world, object); return object; };
  add(Bodies.rectangle(1700, 580, 3400, 80, { isStatic: true, friction: 0.9 }));
  // The small adapter exposes the same Matter factories used by the real scene.
  const scene = { matter: {
    body: Body, bodies: Bodies, world: { add },
    add: {
      circle: (...args) => add(Bodies.circle(...args)),
      constraint: (bodyA, bodyB, length, stiffness, options) => add(Constraint.create({ ...options, bodyA, bodyB, length, stiffness })),
    },
  } };
  return { engine, vehicle: createVehicle(scene, design) };
}

test('idle buggy settles on the floor without spinning or launching itself', () => {
  const { engine, vehicle } = makeSimulation();
  for (let frame = 0; frame < 600; frame++) Engine.update(engine, 1000 / 60);
  assert.ok(Math.abs(vehicle.chassis.position.x - config.spawn.x) < 2);
  assert.ok(Math.abs(vehicle.chassis.angle) < 0.1);
  assert.ok(vehicle.chassis.position.y > 460 && vehicle.chassis.position.y < 500);
  for (const wheel of vehicle.wheels) assert.ok(wheel.position.y > 510 && wheel.position.y < 525);
});

test('powered wheels move the attached chassis forward', () => {
  const { engine, vehicle } = makeSimulation();
  for (let frame = 0; frame < 120; frame++) Engine.update(engine, 1000 / 60);
  const startX = vehicle.chassis.position.x;
  for (let frame = 0; frame < 180; frame++) {
    for (const wheel of vehicle.wheels) Body.setAngularVelocity(wheel, 0.15);
    Engine.update(engine, 1000 / 60);
  }
  assert.ok(vehicle.chassis.position.x > startX + 100);
  assert.ok(Number.isFinite(vehicle.chassis.angle));
});

test('spring boost can lift the complete buggy above the first laser', () => {
  const { engine, vehicle } = makeSimulation();
  for (let frame = 0; frame < 600; frame++) Engine.update(engine, 1000 / 60);
  for (const body of [vehicle.chassis, ...vehicle.wheels]) {
    Body.setVelocity(body, { x: body.velocity.x, y: config.powerups.springJumpVelocity });
  }
  for (let frame = 0; frame < 40; frame++) Engine.update(engine, 1000 / 60);

  const laserTop = config.hazards.laser.y - config.hazards.laser.height / 2;
  assert.ok(vehicle.chassis.bounds.max.y < laserTop);
  assert.ok(vehicle.wheels.every(wheel => wheel.position.y + config.wheelRadius < laserTop));
});

test('slope pieces join the chassis and remain stable during simulation', () => {
  const design = [...starterDesign, { type: 'slope', x: 2, y: 0, rotation: 90 }];
  const { engine, vehicle } = makeSimulation(design);
  assert.equal(vehicle.slopeShapes.length, 1);
  for (let frame = 0; frame < 300; frame++) Engine.update(engine, 1000 / 60);
  assert.ok(Number.isFinite(vehicle.chassis.position.x));
  assert.ok(Number.isFinite(vehicle.chassis.angle));
});

test('vehicles build at half-block workshop positions', () => {
  const design = starterDesign.map(part => ({ ...part, x: part.x + 0.5 }));
  const { engine, vehicle } = makeSimulation(design);
  assert.ok(vehicle.chassis.position.x > config.spawn.x);
  for (let frame = 0; frame < 60; frame++) Engine.update(engine, 1000 / 60);
  assert.ok(Number.isFinite(vehicle.chassis.position.x));
});

test('hazard reset restores each wheel at its chassis attachment point', () => {
  const design = [...starterDesign, { type: 'slope', x: 2, y: 0 }];
  const { vehicle } = makeSimulation(design);
  const target = { x: 700, y: 350 };
  resetVehicle(vehicle, Body, target);
  assert.equal(vehicle.chassis.position.x, target.x);
  assert.equal(vehicle.chassis.position.y, target.y);
  vehicle.wheels.forEach((wheel, index) => {
    assert.ok(Math.abs(wheel.position.x - target.x - vehicle.wheelOffsets[index].x) < 1e-8);
    assert.ok(Math.abs(wheel.position.y - target.y - vehicle.wheelOffsets[index].y) < 1e-8);
  });
});
