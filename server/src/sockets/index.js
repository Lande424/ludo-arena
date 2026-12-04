import { Server } from 'socket.io';
import { config } from '../config/env.js';

/**
 * Socket.IO foundation. Phase 1 only wires the connection lifecycle.
 * Room and game handlers (room.socket.js, game.socket.js) are added in Phase 4.
 */
export function attachSockets(httpServer) {
  const io = new Server(httpServer, {
    cors: { origin: config.clientOrigins },
  });

  io.on('connection', (socket) => {
    console.log(`[socket] connected ${socket.id}`);
    socket.emit('server:hello', { socketId: socket.id, serverTime: Date.now() });

    socket.on('disconnect', (reason) => {
      console.log(`[socket] disconnected ${socket.id} (${reason})`);
    });
  });

  return io;
}
