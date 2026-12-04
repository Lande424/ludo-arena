import { motion } from 'framer-motion';

const YARDS = ['red', 'green', 'blue', 'yellow'];

/** Decorative mini-board for the hero. Purely visual; the real board is built in Phase 2. */
export default function BoardPreview() {
  return (
    <div className="boardprev" aria-hidden="true">
      {YARDS.map((c, i) => (
        <div key={c} className={`boardprev__yard boardprev__yard--${c}`}>
          {[0, 1, 2, 3].map((t) => (
            <motion.span
              key={t} className="boardprev__token"
              animate={{ y: [0, -5, 0] }}
              transition={{ duration: 2.2, repeat: Infinity, delay: i * 0.3 + t * 0.15 }}
            />
          ))}
        </div>
      ))}
      <motion.div
        className="boardprev__dice"
        animate={{ rotate: [0, 12, -10, 0], y: [0, -8, 0] }}
        transition={{ duration: 3, repeat: Infinity }}
      >
        {[1, 2, 3, 4, 5, 6].slice(0, 6).map((n) => <i key={n} />)}
      </motion.div>
    </div>
  );
}
