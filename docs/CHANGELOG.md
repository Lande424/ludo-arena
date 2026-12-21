# Changelog

## [0.3.0-phase3] – Playable Board & Room-Code Multiplayer
### Added
- Playable 15×15 SVG `LudoBoard` driven directly by `@shared/game/board.js`, with smart multi-token stacking, pulsing legal move highlights, capture markers, safe star cells, directional start arrows, and keyboard accessibility.
- Interactive 6-sided `Dice` component with roll tumble animation, Space/R shortcuts, and active player color glow.
- `PlayerPanel`, `EventBanner`, native `<dialog>` `WinnerModal`, and Web Audio API sound effects (`sound.js`) with mute & auto-move toggles.
- Full local pass-and-play match flow (`/game/local`) with configurable rules (safe twin stacks, exact roll to finish, end on 1st winner).
- Serverless **LAN & Internet room-code multiplayer** powered by PeerJS WebRTC DataChannels (`roomNetwork.js`, `useRoomStore.js`, `/lobby/:code`, `/game/online/:code`). Host validates intents and rolls dice authoritatively; guests join via 5-character room code or shareable invite link.
- `vercel.json` configuration for static Vite builds and SPA routing on Vercel.

## [0.2.0-phase2] – Game engine
### Added
- Shared Ludo engine in `shared/game/`: board geometry, configurable rules, dice, state, legal moves,
  captures, safe cells, home stretch, exact-finish, extra turns, three-sixes rule, win/ranking, auto-move helper.
- Deterministic reducer `applyAction` with structured rejection codes and animation-friendly events.
- 83 automated tests incl. randomized full-game simulations.
- Docs: `GAME_RULES.md`, `GAME_ENGINE.md`.

## [0.1.0-phase1] – Foundation & UI
- Monorepo, Express + Socket.IO foundation, landing page, setup flow, lobby UI (preview), design system.
