// world.js — one job: the match. State, rules, clock, scoring, stats and
// medals. It wires input + ai + physics together and owns the phase machine:
// kickoff -> play -> goal -> play ... -> fulltime. No drawing, no DOM.
import { PITCH, TUNING, formationById, modeById, difficultyById, pitchById } from './config.js';
import { makeBall, stepBall, dist, clamp } from './physics.js';
import { makeRng, hashSeed } from './random.js';
import { baseSpot, steer, keeperBrain, offBallBrain, carrierBrain } from './ai.js';
import { checkMedals, loadCareer, saveCareer } from './medals.js';

const FIRST_NAMES = ['Leo', 'Marco', 'Dario', 'Felix', 'Omar', 'Kai', 'Ruben', 'Tomas', 'Ivan', 'Nico', 'Hugo', 'Emil', 'Sven', 'Lucas', 'Diego', 'Aron', 'Milo', 'Jonas', 'Pavel', 'Ravi'];
const LAST_NAMES = ['Silva', 'Kovac', 'Moreau', 'Lindqvist', 'Okafor', 'Tanaka', 'Petrov', 'Garcia', 'Novak', 'Costa', 'Weber', 'Diallo', 'Haugen', 'Rossi', 'Kaur', 'Berg', 'Santos', 'Vidal', 'Meier', 'Dube'];

const COMMENTARY = {
  goal: ['GOAL! {name} buries it!', 'GOAL! {name} finds the net!', 'GOAL! What a finish from {name}!', 'GOAL! The crowd erupts — {name}!'],
  save: ['What a save by {name}!', '{name} keeps it out!', 'Denied! {name} reads it.'],
  pass: ['{name} threads it through.', 'Lovely ball from {name}.', '{name} switches the play.'],
  tackle: ['{name} wins it back!', 'Crunching tackle from {name}.'],
  kickoff: ['We are underway!', 'The match kicks off!'],
  fulltime: ['Full time! What a match.', 'The whistle blows. It is over.'],
};

function pick(rng, arr) {
  return arr[Math.floor(rng.next() * arr.length)];
}

function makePlayer(id, team, role, num, name, spot) {
  return {
    id, team, role, num, name, spot,
    x: 0, y: 0, vx: 0, vy: 0, facing: team === 'home' ? 0 : Math.PI,
    stamina: TUNING.staminaMax, sprinting: false, diving: false,
    tackleCd: 0, controlled: false,
  };
}

export function createMatch(opts) {
  const mode = modeById(opts.mode);
  const difficulty = difficultyById(opts.difficulty);
  const pitch = pitchById(opts.pitch);
  const rng = makeRng(opts.seed ?? hashSeed(opts.homeClub.name + opts.awayClub.name + mode.id));
  const players = [];
  const usedNames = new Set();
  const nameFor = () => {
    let n;
    do { n = pick(rng, FIRST_NAMES) + ' ' + pick(rng, LAST_NAMES); } while (usedNames.has(n));
    usedNames.add(n);
    return n;
  };
  for (const team of ['home', 'away']) {
    const club = team === 'home' ? opts.homeClub : opts.awayClub;
    const formation = formationById(club.formation);
    const gk = makePlayer(team + '-gk', team, 'GK', 1, nameFor(), [0.04, 0.5]);
    players.push(gk);
    const nums = team === 'home' ? [2, 5, 7, 9] : [3, 6, 8, 10];
    formation.spots.forEach((spot, i) => {
      const role = spot[0] < 0.35 ? 'DF' : spot[0] < 0.62 ? 'MF' : 'FW';
      players.push(makePlayer(team + '-' + i, team, role, nums[i], nameFor(), spot));
    });
  }
  const world = {
    mode, difficulty, pitch, homeClub: opts.homeClub, awayClub: opts.awayClub,
    players, rng, tempo: mode.tempo,
    ball: makeBall(PITCH.marginX + PITCH.width / 2, PITCH.marginY + PITCH.height / 2),
    home: mode.startHome, away: mode.startAway,
    time: 0, phase: 'kickoff', phaseT: 0,
    log: [], crowd: 0.25, crowdTarget: 0.25,
    controlled: null, controlTimer: 0,
    shotCharge: 0, charging: false, prevSpace: false,
    extraTime: false, goldenGoal: mode.goldenGoal,
    stats: blankStats(mode, difficulty, pitch),
    medalsEarned: [], career: loadCareer(),
    move: { passes: 0, lastPassAt: -99, wonAt: -99, dribbleFrom: null, scorer: null },
    lastShot: null, lastShotSavedAt: -99,
    muted: false,
  };
  world.stats.wasDownTwo = mode.startAway - mode.startHome >= 2;
  resetPositions(world, 'home');
  const taker = world.players
    .filter((p) => p.team === 'home' && p.role !== 'GK')
    .sort((a, b) => b.spot[0] - a.spot[0])[0];
  world.ball.owner = taker;
  world.controlled = taker;
  world.controlled.controlled = true;
  pushLog(world, pick(rng, COMMENTARY.kickoff));
  return world;
}

