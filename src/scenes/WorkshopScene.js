import Phaser from 'phaser';
import { config } from '../config.js';
import { starterDesign, slopeVertices } from '../vehicle/parts.js';
import { validateDesign } from '../vehicle/design.js';
import { createDesignHistory } from '../vehicle/designHistory.js';
import { loadVehicleArt } from '../vehicle/vehicleArt.js';
import { addEditorZoom } from './editorZoom.js';

export class WorkshopScene extends Phaser.Scene {
  constructor() { super('Workshop'); }

  preload() { loadVehicleArt(this); }

  gridOrigin(width, height) {
    const half = config.gridSize / 2;
    const baselineY = height / 2 + config.gridSize * 2;
    return {
      x: Math.floor(width / (2 * config.gridSize)) * config.gridSize + half,
      y: Math.floor(baselineY / config.gridSize) * config.gridSize + half,
    };
  }

  create() {
    this.cameras.main.setBackgroundColor('#eee8da');
    const grid = this.add.graphics();
    const resize = ({ width, height }) => {
      const marginX = config.gridSize * 14;
      const marginY = config.gridSize * 10;
      const left = -marginX, top = -marginY;
      grid.clear().lineStyle(1, 0xd8d1c0);
      for (let x = left; x <= width + marginX; x += config.gridSize) grid.lineBetween(x, top, x, height + marginY);
      for (let y = top; y <= height + marginY; y += config.gridSize) grid.lineBetween(left, y, width + marginX, y);
      this.cameras.main.setBounds(left, top, width + marginX * 2, height + marginY * 2);
    };
    resize(this.scale.gameSize);
    this.scale.on('resize', resize);
    this.events.once('shutdown', () => this.scale.off('resize', resize));

    this.design = (this.registry.get('design') ?? starterDesign).map(part => ({ ...part }));
    this.history = createDesignHistory(this.design, config.workshopHistoryLimit);
    this.selectedType = 'frame';
    this.selectedEngine = this.registry.get('engineType') ?? 'standard';
    if (!config.engines[this.selectedEngine]) this.selectedEngine = 'standard';
    if (!this.registry.get('engineType')) {
      try {
        const savedEngine = localStorage.getItem('vehicle-lab-engine');
        if (config.engines[savedEngine]) this.selectedEngine = savedEngine;
      } catch { /* Use the standard engine if browser storage is unavailable. */ }
    }
    this.registry.set('engineType', this.selectedEngine);
    this.selectedPart = null;
    this.moveStep = 1;
    this.placeMenuOpen = false;
    this.engineMenuOpen = false;
    this.placeButtons = new Map();
    this.origin = this.gridOrigin(this.scale.width, this.scale.height);
    this.partImages = this.add.group();
    this.palette = this.add.container(180, 10).setScrollFactor(0);
    this.add.text(180, 10, 'Choose a part, then click the grid to place it:', {
      fontFamily: 'system-ui, sans-serif', fontSize: '15px', color: '#263f36',
      backgroundColor: '#fff9e9', padding: { x: 8, y: 7 },
    }).setScrollFactor(0).setDepth(10);
    this.addPlaceSelector([
      { label: 'Frame', type: 'frame' },
      { label: 'Wheel', type: 'wheel' },
      { label: 'Slope', type: 'slope' },
    ]);
    this.addEngineSelector();
    this.addPaletteAction('Rotate ↻', 160, () => this.rotateSelectedPart());
    this.addPaletteAction('Delete', 255, () => this.deleteSelectedPart());
    this.undoButton = this.addPaletteAction('Undo', 340, () => this.restoreDesign(this.history.undo()));
    this.redoButton = this.addPaletteAction('Redo', 420, () => this.restoreDesign(this.history.redo()));
    this.add.text(180, 130, 'Move by:', {
      fontFamily: 'system-ui, sans-serif', fontSize: '14px', color: '#263f36',
      backgroundColor: '#fff9e9', padding: { x: 8, y: 6 },
    }).setScrollFactor(0).setDepth(10);
    this.moveStepButtons = config.workshopMoveSteps.map((step, index) => this.addMoveStepButton(step, 265 + index * 55));
    this.addMoveButton('←', 550, -1, 0);
    this.addMoveButton('→', 590, 1, 0);
    this.addMoveButton('↑', 630, 0, -1);
    this.addMoveButton('↓', 670, 0, 1);
    this.help = this.add.text(180, 170, '', {
      fontFamily: 'system-ui, sans-serif', fontSize: '14px', color: '#263f36',
      backgroundColor: '#fff9e9', padding: { x: 8, y: 6 },
    }).setScrollFactor(0).setDepth(10);
    this.searchInput = document.querySelector('#object-search');
    this.filterParts = () => {
      const query = this.searchInput.value.trim().toLowerCase();
      for (const [type, button] of this.placeButtons) button.setVisible(type.includes(query));
      this.placeMenu.setVisible(this.placeMenuOpen || query.length > 0);
    };
    this.searchInput.addEventListener('input', this.filterParts);
    this.events.once('shutdown', () => this.searchInput.removeEventListener('input', this.filterParts));
    this.filterParts();

    this.input.on('pointerdown', pointer => {
      if (pointer.button !== 0 || pointer.y < 170) return;
      const selectedIndex = this.design.reduce((nearest, part, index) => {
        const x = this.origin.x + part.x * config.gridSize;
        const y = this.origin.y + part.y * config.gridSize;
        const distance = Phaser.Math.Distance.Between(pointer.worldX, pointer.worldY, x, y);
        return distance < nearest.distance ? { index, distance } : nearest;
      }, { index: -1, distance: config.gridSize * 0.6 }).index;
      if (selectedIndex !== -1) {
        this.selectedPart = selectedIndex;
        this.drawParts();
        this.help.setText(`Selected ${this.design[selectedIndex].type} · Rotation ${this.design[selectedIndex].rotation ?? 0}°`);
        return;
      }
      const x = Math.round((pointer.worldX - this.origin.x) / config.gridSize);
      const y = Math.round((pointer.worldY - this.origin.y) / config.gridSize);
      const candidate = [...this.design, { type: this.selectedType, x, y, rotation: 0 }];
      const error = validateDesign(candidate);
      if (error) {
        this.help.setText(error);
        return;
      }
      this.design = candidate;
      this.selectedPart = candidate.length - 1;
      this.history.record(this.design);
      this.registry.set('design', this.design.map(part => ({ ...part })));
      this.drawParts();
      this.updateHistoryButtons();
    });
    const layoutResize = ({ width, height }) => {
      this.origin = this.gridOrigin(width, height);
      this.drawParts();
    };
    this.scale.on('resize', layoutResize);
    this.events.once('shutdown', () => this.scale.off('resize', layoutResize));
    this.events.once('shutdown', () => this.input.off('pointerdown'));
    this.drawParts();
    this.updateHistoryButtons();
    addEditorZoom(this);
  }

