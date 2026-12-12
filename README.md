# GAMBIT Chess Academy

**Version 1.00.** A premium, local-first chess campaign. Play Stockfish on a 3D Royal Obsidian board, travel five regions, earn regalia for your king and train with an honest engine-backed coach. No accounts, no build step and no invented ratings.

The original GAMBIT work is free to use and share in public with clear credit. Do not copy or spread it without credit. Third-party components keep their own terms, including the GPL engine and the non-commercial Staunty artwork. See [LICENSE](LICENSE) and [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

## Run it

```bash
npm start
```

Open <http://localhost:3000>. Node.js 18 or newer is enough. The Stockfish WASM engine needs `application/wasm`, which the included server sends. Do not open the app with `file://`.

## What is new in the Obsidian edition

- **Royal Obsidian 3D board** — procedural Three.js pieces with obsidian, ivory and metallic materials, raised tiles, real shadows, move and capture motion, selection rings, legal-move markers, check glow and captured-piece flashes. The DOM board still handles every rule, drag, promotion and arrow-key navigation: focus the board, move with the arrow keys and press Enter or Space to select and move. Turn it off with the 3D button or use the 2D board any time.
- **The King's Armoury** — a rotatable 3D king studio. Equip crowns, finishes, metals, board skins and piece colours. Every item unlocks from progress already saved in the browser: games, wins, tactics, endgames, analyses or journey bosses. Items save locally and appear on the 3D board.
- **The Journey** — five regions, twenty encounters and five bosses. Each boss has a real oath checked against the move history and final position: keep the king home, keep the queen, win within a move limit, avoid castling, or promote a pawn. Progress, star ranks and chapter locks are saved.
- **Checkmate cinematic** — a short, skippable finish after a real checkmate. It can be disabled, and it never changes the result or the saved game.
- **Visual identity** — charcoal, ivory, champagne gold and restrained light. New typography, atmosphere, panels, buttons, empty states and mobile layouts across every existing page.
- **Controls** — 3D quality (Low, Medium, High), reduced effects, cinematic toggle, reduced motion support, lazy 3D loading and automatic 2D fallback when WebGL is missing.

All original training systems are preserved: ten Stockfish strengths, two-player games, 3,865 opening lines, a real coach, 90 library lessons, tactics, endgames, calculation, blunder drills, game analysis, statistics, achievements and local backups. The shell, copy and routes were restyled for this edition.

## Honest limits

- The 3D pieces are original procedural geometry, not Blender exports. The connected Blender integration could not write assets into this workspace and its generators were disabled, so no asset is claimed as a Blender render.
- This workspace is the local-first vanilla build. The public Vercel address is a separate Next.js application with its own accounts and database; it is not this codebase and was not edited here.
- Stockfish strength targets are approximate. Engine scores are never presented as human ratings.
- Analysis accuracy needs the engine. Without it, a report is marked incomplete instead of filled with invented numbers.
- Offline caching starts after the first visit on the local server.

## Licence and credit

GAMBIT Chess Academy v1.00 may be used, copied and shared in public, including on a public website, provided that clear credit is given to **GAMBIT Chess Academy** and **thomasmalone1223-arch**. A link back is welcome but not required. Do not present the original work as your own, or remove the credit. Copying or spreading it without this credit is not permitted.

This is not an OSI open-source licence. Third-party code and data keep their own licences; this notice does not change them. The full texts and source links are in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

The canonical public repository is <https://github.com/thomasmalone1223-arch/Gambit_Kingdoms>. Updates are committed on `main` and pushed there.

## Data and licences

| Data / code | Source | Licence |
| --- | --- | --- |
| Chess rules | [chess.js](https://github.com/jhlywa/chess.js) 1.4.0 | BSD-2-Clause (`vendor/CHESSJS-LICENSE.txt`) |
| Engine | [Stockfish.js](https://github.com/nmrugg/stockfish.js) 19.0.1, lite single | GPL-3.0 (`engine/STOCKFISH-LICENSE.txt`) |
| 3D renderer | [Three.js](https://threejs.org) r170 | MIT (`vendor/THREE-LICENSE.txt`) |
| Openings | [lichess-org/chess-openings](https://github.com/lichess-org/chess-openings) | CC0 1.0 |
| Tactics | [Lichess puzzle database](https://database.lichess.org/#puzzles) | CC0 1.0 |
| Piece artwork | [Lichess piece sets](https://github.com/lichess-org/lila/tree/master/public/piece) | Cburnett CC BY-SA 3.0; Staunty CC BY-NC-SA 4.0; Merida/Alpha CC BY-SA |
| Optional online stats | [Lichess opening explorer API](https://explorer.lichess.ovh/) | Data from Lichess; attribution shown in the app |

Royal Obsidian geometry and all cosmetic items are original work for this project.

The complete third-party notices, including the full Three.js MIT text, Stockfish source link and Creative Commons links, are in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md). The custom GAMBIT licence applies only to the original work.

## Project layout

```text
index.html              app shell
css/                    design system, board, features and the Obsidian layer
js/                     app, 3D scenes, journey, cosmetics, coach, stats and views
data/                   openings, puzzles, endgames, calculation, blunders and library
vendor/                 chess.js and Three.js
engine/                 local Stockfish WASM build
assets/pieces/          four Lichess piece sets
scripts/                data checks and the opening database builder
server.mjs              zero-dependency static server
```

## Checks

```bash
npm run check
node scripts/verify-training.mjs
```

These validate the data and legal lines. Browser checks were run with Playwright at 1440 × 900, 1024 px, 432 px and 390 px.
