# Phase 1 – Foundation & UI: Completion Checklist

Audit result: no starter repository was present, so Phase 1 was built from scratch.

## Done & verified
- [x] Monorepo (`client/`, `server/`, `shared/`) with npm workspaces and a root `npm run dev`
- [x] React + Vite client builds (`npm run build`) and serves in dev
- [x] Express + Socket.IO server starts; `GET /api/health` returns 200
- [x] Socket handshake verified (`server:hello` received by a real client)
- [x] CORS + env config (`.env.example` for client and server; real `.env` is git-ignored)
- [x] Landing page: logo, hero, Play Now, Local / Create Room / Join Room, How to Play modal, responsive nav, footer
- [x] Player setup: guest username, avatar picker, 2–4 player selection, colour seats, local vs online mode
- [x] Guest identity persisted (stable `playerId` for future reconnects)
- [x] Lobby UI: room code, copy, share invite link, player slots, ready toggle, host-only Start, leave
- [x] Input validation (username required, room-code format) and invalid-route redirects
- [x] Shared helpers + unit tests: room codes (3/3 passing, `npm test`)
- [x] Browser-tested (Chromium): all flows above, no horizontal overflow at 390px width

## Not done yet (intentionally – later phases)
- [ ] Ludo board, dice, tokens, rules engine → **Phase 2** (`shared/game/`)
- [ ] Real room sync / ready / host start / reconnection → **Phase 4**
- [ ] Game page is a labelled placeholder; Lobby shows only the current player (labelled "Preview")
- [ ] MongoDB, chat, sounds, results screen → Phases 5+
- [ ] ESLint/Prettier not configured yet

## Decisions
- **One engine**: lives in `shared/game/` and is imported by the client (`@shared` alias) for local mode
  and by the server for online mode. The duplicate `client/src/engine/` folder from the brief was dropped.
- Room codes are 5 chars from an unambiguous alphabet (no 0/O/1/I). The server will own code
  generation in Phase 4; the client generator is a Phase 1 stand-in.
- Seats: 2p = Red/Yellow (opposite), 3p = Red/Green/Yellow, 4p = all four.
