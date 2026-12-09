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
