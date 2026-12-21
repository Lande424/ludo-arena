import { useMemo } from 'react';
import {
  COLOR_ORDER,
  COLORS,
  FINISH_PROGRESS,
  START_INDEX,
  YARD,
} from '@shared/game/constants.js';
import {
  HOME_COLUMN_CELLS,
  SAFE_CELLS,
  TRACK_CELLS,
  YARD_SLOTS,
  getTokenCoords,
} from '@shared/game/board.js';

const YARD_RECTS = {
  red: { x: 0, y: 0, labelX: 3, labelY: 0.62 },
  green: { x: 9, y: 0, labelX: 12, labelY: 0.62 },
  yellow: { x: 9, y: 9, labelX: 12, labelY: 14.38 },
  blue: { x: 0, y: 9, labelX: 3, labelY: 14.38 },
};

const START_CELL_COLOR = Object.fromEntries(
  Object.entries(START_INDEX).map(([color, idx]) => [idx, color]),
);

const START_ARROW_ROTATION = {
  red: 0,
  green: 90,
  yellow: 180,
  blue: 270,
};

const COLOR_STYLES = {
  red: { main: '#f03e52', dark: '#b81f33', soft: '#ffe0e4' },
  green: { main: '#1ec46b', dark: '#0f8c49', soft: '#dcfce9' },
  yellow: { main: '#f5b81d', dark: '#b88304', soft: '#fff5d1' },
  blue: { main: '#2c7ef8', dark: '#1453b5', soft: '#dceaff' },
};

function starPath(cx, cy, outerR, innerR) {
  const pts = [];
  for (let i = 0; i < 10; i += 1) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? outerR : innerR;
    pts.push(`${(cx + r * Math.cos(angle)).toFixed(3)},${(cy + r * Math.sin(angle)).toFixed(3)}`);
  }
  return `M${pts.join('L')}Z`;
}

function getStackOffset(count, index) {
  if (count <= 1) return { dx: 0, dy: 0, scale: 1 };
  if (count === 2) {
    return { dx: index === 0 ? -0.17 : 0.17, dy: 0, scale: 0.78 };
  }
  if (count === 3) {
    const pos = [
      { dx: 0, dy: -0.16 },
      { dx: -0.17, dy: 0.14 },
      { dx: 0.17, dy: 0.14 },
    ];
    return { ...pos[index % 3], scale: 0.7 };
  }
  if (count === 4) {
    const pos = [
      { dx: -0.17, dy: -0.17 },
      { dx: 0.17, dy: -0.17 },
      { dx: -0.17, dy: 0.17 },
      { dx: 0.17, dy: 0.17 },
    ];
    return { ...pos[index % 4], scale: 0.66 };
  }
  const angle = (index / count) * Math.PI * 2;
  return { dx: Math.cos(angle) * 0.21, dy: Math.sin(angle) * 0.21, scale: 0.56 };
}

function getFinishOffset(color, count, index) {
  const dir = {
    red: { x: -0.18, y: 0 },
    green: { x: 0, y: -0.18 },
    yellow: { x: 0.18, y: 0 },
    blue: { x: 0, y: 0.18 },
  }[color];
  const spread = count <= 1 ? 0 : (index - (count - 1) / 2) * 0.28;
  const perp = color === 'red' || color === 'yellow'
    ? { x: 0, y: spread }
    : { x: spread, y: 0 };
  return { dx: dir.x + perp.x, dy: dir.y + perp.y, scale: count > 2 ? 0.52 : 0.62 };
}

