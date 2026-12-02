// Vehicle designs use grid cells relative to a fixed origin.
// Wheels attach beneath the nearest frame. Starter parts use zero rotation.
export const parts = {
  frame: { color: 0xffc857 },
  wheel: { color: 0x18202d },
  booster: { color: 0xfe795d },
};

export const starterDesign = [
  { type: 'frame', x: -1, y: 0, rotation: 0 },
  { type: 'frame', x: 0, y: 0, rotation: 0 },
  { type: 'frame', x: 1, y: 0, rotation: 0 },
  { type: 'wheel', x: -1, y: 1, rotation: 0 },
  { type: 'wheel', x: 1, y: 1, rotation: 0 },
];
