// Glimmerhold Tactics — rules: movement, attacks, abilities, enemy AI,
// turn order and win/lose. Pure state logic; rendering lives in render.js.
import { BASE_HIT, COLS, FOES, HEROES, MIN_HIT, ROWS, TERRAIN, CRIT_CHANCE, CRIT_MULT } from './config.js';
import { LEVELS } from './levels.js';
import { makeRng } from './random.js';
import { sfx } from './audio.js';

let uidCounter = 1;

const TERRAIN_CHAR = { '.': 'grass', F: 'forest', '#': 'rock', r: 'rubble', '~': 'ember' };

export function createGame(seed = 7) {
  const state = {
    seed,
    rng: makeRng(seed),
    levelIndex: 0,
    terrain: [],
    units: [],
    round: 1,
    phase: 'player', // 'player' | 'enemy' | 'done'
    selectedId: null,
    hover: null, // {x, y}
    targeting: null, // ability id being aimed, or null
    pierceNext: {}, // uid -> true when Sella's Piercing Shot is armed
    log: [],
    floats: [], // {x, y, text, color, ttl}
    kills: 0,
    score: 0,
    screen: 'title',
    enemyQueue: [],
    enemyTimer: 0,
    mapScore: 0,
    campaignScore: 0,
    heroesLost: 0,
  };
  loadLevel(state, 0);
  return state;
}

export function loadLevel(state, index) {
  const level = LEVELS[index];
  state.levelIndex = index;
  state.terrain = level.terrain.map((row) => [...row].map((ch) => TERRAIN_CHAR[ch] ?? 'grass'));
  state.units = [];
  state.round = 1;
  state.phase = 'player';
  state.selectedId = null;
  state.targeting = null;
  state.pierceNext = {};
  state.enemyQueue = [];
  state.enemyTimer = 0;
  level.heroes.forEach(([x, y], i) => {
    const def = HEROES[i];
    state.units.push(makeUnit(def, 'hero', x, y));
  });
  level.foes.forEach(({ kind, at }) => {
    state.units.push(makeUnit(FOES[kind], 'foe', at[0], at[1]));
  });
  state.log = [`${level.name} — ${level.brief}`];
  log(state, 'Your move: click a lantern-keeper, then a blue tile to move.');
}

function makeUnit(def, side, x, y) {
  return {
    uid: uidCounter++,
    side,
    kind: def.id,
    name: def.name,
    title: def.title ?? '',
    cls: def.cls ?? def.name,
    color: def.color,
    glyph: def.glyph,
    x, y,
    hp: def.hp, maxHp: def.hp,
    move: def.move, range: def.range, damage: def.damage, speed: def.speed,
    ability: def.ability ?? null,
    healer: !!def.healer,
    abilityCd: 0,
    moved: false, acted: false,
    braced: false,
    alive: true,
    score: def.score ?? 0,
  };
}

export function terrainAt(state, x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return state.terrain[y][x];
}

export function unitAt(state, x, y) {
  return state.units.find((u) => u.alive && u.x === x && u.y === y) ?? null;
}

export function aliveUnits(state, side) {
  return state.units.filter((u) => u.alive && u.side === side);
}

/** Speed order of every living unit — the turn-order bar. */
export function turnOrder(state) {
  return [...state.units].filter((u) => u.alive).sort((a, b) => b.speed - a.speed || a.uid - b.uid);
}

export function selectedUnit(state) {
  return state.units.find((u) => u.uid === state.selectedId) ?? null;
}

export function log(state, text) {
  state.log.push(text);
  if (state.log.length > 40) state.log.shift();
}

export function addFloat(state, x, y, text, color) {
  state.floats.push({ x, y, text, color, ttl: 1.1 });
}

