import { useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import Button from '../components/common/Button.jsx';
import LudoBoard from '../components/game/LudoBoard.jsx';
import Dice from '../components/game/Dice.jsx';
import PlayerPanel from '../components/game/PlayerPanel.jsx';
import EventBanner from '../components/game/EventBanner.jsx';
import WinnerModal from '../components/game/WinnerModal.jsx';
import { useRoomStore } from '../store/useRoomStore.js';
import { useSetupStore } from '../store/useSetupStore.js';
import { playEventsSound, playRollSound } from '../services/sound.js';
import { getCurrentPlayer, getLegalMoves, normalizeRoomCode } from '@shared/game/index.js';

export default function OnlineGame() {
  const { code: rawCode } = useParams();
  const code = normalizeRoomCode(rawCode);
  const navigate = useNavigate();

  const {
    code: roomCode,
    isHost,
    myId,
    connState,
    error,
    members,
    gameState,
    lastEvents,
    seq,
    roll,
    move,
    restartGame,
    leaveRoom,
  } = useRoomStore();

  const soundEnabled = useSetupStore((s) => s.soundEnabled);
  const setSoundEnabled = useSetupStore((s) => s.setSoundEnabled);

  const [rolling, setRolling] = useState(false);
  const [copied, setCopied] = useState(false);
  const prevSeqRef = useRef(seq);
  const rollTimeoutRef = useRef(null);

  useEffect(() => () => clearTimeout(rollTimeoutRef.current), []);

  useEffect(() => {
    if (seq !== prevSeqRef.current) {
      prevSeqRef.current = seq;
      setRolling(false);
      clearTimeout(rollTimeoutRef.current);
      if (lastEvents?.length) {
        playEventsSound(lastEvents, soundEnabled);
      }
    }
  }, [seq, lastEvents, soundEnabled]);

  const activePlayer = gameState ? getCurrentPlayer(gameState) : null;
  const isMyTurn = Boolean(activePlayer && myId && activePlayer.id === myId);
  const canRoll = Boolean(isMyTurn && gameState?.phase === 'roll' && !rolling && connState === 'online');
  const canMove = Boolean(isMyTurn && gameState?.phase === 'move' && !rolling && connState === 'online');

  const legalMoves = useMemo(
    () => (canMove && gameState ? getLegalMoves(gameState) : []),
    [canMove, gameState],
  );

  const presence = useMemo(() => {
    const map = {};
    members.forEach((m) => { map[m.id] = m.connected !== false; });
    return map;
  }, [members]);

  const handleRoll = () => {
    if (!canRoll) return;
    if (soundEnabled) playRollSound();
    setRolling(true);
    rollTimeoutRef.current = setTimeout(() => setRolling(false), 1800);
    roll();
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if ((e.code === 'Space' || e.key === 'r' || e.key === 'R') && canRoll) {
        e.preventDefault();
        handleRoll();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch { /* ignore */ }
  };

  const handleLeave = () => {
    leaveRoom();
    navigate('/');
  };

  if (!roomCode || roomCode !== code || !gameState) {
    return <Navigate to={`/lobby/${code}`} replace />;
  }

  const diceHint = rolling
    ? 'Rolling…'
    : gameState.phase === 'finished'
      ? 'Match complete!'
      : isMyTurn
        ? gameState.phase === 'roll'
          ? 'Your turn! Tap dice or Space'
          : `${legalMoves.length} move${legalMoves.length === 1 ? '' : 's'} — click a glowing piece`
        : `Waiting for ${activePlayer.name}…`;

  return (
    <section className="game-page">
      <header className="game-topbar">
        <div className="game-topbar__title">
          <h1>Online Room</h1>
          <button type="button" className="room-chip" onClick={handleCopyCode} title="Copy room code">
            {copied ? 'COPIED ✓' : `CODE: ${code}`}
          </button>
          <span className={`pill pill--${connState === 'online' ? 'online' : 'offline'}`}>
            <i className="pill__dot" />
            {connState === 'online' ? (isHost ? 'Host · Live' : 'Connected') : 'Disconnected'}
          </span>
        </div>
        <div className="game-topbar__actions">
          {isHost && (
            <Button variant="secondary" className="btn--sm" onClick={restartGame}>Restart</Button>
          )}
          <Button variant="danger" className="btn--sm" onClick={handleLeave}>Leave</Button>
        </div>
      </header>

      {error && <div className="notice" role="alert">{error}</div>}

      <EventBanner
        events={lastEvents}
        players={gameState.players}
        fallbackText={`${activePlayer.name} starts! Roll a 6 to leave the yard.`}
      />

      <div className="game-layout">
        <div className="game-board-col">
          <LudoBoard
            state={gameState}
            legalMoves={legalMoves}
            canMove={canMove}
            onSelectToken={move}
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
            label={`${activePlayer.avatar || '🎲'} ${isMyTurn ? 'Your turn' : `${activePlayer.name}'s turn`}`}
            hint={diceHint}
          />

          <PlayerPanel
            players={gameState.players}
            turnIndex={gameState.turnIndex}
            phase={gameState.phase}
            ranking={gameState.ranking}
            localPlayerId={myId}
            presence={presence}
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
          </div>
        </aside>
      </div>

      <WinnerModal
        open={gameState.phase === 'finished'}
        players={gameState.players}
        ranking={gameState.ranking}
        onPlayAgain={restartGame}
        onLeave={handleLeave}
        canRestart={isHost}
        restartLabel="Play rematch"
      />
    </section>
  );
}
