# Game Engine (`shared/game/`)

One pure, framework-free engine used by the browser (local mode) and the server (online mode, authoritative).
Import everything from `shared/game/index.js` (`@shared/game/index.js` in the client).

```
Current State + Validated Action = Next State
```

## Modules
| File | Purpose |
|---|---|
| `constants.js` | Colours, seats, token progress model, start indices |
| `rules.js` | `DEFAULT_RULES`, `normalizeRules()` (validates and freezes) |
| `board.js` | Track/home-column/yard geometry, `SAFE_CELLS`, coordinate helpers for the UI |
| `dice.js` | `rollDice(rng?)`, seeded RNG |
| `state.js` | `createPlayer`, `createInitialGameState`, `validateGameState` |
| `moves.js` | `getLegalMoves`, `findCaptures`, `checkSafeSquare`, `validateMove`, `moveToken`, `captureToken` |
| `engine.js` | `applyAction` reducer, `nextPlayer`, `checkWinCondition`, `chooseAutoMove`, `getAutoAction` |

## Token progress
`-1` yard · `0–50` shared track · `51–55` home column · `56` finished.
Absolute track cell = `(START_INDEX[color] + progress) % 52` (`getAbsoluteCell`).

## State
```js
{ version, rules, players: [{ id, name, color, avatar, isBot, tokens: [4 × progress] }],
  turnIndex, phase: 'roll' | 'move' | 'finished', dice, lastRoll, consecutiveSixes,
  turnNumber, ranking: [playerId…], winnerId }
```
`phase: 'roll'` → current player must roll. `'move'` → they must choose a token for `dice`. `'finished'` → game over.

## Actions
```js
applyAction(state, { type: 'ROLL', playerId, value })     // value from rollDice() on the TRUSTED side
applyAction(state, { type: 'MOVE', playerId, tokenIndex })
applyAction(state, { type: 'SKIP', playerId, reason })    // timeout / disconnect
// => { ok: true, state, events } | { ok: false, error: { code, message } }
```
The input state is never mutated; rejected actions change nothing.

**Error codes:** `NOT_YOUR_TURN`, `NOT_ROLL_PHASE`, `NOT_MOVE_PHASE`, `INVALID_DICE`, `INVALID_TOKEN`,
`ILLEGAL_MOVE`, `GAME_OVER`, `UNKNOWN_ACTION`, `INVALID_ACTION`.

**Events** (for animation, logs and notifications): `rolled`, `no-moves`, `too-many-sixes`, `entered`, `moved`,
`captured`, `token-finished`, `player-finished`, `extra-turn` (`reason`: six/capture/finish), `turn-passed`,
`skipped`, `game-over`.

## Usage
```js
import { createInitialGameState, applyAction, rollDice, getLegalMoves } from '@shared/game/index.js';

let state = createInitialGameState({ players: [{ id: 'a', name: 'Ann', color: 'red' }, { id: 'b', name: 'Bo', color: 'yellow' }] });
let res = applyAction(state, { type: 'ROLL', playerId: 'a', value: rollDice() });
if (res.ok) state = res.state;                 // res.events drive the animations
getLegalMoves(state);                          // highlight movable tokens: [{ tokenIndex, from, to, enters, finishes, captures }]
```

**Online rule:** the server calls `rollDice()` itself and passes the value in; it never accepts a dice value, token
position, turn or winner from a client. Clients send only intent (`ROLL`, `MOVE tokenIndex`).

## Testing
`npm test` runs every `shared/**/*.test.js` (Node's built-in runner): unit tests for dice, rules, board geometry,
state, moves/captures/safe cells, and the reducer, plus 200 seeded full-game simulations per player count that
check invariants after every action. Deliberately breaking the engine (11 mutations) was confirmed to fail the suite.
