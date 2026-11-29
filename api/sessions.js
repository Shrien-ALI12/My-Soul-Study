/**
 * Vercel Serverless Function: /api/sessions
 * Global Activity & Session Synchronization for Shery's World.
 * Supports both:
 * 1. Redis Cloud (Official Redis integration on Vercel via REDIS_URL)
 * 2. Vercel KV / Upstash Redis (REST API via KV_REST_API_URL / UPSTASH_REDIS_REST_URL)
 */

import Redis from 'ioredis';

// Singleton Redis client for serverless reuse
let redisClient = null;

function getRedisClient() {
  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) return null;
  if (!redisClient) {
    try {
      redisClient = new Redis(redisUrl, {
        maxRetriesPerRequest: 2,
        connectTimeout: 4000,
        enableOfflineQueue: false
      });
      redisClient.on('error', (err) => console.error('Redis TCP Client error:', err.message));
    } catch (e) {
      console.error('Failed to init Redis TCP client:', e);
      return null;
    }
  }
  return redisClient;
}

export default async function handler(req, res) {
  // CORS setup
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, x-kv-url, x-kv-token'
  );

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // 1. Check Redis Cloud (TCP via REDIS_URL)
  const tcpClient = getRedisClient();

  // 2. Check REST KV (Upstash / Vercel KV)
  const kvUrl = (
    req.headers['x-kv-url'] ||
    process.env.KV_REST_API_URL ||
    process.env.UPSTASH_REDIS_REST_URL ||
    ''
  ).replace(/\/$/, '');

  const kvToken = (
    req.headers['x-kv-token'] ||
    process.env.KV_REST_API_TOKEN ||
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    ''
  ).trim();

  const isRestConfigured = Boolean(kvUrl && kvToken);
  const isConnected = Boolean(tcpClient || isRestConfigured);

  // In-memory fallback
  if (!global._sherySessionsCache) global._sherySessionsCache = [];
  if (!global._sheryChatCache) global._sheryChatCache = [];

  // REST Redis helper
  async function kvRestCommand(command, ...args) {
    if (!isRestConfigured) return null;
    try {
      const endpoint = `${kvUrl}/${command}/${args.map(a => encodeURIComponent(typeof a === 'object' ? JSON.stringify(a) : a)).join('/')}`;
      const response = await fetch(endpoint, {
        headers: { Authorization: `Bearer ${kvToken}` }
      });
      if (!response.ok) return null;
      const data = await response.json();
      return data.result;
    } catch {
      return null;
    }
  }

  // Read sessions
  async function readGlobalSessions() {
    if (tcpClient) {
      try {
        const raw = await tcpClient.get('shery_global_sessions');
        if (raw) return JSON.parse(raw);
      } catch (err) {
        console.error('Redis TCP get error:', err.message);
      }
    }
    if (isRestConfigured) {
      const raw = await kvRestCommand('get', 'shery_global_sessions');
      if (raw) return typeof raw === 'string' ? JSON.parse(raw) : raw;
    }
    return global._sherySessionsCache || [];
  }

  // Write sessions
  async function writeGlobalSessions(sessions) {
    const trimmed = (sessions || []).slice(0, 200);
    global._sherySessionsCache = trimmed;
    const str = JSON.stringify(trimmed);

    if (tcpClient) {
      try {
        await tcpClient.set('shery_global_sessions', str);
      } catch (err) {
        console.error('Redis TCP set error:', err.message);
      }
    }
    if (isRestConfigured) {
      await kvRestCommand('set', 'shery_global_sessions', str);
    }
    return trimmed;
  }

  // Read chat logs
  async function readGlobalChatLogs() {
    if (tcpClient) {
      try {
        const raw = await tcpClient.get('shery_global_chat');
        if (raw) return JSON.parse(raw);
      } catch (err) {
        console.error('Redis TCP chat get error:', err.message);
      }
    }
    if (isRestConfigured) {
      const raw = await kvRestCommand('get', 'shery_global_chat');
      if (raw) return typeof raw === 'string' ? JSON.parse(raw) : raw;
    }
    return global._sheryChatCache || [];
  }

  // Write chat logs
  async function writeGlobalChatLogs(chatLogs) {
    const trimmed = (chatLogs || []).slice(0, 200);
    global._sheryChatCache = trimmed;
    const str = JSON.stringify(trimmed);

    if (tcpClient) {
      try {
        await tcpClient.set('shery_global_chat', str);
      } catch (err) {
        console.error('Redis TCP chat set error:', err.message);
      }
    }
    if (isRestConfigured) {
      await kvRestCommand('set', 'shery_global_chat', str);
    }
    return trimmed;
  }

  // GET: Fetch sessions and chat
  if (req.method === 'GET') {
    try {
      const sessions = await readGlobalSessions();
      const chatLogs = await readGlobalChatLogs();

      return res.status(200).json({
        success: true,
        isConnected,
        provider: tcpClient ? 'redis_cloud' : (isRestConfigured ? 'upstash_rest' : 'memory_fallback'),
        sessionsCount: sessions.length,
        chatLogsCount: chatLogs.length,
        sessions,
        chatLogs
      });
    } catch (error) {
      console.error('GET /api/sessions error:', error);
      return res.status(500).json({ error: error.message });
    }
  }

  // POST: Dispatch action
  if (req.method === 'POST') {
    try {
      const { action, session, sessionId, visitor, chatEntry } = req.body || {};

      if (action === 'create' && session) {
        let sessions = await readGlobalSessions();
        const existingIdx = sessions.findIndex(s => s.id === session.id);
        if (existingIdx !== -1) {
          sessions[existingIdx] = { ...sessions[existingIdx], ...session };
        } else {
          sessions = [session, ...sessions];
        }
        await writeGlobalSessions(sessions);
        return res.status(200).json({ success: true, count: sessions.length });
      }

      if (action === 'update' && session) {
        let sessions = await readGlobalSessions();
        const idx = sessions.findIndex(s => s.id === session.id);
        if (idx !== -1) {
          sessions[idx] = { ...sessions[idx], ...session };
        } else {
          sessions = [session, ...sessions];
        }
        await writeGlobalSessions(sessions);
        return res.status(200).json({ success: true, count: sessions.length });
      }

      if (action === 'updateVisitor' && sessionId && visitor) {
        let sessions = await readGlobalSessions();
        const idx = sessions.findIndex(s => s.id === sessionId);
        if (idx !== -1) {
          sessions[idx].visitorRole = visitor.role;
          sessions[idx].visitorLabel = visitor.label;
          sessions[idx].visitorColor = visitor.color;
          await writeGlobalSessions(sessions);
        }
        return res.status(200).json({ success: true });
      }

      if (action === 'chat' && chatEntry) {
        let chatLogs = await readGlobalChatLogs();
        chatLogs = [chatEntry, ...chatLogs.filter(c => c.id !== chatEntry.id)];
        await writeGlobalChatLogs(chatLogs);
        return res.status(200).json({ success: true, count: chatLogs.length });
      }

      if (action === 'clear') {
        await writeGlobalSessions([]);
        await writeGlobalChatLogs([]);
        return res.status(200).json({ success: true, cleared: true });
      }

      return res.status(400).json({ error: 'Invalid action or payload' });
    } catch (error) {
      console.error('POST /api/sessions error:', error);
      return res.status(500).json({ error: error.message });
    }
  }

  return res.status(405).json({ error: 'Method Not Allowed' });
}
