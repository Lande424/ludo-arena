import express from 'express';
import cors from 'cors';
import { config } from './config/env.js';
import healthRoutes from './routes/health.routes.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();
  app.use(cors({ origin: config.clientOrigins }));
  app.use(express.json({ limit: '10kb' }));
  app.use('/api', healthRoutes);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
