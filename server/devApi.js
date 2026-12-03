import telegram from '../api/telegram.js';
import session from '../api/session.js';
import audit from '../api/audit.js';
import studyData from '../api/study-data.js';
import voiceNotes from '../api/voice-notes.js';
import files from '../api/files.js';
import email from '../api/send-email.js';
import rewards from '../api/rewards.js';
import messages from '../api/messages.js';
import push from '../api/push.js';

const routes = { '/api/session': session, '/api/audit': audit, '/api/study-data': studyData, '/api/rewards': rewards, '/api/messages': messages, '/api/push': push, '/api/voice-notes': voiceNotes, '/api/files': files, '/api/send-email': email, '/api/telegram': telegram };
export function localApiPlugin(environment) {
  return {
    name: 'local-study-api',
    configureServer(server) {
      for (const [key, value] of Object.entries(environment)) {
        if (/^(STUDY_|DATABASE_URL|TELEGRAM_BOT_TOKEN|GMAIL_|RESEND_|FIREBASE_)/.test(key) && value) process.env[key] = value;
      }
      server.middlewares.use(async (req, res, next) => {
        const handler = routes[req.url?.split('?')[0]];
        if (!handler) return next();
        res.status = status => { res.statusCode = status; return res; };
        res.json = body => { res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(body)); return res; };
        try {
          const chunks = []; let size = 0;
          for await (const chunk of req) {
            size += Buffer.byteLength(chunk);
            if (size > 3000000) return res.status(413).json({ error: 'الطلب كبير جداً.' });
            chunks.push(Buffer.from(chunk));
          }
          const data = Buffer.concat(chunks).toString();
          req.body = data ? JSON.parse(data) : {};
          await handler(req, res);
        } catch { if (!res.writableEnded) res.status(400).json({ error: 'تعذر قراءة الطلب.' }); }
      });
    }
  };
}
