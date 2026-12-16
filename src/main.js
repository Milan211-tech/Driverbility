import Phaser from 'phaser';
import './style.css';
import { config } from './config.js';
import { DriveScene } from './scenes/DriveScene.js';
import { WorkshopScene } from './scenes/WorkshopScene.js';
import { TrackBuilderScene } from './scenes/TrackBuilderScene.js';
import { CurveEditorScene } from './scenes/CurveEditorScene.js';
import { starterDesign } from './vehicle/parts.js';
import { deleteGarageCar, listGarageCars, saveGarageCar } from './vehicle/garage.js';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: config.width,
  height: config.height,
  backgroundColor: '#e8eee6',
  physics: { default: 'matter', matter: { gravity: { y: config.gravity }, enableSleeping: false, positionIterations: 10, velocityIterations: 8 } },
  scale: { mode: Phaser.Scale.RESIZE },
  scene: [DriveScene, WorkshopScene, TrackBuilderScene, CurveEditorScene],
});

let activeScene = 'Drive';
const gameMenu = document.querySelector('#game-menu');
const menuToggle = document.querySelector('#menu-toggle');
const garageName = document.querySelector('#garage-name');
const garageCars = document.querySelector('#garage-cars');
const garageStatus = document.querySelector('#garage-status');
const startingGas = document.querySelector('#starting-gas');
const startingGasValue = document.querySelector('#starting-gas-value');
const engineType = document.querySelector('#engine-type');

try {
  const savedStartingGas = Number(localStorage.getItem('vehicle-lab-starting-gas'));
  if (Number.isFinite(savedStartingGas) && localStorage.getItem('vehicle-lab-starting-gas') !== null) {
    startingGas.value = String(Math.max(0, Math.min(config.powerups.maxGas, savedStartingGas)));
  }
} catch { /* Use the default if browser storage is unavailable. */ }

try {
  const savedEngine = localStorage.getItem('vehicle-lab-engine');
  if (config.engines[savedEngine]) engineType.value = savedEngine;
} catch { /* Use the default engine if browser storage is unavailable. */ }

function updateEngineType() {
  game.registry.set('engineType', engineType.value);
}

updateEngineType();
engineType.addEventListener('change', () => {
  updateEngineType();
  try { localStorage.setItem('vehicle-lab-engine', engineType.value); }
  catch { /* The selected engine still applies until the page is reloaded. */ }
});

function updateStartingGas() {
  const value = Number(startingGas.value);
  startingGasValue.value = `${value}%`;
  game.registry.set('startingGas', value);
}

updateStartingGas();
startingGas.addEventListener('input', () => {
  updateStartingGas();
  try { localStorage.setItem('vehicle-lab-starting-gas', startingGas.value); }
  catch { /* The selected value still applies until the page is reloaded. */ }
});

function renderGarage() {
  garageCars.replaceChildren();
  for (const car of listGarageCars()) {
    const row = document.createElement('li');
    const label = document.createElement('span');
    label.textContent = `${car.name} · ${car.design.length} parts`;
    const load = document.createElement('button');
    load.type = 'button';
    load.textContent = 'Load';
    load.setAttribute('aria-label', `Load ${car.name} in Workshop`);
    load.onclick = () => {
      game.registry.set('design', car.design.map(part => ({ ...part })));
      if (activeScene === 'Workshop') game.scene.restart('Workshop');
      else switchScene('Workshop');
      garageStatus.textContent = `${car.name} loaded in Workshop.`;
    };
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = 'Delete';
    remove.setAttribute('aria-label', `Delete ${car.name}`);
    remove.onclick = () => {
      try {
        deleteGarageCar(car.id);
        renderGarage();
        garageStatus.textContent = `${car.name} deleted.`;
      } catch {
        garageStatus.textContent = 'Could not update the garage in this browser.';
      }
    };
    row.append(label, load, remove);
    garageCars.append(row);
  }
}

document.querySelector('#garage-save').onclick = () => {
  try {
    const design = game.registry.get('design') ?? starterDesign;
    const car = saveGarageCar(design, garageName.value);
    garageName.value = '';
    garageName.placeholder = `Car ${car.id + 1}`;
    renderGarage();
    garageStatus.textContent = `${car.name} saved in this browser.`;
  } catch (error) {
    garageStatus.textContent = error.message || 'Could not save this car in the garage.';
  }
};
renderGarage();

menuToggle.onclick = () => {
  const isOpen = gameMenu.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', String(isOpen));
  menuToggle.setAttribute('aria-label', isOpen ? 'Close game menu' : 'Open game menu');
};

function switchScene(key) {
  // Return keyboard input to the game: Space must brake, not click a focused tab.
  document.querySelector('#game').focus({ preventScroll: true });
  const search = document.querySelector('#object-search');
  const searchable = key === 'Workshop' || key === 'TrackBuilder' || key === 'CurveEditor';
  search.style.display = searchable ? 'block' : 'none';
  search.placeholder = key === 'TrackBuilder' ? 'Search track pieces' : key === 'CurveEditor' ? 'Search ramps' : 'Search parts';
  if (key === activeScene) return;
  game.scene.stop(activeScene);
  game.scene.start(key);
  activeScene = key;
  for (const [id, scene] of [['drive', 'Drive'], ['workshop', 'Workshop'], ['tracks', 'TrackBuilder'], ['curves', 'CurveEditor']]) {
    const button = document.querySelector(`#${id}`);
    button.setAttribute('aria-pressed', String(key === scene));
  }
  document.querySelector('#status').textContent = key === 'Drive'
    ? 'Take the buggy for a test drive, or open a workshop.'
    : key === 'Workshop' ? 'Your vehicle workshop is ready.'
      : key === 'TrackBuilder' ? 'Build and test a custom track.' : 'Adjust the selected ramp curve.';
}

document.querySelector('#drive').onclick = () => switchScene('Drive');
document.querySelector('#workshop').onclick = () => switchScene('Workshop');
document.querySelector('#tracks').onclick = () => switchScene('TrackBuilder');
document.querySelector('#curves').onclick = () => switchScene('CurveEditor');
// Prevent page scrolling while driving, but preserve normal keyboard navigation elsewhere.
document.querySelector('#game').addEventListener('keydown', event => {
  if (['ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
  if (event.key === 'Escape') event.currentTarget.blur();
});
