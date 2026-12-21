# Ludo Arena

Browser-based Ludo with **local pass-and-play (2–4 players)** and **real-time room-code multiplayer (LAN & Internet)** powered by WebRTC (PeerJS).

## Stack
React + Vite + Zustand + Framer Motion + PeerJS (WebRTC) · Optional Node + Express + Socket.IO server

## Run locally
```bash
npm install
npm run dev:client   # opens http://localhost:5173
```

To also run the optional Express + Socket.IO foundation:
```bash
npm run dev          # client on :5173, server on :4000
```

## Structure
- `client/`  React UI (playable 15×15 SVG board, animated dice, WebRTC room sync, sounds)
- `shared/`  Pure Ludo game engine (constants, rules, board geometry, dice, state, moves, reducer, 83 tests)
- `server/`  Optional Express + Socket.IO server foundation
- `vercel.json`  Static Vite build & SPA rewrites for Vercel hosting

## Status
- Phase 1 (foundation & UI): done — `docs/PHASE1_CHECKLIST.md`
- Phase 2 (game engine): done — `docs/PHASE2_CHECKLIST.md`, `docs/GAME_RULES.md`, `docs/GAME_ENGINE.md`
- Phase 3 (playable board, dice, sounds & local pass-and-play): done
- Phase 4 (serverless LAN & Internet room-code multiplayer via WebRTC): done

## Tests & Build
```bash
npm test       # shared engine tests (node:test)
npm run build  # production Vite build -> client/dist
```
