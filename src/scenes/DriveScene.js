import Phaser from 'phaser';
import { config } from '../config.js';
import { starterDesign } from '../vehicle/parts.js';
import { createVehicle, resetVehicle } from '../vehicle/createVehicle.js';
import { createTestTrack, trackWidth } from '../tracks/testTrack.js';
import { createCustomTrack } from '../tracks/customTrack.js';
import { vehicleFellBelowTrack } from '../tracks/trackSession.js';
import { drawHazards, getHazardStatus, vehicleTouchesHazard } from '../tracks/hazards.js';
import { loadVehicleArt, createVehicleArt, updateVehicleArt } from '../vehicle/vehicleArt.js';

export class DriveScene extends Phaser.Scene {
  constructor() { super('Drive'); }

  preload() { loadVehicleArt(this); }

  create() {
    const background = this.add.image(0, 0, 'desert-background').setScrollFactor(0);
    // Keep the same visible world height on any window size, without stretching physics.
    const resize = ({ width, height }) => {
      const zoom = height / config.height;
      this.cameras.main.setZoom(zoom);
      background.setPosition(width / 2, height / 2).setDisplaySize(width / zoom, height / zoom);
    };
    resize(this.scale.gameSize);
    this.scale.on('resize', resize);
    this.events.once('shutdown', () => this.scale.off('resize', resize));
    const design = this.registry.get('activeTrackDesign');
    const track = design ? createCustomTrack(this, design) : createTestTrack(this);
    this.trackWidth = track.width ?? trackWidth;
    this.fallY = (track.height ?? 840) + config.height / 2;
    this.hazards = track.hazards ?? [];
    this.hazardGraphics = track.hazardGraphics ?? this.add.graphics().setVisible(false);
    this.hazardCooldownUntil = 0;
    this.hazardMessage = this.add.text(18, config.height - 110, '', {
      fontFamily: 'system-ui, sans-serif', fontSize: '18px', fontStyle: 'bold',
      color: '#fff9e9', backgroundColor: '#a32e3e', padding: { x: 12, y: 8 },
    }).setScrollFactor(0).setDepth(20).setVisible(false);
    this.vehicle = createVehicle(this, this.registry.get('design') ?? starterDesign);
    this.art = createVehicleArt(this, this.vehicle);
    this.keys = this.input.keyboard.addKeys({ left: 'A', right: 'D', arrowLeft: 'LEFT', arrowRight: 'RIGHT', brake: 'SPACE', reset: 'R' }, false);
    this.cameras.main.setBounds(0, -240, this.trackWidth, track.height ?? 840);
    updateVehicleArt(this.art, this.vehicle);
  }

  update(time, delta) {
    const { Body } = Phaser.Physics.Matter.Matter;
    if (Phaser.Input.Keyboard.JustDown(this.keys.reset)) { this.scene.restart(); return; }
    const { chassis, wheels } = this.vehicle;
    if (vehicleFellBelowTrack(this.vehicle, this.fallY)) {
      resetVehicle(this.vehicle, Body);
      this.hazardCooldownUntil = time + 1200;
      this.hazardMessageUntil = time + 1800;
      this.hazardMessage.setText('Fell off the track! Back to the start.').setVisible(true);
    }
    drawHazards(this.hazardGraphics, this.hazards, time);
    if (time >= this.hazardMessageUntil) this.hazardMessage.setVisible(false);
    if (time >= this.hazardCooldownUntil) {
      const hazard = this.hazards.find(item => getHazardStatus(item, time).active && vehicleTouchesHazard(this.vehicle, item));
      if (hazard) {
        resetVehicle(this.vehicle, Body);
        this.hazardCooldownUntil = time + 1200;
        this.hazardMessageUntil = time + 1400;
        this.hazardMessage.setText(hazard.type === 'laser' ? 'Laser hit! Back to the start.' : 'Lightning strike! Back to the start.').setVisible(true);
      }
    }
    const direction = Number(this.keys.right.isDown || this.keys.arrowRight.isDown)
      - Number(this.keys.left.isDown || this.keys.arrowLeft.isDown);
    for (const wheel of wheels) {
      if (this.keys.brake.isDown) Body.setAngularVelocity(wheel, wheel.angularVelocity * config.brakeStrength);
      else if (direction) Body.setAngularVelocity(wheel, Phaser.Math.Clamp(
        wheel.angularVelocity + direction * config.motorAcceleration * Math.min(delta, 33) / 16.67,
        -config.maxWheelSpeed, config.maxWheelSpeed,
      ));
    }
    this.cameras.main.centerOn(chassis.position.x + 180, Math.min(350, chassis.position.y - 100));
    updateVehicleArt(this.art, this.vehicle);
  }
}