function blankStats(mode, difficulty, pitch) {
  return {
    goalsFor: 0, goalsAgainst: 0, played: false, wasDownTwo: false,
    mode: mode.id, difficulty: difficulty.id, pitch: pitch.id,
    passes: 0, throughBalls: 0, shots: 0, shotsOnTarget: 0,
    tackles: 0, sprintMetres: 0, finalStamina: 100, possession: 50,
    firstGoalMinute: 999, lastGoalMinute: -1, longestGoal: 0,
    fastestPassToGoal: 999, bestMovePasses: 0, longestDribbleGoal: 0,
    reboundGoals: 0, counterGoals: 0, outsideBoxGoals: 0,
    chippedGoals: 0, volleyGoals: 0, headerGoals: 0,
    careerModesPlayed: 0, careerLeaguesPlayed: 0, careerMatches: 0,
    careerGoals: 0, careerPasses: 0, careerCleanSheetStreak: 0, careerWinStreak: 0,
  };
}

export function resetPositions(world, kickoffTeam) {
  const cx = PITCH.marginX + PITCH.width / 2;
  const cy = PITCH.marginY + PITCH.height / 2;
  for (const p of world.players) {
    const base = baseSpot(p, world);
    p.x = base.x; p.y = base.y; p.vx = 0; p.vy = 0;
    p.facing = p.team === 'home' ? 0 : Math.PI;
    p.diving = false;
  }
  const fw = world.players.find((p) => p.team === kickoffTeam && p.role === 'FW');
  if (!fw) {
    // A shape with no striker (2-2): the most advanced outfielder takes it.
    const out = world.players.filter((p) => p.team === kickoffTeam && p.role !== 'GK');
    out.sort((a, b) => b.spot[0] - a.spot[0]);
    if (out[0]) { out[0].x = cx - (kickoffTeam === 'home' ? 24 : -24); out[0].y = cy; }
  } else { fw.x = cx - (kickoffTeam === 'home' ? 24 : -24); fw.y = cy; }
  world.ball.x = cx; world.ball.y = cy; world.ball.z = 0;
  world.ball.vx = 0; world.ball.vy = 0; world.ball.vz = 0;
  world.ball.owner = null; world.ball.looseTimer = 0;
}

export function keeperOffLine(world, team) {
  const gk = world.players.find((p) => p.team === team && p.role === 'GK');
  if (!gk) return false;
  const ownX = team === 'home' ? PITCH.marginX : PITCH.marginX + PITCH.width;
  return Math.abs(gk.x - ownX) > 70;
}

function pushLog(world, text) {
  world.log.push({ t: world.time, text });
  if (world.log.length > 40) world.log.shift();
}

export function clockText(world) {
  if (world.mode.id === 'training') return 'TRAINING';
  const t = Math.min(world.time, world.mode.seconds + (world.extraTime ? 30 : 0));
  const m = Math.floor(t);
  const s = Math.floor((t - m) * 60);
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}

function goalCenterFor(team) {
  const cy = PITCH.marginY + PITCH.height / 2;
  return team === 'home'
    ? { x: PITCH.marginX + PITCH.width, y: cy }
    : { x: PITCH.marginX, y: cy };
}

