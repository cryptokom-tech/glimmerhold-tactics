# Glimmerhold Tactics

[![make.fun](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/c/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/cryptokom-tech/glimmerhold-tactics/rank.svg)](https://make.fun/c/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/cryptokom-tech/glimmerhold-tactics/reward.svg)](https://make.fun/c/best-turn-based-tactics-game-20261213-1600)

An original turn-based tactics game for the [make.fun bounty](https://make.fun/c/best-turn-based-tactics-game-20261213-1600) (bounty page: https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600): four lantern-keepers defend the last lit town of Glimmerhold against the Hollow across three maps.

## Play

Open `game/index.html` in a desktop browser (or `node serve.ts` and visit http://localhost:8080). No network request, no build step — static files only.

- **Click** a lantern-keeper, then a **blue tile** to move and a **red-ringed foe** to attack. Hovering a foe previews damage and hit chance.
- **Q** fires the selected keeper's ability (Shield Wall, Piercing Shot, Mending Light, Ember Burst). **Tab** cycles keepers, **Space** ends the turn, **Esc** cancels, **M** mutes.
- Oldwood terrain hides units (+20 evade); ember tiles burn for 4 damage; stone blocks movement and sight.
- Win a map by defeating every Hollow; clear all three maps — the Hollow King waits on the last one — to keep Glimmerhold's light alive.

## The squad

| Keeper | Class | Role |
|---|---|---|
| Bram | Warden | Tough melee, Shield Wall taunts foes |
| Sella | Sparkshot | Long-range archer, Piercing Shot ignores cover |
| Mira | Mendicant | Heals allies, Mending Light restores the squad |
| Pip | Emberling | Fire mage, Ember Burst scorches a 3×3 patch |

## Layout

- `game/` — the playable game: `index.html`, `style.css`, `src/` (config, random, audio, levels, game, render, input, shots, main)
- `screenshots/` — real renders of the game's own code
- `main.ts` — the make.fun program that hands the game in
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

Art, sounds, music and names are original, drawn and synthesized for this entry. Licensed under the MIT License.
