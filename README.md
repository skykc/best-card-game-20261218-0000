# MEGA MENDUNG — duel sulam batik: 48 kartu, 4 motif, 12 combo, 3 rival

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/skykc/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/skykc/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A batik stitching card duel on one shared cloth. Each turn you stitch **one
motif card** onto the shared **3×3 cloth** — finish your own named combo, or
block the pattern your rival has already telegraphed. One card cannot do both.

**48 kartu · 4 motif counter wheel · 12 combo bernama · 3 rival AI · 5 kain campaign · draft antar ronde**

## The systems

- **Counter wheel** — Parang (rust slash) cuts Kawung (teal rings), Kawung
  swallows Truntum (gold star), Truntum burns Mega Mendung (blue cloud),
  Mega Mendung drowns Parang. Counter a neighbour +2, be countered −1,
  same-motif harmony +1. Motifs differ by colour *and* shape.
- **12 named combos** — Baris Parang, Sudut Kawung, Awan Bertumpuk, Bintang
  Penjaga, Silang Motif, Kain Penuh, Rantai Counter, Tiga Sekawan, Pusat
  Kain, Empat Penjuru, Benang Emas, Hujan Rintik. Each changes what
  neighbouring cards are worth and returns thread.
- **Benang (thread)** — Sulam and Pusaka cards eat thread; combos stitch it
  back. Run dry and only free Dasar cards remain.
- **Readable rivals** — Sari the Pattern Finisher, Bimo the Blocker, and
  Ratna Agung the Combo Hunter telegraph their next stitch (card, cell,
  pattern, threatened points). Block it, counter it, or outscore it.
- **Campaign** — 5 cloths, draft a stacking gift between cloths, live hint
  line with reasons, one-step undo, score breakdowns on win and loss.

## Play

Static files, no build step, no network:

```sh
node serve.ts          # then open http://localhost:8080
```

Mouse: pick a card, then a glowing cell. Keys: `1–6` card,
`Q W E / A S D / Z X C` cell, `H` hint, `U` undo, `C` combos, `M` mute.
Demo scenes for screenshots: `?scene=cover|draft|win|loss|codex`.

## Layout

- `game/src/rules/` — motifs + 48-card deck, the 12 combos, engine, campaign
- `game/src/ai/` — rival brain + telegraphed intent, habits, hint search
- `game/src/view/` — card/table rendering, title/draft/win/lose/codex screens
- `game/src/fx/` — deal, flip, snap, tween, particles, synthesized audio
- `main.ts` — hand-in: copies `game/` + `screenshots/` to the output and
  writes `dossier.json` via `vendor/makefun-game.ts`

Entered on [make.fun](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) — see the [leaderboard](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000).

---
Entered on make.fun — build your own entry at https://make.fun/?ref=6en97dxm
