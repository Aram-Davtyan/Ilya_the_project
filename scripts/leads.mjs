const planNames = { basic: 'Базовый', optimal: 'Оптимальный', extended: 'Расширенный' };

export function mailConfigured(env = process.env) {
  return ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASS', 'MAIL_FROM', 'MAIL_TO'].every((key) => Boolean(env[key]));
}

export async function handleLead(request, response) {
  const reply = (status, data) => response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' }).end(JSON.stringify(data));
  if (request.method !== 'POST') return reply(405, { ok: false, code: 'METHOD_NOT_ALLOWED' });
  if (!request.headers['content-type']?.startsWith('application/json')) return reply(415, { ok: false, code: 'JSON_REQUIRED' });
  try {
    let body = '';
    for await (const chunk of request) {
      body += chunk;
      if (Buffer.byteLength(body) > 4096) return reply(413, { ok: false, code: 'TOO_LARGE' });
    }
    let data;
    try { data = JSON.parse(body); } catch { return reply(400, { ok: false, code: 'INVALID_INPUT' }); }
    if (!data || typeof data !== 'object') return reply(400, { ok: false, code: 'INVALID_INPUT' });
    const name = typeof data.name === 'string' ? data.name.normalize('NFC').trim().replace(/\s+/g, ' ') : '';
    const rawPhone = typeof data.phone === 'string' ? data.phone.trim() : '';
    const phone = rawPhone.replace(/\D/g, '');
    const plan = typeof data.plan === 'string' ? data.plan : '';
    if (name.length < 2 || name.length > 80 || !/^[\p{L}\p{M}][\p{L}\p{M}\s.'’ʼ-]*$/u.test(name) || /[\x00-\x1f]/.test(data.name) || !/^\+?[\d ()-]{11,24}$/.test(rawPhone) || !/^[78]\d{10}$/.test(phone) || /^(\d)\1{9}$/.test(phone.slice(1)) || (plan && !Object.hasOwn(planNames, plan))) {
      return reply(400, { ok: false, code: 'INVALID_INPUT' });
    }
    if (!mailConfigured()) return reply(503, { ok: false, code: 'NOT_CONFIGURED' });
    const { default: nodemailer } = await import('nodemailer');
    const port = Number(process.env.SMTP_PORT || 465);
    const transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      requireTLS: port !== 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });
    const result = await transport.sendMail({
      from: process.env.MAIL_FROM,
      to: process.env.MAIL_TO,
      subject: 'Заявка с сайта Ильи Золотарева',
      text: `Имя: ${name}\nТелефон: +7${phone.slice(1)}\nПакет ремонта: ${planNames[plan] || 'Не выбран'}\nГород: Краснодар`,
      disableFileAccess: true,
      disableUrlAccess: true,
    });
    if (!result.accepted?.length || result.rejected?.length) return reply(502, { ok: false, code: 'DELIVERY_FAILED' });
    return reply(200, { ok: true });
  } catch {
    return reply(502, { ok: false, code: 'DELIVERY_FAILED' });
  }
}