function bestPassTarget(world, carrier) {
  const dir = carrier.team === 'home' ? 1 : -1;
  let best = null, bestScore = 0;
  for (const p of world.players) {
    if (p.team !== carrier.team || p === carrier || p.role === 'GK') continue;
    const d = dist(p.x, p.y, carrier.x, carrier.y);
    if (d < 30 || d > 520) continue;
    const forward = (p.x - carrier.x) * dir;
    let openness = Infinity;
    for (const o of world.players) {
      if (o.team === carrier.team) continue;
      openness = Math.min(openness, dist(p.x, p.y, o.x, o.y));
    }
    const score = (forward > 0 ? 1.15 : 0.8) * (0.5 + openness / 160) * (1 - d / 900);
    if (score > bestScore) { bestScore = score; best = p; }
  }
  return best;
}

function bestRunner(world, carrier) {
  const dir = carrier.team === 'home' ? 1 : -1;
  let best = null, bestScore = 0;
  for (const p of world.players) {
    if (p.team !== carrier.team || p === carrier || p.role === 'GK') continue;
    const ahead = (p.x - carrier.x) * dir;
    if (ahead < 40) continue;
    let openness = Infinity;
    for (const o of world.players) {
      if (o.team === carrier.team) continue;
      openness = Math.min(openness, dist(p.x, p.y, o.x, o.y));
    }
    const score = ahead * 0.4 + openness * 0.6;
    if (score > bestScore && openness > 55) { bestScore = score; best = p; }
  }
  return best;
}

export function doPass(world, carrier, target, through) {
  const ball = world.ball;
  const lead = through ? 0.85 : 0.35;
  const tx = target.x + target.vx * lead;
  const ty = target.y + target.vy * lead;
  const dx = tx - carrier.x, dy = ty - carrier.y;
  const d = Math.hypot(dx, dy) || 1;
  const speed = through ? TUNING.throughSpeed : TUNING.passSpeed;
  ball.owner = null;
  ball.x = carrier.x + (dx / d) * 22; ball.y = carrier.y + (dy / d) * 22;
  ball.vx = (dx / d) * speed; ball.vy = (dy / d) * speed;
  ball.vz = through ? 190 : 0;
  ball.lastTouch = carrier;
  ball.looseTimer = 0;
  ball.pendingPass = { from: carrier, to: target, at: world.time, through, movePasses: world.move.passes };
  carrier.noTrapUntil = world.time + 0.35; // the passer cannot snatch it straight back
  carrier.stamina = Math.max(0, carrier.stamina - TUNING.passStaminaCost);
  if (carrier.team === 'home' && world.rng.chance(0.3)) {
    pushLog(world, pick(world.rng, COMMENTARY.pass).replace('{name}', carrier.name));
  }
}

export function doShoot(world, shooter, power, chip) {
  const ball = world.ball;
  const goal = goalCenterFor(shooter.team);
  const cy = PITCH.marginY + PITCH.height / 2;
  const err = shooter.team === 'home'
    ? world.rng.normal() * (5 + (100 - shooter.stamina) * 0.06)
    : world.rng.normal() * world.difficulty.shotError;
  // Aim: sometimes pick a corner, sometimes go central. A shot straight at
  // a set keeper is saved; a corner beats him. No clamp: a wild shot can
  // genuinely miss, and onTarget is honest.
  const cornerPick = world.rng.next();
  let aimOff;
  if (cornerPick < 0.45) aimOff = (world.rng.chance(0.5) ? -1 : 1) * world.rng.range(55, 85);
  else aimOff = world.rng.normal() * (shooter.team === 'home' ? 22 : 30);
  const aimY = goal.y + aimOff + err * 0.3;
  const dx = goal.x - shooter.x, dy = aimY - shooter.y;
  const d = Math.hypot(dx, dy) || 1;
  const speed = TUNING.shotSpeed * (0.62 + 0.5 * power);
  ball.owner = null;
  ball.x = shooter.x + (dx / d) * 22; ball.y = shooter.y + (dy / d) * 22;
  ball.vx = (dx / d) * speed; ball.vy = (dy / d) * speed;
  ball.vz = chip ? 300 : 40 + 160 * power;
  ball.lastTouch = shooter;
  ball.looseTimer = 0;
  ball.shot = { from: { x: shooter.x, y: shooter.y }, at: world.time, chip, shooter, onTarget: Math.abs(aimY - cy) < PITCH.goalWidth / 2 };
  ball.pendingPass = null;
  shooter.noTrapUntil = world.time + 0.5; // a saved shot is a rebound, not an instant re-trap
  shooter.stamina = Math.max(0, shooter.stamina - TUNING.shotStaminaCost);
  if (shooter.team === 'home') {
    world.stats.shots += 1;
    if (ball.shot.onTarget) world.stats.shotsOnTarget += 1;
  }
  world.lastShot = ball.shot;
}

