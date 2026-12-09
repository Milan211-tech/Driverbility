import Phaser from 'phaser';
import './style.css';
import { config } from './config.js';
import { DriveScene } from './scenes/DriveScene.js';
import { WorkshopScene } from './scenes/WorkshopScene.js';
import { TrackBuilderScene } from './scenes/TrackBuilderScene.js';
import { CurveEditorScene } from './scenes/CurveEditorScene.js';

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
