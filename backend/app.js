import express from 'express';
import { initDatabase } from './database/init.js';
import authRoutes from './routes/authRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import assignmentRoutes from './routes/assignmentRoutes.js';
import resourceRoutes from './routes/resourceRoutes.js';
import sessionRoutes from './routes/sessionRoutes.js';
import { notFoundHandler, errorHandler } from './middleware/errorMiddleware.js';

export function mountBackendRoutes(app) {
  initDatabase();

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', app: 'Panna' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/assignments', assignmentRoutes);
  app.use('/api/resources', resourceRoutes);
  app.use('/api/sessions', sessionRoutes);

  // Catch unmatched /api routes cleanly
  app.use('/api', notFoundHandler);
  app.use(errorHandler);
}
