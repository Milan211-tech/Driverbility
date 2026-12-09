// Pure helpers: no browser or physics engine needed here.
export function validateDesign(design) {
  if (!Array.isArray(design) || design.length === 0 || design.length > 60) {
    return 'Use between 1 and 60 parts.';
  }
  const cells = new Set();
  for (const part of design) {
    if (!part || !['frame', 'slope', 'wheel'].includes(part.type)) return 'Only frames, slopes and wheels work in the starter.';
    if (![part.x, part.y].every(value => Number.isFinite(value) && Number.isInteger(value * 2)) || Math.abs(part.x) > 12 || Math.abs(part.y) > 8) return 'Parts must use half-block positions within the workshop.';
    if (part.rotation !== undefined && ![0, 90, 180, 270].includes(part.rotation)) return 'Rotate parts in quarter turns.';
    const key = `${part.x},${part.y}`;
    if (cells.has(key)) return 'Two parts cannot occupy the same cell.';
    cells.add(key);
  }
  const frames = design.filter(part => part.type === 'frame');
  if (!frames.length) return 'Add at least one frame.';
  const structure = design.filter(part => part.type === 'frame' || part.type === 'slope');
  const connected = new Set([`${structure[0].x},${structure[0].y}`]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const part of structure) {
      const key = `${part.x},${part.y}`;
      if (connected.has(key)) continue;
      if (structure.some(other => connected.has(`${other.x},${other.y}`)
        && ((Math.abs(part.x - other.x) === 1 && Math.abs(part.y - other.y) < 1)
          || (Math.abs(part.y - other.y) === 1 && Math.abs(part.x - other.x) < 1)))) {
        connected.add(key);
        changed = true;
      }
    }
  }
  if (connected.size !== structure.length) return 'Connect every frame and slope edge-to-edge.';
  for (const wheel of design.filter(part => part.type === 'wheel')) {
    if (!frames.some(frame => frame.x === wheel.x && frame.y === wheel.y - 1)) return 'Place each wheel one cell below a frame.';
  }
  return null;
}
