import { Navigate } from 'react-router-dom';
import Button from '../components/common/Button.jsx';
import { useSetupStore } from '../store/useSetupStore.js';
import { COLORS } from '@shared/game/constants.js';

/** Phase 1 placeholder: confirms the setup flow works. The board and engine are Phase 2. */
export default function Game() {
  const players = useSetupStore((s) => s.getLocalPlayers)();
  if (!players.length) return <Navigate to="/setup/local" replace />;
  return (
    <section className="setup card">
      <h1>Game board — coming in Phase 2</h1>
      <p className="setup__sub">Your local match is configured:</p>
      <ul className="players">
        {players.map((p) => (
          <li key={p.color} className="card player" style={{ borderColor: COLORS[p.color].hex }}>
            <strong>{p.name}</strong><span>{COLORS[p.color].label}</span>
          </li>
        ))}
      </ul>
      <Button variant="secondary" to="/setup/local">Back to setup</Button>
    </section>
  );
}
