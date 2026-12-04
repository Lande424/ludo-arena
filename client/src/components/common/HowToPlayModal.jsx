import Modal from './Modal.jsx';
import { useUiStore } from '../../store/useUiStore.js';

const STEPS = [
  ['🎲', 'Roll a six to bring a token out of your yard onto your start square.'],
  ['➡️', 'Roll and move a token that many squares clockwise around the board.'],
  ['💥', 'Land on a lone opponent token to capture it and send it back to its yard.'],
  ['⭐', 'Safe squares (star-marked) can’t be captured on.'],
  ['🏠', 'Enter your home column and roll the exact number to reach the centre.'],
  ['🏆', 'Get all four tokens home first to win.'],
];

export default function HowToPlayModal() {
  const open = useUiStore((s) => s.howToOpen);
  const close = useUiStore((s) => s.closeHowTo);
  if (!open) return null;
  return (
    <Modal title="How to play" onClose={close}>
      <ol className="howto">
        {STEPS.map(([icon, text]) => (
          <li key={text}><span aria-hidden="true">{icon}</span><p>{text}</p></li>
        ))}
      </ol>
      <p className="howto__note">Extra turns for sixes and captures are configurable per match.</p>
    </Modal>
  );
}
