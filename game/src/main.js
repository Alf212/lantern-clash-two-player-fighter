// main.js — boots Lantern Clash: wires input, audio, match and renderer,
// runs the fixed-step loop, and keeps a live status line for play-testing.

import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createMatch } from './game.js';
import { createRenderer } from './render.js';

const canvas = document.getElementById('game');
const statusLine = document.getElementById('status');
const fightButton = document.getElementById('fight-button');
const rematchButton = document.getElementById('rematch-button');

const input = createInput();
const audio = createAudio();
const renderer = createRenderer(canvas);

let game;
function syncButtons() {
  // createMatch fires phase changes while it is still being built (its
  // staged scenes and autopilot start a round at once), before this
  // assignment lands: ignore those until the game object exists.
  if (!game) return;
  const { phase } = game.match;
  fightButton.hidden = phase !== 'title';
  rematchButton.hidden = phase !== 'over';
}
game = createMatch(input, audio, syncButtons);
syncButtons();

fightButton.addEventListener('click', () => game.startFromButton());
rematchButton.addEventListener('click', () => game.rematchFromButton());
window.addEventListener('keydown', (event) => {
  if (event.code === 'Enter' && game.match.phase === 'title') game.startFromButton();
  if (event.code === 'KeyR' && game.match.phase === 'over') game.rematchFromButton();
});

function updateStatus() {
  const { match } = game;
  statusLine.textContent = JSON.stringify({
    phase: match.phase,
    p1hp: match.p1.hp,
    p2hp: match.p2.hp,
    p1meter: Math.round(match.p1.meter),
    p2meter: Math.round(match.p2.meter),
    timer: Math.max(0, Math.ceil(match.timerSeconds)),
    winner: match.winner ? match.winner.def.id : null,
    frames: match.phaseFrames,
  });
}

let lastTime = performance.now();
function frame(now) {
  const elapsed = now - lastTime;
  lastTime = now;
  // Fixed 60 Hz steps, capped so a slow frame never spirals.
  const steps = Math.min(3, Math.max(1, Math.round(elapsed / (1000 / 60))));
  for (let i = 0; i < steps; i++) game.update();
  renderer.draw(game.match, now);
  updateStatus();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
