// Start here! Change one value, save, and test what happens.
export const config = {
  width: 1200,
  height: 600,
  gravity: 1.15,
  gridSize: 40,
  workshopMoveSteps: [5, 3, 2, 1, 0.5],
  editorZoom: { min: 0.5, max: 2.5, step: 0.2 },
  trackEditorWidth: 3600,
  trackEditorHeight: 1800,
  trackEditorPanSpeed: 700,
  spawn: { x: 220, y: 440 },
  motorAcceleration: 0.045,
  maxWheelSpeed: 0.28,
  brakeStrength: 0.82,
  wheelRadius: 23,
  workshopHistoryLimit: 50,
  trackColor: 0x987251,
  hazards: {
    laser: { x: 1800, y: 440, width: 18, height: 200, period: 4200, activeDuration: 2200 },
    lightning: { x: 2700, y: 425, width: 100, height: 230, period: 6000, warningDuration: 900, strikeDuration: 300 },
  },
};
