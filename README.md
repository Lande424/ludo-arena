# Ludo Arena

Premium browser-based Ludo with local (hot-seat) and online (room code) multiplayer.

## Stack
React + Vite + Zustand + Framer Motion + Socket.IO client · Node + Express + Socket.IO

## Run locally
```bash
npm install
cp server/.env.example server/.env
cp client/.env.example client/.env
npm run dev        # client on :5173, server on :4000
```

## Structure
- `client/`  React UI
- `server/`  Express + Socket.IO (authoritative for online play)
- `shared/`  Game engine shared by client (local mode) and server (online mode)

## Status
- Phase 1 (foundation & UI): done - `docs/PHASE1_CHECKLIST.md`
- Phase 2 (game engine): done - `docs/PHASE2_CHECKLIST.md`, `docs/GAME_RULES.md`, `docs/GAME_ENGINE.md`
- Phase 3 (playable board UI): next

## Tests
```bash
npm test    # shared engine tests (node:test)
```
