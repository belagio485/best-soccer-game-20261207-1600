// main.js — one job: boot the game, run the loop, own the menu.
// The match engine lives in world.js; this file only wires input, audio,
// the menu and the frame loop together — and the ?shot= mode that renders
// one frozen frame per screenshot.
import { LEAGUES, randomClub } from './clubs.js';
import { MODES, DIFFICULTIES, PITCHES } from './config.js';
import { createInput, scriptedInput } from './input.js';
import { createMatch, update } from './world.js';
import { drawGame, drawMenu, menuLayout } from './render.js';
import { createAudio } from './audio.js';
import { buildShot } from './shots.js';
import { makeRng, hashSeed } from './random.js';
import { loadCareer } from './medals.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const audio = createAudio();
const input = createInput();
input.attach(canvas);

function careerMedalCount() {
  try {
    const raw = localStorage.getItem('tbk-medals');
    return raw ? JSON.parse(raw).length : 0;
  } catch (e) { return 0; }
}

const menu = {
  leagueIdx: 0, clubIdx: 0, modeIdx: 0, diffIdx: 1, pitchIdx: 0,
  focus: 1, // 0 league, 1 club, 2 mode, 3 difficulty, 4 pitch
  careerMedals: careerMedalCount(),
  careerMatches: loadCareer().matches,
};

let screen = 'menu';
let world = null;
let demoWorld = null;
const demoInput = scriptedInput();

function makeDemoWorld() {
  const home = LEAGUES[0].clubs[0];
  const away = randomClub(makeRng((Date.now() % 2147483647) >>> 0), home.name);
  const w = createMatch({
    homeClub: home, awayClub: away,
    mode: 'quick', difficulty: 'amateur', pitch: 'meadow',
    seed: (Date.now() % 100000) >>> 0,
  });
  w.demo = true;
  return w;
}

function startMatch() {
  const league = LEAGUES[menu.leagueIdx];
  const home = league.clubs[menu.clubIdx];
  const away = randomClub(makeRng((Date.now() % 2147483647) >>> 0), home.name);
  world = createMatch({
    homeClub: home, awayClub: away,
    mode: MODES[menu.modeIdx].id,
    difficulty: DIFFICULTIES[menu.diffIdx].id,
    pitch: PITCHES[menu.pitchIdx].id,
    seed: hashSeed(home.name + away.name + String(Date.now())),
  });
  screen = 'game';
  audio.unlock();
  audio.whistle(1);
}

function backToMenu() {
  screen = 'menu';
  menu.careerMedals = careerMedalCount();
  menu.careerMatches = loadCareer().matches;
  demoWorld = makeDemoWorld();
  world = null;
}

function inRect(mx, my, r) {
  return mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h;
}

function handleMenuClick(mx, my) {
  const L = menuLayout();
  const league = LEAGUES[menu.leagueIdx];
  if (inRect(mx, my, L.league)) {
    if (mx < L.league.x + 120) menu.leagueIdx = (menu.leagueIdx + LEAGUES.length - 1) % LEAGUES.length;
    else if (mx > L.league.x + L.league.w - 120) menu.leagueIdx = (menu.leagueIdx + 1) % LEAGUES.length;
    menu.clubIdx = 0;
    audio.click();
    return;
  }
  for (let i = 0; i < 4; i++) {
    if (inRect(mx, my, L.clubs[i])) { menu.clubIdx = i; audio.click(); return; }
  }
  for (let i = 0; i < 8; i++) {
    if (inRect(mx, my, L.modes[i])) { menu.modeIdx = i; audio.click(); return; }
  }
  for (let i = 0; i < 5; i++) {
    if (inRect(mx, my, L.diffs[i])) { menu.diffIdx = i; audio.click(); return; }
  }
  for (let i = 0; i < 6; i++) {
    if (inRect(mx, my, L.pitches[i])) { menu.pitchIdx = i; audio.click(); return; }
  }
  if (inRect(mx, my, L.start)) { audio.click(); startMatch(); }
}

function handleMenuKey(code) {
  if (code === 'ArrowUp') { menu.focus = (menu.focus + 4) % 5; audio.click(); return; }
  if (code === 'ArrowDown') { menu.focus = (menu.focus + 1) % 5; audio.click(); return; }
  const left = code === 'ArrowLeft';
  const right = code === 'ArrowRight';
  if (!left && !right) return;
  const d = left ? -1 : 1;
  if (menu.focus === 0) { menu.leagueIdx = (menu.leagueIdx + d + LEAGUES.length) % LEAGUES.length; menu.clubIdx = 0; }
  if (menu.focus === 1) menu.clubIdx = (menu.clubIdx + d + 4) % 4;
  if (menu.focus === 2) menu.modeIdx = (menu.modeIdx + d + MODES.length) % MODES.length;
  if (menu.focus === 3) menu.diffIdx = (menu.diffIdx + d + DIFFICULTIES.length) % DIFFICULTIES.length;
  if (menu.focus === 4) menu.pitchIdx = (menu.pitchIdx + d + PITCHES.length) % PITCHES.length;
  audio.click();
}

// ---- shot mode: one frozen frame, rendered every frame at a fixed time,
// so a headless screenshot is byte-stable. ----
const shotParam = parseInt(params.get('shot') || '0', 10);
if (shotParam >= 1 && shotParam <= 4) {
  const shotWorld = buildShot(shotParam);
  const FIXED_NOW = 1.234;
  const loop = () => {
    drawGame(ctx, shotWorld, FIXED_NOW);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
} else {
  demoWorld = makeDemoWorld();
  let last = performance.now();
  let prevScore = 0, prevPhase = 'menu', prevShot = null;
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = now / 1000;
    if (screen === 'menu') {
      if (input.mouse.clicked) handleMenuClick(input.mouse.x, input.mouse.y);
      if (input.wasPressed('Enter')) startMatch();
      else {
        for (const code of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) {
          if (input.wasPressed(code)) handleMenuKey(code);
        }
      }
      if (demoWorld) {
        update(demoWorld, demoInput, dt);
        demoWorld.controlled = null;
        if (demoWorld.phase === 'fulltime') demoWorld = makeDemoWorld();
      }
      drawMenu(ctx, menu, demoWorld, t);
    } else if (world) {
      if (input.wasPressed('KeyM')) { audio.setMuted(!audio.isMuted()); }
      if (input.wasPressed('Escape')) { backToMenu(); }
      else if (world.phase === 'fulltime' && input.wasPressed('KeyR')) { startMatch(); }
      else {
        update(world, input, dt);
        // Sound cues from what changed this frame.
        const score = world.home + world.away;
        if (score > prevScore) { audio.cheer(true); audio.whistle(1); }
        if (world.ball.shot && world.ball.shot !== prevShot) audio.kick(0.6);
        if (world.phase === 'fulltime' && prevPhase !== 'fulltime') audio.whistle(3);
        prevScore = score; prevPhase = world.phase; prevShot = world.ball.shot;
      }
      drawGame(ctx, world, t);
    }
    input.endFrame();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
