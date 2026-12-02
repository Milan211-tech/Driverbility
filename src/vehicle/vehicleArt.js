import { config } from '../config.js';

// Rendering stays separate from the important physics and design data.
export function loadVehicleArt(scene) {
  for (const name of ['frame', 'wheel', 'desert-background']) {
    if (!scene.textures.exists(name)) scene.load.image(name, `assets/${name}.png`);
  }
}

export function createVehicleArt(scene, vehicle) {
  return {
    frames: vehicle.blockOffsets.map(() => scene.add.image(0, 0, 'frame').setDisplaySize(config.gridSize * 1.22, config.gridSize * 1.22)),
    wheels: vehicle.wheels.map(() => scene.add.image(0, 0, 'wheel').setDisplaySize(config.wheelRadius * 2.04, config.wheelRadius * 2.04).setDepth(2)),
    slopes: scene.add.graphics().setDepth(1),
  };
}

export function updateVehicleArt(art, vehicle) {
  const { chassis, blockOffsets, wheels, slopeShapes } = vehicle;
  const cos = Math.cos(chassis.angle), sin = Math.sin(chassis.angle);
  art.frames.forEach((sprite, index) => {
    const offset = blockOffsets[index];
    sprite.setPosition(chassis.position.x + offset.x * cos - offset.y * sin, chassis.position.y + offset.x * sin + offset.y * cos);
    sprite.setRotation(chassis.angle + offset.rotation);
  });
  art.wheels.forEach((sprite, index) => sprite.setPosition(wheels[index].position.x, wheels[index].position.y).setRotation(wheels[index].angle));
  art.slopes.clear().fillStyle(0xb46a3c).lineStyle(2, 0x704126);
  for (const shape of slopeShapes) {
    const points = shape.vertices.map(vertex => {
      const x = shape.offset.x + vertex.x;
      const y = shape.offset.y + vertex.y;
      return {
        x: chassis.position.x + x * cos - y * sin,
        y: chassis.position.y + x * sin + y * cos,
      };
    });
    art.slopes.fillPoints(points, true).strokePoints(points, true);
  }
}
