import { useState } from 'react';
import { useNavigate, useParams, useSearchParams, Navigate } from 'react-router-dom';
import Button from '../components/common/Button.jsx';
import AvatarPicker from '../components/common/AvatarPicker.jsx';
import StatusPill from '../components/common/StatusPill.jsx';
import useServerStatus from '../hooks/useServerStatus.js';
import { usePlayerStore } from '../store/usePlayerStore.js';
import { useSetupStore } from '../store/useSetupStore.js';
import { COLORS, MAX_PLAYERS, MIN_PLAYERS, SEATS_BY_PLAYER_COUNT } from '@shared/game/constants.js';
import { generateRoomCode, isValidRoomCode, normalizeRoomCode } from '@shared/game/roomCode.js';

function LocalSetup() {
  const navigate = useNavigate();
  const { playerCount, names, setPlayerCount, setName } = useSetupStore();
  const seats = SEATS_BY_PLAYER_COUNT[playerCount];

  return (
    <div className="stack">
      <div className="field">
        <span className="field__label">Number of players</span>
        <div className="row" role="radiogroup" aria-label="Number of players">
          {Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, i) => i + MIN_PLAYERS).map((n) => (
            <button
              key={n} type="button" role="radio" aria-checked={playerCount === n}
              className={`chip ${playerCount === n ? 'is-selected' : ''}`} onClick={() => setPlayerCount(n)}
            >{n} players</button>
          ))}
        </div>
      </div>
      <div className="stack">
        {seats.map((color, i) => (
          <label key={color} className="field seat" style={{ '--seat': COLORS[color].hex }}>
            <span className="field__label"><i className="seat__dot" /> {COLORS[color].label}</span>
            <input
              className="input" value={names[i]} maxLength={16}
              onChange={(e) => setName(i, e.target.value)} placeholder={`Player ${i + 1}`}
            />
          </label>
        ))}
      </div>
      <Button size="lg" block onClick={() => navigate('/game/local')}>Start local game</Button>
    </div>
  );
}

function OnlineSetup() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const action = params.get('action') === 'join' ? 'join' : 'create';
  const { name, avatar, setName, setAvatar } = usePlayerStore();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const status = useServerStatus();

  const submit = () => {
    if (!name.trim()) return setError('Enter a username to continue.');
    if (action === 'join') {
      if (!isValidRoomCode(code)) return setError('Room codes are 5 characters (letters and numbers).');
      return navigate(`/lobby/${normalizeRoomCode(code)}`);
    }
    return navigate(`/lobby/${generateRoomCode()}?host=1`);
  };

  return (
    <div className="stack">
      <StatusPill status={status} />
      <div className="row" role="tablist" aria-label="Online action">
        {['create', 'join'].map((a) => (
          <button
            key={a} type="button" role="tab" aria-selected={action === a}
            className={`chip ${action === a ? 'is-selected' : ''}`}
            onClick={() => { setError(''); setParams({ action: a }); }}
          >{a === 'create' ? 'Create room' : 'Join room'}</button>
        ))}
      </div>
      <label className="field">
        <span className="field__label">Username</span>
        <input className="input" value={name} maxLength={16} placeholder="Guest name"
          onChange={(e) => { setError(''); setName(e.target.value); }} />
      </label>
      <div className="field">
        <span className="field__label">Avatar</span>
        <AvatarPicker value={avatar} onChange={setAvatar} />
      </div>
      {action === 'join' && (
        <label className="field">
          <span className="field__label">Room code</span>
          <input className="input input--code" value={code} maxLength={5} placeholder="•••••"
            onChange={(e) => { setError(''); setCode(e.target.value); }} />
        </label>
      )}
      {error && <p className="field__error" role="alert">{error}</p>}
      <Button size="lg" block onClick={submit}>{action === 'join' ? 'Join room' : 'Create room'}</Button>
    </div>
  );
}

export default function Setup() {
  const { mode } = useParams();
  if (mode !== 'local' && mode !== 'online') return <Navigate to="/" replace />;
  return (
    <section className="setup card">
      <h1>{mode === 'local' ? 'Local game' : 'Online game'}</h1>
      <p className="setup__sub">
        {mode === 'local' ? 'Pass the device around — choose players and names.' : 'Pick a name and avatar, then create or join a room.'}
      </p>
      {mode === 'local' ? <LocalSetup /> : <OnlineSetup />}
    </section>
  );
}
