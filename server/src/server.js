import http from 'node:http';
import { createApp } from './app.js';
import { attachSockets } from './sockets/index.js';
import { config } from './config/env.js';

const app = createApp();
const httpServer = http.createServer(app);
attachSockets(httpServer);

httpServer.listen(config.port, () => {
  console.log(`Ludo Arena server listening on :${config.port}`);
});
