// Glimmerhold Tactics — bootstrap: canvas, game loop, input wiring and the
// ?shot= staging hook used for screenshots. Static files only, no network.
import { VIEW_H, VIEW_W } from './config.js';
import { createGame, endPlayerTurn, stepEnemyPhase } from './game.js';
import { draw } from './render.js';
import { handleKey, handleTileClick, tileFromPoint } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? 7) || 7;
const state = createGame(seed);
const ui = { mouseX: 0, mouseY: 0, cursor: null };

// Exposed for playtesting and debugging from the console.
window.game = state;

const shot = params.get('shot');
if (shot) {
  stageShot(shot, state);
  state.staged = true;
  // Staged frames never tick, so floats from the autopilot would pile up:
  // keep only the freshest few, none at all behind an end panel.
  state.floats = state.screen === 'mapclear' || state.screen === 'victory' ? [] : state.floats.slice(-3);
}

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
    y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
  };
}

canvas.addEventListener('mousemove', (event) => {
  const p = canvasPoint(event);
  ui.mouseX = p.x;
  ui.mouseY = p.y;
  const tile = tileFromPoint(p.x, p.y);
  state.hover = tile;
  if (tile) ui.cursor = { ...tile };
});

canvas.addEventListener('click', (event) => {
  if (state.staged) return;
  const p = canvasPoint(event);
  const tile = tileFromPoint(p.x, p.y);
  // End Turn button in the side panel (same geometry as render.js).
  if (tile === null) {
    const panelX = 24 + 720 + 24; // GRID_X + GRID_W + 24
    const btnY = 104 + 576 - 52; // GRID_Y + GRID_H - 52
    if (p.x >= panelX + 16 && p.x <= panelX + 488 - 16 && p.y >= btnY && p.y <= btnY + 40) {
      if (state.screen === 'play' && state.phase === 'player') endPlayerTurn(state);
      return;
    }
    return;
  }
  handleTileClick(state, tile);
});

canvas.addEventListener('contextmenu', (event) => {
  event.preventDefault();
  state.selectedId = null;
  state.targeting = null;
});

window.addEventListener('keydown', (event) => {
  if (event.key === 'Tab') event.preventDefault();
  if (state.staged) return;
  handleKey(state, event.key, ui);
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!state.staged) {
    stepEnemyPhase(state, dt);
    for (const f of state.floats) f.ttl -= dt;
    state.floats = state.floats.filter((f) => f.ttl > 0);
  }
  draw(ctx, state, ui);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
