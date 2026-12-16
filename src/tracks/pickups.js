import { config } from '../config.js';

export const pickupTypes = ['spring', 'ghost', 'gas'];

export function isPickupType(type) {
  return pickupTypes.includes(type);
}

export function getStartingGas(isTutorial, selectedGas) {
  if (isTutorial) return config.powerups.maxGas;
  const gas = Number.isFinite(selectedGas) ? selectedGas : config.powerups.startingGas;
  return Math.max(0, Math.min(config.powerups.maxGas, gas));
}

export function launchVehicleWithSpring(vehicle, Body) {
  for (const body of [vehicle.chassis, ...vehicle.wheels]) {
    Body.setVelocity(body, { x: body.velocity.x, y: config.powerups.springJumpVelocity });
  }
}

export function resetPickupsForRespawn(pickups) {
  for (const pickup of pickups) {
    pickup.collected = false;
    pickup.visual.setVisible(true);
  }
}

export function refillGas(currentGas) {
  return Math.min(config.powerups.maxGas, currentGas + config.powerups.gasCanAmount);
}

export function drainGasWhileMoving(currentGas, delta, speed, usePerSecond = config.powerups.driveGasUsePerSecond) {
  if (!Number.isFinite(speed) || speed <= config.powerups.gasMovementThreshold) return currentGas;
  return Math.max(0, currentGas - usePerSecond * delta / 1000);
}

export function vehicleTouchesPickup(vehicle, pickup) {
  const radius = config.powerups.pickupRadius;
  const overlaps = bounds => bounds.max.x >= pickup.x - radius
    && bounds.min.x <= pickup.x + radius
    && bounds.max.y >= pickup.y - radius
    && bounds.min.y <= pickup.y + radius;
  if (overlaps(vehicle.chassis.bounds)) return true;
  return vehicle.wheels.some(wheel => overlaps({
    min: { x: wheel.position.x - config.wheelRadius, y: wheel.position.y - config.wheelRadius },
    max: { x: wheel.position.x + config.wheelRadius, y: wheel.position.y + config.wheelRadius },
  }));
}

export function drawTrackPickup(graphics, pickup) {
  const { x, y } = pickup;
  if (pickup.type === 'spring') {
    graphics.fillStyle(0xd94e45).fillRoundedRect(x - 20, y + 13, 40, 8, 3);
    graphics.lineStyle(4, 0x4c8b55);
    graphics.lineBetween(x - 12, y + 12, x - 8, y - 10);
    graphics.lineBetween(x - 8, y - 10, x - 3, y + 10);
    graphics.lineBetween(x - 3, y + 10, x + 3, y - 10);
    graphics.lineBetween(x + 3, y - 10, x + 8, y + 10);
    graphics.lineBetween(x + 8, y + 10, x + 12, y - 12);
    return;
  }
  if (pickup.type === 'ghost') {
    graphics.fillStyle(0x74d9e8).lineStyle(3, 0x276d86).fillCircle(x, y, 22).strokeCircle(x, y, 22);
    graphics.fillStyle(0xffffff).fillCircle(x - 7, y - 4, 4).fillCircle(x + 7, y - 4, 4);
    graphics.fillStyle(0x276d86).fillCircle(x - 7, y - 4, 2).fillCircle(x + 7, y - 4, 2);
    return;
  }
  graphics.fillStyle(0xe9bd50).lineStyle(3, 0x80502b).fillRoundedRect(x - 17, y - 20, 34, 42, 5).strokeRoundedRect(x - 17, y - 20, 34, 42, 5);
  graphics.fillStyle(0xfff4bd).fillRect(x - 8, y - 26, 16, 8);
  graphics.fillStyle(0xc9433d).fillRect(x - 10, y - 4, 20, 12);
}
