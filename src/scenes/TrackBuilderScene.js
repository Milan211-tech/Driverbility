import Phaser from 'phaser';
import { config } from '../config.js';
import { addEditorZoom } from './editorZoom.js';
import { drawCustomSection } from '../tracks/customTrack.js';
import { activateCustomTrack } from '../tracks/trackSession.js';

export class TrackBuilderScene extends Phaser.Scene {
  constructor() { super('TrackBuilder'); }

  create() {
    this.cameras.main.setBackgroundColor('#eee8da');
    const savedDesign = this.registry.get('trackDesign');
    this.design = (savedDesign ?? []).map(section => ({ ...section }));
    if (savedDesign === undefined) this.registry.set('trackDesign', []);
    this.selectedType = 'platform';
    this.placeMenuOpen = false;
    this.selectedIndex = null;
    this.toolButtons = new Map();
    this.origin = { x: 0, y: 0 };
    this.cameras.main.setBounds(0, 0, config.trackEditorWidth, config.trackEditorHeight);
    this.panKeys = this.input.keyboard.addKeys({ left: 'LEFT', right: 'RIGHT', up: 'UP', down: 'DOWN' }, false);
    this.grid = this.add.graphics();
    this.graphics = this.add.graphics();
    const resize = ({ width, height }) => {
      this.grid.clear().lineStyle(1, 0xd8d1c0);
      for (let x = 0; x < config.trackEditorWidth; x += config.gridSize) this.grid.lineBetween(x, 0, x, config.trackEditorHeight);
      for (let y = 0; y < config.trackEditorHeight; y += config.gridSize) this.grid.lineBetween(0, y, config.trackEditorWidth, y);
      this.drawSections();
    };
    resize(this.scale.gameSize);
    this.scale.on('resize', resize);
    this.events.once('shutdown', () => this.scale.off('resize', resize));

    this.add.text(180, 10, 'Choose a track piece, then click the grid to place it:', {
      fontFamily: 'system-ui, sans-serif', fontSize: '15px', color: '#263f36',
      backgroundColor: '#fff9e9', padding: { x: 8, y: 7 },
    }).setScrollFactor(0).setDepth(10);
    this.palette = this.add.container(180, 10).setScrollFactor(0);
    this.addPlaceSelector([
      { label: 'Platform', type: 'platform' },
      { label: 'Ramp', type: 'ramp' },
      { label: 'Spring', type: 'spring' },
      { label: 'Ghost', type: 'ghost' },
      { label: 'Gas Can', type: 'gas' },
    ]);
    this.addActionButton('Delete', 160, () => this.deleteSelected());
    this.addActionButton('Use Test Track', 245, () => this.useTestTrack());
    this.addActionButton('Test My Track', 405, () => this.testTrack());
    this.status = this.add.text(180, 126, '', {
      fontFamily: 'system-ui, sans-serif', fontSize: '14px', color: '#263f36',
      backgroundColor: '#fff9e9', padding: { x: 8, y: 6 },
    }).setScrollFactor(0).setDepth(10);
    this.searchInput = document.querySelector('#object-search');
    this.filterTools = () => {
      const query = this.searchInput.value.trim().toLowerCase();
      for (const [type, button] of this.toolButtons) button.setVisible(type.includes(query));
      this.placeMenu.setVisible(this.placeMenuOpen || query.length > 0);
    };
    this.searchInput.addEventListener('input', this.filterTools);
    this.events.once('shutdown', () => this.searchInput.removeEventListener('input', this.filterTools));
    this.filterTools();
    this.input.on('pointerdown', pointer => {
      if (pointer.button !== 0 || pointer.y < 160) return;
      const nearest = this.design.reduce((best, section, index) => {
        const x = section.x * config.gridSize + config.gridSize / 2;
        const y = section.y * config.gridSize + config.gridSize / 2;
        const distance = Phaser.Math.Distance.Between(pointer.worldX, pointer.worldY, x, y);
        return distance < best.distance ? { index, distance } : best;
      }, { index: -1, distance: config.gridSize * 0.6 });
      if (nearest.index !== -1) {
        this.selectedIndex = nearest.index;
        this.registry.set('curveTrackIndex', nearest.index);
        this.drawSections();
        this.status.setText(`Selected ${this.design[nearest.index].type}`);
        return;
      }
      const x = Math.round((pointer.worldX - config.gridSize / 2) / config.gridSize);
      const y = Math.round((pointer.worldY - config.gridSize / 2) / config.gridSize);
      if (x < 0 || x > 84 || y < 4 || y > 39) return;
      if (this.design.some(section => section.x === x && section.y === y)) {
        this.status.setText('A track piece is already there.');
        return;
      }
      if (this.design.length >= 60) {
        this.status.setText('This track is full. Delete a piece to add another.');
        return;
      }
      this.design.push({ type: this.selectedType, x, y, ...(this.selectedType === 'ramp' ? { curve: 0 } : {}) });
      this.selectedIndex = this.design.length - 1;
      this.registry.set('curveTrackIndex', this.selectedIndex);
      this.saveDesign();
      this.drawSections();
    });
    this.events.once('shutdown', () => this.input.off('pointerdown'));
    this.drawSections();
    this.status.setText(`Track pieces: ${this.design.length} · Arrow keys pan · Start pad included`);
    addEditorZoom(this);
  }

