import telegram from '../api/telegram.js';
import email from '../api/send-email.js';

export function localApiPlugin(environment) {
  return {
    name: 'local-study-api',
    configureServer(server) {
      for (const key of ['STUDY_SESSION_SECRET', 'TELEGRAM_BOT_TOKEN', 'TELEGRAM_CHAT_ID', 'STUDY_ADMIN_PIN', 'STUDY_TAREK_CODE', 'STUDY_SHERY_CODE', 'GMAIL_USER', 'GMAIL_APP_PASSWORD', 'RESEND_API_KEY', 'RESEND_FROM_EMAIL', 'STUDY_EMAIL_TO', 'STUDY_EMAIL_CC']) {
        if (environment[key]) process.env[key] = environment[key];
      }
      server.middlewares.use(async (req, res, next) => {
        const route = req.url?.split('?')[0];
        const handler = route === '/api/telegram' ? telegram : route === '/api/send-email' ? email : null;
        if (!handler) return next();
        res.status = status => { res.statusCode = status;return res; };
        res.json = body => { res.setHeader('Content-Type', 'application/json; charset=utf-8');res.end(JSON.stringify(body));return res; };
        try {
          let data = '';
          for await (const chunk of req) {
            data += chunk;
            if (Buffer.byteLength(data) > 160000) return res.status(413).json({ error: 'الطلب كبير جداً.' });
          }
          req.body = data ? JSON.parse(data) : {};
          await handler(req, res);
        } catch { if (!res.writableEnded) res.status(400).json({ error: 'تعذر قراءة الطلب.' }); }
      });
    }
  };
}
