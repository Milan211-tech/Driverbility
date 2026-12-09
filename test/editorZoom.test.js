import test from 'node:test';
import assert from 'node:assert/strict';
import { clampEditorZoom } from '../src/scenes/editorZoom.js';
import { config } from '../src/config.js';

test('editor zoom stays within its configured range', () => {
  assert.ok(config.editorZoom.min < 0.5);
  assert.equal(clampEditorZoom(0.1), config.editorZoom.min);
  assert.equal(clampEditorZoom(1), 1);
  assert.equal(clampEditorZoom(8), config.editorZoom.max);
});
