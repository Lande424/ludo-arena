import { useState } from 'react';
import { useNavigate, useParams, useSearchParams, Navigate } from 'react-router-dom';
import Button from '../components/common/Button.jsx';
import RoomCodeCard from '../components/lobby/RoomCodeCard.jsx';
import PlayerList from '../components/lobby/PlayerList.jsx';
import { usePlayerStore } from '../store/usePlayerStore.js';
import { isValidRoomCode, normalizeRoomCode } from '@shared/game/roomCode.js';
import { MIN_PLAYERS } from '@shared/game/constants.js';

/**
 * Lobby UI. In Phase 1 it renders ONLY the current player from local state.
 * Real room membership, ready sync and host start arrive in Phase 4 (Socket.IO).
 */
export default function Lobby() {
  const { code: rawCode } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { playerId, name, avatar } = usePlayerStore();
  const [ready, setReady] = useState(false);

  const code = normalizeRoomCode(rawCode);
  if (!isValidRoomCode(code)) return <Navigate to="/setup/online?action=join" replace />;
  if (!name.trim()) return <Navigate to={`/setup/online?action=${params.get('host') ? 'create' : 'join'}`} replace />;

  const isHost = params.get('host') === '1';
  const players = [{ id: playerId, name, avatar, color: 'red', ready, isHost, isYou: true }];
  const canStart = isHost && players.length >= MIN_PLAYERS && players.every((p) => p.ready);

  return (
    <section className="lobby">
      <h1>Waiting lobby</h1>
      <div className="notice" role="note">
        Preview: live room sync (other players joining, ready status, host start) is wired up in Phase 4.
      </div>
      <div className="lobby__grid">
        <RoomCodeCard code={code} />
        <div className="stack">
          <PlayerList players={players} />
          <div className="row">
            <Button variant={ready ? 'secondary' : 'primary'} onClick={() => setReady((r) => !r)}>
              {ready ? 'Cancel ready' : 'I’m ready'}
            </Button>
            {isHost && (
              <Button disabled={!canStart} title={canStart ? '' : `Needs at least ${MIN_PLAYERS} ready players`}>
                Start game
              </Button>
            )}
            <Button variant="danger" onClick={() => navigate('/')}>Leave room</Button>
          </div>
        </div>
      </div>
    </section>
  );
}