  addPlaceSelector(options) {
    const style = {
      fontFamily: 'system-ui, sans-serif', fontSize: '15px', color: '#263f36',
      backgroundColor: '#fff9e9', padding: { x: 12, y: 7 },
    };
    this.placeButton = this.add.text(0, 38, 'Place: Frame ▾', style)
      .setFixedSize(150, 34).setInteractive({ useHandCursor: true }).setScrollFactor(0).setDepth(10);
    this.placeButton.on('pointerdown', () => {
      this.placeMenuOpen = !this.placeMenuOpen;
      this.filterParts();
    });
    this.palette.add(this.placeButton);

    this.placeMenu = this.add.container(0, 76).setScrollFactor(0).setDepth(10).setVisible(false);
    let x = 0;
    for (const { label, type } of options) {
      const option = this.add.text(x, 0, label, {
        ...style,
        backgroundColor: type === this.selectedType ? '#e9bd50' : '#fff9e9',
      }).setInteractive({ useHandCursor: true });
      option.on('pointerdown', () => {
        this.selectedType = type;
        this.placeButton.setText(`Place: ${label} ▾`);
        for (const [optionType, button] of this.placeButtons) {
          button.setBackgroundColor(optionType === type ? '#e9bd50' : '#fff9e9');
        }
        this.placeMenuOpen = false;
        this.filterParts();
        this.help.setText(`${label} selected`);
      });
      this.placeMenu.add(option);
      this.placeButtons.set(type, option);
      x += option.width + 6;
    }
    this.palette.add(this.placeMenu);
  }

