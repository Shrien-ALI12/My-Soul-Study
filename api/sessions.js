/**
 * Vercel Serverless Function: /api/sessions
 * Global Activity & Session Synchronization for Shery's World.
 * Powered by Vercel KV / Upstash Redis (REST API) with zero external npm dependencies.
 */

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

  // Resolve Vercel KV credentials
  // 1. From request headers (custom input from Admin Dashboard)
  // 2. From Vercel system environment variables (KV_REST_API_URL / UPSTASH_REDIS_REST_URL)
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

  const isKvConfigured = Boolean(kvUrl && kvToken);

  // In-memory fallback cache (per serverless instance lifecycle)
  if (!global._sherySessionsCache) {
    global._sherySessionsCache = [];
  }
  if (!global._sheryChatCache) {
    global._sheryChatCache = [];
  }

  // Helper: Redis REST call
  async function kvCommand(command, ...args) {
    if (!isKvConfigured) return null;
    try {
      const endpoint = `${kvUrl}/${command}/${args.map(a => encodeURIComponent(typeof a === 'object' ? JSON.stringify(a) : a)).join('/')}`;
      const response = await fetch(endpoint, {
        headers: {
          Authorization: `Bearer ${kvToken}`
        }
      });
      if (!response.ok) return null;
      const data = await response.json();
      return data.result;
    } catch (e) {
      console.error('KV Command Error:', e);
      return null;
    }
  }

  // Helper: Read sessions from KV
  async function readGlobalSessions() {
    if (isKvConfigured) {
      const raw = await kvCommand('get', 'shery_global_sessions');
      if (raw) {
        try {
          return typeof raw === 'string' ? JSON.parse(raw) : raw;
        } catch {
          return [];
        }
      }
    }
    return global._sherySessionsCache || [];
  }

  // Helper: Save sessions to KV
  async function writeGlobalSessions(sessions) {
    const trimmed = (sessions || []).slice(0, 200); // keep newest 200 sessions
    global._sherySessionsCache = trimmed;
    if (isKvConfigured) {
      await kvCommand('set', 'shery_global_sessions', JSON.stringify(trimmed));
    }
    return trimmed;
  }

  // Helper: Read chat logs from KV
  async function readGlobalChatLogs() {
    if (isKvConfigured) {
      const raw = await kvCommand('get', 'shery_global_chat');
      if (raw) {
        try {
          return typeof raw === 'string' ? JSON.parse(raw) : raw;
        } catch {
          return [];
        }
      }
    }
    return global._sheryChatCache || [];
  }

  // Helper: Save chat logs to KV
  async function writeGlobalChatLogs(chatLogs) {
    const trimmed = (chatLogs || []).slice(0, 200);
    global._sheryChatCache = trimmed;
    if (isKvConfigured) {
      await kvCommand('set', 'shery_global_chat', JSON.stringify(trimmed));
    }
    return trimmed;
  }

  // GET: Fetch all global sessions & chat logs
  if (req.method === 'GET') {
    try {
      const sessions = await readGlobalSessions();
      const chatLogs = await readGlobalChatLogs();

      return res.status(200).json({
        success: true,
        isKvConfigured,
        provider: isKvConfigured ? 'vercel_kv' : 'memory_fallback',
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

  // POST: Create or update session / visitor identity / chat question
  if (req.method === 'POST') {
    try {
      const { action, session, sessionId, visitor, chatEntry } = req.body || {};

      // 1. Create a new session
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

      // 2. Update existing session (heartbeat, duration, active state)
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

      // 3. Update visitor identity (Shery entered "توتي", Tarek entered "شوشي")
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

      // 4. Log chatbot question
      if (action === 'chat' && chatEntry) {
        let chatLogs = await readGlobalChatLogs();
        chatLogs = [chatEntry, ...chatLogs.filter(c => c.id !== chatEntry.id)];
        await writeGlobalChatLogs(chatLogs);
        return res.status(200).json({ success: true, count: chatLogs.length });
      }

      // 5. Clear logs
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
