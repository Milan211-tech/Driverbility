function copyDesign(design) {
  return design.map(part => ({ ...part }));
}

export function createDesignHistory(initialDesign, limit) {
  const maxSnapshots = Math.max(1, Math.floor(limit));
  let snapshots = [copyDesign(initialDesign)];
  let cursor = 0;

  return {
    get canUndo() { return cursor > 0; },
    get canRedo() { return cursor < snapshots.length - 1; },
    record(design) {
      snapshots = snapshots.slice(0, cursor + 1);
      snapshots.push(copyDesign(design));
      if (snapshots.length > maxSnapshots) snapshots.shift();
      cursor = snapshots.length - 1;
    },
    undo() {
      if (cursor === 0) return null;
      cursor -= 1;
      return copyDesign(snapshots[cursor]);
    },
    redo() {
      if (cursor >= snapshots.length - 1) return null;
      cursor += 1;
      return copyDesign(snapshots[cursor]);
    },
  };
}
