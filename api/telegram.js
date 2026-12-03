// Compatibility for already-open clients during rollout. No Telegram requests.
import session from './session.js';
import audit from './audit.js';
export { getRequestVisitor, isAllowedOrigin } from '../server/auth.js';
export default async function handler(req, res) {
  let body = req.body;
  try { if (typeof body === 'string') body = JSON.parse(body); } catch { body = {}; }
  return body?.events ? audit(req, res) : session(req, res);
}