/** BFS: every tile the unit can reach this turn, with remaining move points. */
export function reachableTiles(state, unit) {
  const seen = new Map();
  const key = (x, y) => `${x},${y}`;
  const queue = [{ x: unit.x, y: unit.y, left: unit.move }];
  seen.set(key(unit.x, unit.y), unit.move);
  const out = [];
  while (queue.length > 0) {
    const cur = queue.shift();
    if (!(cur.x === unit.x && cur.y === unit.y)) out.push({ x: cur.x, y: cur.y });
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      const t = TERRAIN[terrainAt(state, nx, ny)];
      if (t.blocks) continue;
      const occ = unitAt(state, nx, ny);
      if (occ) continue;
      const cost = t.moveCost;
      const left = cur.left - cost;
      if (left < 0) continue;
      const k = key(nx, ny);
      if ((seen.get(k) ?? -1) >= left) continue;
      seen.set(k, left);
      queue.push({ x: nx, y: ny, left });
    }
  }
  return out;
}

/** Bresenham line of sight: rock blocks sight. */
export function hasLineOfSight(state, x0, y0, x1, y1) {
  let dx = Math.abs(x1 - x0);
  let dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;
  let x = x0;
  let y = y0;
  while (!(x === x1 && y === y1)) {
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
    if (x === x1 && y === y1) break;
    if (terrainAt(state, x, y) === 'rock') return false;
  }
  return true;
}

