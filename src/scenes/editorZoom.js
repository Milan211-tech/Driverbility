import { config } from '../config.js';

export function clampEditorZoom(zoom) {
  return Math.min(config.editorZoom.max, Math.max(config.editorZoom.min, zoom));
}

export function addEditorZoom(scene) {
  const camera = scene.cameras.main;
  const style = {
    fontFamily: 'system-ui, sans-serif', fontSize: '14px', color: '#263f36',
    backgroundColor: '#fff9e9', padding: { x: 10, y: 7 },
  };
  const out = scene.add.text(0, 38, '−', style).setInteractive({ useHandCursor: true }).setScrollFactor(0).setDepth(20);
  const reset = scene.add.text(0, 38, '100%', style).setInteractive({ useHandCursor: true }).setScrollFactor(0).setDepth(20);
  const into = scene.add.text(0, 38, '+', style).setInteractive({ useHandCursor: true }).setScrollFactor(0).setDepth(20);
  const arrange = ({ width }) => {
    out.setX(width - 180);
    reset.setX(width - 125);
    into.setX(width - 55);
  };
  const setZoom = zoom => {
    camera.setZoom(clampEditorZoom(zoom));
    reset.setText(`${Math.round(camera.zoom * 100)}%`);
  };
  out.on('pointerdown', () => setZoom(camera.zoom - config.editorZoom.step));
  into.on('pointerdown', () => setZoom(camera.zoom + config.editorZoom.step));
  reset.on('pointerdown', () => setZoom(1));
  const wheel = (_pointer, _objects, _deltaX, deltaY) => {
    setZoom(camera.zoom + (deltaY < 0 ? config.editorZoom.step : -config.editorZoom.step));
  };
  scene.input.on('wheel', wheel);
  arrange(scene.scale.gameSize);
  scene.scale.on('resize', arrange);
  scene.events.once('shutdown', () => {
    scene.input.off('wheel', wheel);
    scene.scale.off('resize', arrange);
  });
}
