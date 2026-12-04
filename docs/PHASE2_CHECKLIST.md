# Phase 2 – Game Engine: Completion Checklist

- [x] Board configuration (52-cell track, 4 home columns, yards, centre) with geometry tests
- [x] Player management (2–4 players, clockwise ordering, validation)
- [x] Token management and the progress model
- [x] Dice (crypto-backed, injectable RNG, seeded RNG for tests/replays)
- [x] Token movement, entry from the yard, wrap-around
- [x] Safe cells, captures, optional stack protection
- [x] Home stretch and exact-roll finish (configurable)
- [x] Win condition, ranking, first-winner or full-ranking mode
- [x] Extra turns (six / capture / finish) and the three-sixes rule
- [x] Invalid action handling with error codes; input state never mutated
- [x] State validation for the server
- [x] 83 tests passing; mutation check (11 injected bugs all caught); 200-game simulations × 3 player counts
- [x] Engine verified in Chromium (full game) and in the server's Node runtime

## Known limitations
- The engine is not wired into any UI or socket handler yet (Phases 3 and 4).
- `turnTimeoutMs` is stored in the rules, but timers belong to the server/UI.
- No undo/replay API beyond deterministic re-simulation from a seed and action log.
