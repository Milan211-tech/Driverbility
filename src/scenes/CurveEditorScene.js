import Phaser from 'phaser';
import { config } from '../config.js';
import { addEditorZoom } from './editorZoom.js';
import { drawCustomSection } from '../tracks/customTrack.js';

export class CurveEditorScene extends Phaser.Scene {
  constructor() { super('CurveEditor'); }

  create() {
    this.cameras.main.setBackgroundColor('#eee8da');
    this.cameras.main.setBounds(0, 0, config.trackEditorWidth, config.trackEditorHeight);
    this.design = (this.registry.get('trackDesign') ?? []).map(section => ({ ...section }));
    this.selectedIndex = this.registry.get('curveTrackIndex');
    this.graphics = this.add.graphics();
    this.add.text(180, 10, 'Curve Editor · Adjust a selected ramp:', {
      fontFamily: 'system-ui, sans-serif', fontSize: '15px', color: '#263f36',
      backgroundColor: '#fff9e9', padding: { x: 8, y: 7 },
    }).setScrollFactor(0).setDepth(10);
    this.status = this.add.text(180, 88, '', {
      fontFamily: 'system-ui, sans-serif', fontSize: '15px', color: '#263f36',
      backgroundColor: '#fff9e9', padding: { x: 10, y: 7 },
    }).setScrollFactor(0).setDepth(10);
    const controls = this.add.container(180, 10).setScrollFactor(0);
    this.addButton(controls, 'Less curve', 0, () => this.adjustCurve(-0.1));
    this.addButton(controls, 'More curve', 125, () => this.adjustCurve(0.1));
    this.addButton(controls, 'Flatten', 255, () => this.setCurve(0));
    this.addButton(controls, 'Flip sideways', 350, () => this.flipRamp('flipX'));
    this.addButton(controls, 'Flip upside down', 495, () => this.flipRamp('flipY'));
    this.rampResults = this.add.container(16, 155).setScrollFactor(0).setDepth(10);
    this.searchInput = document.querySelector('#object-search');
    this.searchRamps = () => this.drawRampResults(this.searchInput.value);
    this.searchInput.addEventListener('input', this.searchRamps);
    this.events.once('shutdown', () => this.searchInput.removeEventListener('input', this.searchRamps));
    this.drawRampResults(this.searchInput.value);
    this.drawPreview();
    addEditorZoom(this);
  }

  addButton(container, label, x, action) {
    const button = this.add.text(x, 38, label, {
      fontFamily: 'system-ui, sans-serif', fontSize: '15px', color: '#263f36',
      backgroundColor: '#fff9e9', padding: { x: 12, y: 7 },
    }).setInteractive({ useHandCursor: true }).setScrollFactor(0).setDepth(10);
    button.on('pointerdown', action);
    container.add(button);
  }

  selectedRamp() {
    const ramp = this.design[this.selectedIndex];
    return ramp?.type === 'ramp' ? ramp : null;
  }

  adjustCurve(amount) {
    const ramp = this.selectedRamp();
    if (!ramp) {
      this.status.setText('Select a ramp in Build Track before editing its curve.');
      return;
    }
    this.setCurve(Math.max(-1, Math.min(1, (ramp.curve ?? 0) + amount)));
  }

  setCurve(value) {
    const ramp = this.selectedRamp();
    if (!ramp) {
      this.status.setText('Select a ramp in Build Track before editing its curve.');
      return;
    }
    ramp.curve = Math.round(value * 10) / 10;
    this.registry.set('trackDesign', this.design.map(section => ({ ...section })));
    this.status.setText(`Ramp curve: ${ramp.curve.toFixed(1)} · Back in Build Track to add more pieces`);
    this.drawPreview();
  }

  flipRamp(axis) {
    const ramp = this.selectedRamp();
    if (!ramp) {
      this.status.setText('Select a ramp before flipping it.');
      return;
    }
    ramp[axis] = !ramp[axis];
    this.registry.set('trackDesign', this.design.map(section => ({ ...section })));
    const direction = axis === 'flipX' ? 'sideways' : 'upside down';
    this.status.setText(`Ramp flipped ${direction}`);
    this.drawPreview();
  }

  drawRampResults(query = '') {
    this.rampResults.removeAll(true);
    const search = query.trim().toLowerCase();
    const matches = this.design
      .map((section, index) => ({ section, index }))
      .filter(({ section }) => section.type === 'ramp')
      .filter(({ section, index }) => `ramp ${index + 1} x${section.x} y${section.y}`.includes(search));
    matches.slice(0, 10).forEach(({ section, index }, row) => {
      const selected = index === this.selectedIndex;
      const button = this.add.text(0, row * 38, `Ramp ${index + 1} (${section.x}, ${section.y})`, {
        fontFamily: 'system-ui, sans-serif', fontSize: '14px', color: '#263f36',
        backgroundColor: selected ? '#e9bd50' : '#fff9e9', padding: { x: 8, y: 6 },
      }).setInteractive({ useHandCursor: true }).setScrollFactor(0);
      button.on('pointerdown', () => {
        this.selectedIndex = index;
        this.registry.set('curveTrackIndex', index);
        this.drawRampResults(this.searchInput.value);
        this.drawPreview();
      });
      this.rampResults.add(button);
    });
  }

  drawPreview() {
    this.graphics.clear();
    const ramp = this.selectedRamp();
    if (!ramp) {
      this.status.setText('Select a ramp in Build Track before editing its curve.');
      return;
    }
    const x = ramp.x * config.gridSize + config.gridSize / 2;
    const y = ramp.y * config.gridSize + config.gridSize / 2;
    this.cameras.main.centerOn(x, y);
    drawCustomSection(this.graphics, ramp, 0x4ca3dd);
    this.status.setText(`Ramp curve: ${(ramp.curve ?? 0).toFixed(1)}`);
  }
}