function gainPossession(world, player) {
  const ball = world.ball;
  const wasHigh = ball.z > 30;
  const wasShot = !!ball.shot;
  ball.owner = player;
  ball.z = 0; ball.vx = 0; ball.vy = 0; ball.vz = 0;
  ball.looseTimer = 0;
  const pending = ball.pendingPass;
  if (pending && pending.to === player) {
    // A completed pass continues the same move.
    if (player.team === 'home') {
      world.stats.passes += 1;
      if (pending.through) world.stats.throughBalls += 1;
    }
    world.move.passes += 1;
    world.move.lastPassAt = world.time;
    player.receivedAt = world.time;
    player.receivedHigh = wasHigh || pending.through;
  } else {
    // Won back, intercepted or picked loose: a new move starts here.
    player.receivedAt = world.time;
    player.receivedHigh = wasHigh;
    if (player.team === 'home') {
      world.move.wonAt = world.time;
      world.move.dribbleFrom = { x: player.x, y: player.y };
      world.move.passes = 0;
    }
  }
  ball.pendingPass = null;
  if (wasShot && ball.shot) {
    // A shot was stopped: save or block.
    if (player.role === 'GK') {
      pushLog(world, pick(world.rng, COMMENTARY.save).replace('{name}', player.name));
      world.lastShotSavedAt = world.time;
    }
    ball.shot = null;
  }
  // Control switches to the receiver when the human's team gets it.
  if (player.team === 'home' && player.role !== 'GK') switchControl(world, player);
}

function ballSpeedOf(ball) {
  return Math.hypot(ball.vx, ball.vy);
}

function switchControl(world, player) {
  if (world.controlled) world.controlled.controlled = false;
  world.controlled = player;
  player.controlled = true;
}