export function manhattan(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

/** Tiles the unit could attack from its current tile (enemy or, for the healer, ally). */
export function attackableTargets(state, unit) {
  return state.units.filter((t) => {
    if (!t.alive || t.uid === unit.uid) return false;
    if (unit.healer) {
      if (t.side !== 'hero' || t.hp >= t.maxHp) return false;
    } else if (t.side === unit.side) {
      return false;
    }
    if (manhattan(unit, t) > unit.range) return false;
    if (unit.range > 1 && !hasLineOfSight(state, unit.x, unit.y, t.x, t.y)) return false;
    return true;
  });
}

export function hitChance(state, attacker, defender, { pierce = false } = {}) {
  if (pierce) return BASE_HIT;
  let chance = BASE_HIT;
  const t = TERRAIN[terrainAt(state, defender.x, defender.y)];
  chance -= t.evade;
  if (defender.braced) chance -= 15;
  return Math.max(MIN_HIT, chance);
}

/** Resolve one attack (or heal). Returns a short report for the log. */
export function attack(state, attacker, defender, { pierce = false } = {}) {
  if (attacker.healer && defender.side === 'hero') {
    const amount = 5 + Math.floor(state.rng() * 3);
    const healed = Math.min(amount, defender.maxHp - defender.hp);
    defender.hp += healed;
    addFloat(state, defender.x, defender.y, `+${healed}`, '#7fe08a');
    sfx.heal();
    log(state, `${attacker.name} mends ${defender.name} for ${healed} HP.`);
    attacker.acted = true;
    return { kind: 'heal', amount: healed };
  }
  const chance = hitChance(state, attacker, defender, { pierce });
  const roll = state.rng() * 100;
  if (roll >= chance) {
    const why = terrainAt(state, defender.x, defender.y) === 'forest'
      ? ' — the Oldwood hid them (+20 evade)'
      : defender.braced ? ' — Shield Wall turned it aside' : '';
    addFloat(state, defender.x, defender.y, 'MISS', '#cfd6e4');
    sfx.miss();
    log(state, `${attacker.name} attacks ${defender.name}… and misses (${Math.round(chance)}% to hit)${why}.`);
    attacker.acted = true;
    return { kind: 'miss', chance };
  }
  const crit = state.rng() * 100 < CRIT_CHANCE;
  let dmg = attacker.damage + (pierce ? 4 : 0);
  if (crit) dmg = Math.round(dmg * CRIT_MULT);
  defender.hp = Math.max(0, defender.hp - dmg);
  addFloat(state, defender.x, defender.y, crit ? `-${dmg} CRIT!` : `-${dmg}`, crit ? '#ffd23e' : '#ff8a7a');
  if (crit) sfx.crit(); else sfx.hit();
  log(state, `${attacker.name} hits ${defender.name} for ${dmg}${crit ? ' — a critical blow!' : ''} (${Math.round(chance)}% to hit).`);
  attacker.acted = true;
  if (defender.hp <= 0) killUnit(state, defender, attacker);
  return { kind: 'hit', damage: dmg, crit, chance };
}

function killUnit(state, victim, killer) {
  victim.alive = false;
  victim.hp = 0;
  sfx.die();
  if (victim.side === 'foe') {
    state.kills += 1;
    state.score += victim.score;
    state.mapScore += victim.score;
    log(state, `${victim.name} falls. +${victim.score} points.`);
  } else {
    state.heroesLost += 1;
    log(state, `${victim.name} has fallen! The light dims…`);
  }
  if (state.selectedId === victim.uid) state.selectedId = null;
  checkEnd(state);
}

function checkEnd(state) {
  if (state.phase === 'done') return;
  if (aliveUnits(state, 'foe').length === 0) {
    state.phase = 'done';
    if (state.levelIndex >= LEVELS.length - 1) {
      state.campaignScore += state.mapScore;
      state.mapScore = 0;
      state.screen = 'victory';
      sfx.win();
      log(state, 'The Hollow King is broken. Glimmerhold keeps its light!');
    } else {
      state.screen = 'mapclear';
      sfx.win();
      log(state, `${LEVELS[state.levelIndex].name} is clear!`);
    }
  } else if (aliveUnits(state, 'hero').length === 0) {
    state.phase = 'done';
    state.screen = 'defeat';
    sfx.lose();
    log(state, 'Every lantern-keeper has fallen. The Hollow take the town…');
  }
}

export function moveUnit(state, unit, x, y) {
  const tiles = reachableTiles(state, unit);
  if (!tiles.some((t) => t.x === x && t.y === y)) return false;
  unit.x = x;
  unit.y = y;
  unit.moved = true;
  sfx.move();
  return true;
}

/** Fire an ability. `target` is a tile {x, y} for aimed abilities. */
export function useAbility(state, unit, target) {
  const ab = unit.ability;
  if (!ab || unit.abilityCd > 0 || unit.acted) return false;
  if (ab.id === 'wall') {
    unit.braced = true;
    unit.abilityCd = ab.cd;
    unit.acted = true;
    sfx.select();
    log(state, `${unit.name} raises Shield Wall — +15 evade, and nearby Hollow will strike him first.`);
    return true;
  }
  if (ab.id === 'pierce') {
    state.pierceNext[unit.uid] = true;
    unit.abilityCd = ab.cd;
    log(state, `${unit.name} nocks a Piercing Shot — her next attack ignores cover and deals +4 damage.`);
    sfx.select();
    return true;
  }
  if (ab.id === 'mending') {
    let healed = 0;
    for (const ally of aliveUnits(state, 'hero')) {
      if (manhattan(unit, ally) <= 2 && ally.hp < ally.maxHp) {
        const amount = Math.min(8, ally.maxHp - ally.hp);
        ally.hp += amount;
        healed += amount;
        addFloat(state, ally.x, ally.y, `+${amount}`, '#7fe08a');
      }
    }
    unit.abilityCd = ab.cd;
    unit.acted = true;
    sfx.heal();
    log(state, `${unit.name} calls Mending Light, restoring ${healed} HP across the squad.`);
    return true;
  }
  if (ab.id === 'burst') {
    if (!target) return false;
    if (manhattan(unit, target) > unit.range + 1) return false;
    sfx.fire();
    let hit = 0;
    for (let dx = -1; dx <= 1; dx += 1) {
      for (let dy = -1; dy <= 1; dy += 1) {
        const tx = target.x + dx;
        const ty = target.y + dy;
        if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) continue;
        const t = terrainAt(state, tx, ty);
        if (!TERRAIN[t].blocks) state.terrain[ty][tx] = 'ember';
        const foe = unitAt(state, tx, ty);
        if (foe && foe.side === 'foe') {
          foe.hp = Math.max(0, foe.hp - 6);
          addFloat(state, tx, ty, '-6', '#ff6b4a');
          hit += 1;
          if (foe.hp <= 0) killUnit(state, foe, unit);
        }
      }
    }
    unit.abilityCd = ab.cd;
    unit.acted = true;
    log(state, `${unit.name} unleashes Ember Burst — ${hit} foe${hit === 1 ? '' : 's'} scorched, the ground left burning.`);
    return true;
  }
  return false;
}

