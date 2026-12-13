# Lantern Tide: One Dawn, Twelve Casts

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/zavonlame/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/zavonlame/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

A complete fishing game in one harbour day. You fish from a lantern-lit
dock over a cutaway cove where the fish cruise in plain sight: aim the
cast, charge the throw, watch the bobber, hook on the bite, then reel
against a living tension gauge — hold to wind in, ease off when the fish
surges, or the line snaps. Every catch is counted in the harbour ledger
beside the water: species, weight, coin value, the bucket, the day's
worth against its 600c goal. Sell the bucket and spend the coins in the
shop on a cedar rod, a glow lure and a silk line, then fish on as the sky
runs dawn to dusk across twelve casts. Eight original species from the
Copper Sprat to the Gilded Tidefish, synthesized WebAudio harbour sounds,
keyboard and mouse, fully offline static files, no libraries.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Hand in the entry (copies `game/` and `screenshots/` out and writes
`dossier.json` with the kit's vendored library):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## How to play

- **Aim** with the mouse or arrow keys; **hold** SPACE / mouse to charge
  the cast, **release** to throw. Farther casts reach deeper, rarer fish.
- When the **!** pops, press fast to hook.
- **Hold** to reel, **release** to ease tension; surging fish snap lines.
- **S** sells the bucket, **1/2/3** buy shop upgrades, **H** help,
  **M** sound, **P** pause, **R** a new dawn.

---

<sub>Entered on [make.fun](https://make.fun/?ref=ye09dzcs&utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
