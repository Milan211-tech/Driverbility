import { config } from '../config.js';

const sectionWidth = config.gridSize * 4;
const sectionHeight = config.gridSize / 2;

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
  // Keep a start pad so a new track is always playable immediately.
  addSection(scene, graphics, 240, 560, 0, 440, config.gridSize);
  for (const section of design) {
    const x = section.x * config.gridSize + config.gridSize / 2;
    const y = section.y * config.gridSize + config.gridSize / 2;
    addSection(scene, graphics, x, y, section.type === 'ramp' ? -0.22 : 0);
  }
  const width = config.trackEditorWidth;
  const height = config.trackEditorHeight;
  scene.matter.add.rectangle(-30, height / 2, 60, height + 600, { isStatic: true });
  scene.matter.add.rectangle(width + 30, height / 2, 60, height + 600, { isStatic: true });
  return { width, height: height + 240 };
}
