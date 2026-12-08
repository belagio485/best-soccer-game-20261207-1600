// shots.js — one job: the four deterministic states the screenshots show.
// Each shot is a real match world, built by createMatch and then placed by
// hand at a fixed moment, so the same shot renders the same frame every run.
// No randomness here beyond the world's own seed: the numbers are written out.
import { createMatch } from './world.js';
import { clubByName } from './clubs.js';
import { checkMedals } from './medals.js';

function baseWorld() {
  return createMatch({
    homeClub: clubByName('Harbor City FC'),
    awayClub: clubByName('Ember United'),
    mode: 'quick',
    difficulty: 'semipro',
    pitch: 'meadow',
    seed: 20261207,
  });
}

function place(world, team, role, x, y, facing) {
  const p = world.players.find((q) => q.team === team && q.role === role && !q.placed);
  if (!p) return null;
  p.x = x; p.y = y; p.vx = 0; p.vy = 0; p.facing = facing ?? (team === 'home' ? 0 : Math.PI);
  p.placed = true;
  return p;
}

// Shot 1 — the cover: kickoff. Both teams in shape, ball on the spot,
// scoreboard 0-0, clock 00:00.
export function shotKickoff() {
  const world = baseWorld();
  world.phase = 'kickoff'; world.phaseT = 0.4;
  world.time = 0;
  return world;
}

// Shot 2 — mid-play: the home striker has the ball on the edge of the box,
// a runner is ahead of him, two defenders press, the keeper is set.
export function shotAttack() {
  const world = baseWorld();
  world.phase = 'play';
  world.time = 34.2; // clock reads 34:12
  world.home = 1; world.away = 0;
  world.crowd = 0.6; world.crowdTarget = 0.6;
  for (const p of world.players) p.placed = false;
  const fw = place(world, 'home', 'FW', 940, 380, 0);
  place(world, 'home', 'MF', 820, 300, 0);
  place(world, 'home', 'MF', 800, 470, 0);
  place(world, 'home', 'DF', 620, 300, 0);
  place(world, 'home', 'DF', 600, 480, 0);
  place(world, 'home', 'GK', 150, 360, 0);
  place(world, 'away', 'FW', 1080, 300, Math.PI);
  place(world, 'away', 'MF', 990, 430, Math.PI);
  place(world, 'away', 'MF', 900, 330, Math.PI);
  place(world, 'away', 'DF', 1010, 380, Math.PI);
  place(world, 'away', 'DF', 860, 520, Math.PI);
  place(world, 'away', 'GK', 1130, 350, Math.PI);
  world.ball.owner = fw;
  world.ball.x = 962; world.ball.y = 380; world.ball.z = 0;
  world.controlled = fw;
  for (const p of world.players) p.controlled = p === fw;
  world.log = [
    { t: 33.1, text: 'Harbor City build from the back.' },
    { t: 33.8, text: 'Lovely ball from the midfielder.' },
    { t: 34.2, text: 'The striker has it on the edge of the box…' },
  ];
  return world;
}

// Shot 3 — the goal: ball in the net, banner up, crowd on its feet.
export function shotGoal() {
  const world = baseWorld();
  world.phase = 'goal'; world.phaseT = 0.9;
  world.time = 67.4; // clock reads 67:24
  world.home = 2; world.away = 1;
  world.crowd = 1; world.crowdTarget = 1;
  for (const p of world.players) p.placed = false;
  const scorer = place(world, 'home', 'FW', 1080, 330, -0.4);
  place(world, 'home', 'MF', 1000, 420, 0);
  place(world, 'home', 'MF', 920, 260, 0);
  place(world, 'home', 'DF', 700, 300, 0);
  place(world, 'home', 'DF', 680, 480, 0);
  place(world, 'home', 'GK', 150, 360, 0);
  place(world, 'away', 'GK', 1140, 400, Math.PI);
  place(world, 'away', 'DF', 1050, 420, Math.PI);
  place(world, 'away', 'DF', 980, 300, Math.PI);
  place(world, 'away', 'MF', 850, 360, Math.PI);
  place(world, 'away', 'FW', 760, 500, Math.PI);
  world.ball.owner = null;
  world.ball.x = 1180; world.ball.y = 355; world.ball.z = 0;
  world.ball.vx = 0; world.ball.vy = 0;
  world.controlled = scorer;
  for (const p of world.players) p.controlled = p === scorer;
  world.log = [
    { t: 67.1, text: 'Through ball — he is in!' },
    { t: 67.4, text: 'GOAL! The striker buries it!' },
  ];
  return world;
}

// Shot 4 — full time: the result, the stats and the medals.
export function shotFullTime() {
  const world = baseWorld();
  world.phase = 'fulltime'; world.phaseT = 0;
  world.time = 90;
  world.home = 3; world.away = 1;
  world.crowd = 0.5; world.crowdTarget = 0.3;
  const s = world.stats;
  Object.assign(s, {
    goalsFor: 3, goalsAgainst: 1, played: true,
    passes: 28, throughBalls: 6, shots: 12, shotsOnTarget: 8,
    tackles: 9, sprintMetres: 420, finalStamina: 64, possession: 58,
    firstGoalMinute: 8, lastGoalMinute: 84, longestGoal: 32,
    fastestPassToGoal: 2, bestMovePasses: 6, longestDribbleGoal: 45,
    reboundGoals: 0, counterGoals: 1, outsideBoxGoals: 1,
    chippedGoals: 1, volleyGoals: 1, headerGoals: 0,
    careerModesPlayed: 3, careerLeaguesPlayed: 2, careerMatches: 4,
    careerGoals: 11, careerPasses: 90, careerCleanSheetStreak: 1, careerWinStreak: 2,
  });
  world.medalsEarned = checkMedals(s);
  world.log = [
    { t: 89.5, text: 'One more attack…' },
    { t: 90, text: 'Full time! What a match.' },
  ];
  return world;
}

export function buildShot(n) {
  if (n === 1) return shotKickoff();
  if (n === 2) return shotAttack();
  if (n === 3) return shotGoal();
  if (n === 4) return shotFullTime();
  return shotKickoff();
}
