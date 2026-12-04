import { motion } from 'framer-motion';
import Button from '../common/Button.jsx';
import BoardPreview from './BoardPreview.jsx';
import { useUiStore } from '../../store/useUiStore.js';

export default function Hero() {
  const openHowTo = useUiStore((s) => s.openHowTo);
  return (
    <section className="hero">
      <motion.div className="hero__copy" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <span className="hero__eyebrow">Classic board game · Reimagined</span>
        <h1>Roll. Race. <span className="hero__hl">Rule the Arena.</span></h1>
        <p>Play Ludo with friends on one device, or share a room code and battle online in real time.</p>
        <div className="row">
          <Button size="lg" to="/setup/local">▶ Play Now</Button>
          <Button size="lg" variant="secondary" onClick={openHowTo}>How to play</Button>
        </div>
      </motion.div>
      <BoardPreview />
    </section>
  );
}
