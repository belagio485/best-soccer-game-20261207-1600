// ai.js — one job: what every player who is NOT the human does.
// Teammates make runs and get open; opponents press, mark and tackle;
// keepers hold the line and dive. All decisions read the world state,
// never the DOM, so the same code drives both teams and the demo shots.
import { PITCH, TUNING } from './config.js';
import { dist, clamp } from './physics.js';

function attackDir(team) {
  return team === 'home' ? 1 : -1;
}

function goalCenter(team, attacking) {
  const left = PITCH.marginX;
  const right = PITCH.marginX + PITCH.width;
  const cy = PITCH.marginY + PITCH.height / 2;
  // The goal this team attacks.
  if (attacking) return team === 'home' ? { x: right, y: cy } : { x: left, y: cy };
  return team === 'home' ? { x: left, y: cy } : { x: right, y: cy };
}

// Where a player wants to stand when the shape resets.
export function baseSpot(player, world) {
  const dir = attackDir(player.team);
  const left = PITCH.marginX;
  const top = PITCH.marginY;
  const flip = player.team === 'away' ? 1 : 0;
  const fx = flip ? 1 - player.spot[0] : player.spot[0];
  return {
    x: left + fx * PITCH.width,
    y: top + player.spot[1] * PITCH.height,
  };
}

// Move a player toward (tx, ty) with acceleration and a speed cap.
export function steer(player, tx, ty, dt, speedScale) {
  const dx = tx - player.x, dy = ty - player.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) return;
  const max = (player.sprinting ? TUNING.sprintSpeed : TUNING.walkSpeed) * speedScale * (0.55 + 0.45 * (player.stamina / 100));
  const ax = (dx / d) * TUNING.accel, ay = (dy / d) * TUNING.accel;
  player.vx += ax * dt; player.vy += ay * dt;
  const sp = Math.hypot(player.vx, player.vy);
  if (sp > max) { player.vx = (player.vx / sp) * max; player.vy = (player.vy / sp) * max; }
  player.x += player.vx * dt; player.y += player.vy * dt;
  player.facing = Math.atan2(dy, dx);
}

// Friction when nobody steers a player.
export function coast(player, dt) {
  player.vx *= Math.exp(-6 * dt);
  player.vy *= Math.exp(-6 * dt);
  player.x += player.vx * dt;
  player.y += player.vy * dt;
}

// The keeper: hold the line, track the ball, dive at shots.
export function keeperBrain(keeper, world, dt) {
  const ball = world.ball;
  const own = goalCenter(keeper.team, false);
  const dir = attackDir(keeper.team);
  const lineX = own.x + dir * 26; // just in front of the goal line, on the field
  const cy = PITCH.marginY + PITCH.height / 2;
  let tx = lineX;
  let ty = clamp(cy + (ball.y - cy) * 0.42, cy - 88, cy + 88);
  let speed = 0.85;
  // A shot is coming: dive at where it will cross the line. The keeper
  // reacts late (only once the ball is close), so a placed corner beats him.
  if (!ball.owner && Math.abs(ball.vx) > 300) {
    const toward = (keeper.team === 'home' && ball.vx < 0) || (keeper.team === 'away' && ball.vx > 0);
    if (toward) {
      const t = (lineX - ball.x) / ball.vx;
      if (t > 0 && t < 0.55) {
        tx = lineX;
        // The keeper guesses: his dive point carries an error that shrinks
        // with skill, so a well-placed corner beats him outright.
        const guessErr = world.rng.normal() * ((1 - world.difficulty.gkSkill) * 90 + 15);
        ty = clamp(ball.y + ball.vy * t + guessErr, cy - 95, cy + 95);
        speed = 1.2 * world.difficulty.gkSkill + 0.3;
        keeper.diving = true;
      }
    }
  } else keeper.diving = false;
  steer(keeper, tx, ty, dt, speed);
}

// An outfield player without the ball.
export function offBallBrain(player, world, dt) {
  const ball = world.ball;
  const myTeamHasIt = ball.owner && ball.owner.team === player.team;
  const dir = attackDir(player.team);
  const base = baseSpot(player, world);
  const speed = world.difficulty.aiSpeed * (player.team === 'away' ? 1 : 0.97);
  if (myTeamHasIt) {
    // Support: push up, spread wide, and the two furthest forward make runs.
    const push = 90 * dir;
    let tx = base.x + push, ty = base.y;
    if (player.role === 'FW' || (player.role === 'MF' && world.rng.chance(1.2 * dt))) {
      tx = base.x + 210 * dir;
      ty = clamp(base.y + (ball.y - base.y) * 0.3, PITCH.marginY + 40, PITCH.marginY + PITCH.height - 40);
    }
    // Stay onside of the ball's line and keep a yard of space from teammates.
    steer(player, tx, ty, dt, speed);
  } else if (ball.owner) {
    // Defend: the nearest two press the carrier, the rest mark and hold shape.
    const carrier = ball.owner;
    const dCarrier = dist(player.x, player.y, carrier.x, carrier.y);
    const mates = world.players.filter((p) => p.team === player.team && p.role !== 'GK');
    const sorted = [...mates].sort((a, b) => dist(a.x, a.y, carrier.x, carrier.y) - dist(b.x, b.y, carrier.x, carrier.y));
    const pressRank = sorted.indexOf(player);
    if (pressRank === 0) {
      // Press: run at the ball's near future, not its heels.
      steer(player, carrier.x + carrier.vx * 0.25, carrier.y + carrier.vy * 0.25, dt, speed * world.difficulty.aiPress + 0.25);
    } else if (pressRank === 1) {
      // Second presser cuts the passing lane to the nearest teammate.
      const lane = nearestTeammateOf(carrier, world);
      steer(player, (carrier.x + lane.x) / 2, (carrier.y + lane.y) / 2, dt, speed);
    } else {
      // Hold the shape, shifted toward the ball.
      steer(player, base.x + (ball.x - base.x) * 0.25, base.y + (ball.y - base.y) * 0.2, dt, speed * 0.9);
    }
    void dCarrier;
  } else {
    // Loose ball: everyone converges, nearest first.
    const mates = world.players.filter((p) => p.team === player.team && p.role !== 'GK');
    const sorted = [...mates].sort((a, b) => dist(a.x, a.y, ball.x, ball.y) - dist(b.x, b.y, ball.x, ball.y));
    if (sorted[0] === player || sorted[1] === player) {
      steer(player, ball.x + ball.vx * 0.3, ball.y + ball.vy * 0.3, dt, speed);
    } else {
      steer(player, base.x, base.y, dt, speed * 0.9);
    }
  }
}

