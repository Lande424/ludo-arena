import Peer from 'peerjs';

/**
 * Serverless LAN + Internet room transport powered by PeerJS (WebRTC DataChannel).
 *
 * Host binds peer ID `ludo-arena-v1-<CODE>` and acts as the authoritative server:
 * it validates every intent, calls rollDice() locally, runs applyAction(), and
 * broadcasts canonical snapshots to every connected guest.
 *
 * Guests connect to `ludo-arena-v1-<CODE>` and only send intents (JOIN, READY,
 * ROLL, MOVE, LEAVE).
 */
const PEER_PREFIX = 'ludo-arena-v1-';

export function peerIdForCode(code) {
  return `${PEER_PREFIX}${String(code || '').toUpperCase()}`;
}

/**
 * Tab-scoped identity so two tabs in the same browser can join as distinct players
 * while a refresh inside the same tab preserves the player's seat.
 */
export function getTabPlayerId(fallbackId) {
  try {
    const key = 'ludo-arena:tab-player-id';
    let id = window.sessionStorage.getItem(key);
    if (!id) {
      id = globalThis.crypto?.randomUUID?.()
        ?? `tab-${Math.random().toString(36).slice(2)}${Date.now()}`;
      window.sessionStorage.setItem(key, id);
    }
    return id;
  } catch {
    return fallbackId;
  }
}

export function createHostPeer({ code, onOpen, onConnection, onError, onClose }) {
  const peer = new Peer(peerIdForCode(code), {
    debug: 0,
    config: {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
      ],
    },
  });

  peer.on('open', (id) => onOpen?.(id));
  peer.on('connection', (conn) => onConnection?.(conn));
  peer.on('error', (err) => onError?.(err));
  peer.on('disconnected', () => {
    try {
      peer.reconnect();
    } catch { /* ignore */ }
  });
  peer.on('close', () => onClose?.());
  return peer;
}

export function createGuestPeer({ hostCode, onOpen, onData, onError, onClose }) {
  const peer = new Peer(undefined, {
    debug: 0,
    config: {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
      ],
    },
  });

  let conn = null;

  peer.on('open', () => {
    conn = peer.connect(peerIdForCode(hostCode), { reliable: true });
    conn.on('open', () => onOpen?.(conn));
    conn.on('data', (data) => onData?.(data, conn));
    conn.on('error', (err) => onError?.(err));
    conn.on('close', () => onClose?.());
  });

  peer.on('error', (err) => onError?.(err));

  return {
    peer,
    send(msg) {
      if (conn && conn.open) conn.send(msg);
    },
    destroy() {
      try { conn?.close(); } catch { /* noop */ }
      try { peer.destroy(); } catch { /* noop */ }
    },
  };
}
