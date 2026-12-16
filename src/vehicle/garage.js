import { validateDesign } from './design.js';

const garageKey = 'vehicle-lab-garage';

function getStorage() {
  try { return globalThis.localStorage; }
  catch { return null; }
}

export function listGarageCars(storage = getStorage()) {
  if (!storage) return [];
  try {
    const cars = JSON.parse(storage.getItem(garageKey) ?? '[]');
    if (!Array.isArray(cars)) return [];
    return cars.filter(car => Number.isInteger(car?.id) && typeof car.name === 'string'
      && !validateDesign(car.design)).map(car => ({
      id: car.id,
      name: car.name,
      design: car.design.map(part => ({ ...part })),
    }));
  } catch {
    return [];
  }
}

export function saveGarageCar(design, name = '', storage = getStorage()) {
  const error = validateDesign(design);
  if (error) throw new Error(error);
  if (!storage) throw new Error('Garage storage is not available in this browser.');

  const cars = listGarageCars(storage);
  const id = cars.reduce((next, car) => Math.max(next, car.id), 0) + 1;
  const car = {
    id,
    name: name.trim() || `Car ${id}`,
    design: design.map(part => ({ ...part })),
  };
  storage.setItem(garageKey, JSON.stringify([...cars, car]));
  return car;
}

export function deleteGarageCar(id, storage = getStorage()) {
  if (!storage) throw new Error('Garage storage is not available in this browser.');
  const cars = listGarageCars(storage).filter(car => car.id !== id);
  storage.setItem(garageKey, JSON.stringify(cars));
  return cars;
}