function nearestHomeOutfieldToBall(world) {
  let best = null, bd = Infinity;
  for (const p of world.players) {
    if (p.team !== 'home' || p.role === 'GK') continue;
    const d = dist(p.x, p.y, world.ball.x, world.ball.y);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}

function onGoal(world, scoringTeam) {
  const s = world.stats;
  const shot = world.lastShot;
  if (scoringTeam === 'home') {
    world.home += 1;
    s.goalsFor += 1;
    const minute = Math.floor(world.time);
    if (s.firstGoalMinute === 999) s.firstGoalMinute = minute;
    s.lastGoalMinute = minute;
    if (shot) {
      const dGoal = dist(shot.from.x, shot.from.y, goalCenterFor('home').x, goalCenterFor('home').y) / 10;
      s.longestGoal = Math.max(s.longestGoal, Math.round(dGoal));
      const boxX = PITCH.marginX + PITCH.width - PITCH.penaltyBoxW;
      if (shot.from.x < boxX) s.outsideBoxGoals += 1;
      if (shot.chip) s.chippedGoals += 1;
      if (world.move.lastPassAt > 0 && world.time - world.move.lastPassAt <= 3) {
        s.fastestPassToGoal = Math.min(s.fastestPassToGoal, Math.round(world.time - world.move.lastPassAt));
      }
      s.bestMovePasses = Math.max(s.bestMovePasses, world.move.passes);
      if (world.move.wonAt > 0 && world.time - world.move.wonAt <= 8) s.counterGoals += 1;
      if (world.lastShotSavedAt > 0 && world.time - world.lastShotSavedAt <= 3) s.reboundGoals += 1;
      const shooter = shot.shooter;
      if (shooter && shooter.receivedAt && world.time - shooter.receivedAt <= 0.6) s.volleyGoals += 1;
      if (shooter && shooter.receivedHigh && world.time - shooter.receivedAt <= 2) s.headerGoals += 1;
      if (world.move.dribbleFrom) {
        const dd = dist(world.move.dribbleFrom.x, world.move.dribbleFrom.y, shot.from.x, shot.from.y) / 10;
        s.longestDribbleGoal = Math.max(s.longestDribbleGoal, Math.round(dd));
      }
    }
    pushLog(world, pick(world.rng, COMMENTARY.goal).replace('{name}', shot ? shot.shooter.name : 'The striker'));
  } else {
    world.away += 1;
    s.goalsAgainst += 1;
    pushLog(world, 'Goal for ' + world.awayClub.name + '. The away end goes wild.');
  }
  world.crowd = 1; world.crowdTarget = 0.9;
  world.phase = 'goal'; world.phaseT = 0;
  world.ball.owner = null;
  world.lastShot = null;
  // Golden goal ends it on the spot.
  if (world.goldenGoal || world.extraTime) {
    world.phase = 'goal'; world.phaseT = 0;
    world.decidedByGoldenGoal = true;
  }
}

function endMatch(world) {
  world.phase = 'fulltime'; world.phaseT = 0;
  const s = world.stats;
  s.played = true;
  s.finalStamina = Math.round(world.controlled ? world.controlled.stamina : 100);
  s.possession = Math.round(world.possessionHome);
  // Career merge.
  const c = world.career;
  c.matches += 1;
  c.goals += s.goalsFor;
  c.passes += s.passes;
  if (!c.modesPlayed.includes(world.mode.id)) c.modesPlayed.push(world.mode.id);
  if (!c.leaguesPlayed.includes(world.homeClub.league)) c.leaguesPlayed.push(world.homeClub.league);
  if (s.goalsFor > s.goalsAgainst) { c.winStreak += 1; } else { c.winStreak = 0; }
  if (s.goalsAgainst === 0) { c.cleanSheetStreak += 1; } else { c.cleanSheetStreak = 0; }
  saveCareer(c);
  s.careerModesPlayed = c.modesPlayed.length;
  s.careerLeaguesPlayed = c.leaguesPlayed.length;
  s.careerMatches = c.matches;
  s.careerGoals = c.goals;
  s.careerPasses = c.passes;
  s.careerCleanSheetStreak = c.cleanSheetStreak;
  s.careerWinStreak = c.winStreak;
  world.medalsEarned = checkMedals(s);
  try {
    const raw = localStorage.getItem('tbk-medals');
    const earned = raw ? JSON.parse(raw) : [];
    for (const m of world.medalsEarned) if (!earned.includes(m.id)) earned.push(m.id);
    localStorage.setItem('tbk-medals', JSON.stringify(earned));
  } catch (e) { /* hosted or private mode */ }
  pushLog(world, pick(world.rng, COMMENTARY.fulltime));
}

export function update(world, input, rawDt) {
  const dt = Math.min(rawDt, 0.05);
  const s = world.stats;
  world.phaseT += dt;
  world.crowd += (world.crowdTarget - world.crowd) * dt * 1.5;
  if (world.phase === 'fulltime') { world.crowdTarget = 0.3; return; }

  if (world.phase === 'goal') {
    // Freeze the celebration, then kick off again — or end it.
    if (world.phaseT >= TUNING.goalCelebrateSeconds) {
      if (world.decidedByGoldenGoal) { endMatch(world); return; }
      const conceding = world.lastGoalTeam === 'home' ? 'away' : 'home';
      resetPositions(world, conceding);
      const taker = world.players
        .filter((p) => p.team === conceding && p.role !== 'GK')
        .sort((a, b) => b.spot[0] - a.spot[0])[0];
      world.ball.owner = taker;
      if (conceding === 'home') switchControl(world, taker);
      world.phase = 'play'; world.phaseT = 0;
      world.crowdTarget = 0.35;
    }
    return;
  }

  if (world.phase === 'kickoff') {
    if (world.phaseT > 0.8) { world.phase = 'play'; world.phaseT = 0; }
    return;
  }

  // ---- play ----
  const pdt = dt * world.tempo; // tempo scales the players, not the ball
  world.time += dt;
  if (world.mode.id !== 'training' && !world.extraTime && world.time >= world.mode.seconds) {
    if (world.mode.extraTime && world.home === world.away) {
      world.extraTime = true; world.goldenGoal = true;
      pushLog(world, 'Extra time! Golden goal — next goal wins it.');
    } else { endMatch(world); return; }
  }
  if (world.extraTime && world.time >= world.mode.seconds + 30) { endMatch(world); return; }
  if (world.mode.id === 'training' && input.wasPressed('Enter')) { endMatch(world); return; }

  // Possession share (home's view).
  if (world.ball.owner) {
    world.possessionHome = world.possessionHome ?? 50;
    const target = world.ball.owner.team === 'home' ? 100 : 0;
    world.possessionHome += (target - world.possessionHome) * dt * 0.05;
  }

  // Cooldowns and stamina regen.
  for (const p of world.players) {
    p.tackleCd = Math.max(0, p.tackleCd - dt);
    if (!p.sprinting) p.stamina = Math.min(100, p.stamina + TUNING.staminaRegen * dt);
  }

  // ---- human control ----
  const ctrl = world.controlled;
  if (ctrl && world.ball.owner !== ctrl) {
    // If the ball is loose or with the other team, control the nearest man.
    world.controlTimer += dt;
    if (world.controlTimer > 0.4) {
      world.controlTimer = 0;
      const near = nearestHomeOutfieldToBall(world);
      if (near && near !== ctrl) switchControl(world, near);
    }
  }
  if (ctrl) {
    const mv = input.moveVector();
    const sprinting = (input.isDown('ShiftLeft') || input.isDown('ShiftRight')) && ctrl.stamina > 1 && (mv.x !== 0 || mv.y !== 0);
    ctrl.sprinting = sprinting;
    if (sprinting) {
      ctrl.stamina = Math.max(0, ctrl.stamina - TUNING.sprintDrain * dt);
      s.sprintMetres += Math.hypot(mv.x, mv.y) * TUNING.sprintSpeed * dt / 10;
    }
    if (mv.x !== 0 || mv.y !== 0) {
      const max = (sprinting ? TUNING.sprintSpeed : TUNING.walkSpeed) * (0.55 + 0.45 * (ctrl.stamina / 100)) * world.tempo;
      ctrl.vx += mv.x * TUNING.accel * pdt;
      ctrl.vy += mv.y * TUNING.accel * pdt;
      const sp = Math.hypot(ctrl.vx, ctrl.vy);
      if (sp > max) { ctrl.vx = (ctrl.vx / sp) * max; ctrl.vy = (ctrl.vy / sp) * max; }
      ctrl.facing = Math.atan2(mv.y, mv.x);
    } else {
      ctrl.vx *= Math.exp(-6 * pdt); ctrl.vy *= Math.exp(-6 * pdt);
    }
    ctrl.x += ctrl.vx * pdt; ctrl.y += ctrl.vy * pdt;
    // Human actions — only with the ball.
    if (world.ball.owner === ctrl) {
      if (input.wasPressed('KeyX')) {
        const target = bestPassTarget(world, ctrl);
        if (target) doPass(world, ctrl, target, false);
      }
      if (input.wasPressed('KeyZ')) {
        const runner = bestRunner(world, ctrl);
        if (runner) doPass(world, ctrl, runner, true);
        else {
          const target = bestPassTarget(world, ctrl);
          if (target) doPass(world, ctrl, target, false);
        }
      }
      const spaceDown = input.isDown('Space');
      if (spaceDown && !world.prevSpace) { world.charging = true; world.shotCharge = 0; }
      if (world.charging) world.shotCharge = Math.min(1, world.shotCharge + dt * 1.4);
      if (!spaceDown && world.prevSpace && world.charging) {
        const charge = world.shotCharge;
        doShoot(world, ctrl, 0.25 + charge * 0.75, charge > 0.62);
        world.charging = false; world.shotCharge = 0;
      }
      world.prevSpace = spaceDown;
    } else {
      world.charging = false; world.prevSpace = input.isDown('Space');
    }
  }

  // ---- AI ----
  for (const p of world.players) {
    if (p === ctrl) continue;
    if (p.role === 'GK') { keeperBrain(p, world, pdt); continue; }
    if (world.ball.owner === p) {
      const action = carrierBrain(p, world, dt);
      if (action.type === 'shoot') doShoot(world, p, action.power, action.chip);
      else if (action.type === 'pass') doPass(world, p, action.target, false);
      else if (action.type === 'through') doPass(world, p, action.target, true);
      else steer(p, action.x, action.y, pdt, world.difficulty.aiSpeed);
    } else {
      offBallBrain(p, world, pdt);
    }
  }

  // ---- ball follows its owner; otherwise it flies ----
  const ball = world.ball;
  if (ball.owner) {
    const o = ball.owner;
    ball.x = o.x + Math.cos(o.facing) * 20;
    ball.y = o.y + Math.sin(o.facing) * 20;
    ball.z = 0;
  } else {
    const result = stepBall(ball, dt, world.pitch.friction);
    if (result === 'goal-home' || result === 'goal-away') {
      world.lastGoalTeam = result === 'goal-home' ? 'home' : 'away';
      onGoal(world, world.lastGoalTeam);
      return;
    }
    if (result === 'bounce') ball.shot = null; // the shot is over once it hits the boards
  }

  // ---- traps: who picks up a loose ball ----
  if (!ball.owner) {
    const cands = [...world.players]
      .filter((p) => (ball.z < 60 || p.role === 'GK') && world.time >= (p.noTrapUntil || 0))
      .sort((a, b) => dist(a.x, a.y, ball.x, ball.y) - dist(b.x, b.y, ball.x, ball.y));
    for (const p of cands) {
      const d = dist(p.x, p.y, ball.x, ball.y);
      const speed = ballSpeedOf(ball);
      // A fast ball is hard to catch: the keeper's hands shrink to 20px
      // against a driven shot, so placed corners beat a set keeper.
      const reach = p.role === 'GK'
        ? (speed > 550 ? 20 : TUNING.trapRadius + 12)
        : TUNING.trapRadius;
      const speedOk = speed < (p.role === 'GK' ? 1050 : 720);
      if (d < reach && speedOk) { gainPossession(world, p); break; }
    }
  }

  // ---- tackles: a defender shouldering the carrier ----
  if (ball.owner) {
    const carrier = ball.owner;
    for (const p of world.players) {
      if (p.team === carrier.team || p.role === 'GK' || p.tackleCd > 0) continue;
      if (dist(p.x, p.y, carrier.x, carrier.y) < TUNING.tackleRadius) {
        const rate = p.team === 'home' ? 1.6 : 1.1 * world.difficulty.aiPress;
        if (world.rng.chance(rate * dt)) {
          const win = world.rng.chance(TUNING.stealChance + (p.stamina - carrier.stamina) / 400);
          p.tackleCd = TUNING.tackleCooldown;
          if (win) {
            ball.owner = null;
            ball.vx = (carrier.x - p.x) * 10 + world.rng.normal() * 160;
            ball.vy = (carrier.y - p.y) * 10 + world.rng.normal() * 160;
            ball.vz = 0; ball.looseTimer = 0; ball.shot = null; ball.pendingPass = null;
            carrier.noTrapUntil = world.time + 0.7; // staggered: cannot snatch it straight back
            if (p.team === 'home') {
              s.tackles += 1;
              pushLog(world, pick(world.rng, COMMENTARY.tackle).replace('{name}', p.name));
            }
            world.move.wonAt = world.time;
            world.move.dribbleFrom = { x: p.x, y: p.y };
            world.move.passes = 0;
          }
        }
      }
    }
  }

  // ---- keep everyone on the pitch, and apart ----
  for (const p of world.players) {
    p.x = clamp(p.x, PITCH.marginX - 30, PITCH.marginX + PITCH.width + 30);
    p.y = clamp(p.y, PITCH.marginY - 10, PITCH.marginY + PITCH.height + 10);
  }
  for (let i = 0; i < world.players.length; i++) {
    for (let j = i + 1; j < world.players.length; j++) {
      const a = world.players[i], b = world.players[j];
      const d = dist(a.x, a.y, b.x, b.y);
      if (d > 0.01 && d < 26) {
        const push = (26 - d) / 2;
        const nx = (b.x - a.x) / d, ny = (b.y - a.y) / d;
        a.x -= nx * push; a.y -= ny * push;
        b.x += nx * push; b.y += ny * push;
      }
    }
  }
}
