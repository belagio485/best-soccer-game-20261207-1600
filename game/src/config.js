// config.js — every tuning number, mode, difficulty, pitch and formation of
// Through Ball Kings lives here. One job: the numbers. No DOM, no drawing.
export const PITCH = {
  width: 1050,
  height: 680,
  marginX: 115,
  marginY: 20,
  goalWidth: 190,
  goalDepth: 34,
  centerCircleR: 80,
  penaltyBoxW: 150,
  penaltyBoxH: 300,
  goalAreaW: 60,
  goalAreaH: 170,
};

export const TUNING = {
  playerRadius: 15,
  ballRadius: 9,
  walkSpeed: 235,
  sprintSpeed: 335,
  accel: 1900,
  friction: 0.92,
  ballFriction: 0.42,
  ballBounce: 0.55,
  passSpeed: 620,
  throughSpeed: 780,
  shotSpeed: 980,
  shotRise: 260,
  tackleRadius: 30,
  tackleCooldown: 1.1,
  stealChance: 0.55,
  trapRadius: 26,
  gkDiveSpeed: 520,
  staminaMax: 100,
  sprintDrain: 26,
  staminaRegen: 13,
  shotStaminaCost: 9,
  passStaminaCost: 3,
  matchSeconds: 90,
  goalCelebrateSeconds: 2.6,
  crowdSize: 640,
};

export const DIFFICULTIES = [
  { id: 'sunday', name: 'Sunday League', blurb: 'Slow press, kind keepers', aiSpeed: 0.78, aiReact: 0.62, aiPress: 0.45, gkSkill: 0.45, shotError: 26 },
  { id: 'amateur', name: 'Amateur', blurb: 'A fair kickabout', aiSpeed: 0.88, aiReact: 0.78, aiPress: 0.62, gkSkill: 0.60, shotError: 18 },
  { id: 'semipro', name: 'Semi-Pro', blurb: 'They close you down', aiSpeed: 0.97, aiReact: 0.90, aiPress: 0.78, gkSkill: 0.72, shotError: 12 },
  { id: 'pro', name: 'Professional', blurb: 'No free passes here', aiSpeed: 1.04, aiReact: 1.00, aiPress: 0.90, gkSkill: 0.82, shotError: 8 },
  { id: 'world', name: 'World Class', blurb: 'Relentless. Good luck.', aiSpeed: 1.12, aiReact: 1.12, aiPress: 1.00, gkSkill: 0.92, shotError: 5 },
];

// Eight ways to play. Each mode is a real rules variation of the same engine,
// not a label: it changes the clock, the starting score, the ball or the win rule.
export const MODES = [
  { id: 'quick', name: 'Quick Match', blurb: '90 seconds. Most goals wins.', seconds: 90, startHome: 0, startAway: 0, goldenGoal: false, ballFriction: 0.42, tempo: 1.0 },
  { id: 'golden', name: 'Golden Goal', blurb: 'First goal wins. Sudden death.', seconds: 90, startHome: 0, startAway: 0, goldenGoal: true, ballFriction: 0.42, tempo: 1.05 },
  { id: 'comeback', name: 'Comeback Kings', blurb: 'Down 0-2. Turn it around.', seconds: 90, startHome: 0, startAway: 2, goldenGoal: false, ballFriction: 0.42, tempo: 1.0 },
  { id: 'attack', name: 'Time Attack', blurb: '120 seconds. Score, score, score.', seconds: 120, startHome: 0, startAway: 0, goldenGoal: false, ballFriction: 0.42, tempo: 1.08 },
  { id: 'cup', name: 'Cup Final', blurb: 'Draw? Extra time, golden goal.', seconds: 90, startHome: 0, startAway: 0, goldenGoal: false, extraTime: true, ballFriction: 0.42, tempo: 1.0 },
  { id: 'derby', name: 'Derby Day', blurb: 'Rivals. Faster tempo, louder crowd.', seconds: 90, startHome: 0, startAway: 0, goldenGoal: false, ballFriction: 0.46, tempo: 1.12 },
  { id: 'rain', name: 'Rainy Night', blurb: 'Wet turf. The ball slides on.', seconds: 90, startHome: 0, startAway: 0, goldenGoal: false, ballFriction: 0.22, tempo: 1.0 },
  { id: 'training', name: 'Training Ground', blurb: 'No clock. Just you and the keeper.', seconds: 0, startHome: 0, startAway: 0, goldenGoal: false, ballFriction: 0.42, tempo: 1.0 },
];

// Six pitches: a palette plus a real friction tweak the engine feels.
export const PITCHES = [
  { id: 'meadow', name: 'Meadow Green', grass: '#2e9e4f', stripe: '#279147', line: '#f4fbf2', friction: 0.42 },
  { id: 'floodlit', name: 'Night Floodlights', grass: '#1f7d3d', stripe: '#1b6e36', line: '#eef7ea', friction: 0.42 },
  { id: 'rain', name: 'Rainy Turf', grass: '#2a8a52', stripe: '#247a48', line: '#f2f8f0', friction: 0.22 },
  { id: 'desert', name: 'Desert Dust', grass: '#b98a3e', stripe: '#a87c34', line: '#fff6e0', friction: 0.50 },
  { id: 'snow', name: 'Snow Field', grass: '#dfe9e4', stripe: '#d2ded6', line: '#274b32', friction: 0.55 },
  { id: 'street', name: 'Street Court', grass: '#3f6d8e', stripe: '#38617e', line: '#f4f8fa', friction: 0.34 },
];

// Eight 5-a-side shapes. Each lists the four outfield base spots as
// fractions of the pitch (x from own goal, y across), keeper added by the engine.
export const FORMATIONS = [
  { id: '2-2', name: '2-2 Flat', spots: [[0.24, 0.28], [0.24, 0.72], [0.62, 0.28], [0.62, 0.72]] },
  { id: '1-2-1', name: '1-2-1 Diamond', spots: [[0.18, 0.50], [0.48, 0.28], [0.48, 0.72], [0.78, 0.50]] },
  { id: '2-1-1', name: '2-1-1 Arrow', spots: [[0.24, 0.28], [0.24, 0.72], [0.52, 0.50], [0.80, 0.50]] },
  { id: '1-1-2', name: '1-1-2 Twin Strike', spots: [[0.20, 0.50], [0.50, 0.50], [0.78, 0.30], [0.78, 0.70]] },
  { id: '3-1', name: '3-1 Wall', spots: [[0.22, 0.22], [0.20, 0.50], [0.22, 0.78], [0.66, 0.50]] },
  { id: '1-3', name: '1-3 Overload', spots: [[0.20, 0.50], [0.52, 0.24], [0.52, 0.50], [0.52, 0.76]] },
  { id: 'box', name: 'The Box', spots: [[0.30, 0.30], [0.30, 0.70], [0.64, 0.30], [0.64, 0.70]] },
  { id: 'sweep', name: 'Sweeper Plus One', spots: [[0.14, 0.50], [0.34, 0.50], [0.60, 0.32], [0.60, 0.68]] },
];

export function formationById(id) {
  return FORMATIONS.find((f) => f.id === id) || FORMATIONS[0];
}
export function modeById(id) {
  return MODES.find((m) => m.id === id) || MODES[0];
}
export function difficultyById(id) {
  return DIFFICULTIES.find((d) => d.id === id) || DIFFICULTIES[1];
}
export function pitchById(id) {
  return PITCHES.find((p) => p.id === id) || PITCHES[0];
}
