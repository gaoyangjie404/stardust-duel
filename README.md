# stardust-duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/gaoyangjie404/stardust-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/gaoyangjie404/stardust-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A turn-based card battler in the browser. You are the **Star Caller**; across
the rune-lit platform stands **Nyx, the Void Archmage**. Spend Energy to play
Attack, Guard and Skill cards from four suits — ☀ Solar, ☾ Lunar, ★ Star,
◆ Void — chain two cards of the same suit in a turn to trigger **Resonance
(+3 effect)**, read Nyx's telegraphed **intent** before she strikes, stack
Shield (DEF) and Burn, and reduce her HP to zero before she does the same to
you. Three difficulties (Novice / Adept / Archmage), a 24-card pool, 30-card
decks, score and S/A/B/C rank on victory. Every pixel is drawn with Canvas
paths and every sound is synthesized WebAudio — no image or audio assets, no
network requests, plays offline.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or open `game/index.html` in a desktop browser. Hand the entry in with:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## How to play

- **Energy ✦** refills each turn: 3 in round 1, +1 per round, up to 8.
  Cards cost 0–5; play as many as you can afford.
- **Click** a card (or press `1`–`8`) to play it; **Space / Enter** or the
  END TURN button passes to Nyx, who plays her hand card by card.
- **Resonance:** your 2nd+ card of the same suit in a turn gets +3 to its
  main effect (damage, Shield or heal). Chain-ready cards glow with a `✦ +3`
  marker; the tracker at top-left shows your suit counts.
- **Shield (DEF)** absorbs damage first, then halves at the start of your
  next turn. **Burn 🔥** ticks at the start of the victim's turn, then drops.
- **Nyx's intent** (pink panel) forecasts her next turn from her current
  hand — incoming damage, Burn, Shield, healing — so you can guard in time.
- Start with 5 cards, draw 2 each turn, hand limit 8; the discard pile
  reshuffles into the deck. You have 40 HP; Nyx has 34 / 42 / 50 by difficulty.
- `H` help · `M` mute · `R` restart · `Esc` title. On the title screen,
  `1`–`3` pick difficulty and Enter starts.

## Layout

- `game/index.html` — the page; `game/src/` — config (24 cards, suits,
  difficulties), render (all artwork: arena, duelists, card faces/backs),
  audio (synthesized SFX), main (turn engine, Nyx's AI, intent forecast,
  input, screens). Stage is 1280×480.
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes the
  dossier with the vendored make.fun library in `vendor/makefun-game.ts`.
- `screenshots/` — four real renders of the game (card table mid-duel, title,
  victory, defeat), staged via `?shot=table|title|win|lose&seed=7`
  (see `shots.json`).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
