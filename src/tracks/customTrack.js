import { config } from '../config.js';
import { drawTrackPickup, isPickupType } from './pickups.js';

const sectionWidth = config.gridSize * 4;
const sectionHeight = config.gridSize / 2;

export function getRampSegments(section) {
  const centerX = section.x * config.gridSize + config.gridSize / 2;
  const centerY = section.y * config.gridSize + config.gridSize / 2;
  const steps = 24;
  const curve = section.curve ?? 0;
  const point = t => {
    let dx = (t - 0.5) * sectionWidth;
    let dy = Math.tan(-0.22) * dx + curve * config.gridSize * 2 * Math.sin(Math.PI * t);
    if (section.flipX) dx *= -1;
    if (section.flipY) dy *= -1;
    return { x: centerX + dx, y: centerY + dy };
  };
  return Array.from({ length: steps }, (_, index) => {
    const start = point(index / steps);
    const end = point((index + 1) / steps);
    const dx = end.x - start.x, dy = end.y - start.y;
    return {
      x: (start.x + end.x) / 2,
      y: (start.y + end.y) / 2,
      width: Math.hypot(dx, dy) * 1.02,
      height: sectionHeight,
      angle: Math.atan2(dy, dx),
    };
  });
}

export function drawCustomSection(graphics, section, color = config.trackColor) {
  const x = section.x * config.gridSize + config.gridSize / 2;
  const y = section.y * config.gridSize + config.gridSize / 2;
  if (isPickupType(section.type)) {
    drawTrackPickup(graphics, { ...section, x, y });
    return;
  }
  const segments = section.type === 'ramp'
    ? getRampSegments(section)
    : [{ x, y, width: sectionWidth, height: sectionHeight, angle: 0 }];
  for (const segment of segments) {
    graphics.save();
    graphics.translateCanvas(segment.x, segment.y);
    graphics.rotateCanvas(segment.angle);
    graphics.fillStyle(color).fillRect(-segment.width / 2, -segment.height / 2, segment.width, segment.height);
    graphics.fillStyle(0xe9b86c).fillRect(-segment.width / 2, -segment.height / 2, segment.width, 5);
    graphics.restore();
  }
}

function addSection(scene, graphics, x, y, angle, width = sectionWidth, height = sectionHeight) {
  scene.matter.add.rectangle(x, y, width, height, { isStatic: true, angle, friction: 0.9 });
  graphics.save();
  graphics.translateCanvas(x, y);
  graphics.rotateCanvas(angle);
  graphics.fillStyle(config.trackColor).fillRect(-width / 2, -height / 2, width, height);
  graphics.fillStyle(0xe9b86c).fillRect(-width / 2, -height / 2, width, 5);
  graphics.restore();
}

export function createCustomTrack(scene, design) {
  const graphics = scene.add.graphics();
  const pickups = design.filter(section => isPickupType(section.type)).map(section => ({
    type: section.type,
    x: section.x * config.gridSize + config.gridSize / 2,
    y: section.y * config.gridSize + config.gridSize / 2,
  }));
  // Keep a start pad so a new track is always playable immediately.
  addSection(scene, graphics, 240, 560, 0, 440, config.gridSize);
  for (const section of design) {
    if (isPickupType(section.type)) continue;
    if (section.type === 'ramp') {
      for (const segment of getRampSegments(section)) {
        addSection(scene, graphics, segment.x, segment.y, segment.angle, segment.width, segment.height);
      }
    } else {
      const x = section.x * config.gridSize + config.gridSize / 2;
      const y = section.y * config.gridSize + config.gridSize / 2;
      addSection(scene, graphics, x, y, 0);
    }
  }
  const width = config.trackEditorWidth;
  const height = config.trackEditorHeight;
  scene.matter.add.rectangle(-30, height / 2, 60, height + 600, { isStatic: true });
  scene.matter.add.rectangle(width + 30, height / 2, 60, height + 600, { isStatic: true });
  return { width, height: height + 240, pickups };
}
