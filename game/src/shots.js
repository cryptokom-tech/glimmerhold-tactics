// Staged screenshot scenes behind ?shot=cover|attack|ability|victory&seed=7.
// Every scene is produced by the real rules: the autopilot moves and attacks
// with the same functions a player uses, enemies act with the real AI, and
// the frame is whatever the game really looks like at that moment. The same
// seed always gives the same frame.
import { COLS, ROWS } from './config.js';
import {
  aliveUnits, attack, attackableTargets, endPlayerTurn, loadLevel, moveUnit,
  nextMap, reachableTiles, stepEnemyPhase, useAbility,
} from './game.js';

/** One full round of greedy play: each hero moves toward the nearest foe and attacks. */
function autopilotRound(state) {
  for (const hero of [...aliveUnits(state, 'hero')]) {
    if (state.phase !== 'player') break;
    if (!hero.alive) continue;
    const foes = aliveUnits(state, 'foe');
    if (foes.length === 0) break;
    // Healers mend a hurt ally first when one is in range.
    if (hero.healer) {
      const hurt = attackableTargets(state, hero)[0];
      if (hurt) { attack(state, hero, hurt); continue; }
    }
    // Ember Burst when two or more foes fit in one 3x3 patch.
    if (hero.ability && hero.ability.id === 'burst' && hero.abilityCd === 0) {
      const best = bestBurstTile(state, hero);
      if (best && countFoesInPatch(state, best) >= 2) {
        useAbility(state, hero, best);
        continue;
      }
    }
    let target = attackableTargets(state, hero)[0];
    if (!target) {
      const tiles = reachableTiles(state, hero);
      let best = null;
      let bestDist = Infinity;
      for (const t of tiles) {
        const d = Math.min(...foes.map((f) => Math.abs(f.x - t.x) + Math.abs(f.y - t.y)));
        if (d < bestDist) { bestDist = d; best = t; }
      }
      if (best) moveUnit(state, hero, best.x, best.y);
      target = attackableTargets(state, hero)[0];
    }
    if (target) attack(state, hero, target);
  }
  if (state.phase === 'player') endPlayerTurn(state);
  let guard = 0;
  while (state.phase === 'enemy' && guard < 50) {
    stepEnemyPhase(state, 10);
    guard += 1;
  }
}

function countFoesInPatch(state, c) {
  let n = 0;
  for (let dx = -1; dx <= 1; dx += 1) {
    for (let dy = -1; dy <= 1; dy += 1) {
      const u = state.units.find((v) => v.alive && v.side === 'foe' && v.x === c.x + dx && v.y === c.y + dy);
      if (u) n += 1;
    }
  }
  return n;
}

function bestBurstTile(state, hero) {
  let best = null;
  let bestCount = 0;
  for (let x = 0; x < COLS; x += 1) {
    for (let y = 0; y < ROWS; y += 1) {
      if (Math.abs(hero.x - x) + Math.abs(hero.y - y) > hero.range + 1) continue;
      const n = countFoesInPatch(state, { x, y });
      if (n > bestCount) { bestCount = n; best = { x, y }; }
    }
  }
  return best;
}

/** First hero (optionally of a kind) that can attack something right now. */
function heroWithTarget(state, kind = null) {
  for (const hero of aliveUnits(state, 'hero')) {
    if (kind && hero.kind !== kind) continue;
    if (hero.acted) continue;
    const targets = attackableTargets(state, hero);
    if (targets.length > 0) return { hero, target: targets[0] };
  }
  return null;
}

/** Run autopilot rounds until `cond` holds or the round cap is hit. */
function playUntil(state, cond, maxRounds = 8) {
  for (let i = 0; i < maxRounds; i += 1) {
    if (state.screen !== 'play' || cond(state)) return true;
    autopilotRound(state);
  }
  return cond(state);
}

/** Set `state` to the named scene and return the screen to draw. */
export function stageShot(name, state) {
  state.staged = true;
  loadLevel(state, 0);
  state.screen = 'play';
  state.log = [];
  if (name === 'cover') {
    playUntil(state, (s) => heroWithTarget(s) !== null, 6);
    const found = heroWithTarget(state);
    if (found) {
      state.selectedId = found.hero.uid;
      state.hover = { x: found.target.x, y: found.target.y };
      state.log.push(`${found.hero.name} is in range — blue tiles are moves, the red ring is the shot.`);
    } else {
      const bram = state.units.find((u) => u.kind === 'bram');
      state.selectedId = bram.uid;
      state.hover = { x: 5, y: 3 };
    }
    return 'play';
  }
  if (name === 'attack') {
    playUntil(state, (s) => heroWithTarget(s, 'sella') !== null, 6);
    const found = heroWithTarget(state, 'sella') ?? heroWithTarget(state);
    if (found) {
      state.selectedId = found.hero.uid;
      state.hover = { x: found.target.x, y: found.target.y };
      state.log.push(`${found.hero.name} takes aim — the preview shows damage and hit chance.`);
    }
    return 'play';
  }
  if (name === 'ability') {
    playUntil(state, (s) => {
      const pip = aliveUnits(s, 'hero').find((u) => u.kind === 'pip');
      return pip && !pip.acted && pip.abilityCd === 0 && bestBurstTile(s, pip) !== null;
    }, 6);
    const pip = aliveUnits(state, 'hero').find((u) => u.kind === 'pip');
    if (pip) {
      state.selectedId = pip.uid;
      const tile = bestBurstTile(state, pip) ?? { x: 7, y: 3 };
      state.targeting = 'burst';
      state.hover = tile;
      state.log.push('Pip aims Ember Burst — every foe in the burning 3x3 takes 6 damage.');
    }
    return 'play';
  }
  if (name === 'victory') {
    // Play the whole campaign with the autopilot, advancing maps as they
    // clear; fall back to a cleared first map when the squad does not
    // survive all three.
    for (let round = 0; round < 200 && state.screen !== 'defeat' && state.screen !== 'victory'; round += 1) {
      if (state.screen === 'mapclear') { nextMap(state); continue; }
      autopilotRound(state);
    }
    if (state.screen === 'victory') return 'victory';
    if (state.screen === 'mapclear') return 'mapclear';
    // Fallback: replay map 1 only — it clears reliably. Reset the counters
    // first so the panel shows this replay alone, not the failed run.
    state.kills = 0;
    state.campaignScore = 0;
    state.mapScore = 0;
    state.heroesLost = 0;
    loadLevel(state, 0);
    state.screen = 'play';
    for (let round = 0; round < 30 && state.screen === 'play'; round += 1) autopilotRound(state);
    return state.screen === 'mapclear' ? 'mapclear' : 'play';
  }
  return 'play';
}
