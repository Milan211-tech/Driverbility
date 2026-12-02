import { config } from '../config.js';

export function createHazards() {
  return Object.entries(config.hazards).map(([type, settings]) => ({ type, ...settings }));
}

export function getHazardStatus(hazard, time) {
  const phase = time % hazard.period;
  if (hazard.type === 'laser') return { active: phase < hazard.activeDuration, warning: false };
  const strikeStart = hazard.period - hazard.strikeDuration;
  return {
    active: phase >= strikeStart,
    warning: phase >= strikeStart - hazard.warningDuration && phase < strikeStart,
  };
}

export function vehicleTouchesHazard(vehicle, hazard) {
  const overlaps = bounds => bounds.max.x >= hazard.x - hazard.width / 2
    && bounds.min.x <= hazard.x + hazard.width / 2
    && bounds.max.y >= hazard.y - hazard.height / 2
    && bounds.min.y <= hazard.y + hazard.height / 2;
  if (overlaps(vehicle.chassis.bounds)) return true;
  return vehicle.wheels.some(wheel => overlaps({
    min: { x: wheel.position.x - config.wheelRadius, y: wheel.position.y - config.wheelRadius },
    max: { x: wheel.position.x + config.wheelRadius, y: wheel.position.y + config.wheelRadius },
  }));
}

export function drawHazards(graphics, hazards, time) {
  graphics.clear();
  for (const hazard of hazards) {
    const status = getHazardStatus(hazard, time);
    if (hazard.type === 'laser') {
      const top = hazard.y - hazard.height / 2;
      const bottom = hazard.y + hazard.height / 2;
      graphics.fillStyle(0x303743).fillRect(hazard.x - 16, top - 8, 32, 16);
      graphics.fillRect(hazard.x - 16, bottom - 8, 32, 16);
      if (status.active) {
        graphics.fillStyle(0xff3d55, 0.3).fillRect(hazard.x - 12, top, 24, hazard.height);
        graphics.fillStyle(0xff334f).fillRect(hazard.x - 4, top, 8, hazard.height);
      } else {
        graphics.lineStyle(2, 0x7d3440).lineBetween(hazard.x - 6, top, hazard.x - 6, bottom);
      }
      continue;
    }

    const cloudY = hazard.y - hazard.height / 2 - 45;
    graphics.fillStyle(0x505568).fillCircle(hazard.x - 24, cloudY + 10, 20);
    graphics.fillCircle(hazard.x, cloudY, 26);
    graphics.fillCircle(hazard.x + 25, cloudY + 12, 19);
    if (status.warning) {
      graphics.lineStyle(3, 0xffc857, 0.85);
      for (let y = cloudY + 32; y < hazard.y + hazard.height / 2; y += 24) {
        graphics.lineBetween(hazard.x, y, hazard.x, y + 10);
      }
    } else if (status.active) {
      const points = [
        { x: hazard.x + 8, y: cloudY + 22 },
        { x: hazard.x - 10, y: cloudY + 60 },
        { x: hazard.x + 8, y: cloudY + 58 },
        { x: hazard.x - 20, y: hazard.y + 35 },
        { x: hazard.x + 2, y: hazard.y + 30 },
        { x: hazard.x - 8, y: hazard.y + hazard.height / 2 },
      ];
      graphics.fillStyle(0xffe36e).lineStyle(2, 0xfff4bd).fillPoints(points, true).strokePoints(points, true);
    }
  }
}
