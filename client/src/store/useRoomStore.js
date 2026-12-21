import { create } from 'zustand';
import {
  MAX_PLAYERS,
  MIN_PLAYERS,
  SEATS_BY_PLAYER_COUNT,
  applyAction,
  createInitialGameState,
  rollDice,
} from '@shared/game/index.js';
import { createGuestPeer, createHostPeer } from '../services/roomNetwork.js';

function assignSeats(members) {
  const count = Math.max(MIN_PLAYERS, Math.min(MAX_PLAYERS, members.length));
  const seats = members.length <= 1 ? ['red'] : SEATS_BY_PLAYER_COUNT[count];
  return members.map((m, idx) => ({
    ...m,
    color: seats[idx] || SEATS_BY_PLAYER_COUNT[4][idx],
  }));
}

let activePeer = null; // Peer (host) or guest wrapper
let guestConnections = new Map(); // playerId -> DataConnection (host only)

function cleanupNetwork() {
  if (guestConnections.size) {
    guestConnections.forEach((conn) => {
      try { conn.close(); } catch { /* noop */ }
    });
    guestConnections.clear();
  }
  if (activePeer) {
    try { activePeer.destroy(); } catch { /* noop */ }
    activePeer = null;
  }
}

export const useRoomStore = create((set, get) => {
  function broadcastSnapshot(overrides = {}) {
    const s = get();
    if (!s.isHost) return;
    const payload = {
      type: 'SNAPSHOT',
      code: s.code,
      status: overrides.status ?? s.status,
      members: overrides.members ?? s.members,
      rules: overrides.rules ?? s.rules,
      gameState: overrides.gameState !== undefined ? overrides.gameState : s.gameState,
      lastEvents: overrides.lastEvents !== undefined ? overrides.lastEvents : s.lastEvents,
      seq: (overrides.seq ?? s.seq) + 1,
    };
    set({
      status: payload.status,
      members: payload.members,
      rules: payload.rules,
      gameState: payload.gameState,
      lastEvents: payload.lastEvents,
      seq: payload.seq,
    });
    guestConnections.forEach((conn) => {
      if (conn.open) conn.send(payload);
    });
  }

  function handleHostIntent(msg, senderId) {
    const s = get();
    if (!s.isHost || !msg || typeof msg !== 'object') return;

    if (msg.type === 'READY') {
      const members = s.members.map((m) =>
        m.id === senderId ? { ...m, ready: Boolean(msg.ready) } : m,
      );
      broadcastSnapshot({ members });
      return;
    }

    if (msg.type === 'ROLL' && s.gameState) {
      const res = applyAction(s.gameState, {
        type: 'ROLL',
        playerId: senderId,
        value: rollDice(),
      });
      if (res.ok) {
        broadcastSnapshot({ gameState: res.state, lastEvents: res.events });
      }
      return;
    }

    if (msg.type === 'MOVE' && s.gameState) {
      const res = applyAction(s.gameState, {
        type: 'MOVE',
        playerId: senderId,
        tokenIndex: msg.tokenIndex,
      });
      if (res.ok) {
        broadcastSnapshot({ gameState: res.state, lastEvents: res.events });
      }
      return;
    }

    if (msg.type === 'LEAVE') {
      const conn = guestConnections.get(senderId);
      if (conn) {
        try { conn.close(); } catch { /* noop */ }
        guestConnections.delete(senderId);
      }
      if (s.status === 'lobby') {
        const remaining = assignSeats(s.members.filter((m) => m.id !== senderId));
        broadcastSnapshot({ members: remaining });
      } else {
        const members = s.members.map((m) =>
          m.id === senderId ? { ...m, connected: false } : m,
        );
        broadcastSnapshot({ members });
      }
    }
  }

  return {
    code: null,
    isHost: false,
    myId: null,
    connState: 'idle', // 'idle' | 'connecting' | 'online' | 'error'
    error: '',
    status: 'lobby', // 'lobby' | 'playing'
    members: [], // [{ id, name, avatar, color, ready, isHost, connected }]
    rules: {
      stackProtection: false,
      exactRollToFinish: true,
      endOnFirstWinner: true,
    },
    gameState: null,
    lastEvents: [],
    seq: 0,

    createRoom({ code, playerId, name, avatar }) {
      const cur = get();
      if (cur.code === code && cur.isHost && cur.connState !== 'error' && activePeer) return;
      cleanupNetwork();

      const hostMember = {
        id: playerId,
        name: name.trim() || 'Host',
        avatar,
        color: 'red',
        ready: true,
        isHost: true,
        connected: true,
      };

      set({
        code,
        isHost: true,
        myId: playerId,
        connState: 'connecting',
        error: '',
        status: 'lobby',
        members: [hostMember],
        gameState: null,
        lastEvents: [],
        seq: 0,
      });

      activePeer = createHostPeer({
        code,
        onOpen: () => {
          set({ connState: 'online', error: '' });
        },
        onConnection: (conn) => {
          let boundPlayerId = null;

          conn.on('data', (msg) => {
            if (!msg || typeof msg !== 'object') return;

            if (msg.type === 'JOIN') {
              const incomingId = String(msg.playerId || '').slice(0, 80);
              const incomingName = String(msg.name || 'Player').trim().slice(0, 16) || 'Player';
              const incomingAvatar = String(msg.avatar || '🎲').slice(0, 8);
              if (!incomingId) return;

              const state = get();
              const existing = state.members.find((m) => m.id === incomingId);

              if (!existing && state.status !== 'lobby') {
                conn.send({ type: 'ROOM_ERROR', message: 'Match has already started.' });
                setTimeout(() => conn.close(), 100);
                return;
              }
              if (!existing && state.members.length >= MAX_PLAYERS) {
                conn.send({ type: 'ROOM_ERROR', message: 'Room is full (4/4 players).' });
                setTimeout(() => conn.close(), 100);
                return;
              }

              boundPlayerId = incomingId;
              guestConnections.set(incomingId, conn);

              const nextMembers = existing
                ? state.members.map((m) =>
                  m.id === incomingId
                    ? { ...m, name: incomingName, avatar: incomingAvatar, connected: true }
                    : m,
                )
                : assignSeats([
                  ...state.members,
                  {
                    id: incomingId,
                    name: incomingName,
                    avatar: incomingAvatar,
                    color: 'green',
                    ready: false,
                    isHost: false,
                    connected: true,
                  },
                ]);

              broadcastSnapshot({ members: nextMembers });
              return;
            }

            if (boundPlayerId) {
              handleHostIntent(msg, boundPlayerId);
            }
          });

          conn.on('close', () => {
            if (!boundPlayerId) return;
            guestConnections.delete(boundPlayerId);
            const state = get();
            if (state.status === 'lobby') {
              const nextMembers = assignSeats(state.members.filter((m) => m.id !== boundPlayerId));
              broadcastSnapshot({ members: nextMembers });
            } else {
              const nextMembers = state.members.map((m) =>
                m.id === boundPlayerId ? { ...m, connected: false } : m,
              );
              broadcastSnapshot({ members: nextMembers });
            }
          });
        },
        onError: (err) => {
          const message = err?.type === 'unavailable-id'
            ? 'That room code is already active. Try creating a new room.'
            : `Network error: ${err?.type || err?.message || 'Unable to connect'}`;
          set({ connState: 'error', error: message });
        },
      });
    },

    joinRoom({ code, playerId, name, avatar }) {
      const cur = get();
      if (cur.code === code && !cur.isHost && cur.connState !== 'error' && activePeer) return;
      cleanupNetwork();

      set({
        code,
        isHost: false,
        myId: playerId,
        connState: 'connecting',
        error: '',
        status: 'lobby',
        members: [],
        gameState: null,
        lastEvents: [],
        seq: 0,
      });

      activePeer = createGuestPeer({
        hostCode: code,
        onOpen: (conn) => {
          set({ connState: 'online', error: '' });
          conn.send({
            type: 'JOIN',
            playerId,
            name: name.trim() || 'Guest',
            avatar,
          });
        },
        onData: (msg) => {
          if (!msg || typeof msg !== 'object') return;
          if (msg.type === 'ROOM_ERROR') {
            set({ connState: 'error', error: msg.message || 'Unable to join room.' });
            return;
          }
          if (msg.type === 'SNAPSHOT') {
            set((state) => (msg.seq >= state.seq ? {
              connState: 'online',
              error: '',
              status: msg.status,
              members: msg.members,
              rules: msg.rules,
              gameState: msg.gameState,
              lastEvents: msg.lastEvents || [],
              seq: msg.seq,
            } : state));
          }
        },
        onError: (err) => {
          const message = err?.type === 'peer-unavailable'
            ? 'Room not found. Check the code and make sure the host is still in the lobby.'
            : `Connection error: ${err?.type || err?.message || 'Disconnected'}`;
          set({ connState: 'error', error: message });
        },
        onClose: () => {
          const st = get();
          if (st.code === code && st.connState === 'online') {
            set({ connState: 'error', error: 'Disconnected from the host.' });
          }
        },
      });
    },

    toggleReady() {
      const s = get();
      const me = s.members.find((m) => m.id === s.myId);
      if (!me) return;
      const nextReady = !me.ready;
      if (s.isHost) {
        const members = s.members.map((m) => (m.id === s.myId ? { ...m, ready: nextReady } : m));
        broadcastSnapshot({ members });
      } else {
        activePeer?.send?.({ type: 'READY', ready: nextReady });
      }
    },

    updateRule(key, value) {
      const s = get();
      if (!s.isHost) return;
      broadcastSnapshot({ rules: { ...s.rules, [key]: value } });
    },

    startGame() {
      const s = get();
      if (!s.isHost) return;
      const activeMembers = assignSeats(s.members);
      if (activeMembers.length < MIN_PLAYERS) return;
      const gameState = createInitialGameState({
        players: activeMembers.map((m) => ({
          id: m.id,
          name: m.name,
          color: m.color,
          avatar: m.avatar,
        })),
        rules: s.rules,
      });
      broadcastSnapshot({
        status: 'playing',
        members: activeMembers,
        gameState,
        lastEvents: [],
      });
    },

    restartGame() {
      const s = get();
      if (!s.isHost) return;
      const activeMembers = assignSeats(s.members);
      const gameState = createInitialGameState({
        players: activeMembers.map((m) => ({
          id: m.id,
          name: m.name,
          color: m.color,
          avatar: m.avatar,
        })),
        rules: s.rules,
      });
      broadcastSnapshot({ status: 'playing', gameState, lastEvents: [] });
    },

    roll() {
      const s = get();
      if (!s.gameState) return;
      if (s.isHost) {
        handleHostIntent({ type: 'ROLL' }, s.myId);
      } else {
        activePeer?.send?.({ type: 'ROLL' });
      }
    },

    move(tokenIndex) {
      const s = get();
      if (!s.gameState) return;
      if (s.isHost) {
        handleHostIntent({ type: 'MOVE', tokenIndex }, s.myId);
      } else {
        activePeer?.send?.({ type: 'MOVE', tokenIndex });
      }
    },

    leaveRoom() {
      const s = get();
      if (!s.isHost && activePeer?.send) {
        try { activePeer.send({ type: 'LEAVE' }); } catch { /* noop */ }
      }
      cleanupNetwork();
      set({
        code: null,
        isHost: false,
        myId: null,
        connState: 'idle',
        error: '',
        status: 'lobby',
        members: [],
        gameState: null,
        lastEvents: [],
        seq: 0,
      });
    },
  };
});
