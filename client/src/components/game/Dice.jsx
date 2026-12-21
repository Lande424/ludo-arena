import { useEffect, useState } from 'react';
import { COLORS } from '@shared/game/constants.js';

const PIP_MAP = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[28, 28], [50, 50], [72, 72]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
  6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]],
};

function DieFace({ value }) {
  const pips = PIP_MAP[value] || PIP_MAP[6];
  return (
    <svg viewBox="0 0 100 100" className="dice__svg" aria-hidden="true">
      <rect x="4" y="4" width="92" height="92" rx="20" fill="#ffffff" />
      <rect x="6" y="6" width="88" height="88" rx="18" fill="none" stroke="rgba(27,35,71,0.12)" strokeWidth="3" />
      {pips.map(([cx, cy], idx) => (
        <circle
          key={idx}
          cx={cx}
          cy={cy}
          r={value === 1 ? 11 : 9}
          fill={value === 1 || value === 6 ? '#e5384c' : '#1b2347'}
        />
      ))}
    </svg>
  );
}

export default function Dice({
  value,
  lastRollValue,
  rolling = false,
  canRoll = false,
  onRoll,
  activeColor = 'red',
  label,
  hint,
}) {
  const [spinFace, setSpinFace] = useState(value || lastRollValue || 6);

  useEffect(() => {
    if (!rolling) {
      setSpinFace(value || lastRollValue || 6);
      return undefined;
    }
    const id = setInterval(() => {
      setSpinFace(1 + Math.floor(Math.random() * 6));
    }, 65);
    return () => clearInterval(id);
  }, [rolling, value, lastRollValue]);

  const colorHex = COLORS[activeColor]?.hex ?? '#ffc83d';
  const displayed = rolling ? spinFace : (value || lastRollValue || 6);

  return (
    <div className="dice-box" style={{ '--turn-color': colorHex }}>
      {label && <div className="dice-box__label">{label}</div>}
      <button
        type="button"
        className={`dice ${rolling ? 'is-rolling' : ''} ${canRoll ? 'is-ready' : ''}`}
        onClick={onRoll}
        disabled={!canRoll || rolling}
        aria-label={canRoll ? `Roll dice for ${COLORS[activeColor]?.label ?? activeColor}` : `Dice showing ${displayed}`}
      >
        <DieFace value={displayed} />
      </button>
      <div className="dice-box__meta">
        <span className="dice-box__hint">{hint}</span>
        {canRoll && !rolling && (
          <button type="button" className="btn btn--primary dice-box__btn" onClick={onRoll}>
            Roll dice
          </button>
        )}
      </div>
    </div>
  );
}
