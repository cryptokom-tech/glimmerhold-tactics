// Glimmerhold Tactics — shared constants, terrain and unit definitions.
// An original squad tactics game: four lantern-keepers defend the last lit
// town of Glimmerhold against the Hollow, shadow creatures that snuff light.
export const TILE = 72;
export const COLS = 10;
export const ROWS = 8;
export const GRID_X = 24;
export const GRID_Y = 104;
export const GRID_W = COLS * TILE;
export const GRID_H = ROWS * TILE;
export const VIEW_W = 1280;
export const VIEW_H = 800;

// Terrain kinds. Forest grants +20 evade to the unit standing in it.
// Ember tiles scorch any unit that starts its turn on one (4 damage).
// Rock blocks movement and line of fire; rubble blocks movement only.
export const TERRAIN = {
  grass: { name: 'Meadow', moveCost: 1, evade: 0, blocks: false, blocksSight: false },
  forest: { name: 'Oldwood', moveCost: 1, evade: 20, blocks: false, blocksSight: false },
  rock: { name: 'Stone', moveCost: Infinity, evade: 0, blocks: true, blocksSight: true },
  rubble: { name: 'Rubble', moveCost: Infinity, evade: 0, blocks: true, blocksSight: false },
  ember: { name: 'Ember', moveCost: 1, evade: 0, blocks: false, blocksSight: false, scorch: 4 },
};

export const BASE_HIT = 90;
export const MIN_HIT = 50;
export const CRIT_CHANCE = 10;
export const CRIT_MULT = 1.5;

// Player squad: four lantern-keepers, each with a move, a basic attack and
// one signature ability (cooldown in rounds).
export const HEROES = [
  {
    id: 'bram', name: 'Bram', title: 'the Warden', cls: 'Warden', color: '#4f8cff',
    hp: 34, move: 4, range: 1, damage: 9, speed: 5, glyph: 'shield',
    ability: { id: 'wall', name: 'Shield Wall', desc: 'Bram braces: +15 evade and taunts adjacent foes until his next turn.', cd: 2 },
  },
  {
    id: 'sella', name: 'Sella', title: 'the Sparkshot', cls: 'Sparkshot', color: '#ffb02e',
    hp: 22, move: 4, range: 3, damage: 8, speed: 7, glyph: 'bow',
    ability: { id: 'pierce', name: 'Piercing Shot', desc: 'A shot that ignores forest cover and hits for +4 damage.', cd: 2 },
  },
  {
    id: 'mira', name: 'Mira', title: 'the Mendicant', cls: 'Mendicant', color: '#7fe08a',
    hp: 24, move: 4, range: 2, damage: 5, speed: 6, glyph: 'cross', healer: true,
    ability: { id: 'mending', name: 'Mending Light', desc: 'Heal every ally within 2 tiles for 8 HP.', cd: 3 },
  },
  {
    id: 'pip', name: 'Pip', title: 'the Emberling', cls: 'Emberling', color: '#ff6b4a',
    hp: 20, move: 3, range: 2, damage: 7, speed: 8, glyph: 'flame',
    ability: { id: 'burst', name: 'Ember Burst', desc: 'Ignite a 3x3 patch: 6 damage to every foe inside, tiles stay ember.', cd: 3 },
  },
];

// The Hollow: shadow creatures that hunt the light.
export const FOES = {
  husk: {
    id: 'husk', name: 'Hollow Husk', color: '#8a7fd6', hp: 16, move: 3, range: 1,
    damage: 6, speed: 4, glyph: 'husk', score: 10,
  },
  spitter: {
    id: 'spitter', name: 'Hollow Spitter', color: '#c86dd7', hp: 12, move: 3, range: 3,
    damage: 5, speed: 6, glyph: 'spitter', score: 15,
  },
  brute: {
    id: 'brute', name: 'Hollow Brute', color: '#5d6b8a', hp: 30, move: 2, range: 1,
    damage: 10, speed: 3, glyph: 'brute', score: 25,
  },
  king: {
    id: 'king', name: 'The Hollow King', color: '#d7c26d', hp: 48, move: 3, range: 1,
    damage: 12, speed: 5, glyph: 'king', score: 60,
  },
};

export const SCREENS = {
  TITLE: 'title',
  PLAY: 'play',
  MAP_CLEAR: 'mapclear',
  VICTORY: 'victory',
  DEFEAT: 'defeat',
};
