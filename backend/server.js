import 'dotenv/config';
import express from 'express';
import { mountBackendRoutes } from './app.js';

const app = express();
const PORT = Number(process.env.BACKEND_PORT || 5000);

// Allow local frontend dev server when running backend standalone
app.use((req, res, next) => {
  const allowedOrigin = process.env.FRONTEND_ORIGIN || 'http://localhost:3000';
  if (req.headers.origin === allowedOrigin) {
    res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
  }
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

mountBackendRoutes(app);

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Panna backend API server listening on http://localhost:${PORT}`);
});