  addPlaceSelector(options) {
    const style = {
      fontFamily: 'system-ui, sans-serif', fontSize: '15px', color: '#263f36',
      backgroundColor: '#fff9e9', padding: { x: 12, y: 7 },
    };
    this.placeButton = this.add.text(0, 38, 'Place: Platform ▾', style)
      .setFixedSize(150, 34).setInteractive({ useHandCursor: true }).setScrollFactor(0).setDepth(10);
    this.placeButton.on('pointerdown', () => {
      this.placeMenuOpen = !this.placeMenuOpen;
      this.filterTools();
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
        for (const [optionType, button] of this.toolButtons) {
          button.setBackgroundColor(optionType === type ? '#e9bd50' : '#fff9e9');
        }
        this.placeMenuOpen = false;
        this.filterTools();
        this.status.setText(`${label} selected`);
      });
      this.placeMenu.add(option);
      this.toolButtons.set(type, option);
      x += option.width + 6;
    }
    this.palette.add(this.placeMenu);
  }

  addActionButton(label, x, action) {
    const button = this.add.text(x, 38, label, {
      fontFamily: 'system-ui, sans-serif', fontSize: '15px', color: '#263f36',
      backgroundColor: '#fff9e9', padding: { x: 12, y: 7 },
    }).setInteractive({ useHandCursor: true }).setScrollFactor(0).setDepth(10);
    button.on('pointerdown', action);
    this.palette.add(button);
  }

  deleteSelected() {
    if (this.selectedIndex === null) {
      this.status.setText('Click a piece to select it before deleting.');
      return;
    }
    this.design.splice(this.selectedIndex, 1);
    this.selectedIndex = null;
    this.registry.remove('curveTrackIndex');
    this.saveDesign();
    this.drawSections();
  }

  useTestTrack() {
    this.registry.remove('activeTrackDesign');
    this.status.setText('Drive now uses the original test track.');
  }

  testTrack() {
    this.saveDesign();
    if (!activateCustomTrack(this.registry)) {
      this.status.setText('Add at least one track piece before testing.');
      return;
    }
    document.querySelector('#drive').click();
  }

  saveDesign() {
    this.registry.set('trackDesign', this.design.map(section => ({ ...section })));
  }

  drawSections() {
    this.graphics.clear();
    this.graphics.fillStyle(config.trackColor);
    this.graphics.fillRect(20, 540, 440, 40);
    this.graphics.fillStyle(0xe9b86c);
    this.graphics.fillRect(20, 540, 440, 5);
    this.design.forEach((section, index) => {
      drawCustomSection(this.graphics, section, index === this.selectedIndex ? 0x4ca3dd : config.trackColor);
    });
    this.status?.setText(`Track pieces: ${this.design.length} · Arrow keys pan · Start pad included`);
  }

  update(_time, delta) {
    const camera = this.cameras.main;
    const distance = config.trackEditorPanSpeed * delta / 1000 / camera.zoom;
    camera.scrollX += (Number(this.panKeys.right.isDown) - Number(this.panKeys.left.isDown)) * distance;
    camera.scrollY += (Number(this.panKeys.down.isDown) - Number(this.panKeys.up.isDown)) * distance;
  }
}
