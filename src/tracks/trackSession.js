// Keep editor drafts separate from the course selected for driving.
export function activateCustomTrack(registry) {
  const draft = registry.get('trackDesign');
  if (!Array.isArray(draft) || draft.length === 0) return false;
  registry.set('activeTrackDesign', draft.map(section => ({ ...section })));
  return true;
}

export function vehicleFellBelowTrack(vehicle, fallY) {
  return vehicle.chassis.bounds.min.y > fallY;
}
