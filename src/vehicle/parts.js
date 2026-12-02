// Vehicle designs use grid cells relative to a fixed origin.
// Wheels attach beneath the nearest frame. Starter parts use zero rotation.
export const parts = {
  frame: { color: 0xffc857 },
  slope: { color: 0xb46a3c },
  wheel: { color: 0x18202d },
  booster: { color: 0xfe795d },
};

export function slopeVertices(x, y, size, rotation = 0) {
  const half = size / 2;
  const angle = rotation * Math.PI / 180;
  const cos = Math.cos(angle), sin = Math.sin(angle);
  return [
    { x: -half, y: half },
    { x: half, y: half },
    { x: half, y: -half },
  ].map(vertex => ({
    x: x + vertex.x * cos - vertex.y * sin,
    y: y + vertex.x * sin + vertex.y * cos,
  }));
}

export const starterDesign = [
  { type: 'frame', x: -1, y: 0, rotation: 0 },
  { type: 'frame', x: 0, y: 0, rotation: 0 },
  { type: 'frame', x: 1, y: 0, rotation: 0 },
  { type: 'wheel', x: -1, y: 1, rotation: 0 },
  { type: 'wheel', x: 1, y: 1, rotation: 0 },
];
