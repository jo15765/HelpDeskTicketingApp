import { Router } from 'express';
import { authMiddleware, requireApproved } from '../middleware/auth.js';

function getSetting(db, key) {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  return row ? row.value : null;
}

const router = Router();

async function getPaychexToken(db) {
  const apiKey = getSetting(db, 'paychex_api_key');
  const apiSecret = getSetting(db, 'paychex_api_secret');
  if (!apiKey || !apiSecret) return null;
  const res = await fetch('https://api.paychex.com/auth/oauth/v2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: apiKey,
      client_secret: apiSecret,
    }),
  });
  if (!res.ok) return null;
  const data = await res.json();
  return data.access_token;
}

router.get('/companies', authMiddleware, requireApproved, async (req, res) => {
  const token = await getPaychexToken(req.db);
  if (!token) {
    return res.status(400).json({ error: 'Paychex not configured' });
  }
  const r = await fetch('https://api.paychex.com/companies', {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'X-payx-client-correlationId': crypto.randomUUID(),
    },
  });
  if (!r.ok) {
    const text = await r.text();
    return res.status(r.status).json({ error: text || 'Paychex API error' });
  }
  const data = await r.json();
  res.json(data);
});

router.get('/workers', authMiddleware, requireApproved, async (req, res) => {
  const token = await getPaychexToken(req.db);
  if (!token) return res.status(400).json({ error: 'Paychex not configured' });
  const { companyId } = req.query;
  if (!companyId) return res.status(400).json({ error: 'companyId required' });
  const r = await fetch(`https://api.paychex.com/companies/${companyId}/workers`, {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'X-payx-client-correlationId': crypto.randomUUID(),
    },
  });
  if (!r.ok) {
    const text = await r.text();
    return res.status(r.status).json({ error: text || 'Paychex API error' });
  }
  const data = await r.json();
  res.json(data);
});

export default router;
