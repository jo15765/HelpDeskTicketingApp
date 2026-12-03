import { createRemoteJWKSet, jwtVerify } from 'jose';

const tenant = process.env.AZURE_TENANT_ID || 'common';
const JWKS = createRemoteJWKSet(
  new URL(`https://login.microsoftonline.com/${tenant}/discovery/v2.0/keys`)
);

export async function verifyAzureIdToken(idToken) {
  const clientId = process.env.AZURE_CLIENT_ID || '';
  if (!clientId) {
    const err = new Error('Azure AD is not configured on the server');
    err.status = 503;
    throw err;
  }
  if (!idToken) {
    const err = new Error('Microsoft sign-in token is required');
    err.status = 400;
    throw err;
  }

  let payload;
  try {
    ({ payload } = await jwtVerify(idToken, JWKS, {
      audience: clientId,
      clockTolerance: 5,
    }));
  } catch {
    const err = new Error('Microsoft sign-in could not be verified');
    err.status = 401;
    throw err;
  }

  const expectedIssuer = `https://login.microsoftonline.com/${payload.tid}/v2.0`;
  if (!payload.tid || payload.iss !== expectedIssuer) {
    const err = new Error('Microsoft sign-in could not be verified');
    err.status = 401;
    throw err;
  }

  const email = String(payload.preferred_username || payload.email || payload.upn || '').trim().toLowerCase();
  if (!email || !email.includes('@')) {
    const err = new Error('Microsoft account has no email address');
    err.status = 400;
    throw err;
  }

  return {
    email,
    name: payload.name || email,
    azureId: payload.oid || payload.sub || null,
  };
}
