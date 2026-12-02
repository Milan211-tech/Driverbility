import test from 'node:test';
import assert from 'node:assert/strict';
import { createDesignHistory } from '../src/vehicle/designHistory.js';

test('history snapshots are independent of later edits and returned values', () => {
  const design = [{ type: 'frame', x: 0, y: 0, rotation: 0 }];
  const history = createDesignHistory(design, 5);
  design[0].x = 4;
  history.record(design);
  const undone = history.undo();
  assert.equal(undone[0].x, 0);
  undone[0].x = 8;
  assert.equal(history.redo()[0].x, 4);
});

test('history is capped and new edits discard the redo branch', () => {
  const history = createDesignHistory([], 3);
  history.record([{ type: 'frame', x: 1, y: 0 }]);
  history.record([{ type: 'frame', x: 2, y: 0 }]);
  history.record([{ type: 'frame', x: 3, y: 0 }]);
  assert.equal(history.undo()[0].x, 2);
  assert.equal(history.undo()[0].x, 1);
  assert.equal(history.undo(), null);
  history.record([{ type: 'frame', x: 9, y: 0 }]);
  assert.equal(history.canRedo, false);
  assert.equal(history.redo(), null);
});
