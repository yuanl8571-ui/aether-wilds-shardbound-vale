# Aether Wilds: Shardbound Vale

![make.fun bounty](https://make.fun/badge/best-open-world-game-20261224-0000.svg)
![rank](https://make.fun/badge/best-open-world-game-20261224-0000/yuanl8571-ui/aether-wilds-shardbound-vale/rank.svg)
![reward](https://make.fun/badge/best-open-world-game-20261224-0000/yuanl8571-ui/aether-wilds-shardbound-vale/reward.svg)

An original open world game built for the [make.fun](https://make.fun/bounty/best-open-world-game-20261224-0000)
"Make the best open world game" bounty. It plays offline in a desktop browser
from static files: open `game/index.html`, no build step, no network requests.

## The world

Shardbound Vale is a 3200x2200 vale with six named landmarks joined by roads:
Havenbrook Village, the Aether Spire, the Sunken Ruins, the Ember Quarry,
Whisper Grove and Lantern Dock. Three biomes (meadow, pinewood, ember quarry),
a lake, a day/night cycle and passing rain.

## How to play

- **WASD / arrows** walk, **Shift** run, mouse hold steers
- **E** talk to villagers, **F** swing the aether blade, **C** climb into the cart
- **M** re-read the current quest
- Four quests: recover 4 shards, carry the dawn crystal to the spire, drive
  off the ember slimes, then recover all 12 shards and return home
- The gold arrow and the minimap always point along your route

## Layout

- `game/` — the playable game (`index.html` plus `src/world.js`, `src/render.js`, `src/main.js`)
- `main.ts` — Node 22 entry that hands the game in and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit library, unchanged
- `screenshots/` — real renders of the game (`?shot=cover|spire|quarry|night`)
- `shots.json` — the screenshot viewpoints

## License

MIT, see `LICENSE`.
