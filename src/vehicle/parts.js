// Vehicle designs use grid cells relative to a fixed origin.
// Wheels attach beneath the nearest frame. Starter parts use zero rotation.
export const parts = {
  frame: { color: 0xffc857 },
  slope: { color: 0xb46a3c },
  wheel: { color: 0x18202d },
  booster: { color: 0xfe795d },
};

export function slopeVertices(x, y, size) {
  const half = size / 2;
  return [
    { x: x - half, y: y + half },
    { x: x + half, y: y + half },
    { x: x + half, y: y - half },
  ];
}

export const starterDesign = [
  { type: 'frame', x: -1, y: 0, rotation: 0 },
  { type: 'frame', x: 0, y: 0, rotation: 0 },
  { type: 'frame', x: 1, y: 0, rotation: 0 },
  { type: 'wheel', x: -1, y: 1, rotation: 0 },
  { type: 'wheel', x: 1, y: 1, rotation: 0 },
];
