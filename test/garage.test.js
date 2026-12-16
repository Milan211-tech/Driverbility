import test from 'node:test';
import assert from 'node:assert/strict';
import { deleteGarageCar, listGarageCars, saveGarageCar } from '../src/vehicle/garage.js';
import { starterDesign } from '../src/vehicle/parts.js';

function createStorage() {
  const values = new Map();
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
}

test('garage saves independent named vehicle designs and lists them again', () => {
  const storage = createStorage();
  const design = starterDesign.map(part => ({ ...part }));
  const car = saveGarageCar(design, 'Sand Jumper', storage);
  design[0].x = 10;

  assert.equal(car.name, 'Sand Jumper');
  assert.deepEqual(listGarageCars(storage)[0].design, starterDesign);
});

test('garage names cars by default and deletes the selected saved design', () => {
  const storage = createStorage();
  const first = saveGarageCar(starterDesign, '', storage);
  const second = saveGarageCar(starterDesign, 'Trail Buggy', storage);

  assert.equal(first.name, 'Car 1');
  assert.deepEqual(deleteGarageCar(first.id, storage).map(car => car.id), [second.id]);
});

test('garage ignores broken saved data and rejects invalid vehicle designs', () => {
  const storage = createStorage();
  storage.setItem('vehicle-lab-garage', '{broken json');
  assert.deepEqual(listGarageCars(storage), []);
  assert.throws(() => saveGarageCar([], 'Broken', storage), /parts/i);
});
