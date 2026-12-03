import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { isAdmin } from '../lib/access.js';

const router = Router();

function getSetting(db, key) {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  return row ? row.value : null;
}

function setSetting(db, key, value) {
  db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = ?').run(key, value, value);
}

router.get('/', authMiddleware, (req, res) => {
  if (!isAdmin(req.user)) return res.status(403).json({ error: 'Administrators only' });
  const db = req.db;
  res.json({
    paychex: {
      apiKey: getSetting(db, 'paychex_api_key') ? '[SET]' : '',
      apiSecret: getSetting(db, 'paychex_api_secret') ? '[SET]' : '',
    },
    emailjs: {
      serviceId: getSetting(db, 'emailjs_service_id') || '',
      templateId: getSetting(db, 'emailjs_template_id') || '',
      publicKey: getSetting(db, 'emailjs_public_key') ? '[SET]' : '',
    },
  });
});

router.post('/paychex', authMiddleware, (req, res) => {
  if (!isAdmin(req.user)) return res.status(403).json({ error: 'Administrators only' });
  const { apiKey, apiSecret } = req.body;
  if (apiKey !== undefined) setSetting(req.db, 'paychex_api_key', apiKey);
  if (apiSecret !== undefined) setSetting(req.db, 'paychex_api_secret', apiSecret);
  res.json({ ok: true });
});

router.post('/emailjs', authMiddleware, (req, res) => {
  if (!isAdmin(req.user)) return res.status(403).json({ error: 'Administrators only' });
  const { serviceId, templateId, publicKey } = req.body;
  if (serviceId !== undefined) setSetting(req.db, 'emailjs_service_id', serviceId);
  if (templateId !== undefined) setSetting(req.db, 'emailjs_template_id', templateId);
  if (publicKey !== undefined) setSetting(req.db, 'emailjs_public_key', publicKey);
  res.json({ ok: true });
});

router.get('/emailjs-public-key', authMiddleware, (req, res) => {
  const key = getSetting(req.db, 'emailjs_public_key');
  res.json({ publicKey: key || '' });
});

router.get('/emailjs-config', authMiddleware, (req, res) => {
  const db = req.db;
  res.json({
    publicKey: getSetting(db, 'emailjs_public_key') || '',
    serviceId: getSetting(db, 'emailjs_service_id') || '',
    templateId: getSetting(db, 'emailjs_template_id') || '',
  });
});

export default router;
