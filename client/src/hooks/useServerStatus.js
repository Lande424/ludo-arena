import { useEffect, useState } from 'react';
import { connectSocket } from '../services/socket.js';

/** Returns 'connecting' | 'online' | 'offline' for the multiplayer server. */
export default function useServerStatus(enabled = true) {
  const [status, setStatus] = useState('connecting');

  useEffect(() => {
    if (!enabled) return undefined;
    const socket = connectSocket();
    const onUp = () => setStatus('online');
    const onDown = () => setStatus('offline');
    if (socket.connected) setStatus('online');
    socket.on('connect', onUp);
    socket.on('disconnect', onDown);
    socket.on('connect_error', onDown);
    return () => {
      socket.off('connect', onUp);
      socket.off('disconnect', onDown);
      socket.off('connect_error', onDown);
    };
  }, [enabled]);

  return status;
}
