import { motion } from 'framer-motion';
import Button from '../common/Button.jsx';

const MODES = [
  { icon: '🛋️', title: 'Local Multiplayer', text: '2–4 players, one device. Pass and play — no internet needed.', cta: 'Local Multiplayer', to: '/setup/local', variant: 'primary' },
  { icon: '🌐', title: 'Create Room', text: 'Host a private room and invite friends with a code or link.', cta: 'Create Room', to: '/setup/online?action=create', variant: 'secondary' },
  { icon: '🔑', title: 'Join Room', text: 'Got a code from a friend? Jump straight into their lobby.', cta: 'Join Room', to: '/setup/online?action=join', variant: 'secondary' },
];

export default function ModeCards() {
  return (
    <section className="modes" aria-label="Game modes">
      {MODES.map((m, i) => (
        <motion.article
          key={m.title} className="card mode"
          initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }} transition={{ delay: i * 0.08 }}
        >
          <span className="mode__icon" aria-hidden="true">{m.icon}</span>
          <h3>{m.title}</h3>
          <p>{m.text}</p>
          <Button variant={m.variant} to={m.to} block>{m.cta}</Button>
        </motion.article>
      ))}
    </section>
  );
}