export default function LudoBoard({
  state,
  legalMoves = [],
  canMove = false,
  onSelectToken,
}) {
  const activePlayer = state.players[state.turnIndex];
  const movableMap = useMemo(() => {
    const map = new Map();
    if (canMove && state.phase === 'move') {
      legalMoves.forEach((m) => map.set(m.tokenIndex, m));
    }
    return map;
  }, [canMove, legalMoves, state.phase]);

  const playersByColor = useMemo(() => {
    const map = {};
    state.players.forEach((p) => { map[p.color] = p; });
    return map;
  }, [state.players]);

  const renderTokens = useMemo(() => {
    const entries = [];
    state.players.forEach((player) => {
      player.tokens.forEach((progress, tokenIndex) => {
        const base = getTokenCoords(player.color, progress, tokenIndex);
        const key = progress === YARD
          ? `yard:${player.color}:${tokenIndex}`
          : progress === FINISH_PROGRESS
            ? `finish:${player.color}`
            : `cell:${base.x.toFixed(2)}:${base.y.toFixed(2)}`;
        entries.push({ player, tokenIndex, progress, base, key });
      });
    });

    const groups = new Map();
    entries.forEach((entry) => {
      if (!groups.has(entry.key)) groups.set(entry.key, []);
      groups.get(entry.key).push(entry);
    });

    const positioned = [];
    groups.forEach((group, key) => {
      group.forEach((item, idx) => {
        let offset = { dx: 0, dy: 0, scale: 1 };
        if (key.startsWith('finish:')) {
          offset = getFinishOffset(item.player.color, group.length, idx);
        } else if (!key.startsWith('yard:')) {
          offset = getStackOffset(group.length, idx);
        }
        const isMovable = item.player.id === activePlayer?.id && movableMap.has(item.tokenIndex);
        const moveInfo = isMovable ? movableMap.get(item.tokenIndex) : null;
        positioned.push({
          ...item,
          x: item.base.x + offset.dx,
          y: item.base.y + offset.dy,
          scale: offset.scale,
          isMovable,
          moveInfo,
        });
      });
    });

    // Draw movable tokens last so they sit on top of stacks and remain easy to click.
    positioned.sort((a, b) => {
      if (a.isMovable !== b.isMovable) return a.isMovable ? 1 : -1;
      return a.progress - b.progress;
    });
    return positioned;
  }, [state.players, activePlayer?.id, movableMap]);

  return (
    <div className="board-shell">
      <svg
        viewBox="0 0 15 15"
        className="board-svg"
        role="img"
        aria-label="Ludo game board"
      >
        <defs>
          <filter id="tokenShadow" x="-40%" y="-40%" width="180%" height="180%">
            <feDropShadow dx="0" dy="0.06" stdDeviation="0.055" floodColor="#090d1f" floodOpacity="0.45" />
          </filter>
          <radialGradient id="sheen" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.65" />
            <stop offset="45%" stopColor="#ffffff" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.18" />
          </radialGradient>
        </defs>

        {/* Cream outer board surface */}
        <rect x="0" y="0" width="15" height="15" fill="#f7f3e8" />

        {/* Corner yards */}
        {COLOR_ORDER.map((color) => {
          const rect = YARD_RECTS[color];
          const c = COLOR_STYLES[color];
          const player = playersByColor[color];
          const isTurn = player && activePlayer?.id === player.id && state.phase !== 'finished';
          return (
            <g key={color} className={isTurn ? 'yard yard--active' : 'yard'}>
              <rect
                x={rect.x}
                y={rect.y}
                width="6"
                height="6"
                fill={c.main}
                stroke="#d6cfc0"
                strokeWidth="0.05"
                opacity={player ? 1 : 0.42}
              />
              {isTurn && (
                <rect
                  x={rect.x + 0.14}
                  y={rect.y + 0.14}
                  width="5.72"
                  height="5.72"
                  rx="0.55"
                  fill="none"
                  stroke="#fff6cc"
                  strokeWidth="0.14"
                  className="yard__pulse"
                />
              )}
              <rect
                x={rect.x + 0.95}
                y={rect.y + 0.95}
                width="4.1"
                height="4.1"
                rx="0.62"
                fill="#fffdf8"
                stroke="rgba(0,0,0,0.08)"
                strokeWidth="0.05"
              />
              {YARD_SLOTS[color].map((slot, i) => (
                <g key={i}>
                  <circle
                    cx={slot.x}
                    cy={slot.y}
                    r="0.56"
                    fill={c.soft}
                    stroke={c.main}
                    strokeWidth="0.08"
                  />
                  <circle cx={slot.x} cy={slot.y} r="0.34" fill="rgba(255,255,255,0.65)" />
                </g>
              ))}
              {player && (
                <g>
                  <text
                    x={rect.labelX}
                    y={rect.labelY}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize="0.44"
                    fontWeight="700"
                    fill="#ffffff"
                    className="yard__name"
                  >
                    {player.avatar ? `${player.avatar} ` : ''}{player.name}
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {/* Shared 52-cell track */}
        {TRACK_CELLS.map(({ row, col }, idx) => {
          const startColor = START_CELL_COLOR[idx];
          const isSafe = SAFE_CELLS.has(idx);
          const fill = startColor ? COLOR_STYLES[startColor].main : '#ffffff';
          const cx = col + 0.5;
          const cy = row + 0.5;
          return (
            <g key={idx}>
              <rect
                x={col}
                y={row}
                width="1"
                height="1"
                fill={fill}
                stroke="#cfc7b7"
                strokeWidth="0.045"
              />
              {startColor && (
                <g transform={`translate(${cx} ${cy}) rotate(${START_ARROW_ROTATION[startColor]})`}>
                  <path
                    d="M-0.24 -0.14 L0.08 0 L-0.24 0.14 Z"
                    fill="rgba(255,255,255,0.9)"
                  />
                  <path
                    d="M-0.02 -0.22 L0.26 0 L-0.02 0.22"
                    fill="none"
                    stroke="rgba(255,255,255,0.9)"
                    strokeWidth="0.08"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
              )}
              {isSafe && !startColor && (
                <path
                  d={starPath(cx, cy, 0.34, 0.15)}
                  fill="#f5b81d"
                  stroke="#c98e02"
                  strokeWidth="0.03"
                />
              )}
            </g>
          );
        })}

        {/* Private home columns */}
        {COLOR_ORDER.map((color) =>
          HOME_COLUMN_CELLS[color].map(({ row, col }, idx) => (
            <rect
              key={`${color}-home-${idx}`}
              x={col}
              y={row}
              width="1"
              height="1"
              fill={COLOR_STYLES[color].main}
              stroke="#cfc7b7"
              strokeWidth="0.045"
              opacity={0.95}
            />
          )),
        )}

        {/* Center finish triangles */}
        <g>
          <polygon points="6,6 6,9 7.5,7.5" fill={COLOR_STYLES.red.main} stroke="#fffdf8" strokeWidth="0.05" />
          <polygon points="6,6 9,6 7.5,7.5" fill={COLOR_STYLES.green.main} stroke="#fffdf8" strokeWidth="0.05" />
          <polygon points="9,6 9,9 7.5,7.5" fill={COLOR_STYLES.yellow.main} stroke="#fffdf8" strokeWidth="0.05" />
          <polygon points="6,9 9,9 7.5,7.5" fill={COLOR_STYLES.blue.main} stroke="#fffdf8" strokeWidth="0.05" />
          <circle cx="7.5" cy="7.5" r="0.34" fill="#fffdf8" stroke="#d6cfc0" strokeWidth="0.05" />
          <path d={starPath(7.5, 7.5, 0.24, 0.1)} fill="#f5b81d" />
        </g>

        {/* Outer board frame */}
        <rect x="0.025" y="0.025" width="14.95" height="14.95" fill="none" stroke="#c8bfa9" strokeWidth="0.08" />

        {/* Tokens */}
        {renderTokens.map((t) => {
          const c = COLOR_STYLES[t.player.color];
          const isCapture = Boolean(t.moveInfo?.captures?.length);
          const isFinish = Boolean(t.moveInfo?.finishes);
          const desc = `${COLORS[t.player.color].label} piece ${t.tokenIndex + 1}`
            + (t.progress === YARD ? ' in yard' : t.progress === FINISH_PROGRESS ? ' finished' : '')
            + (isCapture ? ', captures opponent' : '')
            + (isFinish ? ', reaches home' : '');

          const handleActivate = () => {
            if (t.isMovable && onSelectToken) onSelectToken(t.tokenIndex);
          };

          return (
            <g
              key={`${t.player.id}-${t.tokenIndex}`}
              className={`token ${t.isMovable ? 'is-movable' : ''} ${isCapture ? 'is-capture' : ''}`}
              style={{
                transform: `translate(${t.x}px, ${t.y}px) scale(${t.scale})`,
              }}
              role={t.isMovable ? 'button' : undefined}
              tabIndex={t.isMovable ? 0 : undefined}
              aria-label={t.isMovable ? `Move ${desc}` : desc}
              onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => {
                if (e.detail > 0) e.currentTarget.blur();
                handleActivate();
              }}
              onKeyDown={(e) => {
                if (t.isMovable && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  handleActivate();
                }
              }}
            >
              {t.isMovable && (
                <>
                  <circle
                    r="0.5"
                    fill="none"
                    stroke={isCapture ? '#ff6a00' : 'rgba(255, 212, 59, 0.92)'}
                    strokeWidth="0.08"
                    className="token__halo"
                  />
                  <circle r="0.48" fill="rgba(0, 0, 0, 0)" stroke="none" pointerEvents="all" />
                </>
              )}
              <g filter="url(#tokenShadow)">
                {/* Outer pawn ring */}
                <circle r="0.39" fill={c.dark} stroke="#ffffff" strokeWidth="0.075" />
                {/* Inner pawn body */}
                <circle r="0.29" fill={c.main} />
                {/* Glossy highlight */}
                <circle r="0.29" fill="url(#sheen)" />
                {/* Center stud */}
                <circle cx="0" cy="-0.02" r="0.11" fill="#ffffff" fillOpacity="0.9" />
              </g>
              {isCapture && (
                <circle cx="0.28" cy="-0.28" r="0.14" fill="#ff5500" stroke="#fff" strokeWidth="0.04" />
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
