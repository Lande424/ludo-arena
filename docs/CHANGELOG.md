# Changelog

## [0.2.0-phase2] – Game engine
### Added
- Shared Ludo engine in `shared/game/`: board geometry, configurable rules, dice, state, legal moves,
  captures, safe cells, home stretch, exact-finish, extra turns, three-sixes rule, win/ranking, auto-move helper.
- Deterministic reducer `applyAction` with structured rejection codes and animation-friendly events.
- 83 automated tests incl. randomized full-game simulations.
- Docs: `GAME_RULES.md`, `GAME_ENGINE.md`.

## [0.1.0-phase1] – Foundation & UI
- Monorepo, Express + Socket.IO foundation, landing page, setup flow, lobby UI (preview), design system.
