// Glimmerhold Tactics — mouse + keyboard input: select, move, attack,
// abilities, end turn, and screen transitions.
import { COLS, GRID_X, GRID_Y, ROWS, TILE } from './config.js';
import {
  attack, attackableTargets, endPlayerTurn, moveUnit, nextMap, reachableTiles,
  restartCampaign, selectedUnit, useAbility,
} from './game.js';
import { isMuted, sfx, toggleMute } from './audio.js';

export function tileFromPoint(px, py) {
  const x = Math.floor((px - GRID_X) / TILE);
  const y = Math.floor((py - GRID_Y) / TILE);
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return { x, y };
}

/** Act on a tile click (or Enter on the keyboard cursor). Returns true if handled. */
export function handleTileClick(state, tile) {
  if (state.screen === 'title') {
    state.screen = 'play';
    sfx.select();
    return true;
  }
  if (state.screen === 'mapclear') {
    nextMap(state);
    sfx.select();
    return true;
  }
  if (state.screen === 'victory' || state.screen === 'defeat') {
    restartCampaign(state);
    sfx.select();
    return true;
  }
  if (state.phase !== 'player' || state.screen !== 'play') return false;
  const sel = selectedUnit(state);
  // Aimed ability first.
  if (sel && state.targeting === 'burst') {
    if (useAbility(state, sel, tile)) state.targeting = null;
    else sfx.denied();
    return true;
  }
  const clicked = state.units.find((u) => u.alive && u.x === tile.x && u.y === tile.y) ?? null;
  if (clicked && clicked.side === 'hero') {
    state.selectedId = clicked.uid;
    state.targeting = null;
    sfx.select();
    return true;
  }
  if (sel && !sel.acted) {
    // Attack a valid target.
    const target = attackableTargets(state, sel).find((t) => t.x === tile.x && t.y === tile.y);
    if (target) {
      const pierce = !!state.pierceNext[sel.uid];
      if (pierce) delete state.pierceNext[sel.uid];
      attack(state, sel, target, { pierce });
      state.targeting = null;
      return true;
    }
    // Move to a reachable tile.
    if (!sel.moved && reachableTiles(state, sel).some((t) => t.x === tile.x && t.y === tile.y)) {
      moveUnit(state, sel, tile.x, tile.y);
      return true;
    }
  }
  // Clicked empty ground with nothing valid: deselect.
  state.selectedId = null;
  state.targeting = null;
  return true;
}

/** Arm the selected unit's ability (Q). Instant ones fire at once; Ember Burst aims. */
export function triggerAbility(state) {
  const sel = selectedUnit(state);
  if (!sel || state.phase !== 'player' || state.screen !== 'play') return;
  if (!sel.ability || sel.abilityCd > 0 || sel.acted) {
    sfx.denied();
    return;
  }
  if (sel.ability.id === 'burst') {
    state.targeting = state.targeting === 'burst' ? null : 'burst';
    sfx.select();
    return;
  }
  useAbility(state, sel, null);
}

/** Cycle selection to the next hero who has not acted yet. */
export function cycleHero(state) {
  const ready = state.units.filter((u) => u.alive && u.side === 'hero' && !u.acted);
  if (ready.length === 0) return;
  const cur = selectedUnit(state);
  const idx = cur ? ready.findIndex((u) => u.uid === cur.uid) : -1;
  const next = ready[(idx + 1) % ready.length];
  state.selectedId = next.uid;
  state.targeting = null;
  sfx.select();
}

/** Keyboard handling. `ui` carries the keyboard cursor tile. */
export function handleKey(state, key, ui) {
  const k = key.toLowerCase();
  if (k === 'm') {
    toggleMute();
    return;
  }
  if (k === 'enter' || k === ' ') {
    if (key === ' ' && state.screen === 'play' && state.phase === 'player') {
      endPlayerTurn(state);
      return;
    }
    if (k === 'enter') {
      if (state.screen === 'title') { state.screen = 'play'; sfx.select(); }
      else if (state.screen === 'mapclear') { nextMap(state); sfx.select(); }
      else if (state.screen === 'victory' || state.screen === 'defeat') { restartCampaign(state); sfx.select(); }
      else if (ui.cursor) handleTileClick(state, ui.cursor);
    }
    return;
  }
  if (state.screen !== 'play' || state.phase !== 'player') return;
  if (k === 'q') { triggerAbility(state); return; }
  if (k === 'tab') { cycleHero(state); return; }
  if (k === 'escape') { state.selectedId = null; state.targeting = null; return; }
  const dirs = { arrowup: [0, -1], arrowdown: [0, 1], arrowleft: [-1, 0], arrowright: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] };
  const dir = dirs[k];
  if (dir) {
    if (!ui.cursor) ui.cursor = { x: 0, y: 0 };
    ui.cursor.x = Math.max(0, Math.min(COLS - 1, ui.cursor.x + dir[0]));
    ui.cursor.y = Math.max(0, Math.min(ROWS - 1, ui.cursor.y + dir[1]));
    state.hover = { ...ui.cursor };
  }
}

export function muteLabel() {
  return isMuted() ? 'Sound: off (M)' : 'Sound: on (M)';
}