  addEngineSelector() {
    const style = {
      fontFamily: 'system-ui, sans-serif', fontSize: '15px', color: '#263f36',
      backgroundColor: '#fff9e9', padding: { x: 12, y: 7 },
    };
    const profile = config.engines[this.selectedEngine];
    this.engineButton = this.add.text(500, 38, `Engine: ${profile.label} ▾`, style)
      .setFixedSize(175, 34).setInteractive({ useHandCursor: true }).setScrollFactor(0).setDepth(10);
    this.engineButton.on('pointerdown', () => {
      this.engineMenuOpen = !this.engineMenuOpen;
      this.engineMenu.setVisible(this.engineMenuOpen);
    });
    this.palette.add(this.engineButton);

    this.engineMenu = this.add.container(500, 76).setScrollFactor(0).setDepth(10).setVisible(false);
    let x = 0;
    for (const [type, engine] of Object.entries(config.engines)) {
      const option = this.add.text(x, 0, engine.label, {
        ...style,
        backgroundColor: type === this.selectedEngine ? '#e9bd50' : '#fff9e9',
      }).setInteractive({ useHandCursor: true });
      option.on('pointerdown', () => {
        this.selectedEngine = type;
        this.registry.set('engineType', type);
        this.engineButton.setText(`Engine: ${engine.label} ▾`);
        this.engineMenu.each(button => button.setBackgroundColor(button.text === engine.label ? '#e9bd50' : '#fff9e9'));
        this.engineMenuOpen = false;
        this.engineMenu.setVisible(false);
        this.help.setText(`${engine.label}: ${engine.description}`);
        try { localStorage.setItem('vehicle-lab-engine', type); }
        catch { /* The selected engine still applies until the page is reloaded. */ }
      });
      this.engineMenu.add(option);
      x += option.width + 6;
    }
    this.palette.add(this.engineMenu);
  }

  addPaletteAction(label, x, action) {
    const button = this.add.text(x, 38, label, {
      fontFamily: 'system-ui, sans-serif', fontSize: '15px', color: '#263f36',
      backgroundColor: '#fff9e9', padding: { x: 12, y: 7 },
    }).setInteractive({ useHandCursor: true }).setScrollFactor(0).setDepth(10);
    button.on('pointerdown', action);
    this.palette.add(button);
    return button;
  }

  addMoveStepButton(step, x) {
    const button = this.add.text(x, 130, `${step}`, {
      fontFamily: 'system-ui, sans-serif', fontSize: '14px', color: '#263f36',
      backgroundColor: step === this.moveStep ? '#e9bd50' : '#fff9e9',
      padding: { x: 9, y: 6 },
    }).setInteractive({ useHandCursor: true }).setScrollFactor(0).setDepth(10);
    button.on('pointerdown', () => {
      this.moveStep = step;
      this.moveStepButtons.forEach(item => item.setBackgroundColor(Number(item.text) === step ? '#e9bd50' : '#fff9e9'));
      this.help.setText(`Move step set to ${step} block${step === 1 ? '' : 's'}`);
    });
    return button;
  }

  addMoveButton(label, x, dx, dy) {
    const button = this.add.text(x, 130, label, {
      fontFamily: 'system-ui, sans-serif', fontSize: '16px', color: '#263f36',
      backgroundColor: '#fff9e9', padding: { x: 9, y: 5 },
    }).setInteractive({ useHandCursor: true }).setScrollFactor(0).setDepth(10);
    button.on('pointerdown', () => this.moveSelectedPart(dx, dy));
  }