function nearestTeammateOf(player, world) {
  let best = null, bd = Infinity;
  for (const p of world.players) {
    if (p.team !== player.team || p === player || p.role === 'GK') continue;
    const d = dist(p.x, p.y, player.x, player.y);
    if (d < bd) { bd = d; best = p; }
  }
  return best || player;
}

// An AI ball carrier decides: shoot, pass, through-ball or dribble.
// Returns an action object the world executes. Chances are per second,
// scaled by dt so the decision rate does not depend on the frame rate.
export function carrierBrain(player, world, dt) {
  const ball = world.ball;
  const dir = attackDir(player.team);
  const goal = goalCenter(player.team, true);
  const dGoal = dist(player.x, player.y, goal.x, goal.y);
  const rng = world.rng;
  const react = world.difficulty.aiReact;
  const k = dt * 60;
  // Shoot when close and the angle is there.
  if (dGoal < 270 && rng.chance(0.055 * react * k)) {
    const chip = keeperOffLine(world, player.team) && dGoal < 190 && rng.chance(0.35);
    return { type: 'shoot', power: 0.55 + rng.range(0, 0.45), chip };
  }
  // Through-ball when a runner is ahead and the lane is open.
  const runner = bestRunner(player, world);
  if (runner && rng.chance(0.03 * react * k)) {
    return { type: 'through', target: runner };
  }
  // Pass when pressed hard or a teammate is clearly open ahead.
  const nearestDef = nearestOpponent(player, world);
  const openMate = bestPassTarget(player, world);
  if (openMate && ((nearestDef < 46 && rng.chance(0.09 * react * k)) || (openMate.score > 1.25 && rng.chance(0.035 * react * k)))) {
    return { type: 'pass', target: openMate.player };
  }
  // Dribble: toward goal, sidestepping the nearest defender — never flee
  // straight away from them, or the carrier gets pinned in its own corner.
  const gx = goal.x, gy = goal.y;
  const def = nearestOpponentPlayer(player, world);
  let tx = gx - dir * 60, ty = gy;
  if (def) {
    const toGoalX = gx - player.x, toGoalY = gy - player.y;
    const gl = Math.hypot(toGoalX, toGoalY) || 1;
    const awayX = player.x - def.x, awayY = player.y - def.y;
    const al = Math.hypot(awayX, awayY) || 1;
    const dDef = al;
    // The closer the defender, the harder the sidestep — but the goalward
    // pull always wins, so the run bends around the defender, not away.
    const side = dDef < 70 ? 110 : 40;
    tx = player.x + (toGoalX / gl) * 170 + (awayX / al) * side;
    ty = player.y + (toGoalY / gl) * 170 + (awayY / al) * side;
  }
  return { type: 'dribble', x: clamp(tx, PITCH.marginX, PITCH.marginX + PITCH.width), y: clamp(ty, PITCH.marginY, PITCH.marginY + PITCH.height) };
}

function keeperOffLine(world, team) {
  const gk = world.players.find((p) => p.team === team && p.role === 'GK');
  if (!gk) return false;
  const ownX = team === 'home' ? PITCH.marginX : PITCH.marginX + PITCH.width;
  return Math.abs(gk.x - ownX) > 70;
}

function nearestOpponent(player, world) {
  let bd = Infinity;
  for (const p of world.players) {
    if (p.team === player.team) continue;
    bd = Math.min(bd, dist(p.x, p.y, player.x, player.y));
  }
  return bd;
}

function nearestOpponentPlayer(player, world) {
  let best = null, bd = Infinity;
  for (const p of world.players) {
    if (p.team === player.team) continue;
    const d = dist(p.x, p.y, player.x, player.y);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}

function bestRunner(carrier, world) {
  const dir = attackDir(carrier.team);
  let best = null, bestScore = 0;
  for (const p of world.players) {
    if (p.team !== carrier.team || p === carrier || p.role === 'GK') continue;
    const ahead = (p.x - carrier.x) * dir;
    if (ahead < 40) continue;
    const openness = nearestOpponent(p, world);
    const score = ahead * 0.4 + openness * 0.6;
    if (score > bestScore && openness > 55) { bestScore = score; best = p; }
  }
  return best;
}

function bestPassTarget(carrier, world) {
  const dir = attackDir(carrier.team);
  let best = null, bestScore = 0;
  for (const p of world.players) {
    if (p.team !== carrier.team || p === carrier || p.role === 'GK') continue;
    const d = dist(p.x, p.y, carrier.x, carrier.y);
    if (d < 30 || d > 520) continue;
    const forward = (p.x - carrier.x) * dir;
    const openness = nearestOpponent(p, world);
    const score = (forward > 0 ? 1.15 : 0.8) * (0.5 + openness / 160) * (1 - d / 900);
    if (score > bestScore) { bestScore = score; best = p; }
  }
  return best ? { player: best, score: bestScore } : null;
}
