import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

import db from './db.js';
import { attachDb } from './middleware/auth.js';
import usersRouter from './routes/users.js';
import groupsRouter from './routes/groups.js';
import ticketsRouter from './routes/tickets.js';
import authRouter from './routes/auth.js';
import paychexRouter from './routes/paychex.js';
import azureRouter from './routes/azure.js';
import settingsRouter from './routes/settings.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(attachDb);

app.use('/api/auth', authRouter);
app.use('/api/users', usersRouter);
app.use('/api/groups', groupsRouter);
app.use('/api/tickets', ticketsRouter);
app.use('/api/paychex', paychexRouter);
app.use('/api/azure', azureRouter);
app.use('/api/settings', settingsRouter);

const clientDist = path.join(__dirname, '../client/dist');
const serveStatic = express.static(clientDist);
app.use(serveStatic);
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  res.sendFile(path.join(clientDist, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Help desk server at http://localhost:${PORT}`);
});
