// physics.js — one job: the ball. Position, velocity, height (z), friction,
// boards and the goal line. Pure functions over plain objects: no DOM, so
// the match engine and the headless tests share the exact same ball.
import { PITCH } from './config.js';

export function makeBall(x, y) {
  return { x, y, z: 0, vx: 0, vy: 0, vz: 0, owner: null, lastTouch: null, looseTimer: 0 };
}

// Step the ball one tick. Returns 'goal-home' | 'goal-away' | 'bounce' | null.
// The pitch has boards (arena style): the ball never leaves play, it bounces
// back — except through a goal mouth, which is a goal.
export function stepBall(ball, dt, friction) {
  if (ball.owner) return null;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  if (ball.z > 0) ball.vz -= 520 * dt; // gravity on the rising ball
  if (ball.z <= 0) { ball.z = 0; ball.vz = 0; }
  const f = Math.exp(-friction * dt);
  ball.vx *= f; ball.vy *= f;
  if (Math.abs(ball.vx) < 4) ball.vx = 0;
  if (Math.abs(ball.vy) < 4) ball.vy = 0;
  ball.looseTimer += dt;

  const left = PITCH.marginX;
  const right = PITCH.marginX + PITCH.width;
  const top = PITCH.marginY;
  const bottom = PITCH.marginY + PITCH.height;
  const cy = PITCH.marginY + PITCH.height / 2;
  const mouth = PITCH.goalWidth / 2;
  const inMouth = Math.abs(ball.y - cy) < mouth;

  // Goal lines: through the mouth, under the bar (z < 90) — a goal. This
  // check must come before the board bounce at the line, or no shot can
  // ever cross it: the line bounce would send every shot back first.
  if (ball.x > right && inMouth && ball.z < 90) return 'goal-home';
  if (ball.x < left && inMouth && ball.z < 90) return 'goal-away';
  // Over the bar or wide of the mouth: bounce off the boards behind the goal.
  if (ball.x < left - PITCH.goalDepth) { ball.x = left - PITCH.goalDepth; ball.vx = Math.abs(ball.vx) * 0.55; return 'bounce'; }
  if (ball.x > right + PITCH.goalDepth) { ball.x = right + PITCH.goalDepth; ball.vx = -Math.abs(ball.vx) * 0.55; return 'bounce'; }
  if (ball.x < left) { ball.x = left; ball.vx = Math.abs(ball.vx) * 0.55; return 'bounce'; }
  if (ball.x > right) { ball.x = right; ball.vx = -Math.abs(ball.vx) * 0.55; return 'bounce'; }
  if (ball.y < top) { ball.y = top; ball.vy = Math.abs(ball.vy) * 0.55; return 'bounce'; }
  if (ball.y > bottom) { ball.y = bottom; ball.vy = -Math.abs(ball.vy) * 0.55; return 'bounce'; }
  return null;
}

export function ballSpeed(ball) {
  return Math.hypot(ball.vx, ball.vy);
}

export function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

// Where the ball will be in `t` seconds if nothing touches it.
export function leadPosition(ball, t) {
  return { x: ball.x + ball.vx * t, y: ball.y + ball.vy * t };
}
