import { config } from '../config.js';
import { validateDesign } from './design.js';
import { slopeVertices } from './parts.js';

// A rigid chassis + wheel constraints is deliberately simpler than breakable parts.
export function createVehicle(scene, design, origin = config.spawn) {
  const error = validateDesign(design);
  if (error) throw new Error(error);
  const { bodies: Bodies, body: Body } = scene.matter;
  const group = Body.nextGroup(true); // Parts of this vehicle do not collide with each other.
  const frameParts = design.filter(part => part.type === 'frame');
  const blocks = frameParts.map(part => Bodies.rectangle(
    origin.x + part.x * config.gridSize,
    origin.y + part.y * config.gridSize,
    config.gridSize, config.gridSize,
    { angle: (part.rotation ?? 0) * Math.PI / 180, density: 0.002, friction: 0.6, collisionFilter: { group } },
  ));
  const slopeParts = design.filter(part => part.type === 'slope');
  const slopes = slopeParts.map(part => {
    const x = origin.x + part.x * config.gridSize;
    const y = origin.y + part.y * config.gridSize;
    return Bodies.fromVertices(x, y, slopeVertices(x, y, config.gridSize, part.rotation ?? 0), {
      density: 0.002, friction: 0.6, collisionFilter: { group },
    });
  });
  const chassis = Body.create({ parts: [...blocks, ...slopes], friction: 0.6, collisionFilter: { group } });
  scene.matter.world.add(chassis);
  // Compound bodies use their center of mass as their local origin.
  const blockOffsets = blocks.map((block, index) => ({
    x: block.position.x - chassis.position.x,
    y: block.position.y - chassis.position.y,
    rotation: (frameParts[index].rotation ?? 0) * Math.PI / 180,
  }));
  const slopeShapes = slopes.map(slope => ({
    offset: { x: slope.position.x - chassis.position.x, y: slope.position.y - chassis.position.y },
    vertices: slope.vertices.map(vertex => ({ x: vertex.x - slope.position.x, y: vertex.y - slope.position.y })),
  }));
  const wheels = design.filter(part => part.type === 'wheel').map(part => {
    const x = origin.x + part.x * config.gridSize;
    const y = origin.y + part.y * config.gridSize;
    const wheel = scene.matter.add.circle(x, y, config.wheelRadius, {
      density: 0.003, friction: 1, frictionStatic: 2, frictionAir: 0.008,
      restitution: 0.05, collisionFilter: { group },
    });
    // Softer axle constraints avoid injecting energy when the tires hit the floor.
    scene.matter.add.constraint(chassis, wheel, 0, 0.2, {
      pointA: { x: x - chassis.position.x, y: y - chassis.position.y },
      pointB: { x: 0, y: 0 },
      damping: 0.05,
    });
    return wheel;
  });
  const wheelParts = design.filter(part => part.type === 'wheel');
  const wheelOffsets = wheels.map((wheel, index) => ({
    x: wheel.position.x - chassis.position.x,
    y: wheel.position.y - chassis.position.y,
    rotation: (wheelParts[index].rotation ?? 0) * Math.PI / 180,
  }));
  wheels.forEach((wheel, index) => Body.setAngle(wheel, wheelOffsets[index].rotation));
  return { chassis, wheels, blockOffsets, slopeShapes, wheelOffsets };
}

export function resetVehicle(vehicle, Body, origin = config.spawn) {
  Body.setPosition(vehicle.chassis, origin);
  Body.setAngle(vehicle.chassis, 0);
  Body.setVelocity(vehicle.chassis, { x: 0, y: 0 });
  Body.setAngularVelocity(vehicle.chassis, 0);
  vehicle.wheels.forEach((wheel, index) => {
    const offset = vehicle.wheelOffsets[index];
    Body.setPosition(wheel, { x: origin.x + offset.x, y: origin.y + offset.y });
    Body.setAngle(wheel, offset.rotation);
    Body.setVelocity(wheel, { x: 0, y: 0 });
    Body.setAngularVelocity(wheel, 0);
  });
}
