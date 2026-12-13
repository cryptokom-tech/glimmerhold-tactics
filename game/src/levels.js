// The three maps of the Glimmerhold campaign. Each map is a 10x8 grid of
// terrain letters: . meadow, F oldwood, # stone, r rubble, ~ ember.
// Heroes spawn on the left, the Hollow on the right. A map ends when every
// foe is defeated; the campaign ends when the Hollow King falls on map 3.
export const LEVELS = [
  {
    id: 'glade',
    name: 'Map 1 — Glade of Embers',
    brief: 'The Hollow crept into the glade at dusk. Drive them out before the last lantern gutters.',
    terrain: [
      '..........',
      '..F....#..',
      '..........',
      '....~~....',
      '..........',
      '..#....F..',
      '..........',
      '..........',
    ],
    heroes: [[1, 1], [1, 3], [1, 5], [2, 6]],
    foes: [
      { kind: 'husk', at: [7, 1] },
      { kind: 'husk', at: [8, 3] },
      { kind: 'spitter', at: [7, 5] },
      { kind: 'husk', at: [8, 6] },
    ],
  },
  {
    id: 'ford',
    name: 'Map 2 — The Old Ford',
    brief: 'A brute holds the ford with spitters behind the trees. Use the Oldwood — it hides you.',
    terrain: [
      '....#.....',
      '..F....F..',
      '...~~.....',
      '..........',
      '.....#....',
      '..F....F..',
      '....~~....',
      '..........',
    ],
    heroes: [[1, 1], [1, 3], [1, 5], [2, 6]],
    foes: [
      { kind: 'husk', at: [7, 0] },
      { kind: 'brute', at: [7, 3] },
      { kind: 'spitter', at: [8, 1] },
      { kind: 'spitter', at: [8, 5] },
      { kind: 'husk', at: [7, 6] },
      { kind: 'husk', at: [8, 7] },
    ],
  },
  {
    id: 'gate',
    name: 'Map 3 — The Hollow Gate',
    brief: 'The Hollow King stands at the gate with his whole court. End this, and Glimmerhold keeps its light.',
    terrain: [
      '..#...#...',
      '..F..~~...',
      '....#.....',
      '...~~..F..',
      '..........',
      '..F....#..',
      '....~~....',
      '..........',
    ],
    heroes: [[1, 1], [1, 3], [1, 5], [2, 6]],
    foes: [
      { kind: 'husk', at: [6, 0] },
      { kind: 'spitter', at: [8, 1] },
      { kind: 'brute', at: [7, 3] },
      { kind: 'spitter', at: [8, 4] },
      { kind: 'husk', at: [6, 6] },
      { kind: 'brute', at: [8, 6] },
      { kind: 'husk', at: [7, 7] },
      { kind: 'king', at: [8, 3] },
    ],
  },
];
