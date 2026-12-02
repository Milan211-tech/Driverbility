import Phaser from 'phaser';
import { config } from '../config.js';
import { starterDesign, slopeVertices } from '../vehicle/parts.js';
import { validateDesign } from '../vehicle/design.js';
import { loadVehicleArt } from '../vehicle/vehicleArt.js';

export class WorkshopScene extends Phaser.Scene {
  constructor() { super('Workshop'); }

  preload() { loadVehicleArt(this); }

  create() {
    this.cameras.main.setBackgroundColor('#eee8da');
    const grid = this.add.graphics();
    const resize = ({ width, height }) => {
      grid.clear().lineStyle(1, 0xd8d1c0);
      for (let x = 0; x < width; x += config.gridSize) grid.lineBetween(x, 0, x, height);
      for (let y = 0; y < height; y += config.gridSize) grid.lineBetween(0, y, width, y);
    };
    resize(this.scale.gameSize);
    this.scale.on('resize', resize);
    this.events.once('shutdown', () => this.scale.off('resize', resize));

    this.design = (this.registry.get('design') ?? starterDesign).map(part => ({ ...part }));
    this.selectedType = 'frame';
    this.origin = { x: this.scale.width / 2, y: this.scale.height / 2 + config.gridSize * 2 };
    this.partImages = this.add.group();
    this.palette = this.add.container(180, 10);
    this.add.text(180, 10, 'Choose a part, then click the grid to place it:', {
      fontFamily: 'system-ui, sans-serif', fontSize: '15px', color: '#263f36',
      backgroundColor: '#fff9e9', padding: { x: 8, y: 7 },
    }).setScrollFactor(0).setDepth(10);
    this.addPaletteButton('Frame', 0, 'frame');
    this.addPaletteButton('Wheel', 100, 'wheel');
    this.addPaletteButton('Slope', 200, 'slope');
    this.help = this.add.text(180, 88, '', {
      fontFamily: 'system-ui, sans-serif', fontSize: '14px', color: '#263f36',
      backgroundColor: '#fff9e9', padding: { x: 8, y: 6 },
    }).setScrollFactor(0).setDepth(10);

    this.input.on('pointerdown', pointer => {
      if (pointer.button !== 0 || pointer.y < 130) return;
      const x = Math.round((pointer.worldX - this.origin.x) / config.gridSize);
      const y = Math.round((pointer.worldY - this.origin.y) / config.gridSize);
      const candidate = [...this.design, { type: this.selectedType, x, y, rotation: 0 }];
      const error = validateDesign(candidate);
      if (error) {
        this.help.setText(error);
        return;
      }
      this.design = candidate;
      this.registry.set('design', this.design.map(part => ({ ...part })));
      this.drawParts();
    });
    this.scale.on('resize', ({ width, height }) => {
      this.origin = { x: width / 2, y: height / 2 + config.gridSize * 2 };
      this.drawParts();
    });
    this.events.once('shutdown', () => this.input.off('pointerdown'));
    this.drawParts();
  }

  addPaletteButton(label, x, type) {
    const button = this.add.text(x, 38, label, {
      fontFamily: 'system-ui, sans-serif', fontSize: '15px', color: '#263f36',
      backgroundColor: type === this.selectedType ? '#e9bd50' : '#fff9e9',
      padding: { x: 12, y: 7 },
    }).setInteractive({ useHandCursor: true }).setScrollFactor(0).setDepth(10);
    button.on('pointerdown', () => {
      this.selectedType = type;
      this.palette.each(child => child.setBackgroundColor(child.text.toLowerCase() === type ? '#e9bd50' : '#fff9e9'));
      this.help.setText(`${label} selected`);
    });
    this.palette.add(button);
  }

  drawParts() {
    this.partImages.clear(true, true);
    for (const part of this.design) {
      const x = this.origin.x + part.x * config.gridSize;
      const y = this.origin.y + part.y * config.gridSize;
      if (part.type === 'slope') {
        const slope = this.add.graphics().setPosition(x, y).setDepth(1);
        const vertices = slopeVertices(0, 0, config.gridSize);
        slope.fillStyle(0xb46a3c).lineStyle(2, 0x704126).fillPoints(vertices, true).strokePoints(vertices, true);
        this.partImages.add(slope);
        continue;
      }
      const size = part.type === 'wheel' ? config.wheelRadius * 2.04 : config.gridSize * 1.22;
      this.partImages.add(this.add.image(
        x,
        y,
        part.type,
      ).setDisplaySize(size, size));
    }
    this.help.setText(`Click to add a ${this.selectedType} · Parts ${this.design.length}`);
  }
}
