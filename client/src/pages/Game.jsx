import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import Button from '../components/common/Button.jsx';
import LudoBoard from '../components/game/LudoBoard.jsx';
import Dice from '../components/game/Dice.jsx';
import PlayerPanel from '../components/game/PlayerPanel.jsx';
import EventBanner from '../components/game/EventBanner.jsx';
import WinnerModal from '../components/game/WinnerModal.jsx';
import { useSetupStore } from '../store/useSetupStore.js';
import { playEventsSound, playRollSound } from '../services/sound.js';
import {
  AVATARS,
  COLORS,
  applyAction,
  createInitialGameState,
  getCurrentPlayer,
  getLegalMoves,
  rollDice,
} from '@shared/game/index.js';

function buildInitialLocalState(players, rules) {
  return createInitialGameState({
    players: players.map((p, idx) => ({
      id: `local-${p.color}`,
      name: p.name,
      color: p.color,
      avatar: AVATARS[idx % AVATARS.length],
    })),
    rules,
  });
}

export default function Game() {
  const navigate = useNavigate();
  const getLocalPlayers = useSetupStore((s) => s.getLocalPlayers);
  const rules = useSetupStore((s) => s.rules);
  const autoMoveSingle = useSetupStore((s) => s.autoMoveSingle);
  const soundEnabled = useSetupStore((s) => s.soundEnabled);
  const setAutoMoveSingle = useSetupStore((s) => s.setAutoMoveSingle);
  const setSoundEnabled = useSetupStore((s) => s.setSoundEnabled);

  const configuredPlayers = useMemo(() => getLocalPlayers(), [getLocalPlayers]);
  const [gameState, setGameState] = useState(() =>
    configuredPlayers.length ? buildInitialLocalState(configuredPlayers, rules) : null,
  );
  const [events, setEvents] = useState([]);
  const [rolling, setRolling] = useState(false);
  const rollTimerRef = useRef(null);
  const autoMoveTimerRef = useRef(null);

  useEffect(() => () => {
    clearTimeout(rollTimerRef.current);
    clearTimeout(autoMoveTimerRef.current);
  }, []);

  const legalMoves = useMemo(
    () => (gameState && gameState.phase === 'move' ? getLegalMoves(gameState) : []),
    [gameState],
  );

  const activePlayer = gameState ? getCurrentPlayer(gameState) : null;

  const handleRoll = useCallback(() => {
    if (!gameState || rolling || gameState.phase !== 'roll') return;
    if (soundEnabled) playRollSound();
    setRolling(true);
    const value = rollDice();
    const actingId = activePlayer.id;

    rollTimerRef.current = setTimeout(() => {
      setRolling(false);
      setGameState((prev) => {
        if (!prev || prev.phase !== 'roll') return prev;
        const res = applyAction(prev, { type: 'ROLL', playerId: actingId, value });
        if (!res.ok) return prev;
        setEvents(res.events);
        playEventsSound(res.events, soundEnabled);
        return res.state;
      });
    }, 340);
  }, [gameState, rolling, soundEnabled, activePlayer?.id]);

  const handleMove = useCallback((tokenIndex) => {
    if (!gameState || rolling || gameState.phase !== 'move') return;
    const actingId = activePlayer.id;
    setGameState((prev) => {
      if (!prev || prev.phase !== 'move') return prev;
      const res = applyAction(prev, { type: 'MOVE', playerId: actingId, tokenIndex });
      if (!res.ok) return prev;
      setEvents(res.events);
      playEventsSound(res.events, soundEnabled);
      return res.state;
    });
  }, [gameState, rolling, activePlayer?.id, soundEnabled]);

  // Optionally auto-move when there is exactly one legal move.
  useEffect(() => {
    if (!autoMoveSingle || rolling || !gameState || gameState.phase !== 'move') return undefined;
    if (legalMoves.length !== 1) return undefined;
    const onlyToken = legalMoves[0].tokenIndex;
    autoMoveTimerRef.current = setTimeout(() => {
      handleMove(onlyToken);
    }, 420);
    return () => clearTimeout(autoMoveTimerRef.current);
  }, [autoMoveSingle, rolling, gameState, legalMoves, handleMove]);

  // Keyboard shortcut: Space / R to roll.
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if ((e.code === 'Space' || e.key === 'r' || e.key === 'R') && gameState?.phase === 'roll' && !rolling) {
        e.preventDefault();
        handleRoll();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [gameState?.phase, rolling, handleRoll]);

  const handleRestart = () => {
    clearTimeout(rollTimerRef.current);
    clearTimeout(autoMoveTimerRef.current);
    setRolling(false);
    setEvents([]);
    setGameState(buildInitialLocalState(configuredPlayers, rules));
  };

  if (!configuredPlayers.length || !gameState) {
    return <Navigate to="/setup/local" replace />;
  }

  const canRoll = !rolling && gameState.phase === 'roll';
  const canMove = !rolling && gameState.phase === 'move';
  const diceHint = rolling
    ? 'Rolling…'
    : gameState.phase === 'roll'
      ? 'Tap dice or press Space'
      : gameState.phase === 'move'
        ? `${legalMoves.length} legal move${legalMoves.length === 1 ? '' : 's'} — click a glowing piece`
        : 'Match complete!';

  return (
    <section className="game-page">
      <header className="game-topbar">
        <div className="game-topbar__title">
          <h1>Local Match</h1>
          <span className="pill pill--online">
            <i className="pill__dot" />
            Pass &amp; Play · {gameState.players.length} players
          </span>
        </div>
        <div className="game-topbar__actions">
          <Button variant="secondary" className="btn--sm" onClick={handleRestart}>Restart</Button>
          <Button variant="ghost" className="btn--sm" to="/setup/local">Setup</Button>
        </div>
      </header>

      <EventBanner
        events={events}
        players={gameState.players}
        fallbackText={`${activePlayer.name} (${COLORS[activePlayer.color].label}) starts! Roll a 6 to leave the yard.`}
      />

      <div className="game-layout">
        <div className="game-board-col">
          <LudoBoard
            state={gameState}
            legalMoves={legalMoves}
            canMove={canMove}
            onSelectToken={handleMove}
          />
        </div>

        <aside className="game-side">
          <Dice
            value={gameState.dice}
            lastRollValue={gameState.lastRoll?.value}
            rolling={rolling}
            canRoll={canRoll}
            onRoll={handleRoll}
            activeColor={activePlayer.color}
            label={`${activePlayer.avatar || '🎲'} ${activePlayer.name}'s turn`}
            hint={diceHint}
          />

          <PlayerPanel
            players={gameState.players}
            turnIndex={gameState.turnIndex}
            phase={gameState.phase}
            ranking={gameState.ranking}
          />

          <div className="rule-toggles">
            <label className="rule-toggle">
              <span>Sound effects</span>
              <input
                type="checkbox"
                checked={soundEnabled}
                onChange={(e) => setSoundEnabled(e.target.checked)}
              />
            </label>
            <label className="rule-toggle">
              <span>Auto-move single choice</span>
              <input
                type="checkbox"
                checked={autoMoveSingle}
                onChange={(e) => setAutoMoveSingle(e.target.checked)}
              />
            </label>
          </div>
        </aside>
      </div>

      <WinnerModal
        open={gameState.phase === 'finished'}
        players={gameState.players}
        ranking={gameState.ranking}
        onPlayAgain={handleRestart}
        onLeave={() => navigate('/')}
      />
    </section>
  );
}