export function endPlayerTurn(state) {
  if (state.phase !== 'player') return;
  state.selectedId = null;
  state.targeting = null;
  state.phase = 'enemy';
  state.enemyQueue = aliveUnits(state, 'foe').sort((a, b) => b.speed - a.speed);
  state.enemyTimer = 0.45;
  log(state, `— Round ${state.round}: the Hollow stir…`);
  sfx.turn();
}

function scorchCheck(state, unit) {
  if (terrainAt(state, unit.x, unit.y) === 'ember') {
    unit.hp = Math.max(0, unit.hp - 4);
    addFloat(state, unit.x, unit.y, '-4 ember', '#ff9a3d');
    log(state, `${unit.name} stands in embers and takes 4 damage.`);
    if (unit.hp <= 0) killUnit(state, unit, null);
  }
}

/** One enemy acts: move toward the nearest hero, then attack if able. */
function enemyAct(state, foe) {
  if (!foe.alive) return;
  scorchCheck(state, foe);
  if (!foe.alive || state.phase === 'done') return;
  const heroes = aliveUnits(state, 'hero');
  if (heroes.length === 0) return;
  // A braced Warden next to the foe draws its attack.
  const braced = heroes.find((h) => h.braced && manhattan(foe, h) <= foe.range);
  let target = braced ?? null;
  if (!target) {
    const inRange = attackableTargets(state, foe);
    target = inRange.length > 0 ? inRange[0] : null;
  }
  if (!target) {
    // Walk toward the nearest hero: pick the reachable tile closest to them.
    const tiles = reachableTiles(state, foe);
    let best = null;
    let bestDist = Infinity;
    for (const t of tiles) {
      const d = Math.min(...heroes.map((h) => Math.abs(h.x - t.x) + Math.abs(h.y - t.y)));
      if (d < bestDist) { bestDist = d; best = t; }
    }
    if (best) {
      foe.x = best.x;
      foe.y = best.y;
      foe.moved = true;
    }
    const inRangeAfter = attackableTargets(state, foe);
    target = inRangeAfter.length > 0 ? inRangeAfter[0] : null;
  }
  if (target) attack(state, foe, target);
}

/** Advance the enemy phase; call every frame with dt seconds. */
export function stepEnemyPhase(state, dt) {
  if (state.phase !== 'enemy') return;
  state.enemyTimer -= dt;
  if (state.enemyTimer > 0) return;
  const foe = state.enemyQueue.shift();
  if (foe) {
    enemyAct(state, foe);
    state.enemyTimer = 0.45;
    return;
  }
  // Enemy phase over: new round, heroes refresh.
  state.phase = 'player';
  state.round += 1;
  for (const u of state.units) {
    if (!u.alive) continue;
    u.moved = false;
    u.acted = false;
    u.braced = false;
    if (u.abilityCd > 0) u.abilityCd -= 1;
  }
  // Ember scorch at the start of the heroes' round.
  for (const hero of aliveUnits(state, 'hero')) scorchCheck(state, hero);
  log(state, `— Round ${state.round}: your move.`);
  sfx.turn();
}

export function nextMap(state) {
  if (state.levelIndex < LEVELS.length - 1) {
    state.campaignScore += state.mapScore;
    state.mapScore = 0;
    loadLevel(state, state.levelIndex + 1);
    state.screen = 'play';
  }
}

export function restartCampaign(state) {
  state.campaignScore = 0;
  state.kills = 0;
  state.score = 0;
  state.heroesLost = 0;
  state.mapScore = 0;
  loadLevel(state, 0);
  state.screen = 'play';
}
