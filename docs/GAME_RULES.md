# Ludo Arena – Game Rules

Standard four-colour Ludo for 2–4 players. Every variation below is a field in
`shared/game/rules.js` (`DEFAULT_RULES`) – nothing is hard-coded in the engine.

## Board
- 15×15 grid. Red top-left, Green top-right, Yellow bottom-right, Blue bottom-left. Play is clockwise.
- Shared track of **52 cells**. Each colour enters at its own **start square** (track indices 0 / 13 / 26 / 39).
- Each token travels **51 track cells**, then climbs its colour's private **5-cell home column**, then reaches the
  **finish** (56 moves from its start square). The track cell just before a colour's own start is never visited by that colour.
- **Safe cells (8):** the four start squares and the four star squares (8 cells after each start: 8 / 21 / 34 / 47).
- 2 players sit opposite (Red + Yellow); 3 players use Red, Green, Yellow.

## Turn flow
1. Roll the die. 2. If any move is legal, pick a token (only legal tokens can be chosen). 3. Move it. 4. Turn passes
unless an extra-turn rule applies. If no move is legal, the turn passes automatically.

## Rules and their defaults

| Rule (`rules.js`) | Default | Meaning |
|---|---|---|
| `entryRolls` | `[6]` | Dice values that bring a token out of the yard onto its start square |
| `extraTurnOnSix` | `true` | A six grants another roll (after the move is made) |
| `extraTurnOnCapture` | `true` | Capturing an opponent grants another roll |
| `extraTurnOnFinish` | `false` | Bringing a token home grants another roll |
| `maxConsecutiveSixes` | `3` | The 3rd six in a row is forfeited and the turn passes (`0` disables) |
| `safeSquares` | `true` | Tokens on safe cells cannot be captured |
| `exactRollToFinish` | `true` | Exact roll needed to finish; if `false`, an overshoot still finishes |
| `stackProtection` | `false` | Two+ tokens of one colour on a cell cannot be captured |
| `endOnFirstWinner` | `true` | Game ends when the first player gets all 4 tokens home; if `false`, play continues until one player is left and a full ranking is produced |
| `turnTimeoutMs` | `null` | Time limit the **server/UI** enforces (the engine has no clock); on timeout they send a `SKIP` or the auto action |

## Decisions where Ludo variants differ
- **Capture:** landing on a single opponent token captures it. With `stackProtection` off, *all* opposing tokens on that cell are captured.
- **Safe cells protect everyone**, including opponents sitting on *your* start square: entering there captures nothing.
- **No captures** in home columns or on the finish.
- **Extra turn on six is earned by moving**, not by rolling: a six with no legal move passes the turn.
- **Three sixes:** the third six is simply forfeited; earlier moves in the streak are kept (no undo).
- **Own tokens may stack** freely; they are never captured by their owner.
- **Entering from the yard** uses the whole roll (the token lands on the start square).
- **Turn order** always follows clockwise colour order and skips players who have already finished.
