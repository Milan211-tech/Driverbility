import Phaser from 'phaser';
import { config } from '../config.js';
import { starterDesign } from '../vehicle/parts.js';
import { createVehicle, resetVehicle } from '../vehicle/createVehicle.js';
import { createTestTrack, trackWidth } from '../tracks/testTrack.js';
import { createCustomTrack } from '../tracks/customTrack.js';
import { vehicleFellBelowTrack } from '../tracks/trackSession.js';
import { drawHazards, getHazardStatus, vehicleTouchesHazard } from '../tracks/hazards.js';
import { drainGasWhileMoving, drawTrackPickup, getStartingGas, launchVehicleWithSpring, refillGas, resetPickupsForRespawn, vehicleTouchesPickup } from '../tracks/pickups.js';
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
    this.pickups = (track.pickups ?? []).map(pickup => {
      const visual = this.add.graphics().setDepth(2);
      drawTrackPickup(visual, pickup);
      return { ...pickup, visual, collected: false };
    });
    this.ghostUnlocked = false;
    this.ghostActive = false;
    this.springCount = 0;
    this.springHint = document.querySelector('#spring-hint');
    this.springHintText = document.querySelector('#spring-hint-text');
    this.springHint.hidden = true;
    this.events.once('shutdown', () => { this.springHint.hidden = true; });
    this.gasHint = document.querySelector('#gas-hint');
    this.gasHintText = document.querySelector('#gas-hint-text');
    this.gasHint.hidden = true;
    this.events.once('shutdown', () => { this.gasHint.hidden = true; });
    this.isTutorial = !design;
    this.gas = getStartingGas(this.isTutorial, this.registry.get('startingGas'));
    this.powerupStatus = this.add.text(18, 18, '', {
      fontFamily: 'system-ui, sans-serif', fontSize: '15px', fontStyle: 'bold',
      color: '#183d49', backgroundColor: '#e8ffffdc', padding: { x: 10, y: 7 },
    }).setScrollFactor(0).setDepth(20);
    this.tutorialHelp = this.isTutorial ? this.add.text(18, 58,
      'Tutorial: A/D or arrows drive; Space brakes; R resets.\nSpring: collect it to store, then press C to jump.\nGhost: collect it; G toggles invincibility.\nFuel drains while moving. Gas cans: press F for 50%.\nTutorial starts at 100%.', {
        fontFamily: 'system-ui, sans-serif', fontSize: '12px', color: '#263f36',
        backgroundColor: '#fff9e9e8', padding: { x: 10, y: 8 },
      }).setScrollFactor(0).setDepth(20) : null;
    this.hazardGraphics = track.hazardGraphics ?? this.add.graphics().setVisible(false);
    this.hazardCooldownUntil = 0;
    this.hazardMessage = this.add.text(18, config.height - 110, '', {
      fontFamily: 'system-ui, sans-serif', fontSize: '18px', fontStyle: 'bold',
      color: '#fff9e9', backgroundColor: '#a32e3e', padding: { x: 12, y: 8 },
    }).setScrollFactor(0).setDepth(20).setVisible(false);
    this.vehicle = createVehicle(this, this.registry.get('design') ?? starterDesign);
    this.art = createVehicleArt(this, this.vehicle);
    this.keys = this.input.keyboard.addKeys({ left: 'A', right: 'D', arrowLeft: 'LEFT', arrowRight: 'RIGHT', brake: 'SPACE', reset: 'R', ghost: 'G', spring: 'C', refuel: 'F' }, false);
    this.cameras.main.setBounds(0, -240, this.trackWidth, track.height ?? 840);
    updateVehicleArt(this.art, this.vehicle);
    this.updatePowerupStatus();
  }

  update(time, delta) {
    const { Body } = Phaser.Physics.Matter.Matter;
    if (Phaser.Input.Keyboard.JustDown(this.keys.reset)) { this.scene.restart(); return; }
    const { chassis, wheels } = this.vehicle;
    const engine = config.engines[this.registry.get('engineType')] ?? config.engines.standard;
    if (vehicleFellBelowTrack(this.vehicle, this.fallY)) {
      resetVehicle(this.vehicle, Body);
      resetPickupsForRespawn(this.pickups);
      this.hazardCooldownUntil = time + 1200;
      this.hazardMessageUntil = time + 1800;
      this.hazardMessage.setText('Fell off the track! Back to the start.').setVisible(true);
    }
    this.collectPickups();
    if (Phaser.Input.Keyboard.JustDown(this.keys.spring)) this.useSpring();
    if (Phaser.Input.Keyboard.JustDown(this.keys.ghost)) {
      if (this.ghostActive) this.ghostActive = false;
      else if (this.ghostUnlocked && this.gas > 0) this.ghostActive = true;
    }
    if (this.ghostActive) {
      this.gas = Math.max(0, this.gas - config.powerups.ghostGasUsePerSecond * delta / 1000);
      if (this.gas === 0) this.ghostActive = false;
    }
    this.gas = drainGasWhileMoving(this.gas, delta, chassis.speed, engine.driveGasUsePerSecond);
    if (this.gas === 0) this.ghostActive = false;
    drawHazards(this.hazardGraphics, this.hazards, time);
    if (time >= this.hazardMessageUntil) this.hazardMessage.setVisible(false);
    if (!this.ghostActive && time >= this.hazardCooldownUntil) {
      const hazard = this.hazards.find(item => getHazardStatus(item, time).active && vehicleTouchesHazard(this.vehicle, item));
      if (hazard) {
        resetVehicle(this.vehicle, Body);
        resetPickupsForRespawn(this.pickups);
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
        wheel.angularVelocity + direction * engine.motorAcceleration * Math.min(delta, 33) / 16.67,
        -engine.maxWheelSpeed, engine.maxWheelSpeed,
      ));
    }
    this.cameras.main.centerOn(chassis.position.x + 180, Math.min(350, chassis.position.y - 100));
    updateVehicleArt(this.art, this.vehicle);
    this.updatePowerupStatus();
  }

  updateSpringHint() {
    this.springHintText.textContent = `Use Spring (${this.springCount})`;
    this.springHint.hidden = this.springCount === 0;
  }

  useSpring() {
    if (this.springCount === 0) return;
    const { Body } = Phaser.Physics.Matter.Matter;
    launchVehicleWithSpring(this.vehicle, Body);
    this.springCount -= 1;
    this.updateSpringHint();
    this.hazardMessage.setText('Spring used! Jump!').setVisible(true);
    this.hazardMessageUntil = this.time.now + 1100;
  }

  collectPickups() {
    let refuelPressed = Phaser.Input.Keyboard.JustDown(this.keys.refuel);
    for (const pickup of this.pickups) {
      if (pickup.collected || !vehicleTouchesPickup(this.vehicle, pickup)) continue;
      if (pickup.type === 'gas') {
        if (this.gas >= config.powerups.maxGas) {
          if (refuelPressed) {
            this.hazardMessage.setText('Tank is already full.').setVisible(true);
            this.hazardMessageUntil = this.time.now + 1100;
          }
          refuelPressed = false;
          continue;
        }
        if (!refuelPressed) continue;
        refuelPressed = false;
      }
      pickup.collected = true;
      pickup.visual.setVisible(false);
      if (pickup.type === 'spring') {
        this.springCount += 1;
        this.updateSpringHint();
        this.hazardMessage.setText(`Spring stored (${this.springCount}). Press C when ready.`).setVisible(true);
        this.hazardMessageUntil = this.time.now + 1100;
      } else if (pickup.type === 'ghost') {
        this.ghostUnlocked = true;
        this.gas = Math.min(config.powerups.maxGas, this.gas + config.powerups.ghostPickupGas);
      } else {
        this.gas = refillGas(this.gas);
        this.hazardMessage.setText(`Refueled to ${Math.floor(this.gas)}%.`).setVisible(true);
        this.hazardMessageUntil = this.time.now + 1100;
      }
    }
    const gasCanNearby = this.pickups.some(pickup => !pickup.collected && pickup.type === 'gas'
      && vehicleTouchesPickup(this.vehicle, pickup));
    this.gasHintText.textContent = this.gas >= config.powerups.maxGas ? 'Tank full' : 'Refuel +50%';
    this.gasHint.hidden = !gasCanNearby;
  }

  updatePowerupStatus() {
    const device = this.ghostUnlocked ? (this.ghostActive ? 'ACTIVE' : 'ready') : 'find the ghost device';
    this.powerupStatus.setText(`Ghost ${device} · Gas ${Math.floor(this.gas)}% · G to use`);
  }
}
