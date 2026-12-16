import { config } from '../config.js';

export function clampEditorZoom(zoom) {
  return Math.min(config.editorZoom.max, Math.max(config.editorZoom.min, zoom));
}

export function addEditorZoom(scene) {
  const camera = scene.cameras.main;
  const anchors = new Map();
  const captureUi = () => {
    for (const object of scene.children.list) {
      const fixed = object.scrollFactorX === 0 && object.scrollFactorY === 0;
      if (fixed && !anchors.has(object)) anchors.set(object, { x: object.x, y: object.y, scaleX: object.scaleX, scaleY: object.scaleY });
    }
  };
  const stabilizeUi = () => {
    const centerX = scene.scale.width / 2;
    const centerY = scene.scale.height / 2;
    for (const [object, anchor] of anchors) {
      object.setPosition(centerX + (anchor.x - centerX) / camera.zoom, centerY + (anchor.y - centerY) / camera.zoom);
      object.setScale(anchor.scaleX / camera.zoom, anchor.scaleY / camera.zoom);
    }
  };
  const style = {
    fontFamily: 'system-ui, sans-serif', fontSize: '14px', color: '#263f36',
    backgroundColor: '#fff9e9', padding: { x: 10, y: 7 },
  };
  const out = scene.add.text(0, 38, '−', style).setInteractive({ useHandCursor: true }).setScrollFactor(0).setDepth(20);
  const reset = scene.add.text(0, 38, '100%', style).setInteractive({ useHandCursor: true }).setScrollFactor(0).setDepth(20);
  const into = scene.add.text(0, 38, '+', style).setInteractive({ useHandCursor: true }).setScrollFactor(0).setDepth(20);
  const arrange = ({ width, height }) => {
    const bottom = height - 52;
    out.setPosition(width - 180, bottom);
    reset.setPosition(width - 125, bottom);
    into.setPosition(width - 55, bottom);
    captureUi();
    for (const button of [out, reset, into]) anchors.set(button, { x: button.x, y: button.y, scaleX: 1, scaleY: 1 });
    stabilizeUi();
  };
  const setZoom = zoom => {
    camera.setZoom(clampEditorZoom(zoom));
    reset.setText(`${Math.round(camera.zoom * 100)}%`);
    stabilizeUi();
  };
  out.on('pointerdown', () => setZoom(camera.zoom - config.editorZoom.step));
  into.on('pointerdown', () => setZoom(camera.zoom + config.editorZoom.step));
  reset.on('pointerdown', () => setZoom(1));
  const wheel = (pointer, _objects, deltaX, deltaY) => {
    const event = pointer.event;
    if (event?.ctrlKey || event?.metaKey) {
      setZoom(camera.zoom + (deltaY < 0 ? config.editorZoom.step : -config.editorZoom.step));
      return;
    }
    const horizontal = deltaX || (event?.shiftKey ? deltaY : 0);
    const vertical = event?.shiftKey ? 0 : deltaY;
    camera.scrollX += horizontal / camera.zoom;
    camera.scrollY += vertical / camera.zoom;
  };
  scene.input.on('wheel', wheel);
  arrange(scene.scale.gameSize);
  scene.scale.on('resize', arrange);
  captureUi();
  stabilizeUi();
  scene.events.once('shutdown', () => {
    scene.input.off('wheel', wheel);
    scene.scale.off('resize', arrange);
  });
}
