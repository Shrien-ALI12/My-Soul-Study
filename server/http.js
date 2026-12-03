export function parseBody(req, maxBytes = 3000000) {
  let body = req.body;
  try { if (typeof body === 'string') body = JSON.parse(body); } catch { throw Object.assign(new Error('بيانات الطلب غير صالحة.'), { status: 400 }); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw Object.assign(new Error('بيانات الطلب غير صالحة.'), { status: 400 });
  if (Buffer.byteLength(JSON.stringify(body)) > maxBytes) throw Object.assign(new Error('الطلب أكبر من الحد المسموح.'), { status: 413 });
  return body;
}
export function urlFor(req) { return new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`); }
export function api(handler) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try { return await handler(req, res); }
    catch (error) {
      // Database and SDK errors can contain credentials, SQL, or provider URLs.
      const status = Number(error.status) || 503;
      return res.status(status).json({ error: error.status ? error.message : 'تعذر حفظ أو تحميل البيانات من السيرفر. احتفظ بنسختك وحاول مرة أخرى.' });
    }
  };
}
export function fail(message, status = 400) { throw Object.assign(new Error(message), { status }); }