  moveSelectedPart(dx, dy) {
    if (this.selectedPart === null) {
      this.help.setText('Click a part to select it before moving.');
      return;
    }
    const candidate = this.design.map(part => ({ ...part }));
    const part = candidate[this.selectedPart];
    part.x = Math.round((part.x + dx * this.moveStep) * 2) / 2;
    part.y = Math.round((part.y + dy * this.moveStep) * 2) / 2;
    const error = validateDesign(candidate);
    if (error) {
      this.help.setText(error);
      return;
    }
    this.design = candidate;
    this.history.record(this.design);
    this.registry.set('design', this.design.map(item => ({ ...item })));
    this.drawParts();
    this.updateHistoryButtons();
    this.help.setText(`Moved ${part.type} to ${part.x}, ${part.y}`);
  }

  restoreDesign(design) {
    if (!design) return;
    this.design = design;
    this.selectedPart = null;
    this.registry.set('design', this.design.map(part => ({ ...part })));
    this.drawParts();
    this.updateHistoryButtons();
  }

  updateHistoryButtons() {
    this.undoButton.setAlpha(this.history.canUndo ? 1 : 0.45);
    this.redoButton.setAlpha(this.history.canRedo ? 1 : 0.45);
  }

  rotateSelectedPart() {
    if (this.selectedPart === null) {
      this.help.setText('Click a part to select it before rotating.');
      return;
    }
    const candidate = this.design.map(part => ({ ...part }));
    const part = candidate[this.selectedPart];
    part.rotation = ((part.rotation ?? 0) + 90) % 360;
    const error = validateDesign(candidate);
    if (error) {
      this.help.setText(error);
      return;
    }
    this.design = candidate;
    this.history.record(this.design);
    this.registry.set('design', this.design.map(item => ({ ...item })));
    this.drawParts();
    this.updateHistoryButtons();
    this.help.setText(`Rotated ${part.type} to ${part.rotation}°`);
  }

  deleteSelectedPart() {
    if (this.selectedPart === null) {
      this.help.setText('Click a part to select it before deleting.');
      return;
    }
    const candidate = this.design.filter((_part, index) => index !== this.selectedPart);
    const error = validateDesign(candidate);
    if (error) {
      this.help.setText(error);
      return;
    }
    this.design = candidate;
    this.selectedPart = null;
    this.history.record(this.design);
    this.registry.set('design', this.design.map(part => ({ ...part })));
    this.drawParts();
    this.updateHistoryButtons();
  }

  drawParts() {
    this.partImages.clear(true, true);
    for (const [index, part] of this.design.entries()) {
      const x = this.origin.x + part.x * config.gridSize;
      const y = this.origin.y + part.y * config.gridSize;
      if (part.type === 'slope') {
        const slope = this.add.graphics().setPosition(x, y).setDepth(1);
        const vertices = slopeVertices(0, 0, config.gridSize, part.rotation ?? 0);
        slope.fillStyle(0xb46a3c).lineStyle(2, 0x704126).fillPoints(vertices, true).strokePoints(vertices, true);
        this.partImages.add(slope);
      } else {
        const size = part.type === 'wheel' ? config.wheelRadius * 2.04 : config.gridSize * 1.22;
        this.partImages.add(this.add.image(x, y, part.type)
          .setDisplaySize(size, size)
          .setRotation((part.rotation ?? 0) * Math.PI / 180));
      }
      if (index === this.selectedPart) this.drawSelection(part, x, y);
    }
    this.help.setText(`Click to add a ${this.selectedType} · Parts ${this.design.length}`);
  }

  drawSelection(part, x, y) {
    const marker = this.add.graphics().setPosition(x, y).setDepth(3);
    const half = config.gridSize / 2;
    marker.lineStyle(3, 0x3c9bdb);
    if (part.type === 'slope') {
      marker.strokePoints(slopeVertices(0, 0, config.gridSize, part.rotation ?? 0), true);
    } else if (part.type === 'wheel') {
      marker.strokeCircle(0, 0, config.wheelRadius + 4);
    } else {
      marker.strokeRect(-half, -half, config.gridSize, config.gridSize);
    }
    const angle = ((part.rotation ?? 0) - 90) * Math.PI / 180;
    const tip = { x: Math.cos(angle) * half, y: Math.sin(angle) * half };
    marker.lineBetween(0, 0, tip.x, tip.y);
    this.partImages.add(marker);
  }
}
