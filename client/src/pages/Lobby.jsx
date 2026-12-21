import { useEffect, useMemo } from 'react';
import { useNavigate, useParams, useSearchParams, Navigate } from 'react-router-dom';
import Button from '../components/common/Button.jsx';
import RoomCodeCard from '../components/lobby/RoomCodeCard.jsx';
import PlayerList from '../components/lobby/PlayerList.jsx';
import { usePlayerStore } from '../store/usePlayerStore.js';
import { useRoomStore } from '../store/useRoomStore.js';
import { getTabPlayerId } from '../services/roomNetwork.js';
import { isValidRoomCode, normalizeRoomCode } from '@shared/game/roomCode.js';
import { MIN_PLAYERS } from '@shared/game/constants.js';

export default function Lobby() {
  const { code: rawCode } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { playerId, name, avatar } = usePlayerStore();

  const {
    connState,
    error,
    status,
    members,
    rules,
    isHost,
    myId,
    createRoom,
    joinRoom,
    toggleReady,
    updateRule,
    startGame,
    leaveRoom,
  } = useRoomStore();

  const code = normalizeRoomCode(rawCode);
  const wantHost = params.get('host') === '1';
  const sessionPlayerId = useMemo(() => getTabPlayerId(playerId), [playerId]);

  useEffect(() => {
    if (!isValidRoomCode(code) || !name.trim()) return;
    if (wantHost) {
      createRoom({ code, playerId: sessionPlayerId, name, avatar });
    } else {
      joinRoom({ code, playerId: sessionPlayerId, name, avatar });
    }
  }, [code, wantHost, sessionPlayerId, name, avatar, createRoom, joinRoom]);

  // Transition all connected devices into the live game once host clicks Start.
  useEffect(() => {
    if (status === 'playing' && isValidRoomCode(code)) {
      navigate(`/game/online/${code}`);
    }
  }, [status, code, navigate]);

  if (!isValidRoomCode(code)) return <Navigate to="/setup/online?action=join" replace />;
  if (!name.trim()) {
    return <Navigate to={`/setup/online?action=${wantHost ? 'create' : 'join'}&code=${code}`} replace />;
  }

  const players = members.map((m) => ({
    ...m,
    isYou: m.id === (myId || sessionPlayerId),
  }));
  const me = players.find((p) => p.isYou);
  const ready = Boolean(me?.ready);
  const canStart = isHost && players.length >= MIN_PLAYERS && players.every((p) => p.ready);

  const handleLeave = () => {
    leaveRoom();
    navigate('/');
  };

  const pillClass = connState === 'online' ? 'online' : connState === 'error' ? 'offline' : 'connecting';
  const pillText = connState === 'online'
    ? (isHost ? 'Room live · Share code to invite' : 'Connected to room host')
    : connState === 'error'
      ? 'Connection issue'
      : 'Connecting over WebRTC…';

  return (
    <section className="lobby">
      <div className="game-topbar">
        <h1>Waiting lobby</h1>
        <span className={`pill pill--${pillClass}`}>
          <i className="pill__dot" />
          {pillText}
        </span>
      </div>

      {error && (
        <div className="notice" role="alert">
          {error}{' '}
          <Button variant="secondary" className="btn--sm" onClick={handleLeave}>Back</Button>
        </div>
      )}

      <div className="lobby__grid">
        <div className="stack">
          <RoomCodeCard code={code} />
          <div className="rule-toggles">
            <span className="field__label">Match rules {isHost ? '(host)' : '(set by host)'}</span>
            <label className="rule-toggle">
              <span>Safe twin stacks</span>
              <input
                type="checkbox"
                checked={rules.stackProtection}
                disabled={!isHost}
                onChange={(e) => updateRule('stackProtection', e.target.checked)}
              />
            </label>
            <label className="rule-toggle">
              <span>Exact roll to finish</span>
              <input
                type="checkbox"
                checked={rules.exactRollToFinish}
                disabled={!isHost}
                onChange={(e) => updateRule('exactRollToFinish', e.target.checked)}
              />
            </label>
            <label className="rule-toggle">
              <span>End on 1st winner</span>
              <input
                type="checkbox"
                checked={rules.endOnFirstWinner}
                disabled={!isHost}
                onChange={(e) => updateRule('endOnFirstWinner', e.target.checked)}
              />
            </label>
          </div>
        </div>

        <div className="stack">
          <PlayerList players={players} />
          <div className="notice" role="note">
            Works on <strong>LAN &amp; Internet</strong> — open the invite link or enter code <strong>{code}</strong> on each player&apos;s device (or in another browser tab to test!).
          </div>
          <div className="row">
            <Button
              variant={ready ? 'secondary' : 'primary'}
              onClick={toggleReady}
              disabled={!me || connState !== 'online'}
            >
              {ready ? 'Cancel ready' : 'I’m ready'}
            </Button>
            {isHost && (
              <Button
                disabled={!canStart}
                onClick={startGame}
                title={canStart ? '' : `Needs at least ${MIN_PLAYERS} ready players`}
              >
                Start game ({players.filter((p) => p.ready).length}/{players.length})
              </Button>
            )}
            <Button variant="danger" onClick={handleLeave}>Leave room</Button>
          </div>
        </div>
      </div>
    </section>
  );
}
