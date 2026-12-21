import crypto from 'node:crypto';
import nodemailer from 'nodemailer';

function safeSecretEquals(provided, expected) {
  if (!provided || !expected) return false;
  const bufA = Buffer.from(String(provided), 'utf8');
  const bufB = Buffer.from(String(expected), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function GET() {
  const hasSecret = Boolean((process.env.MAIL_RELAY_SECRET || '').trim());
  const hasUser = Boolean((process.env.MAIL_USERNAME || '').trim());
  const hasPass = Boolean((process.env.MAIL_PASSWORD || '').replace(/\s+/g, ''));
  return Response.json(
    {
      ok: true,
      service: 'banquethub-vercel-mail-relay',
      configured: hasSecret && hasUser && hasPass,
    },
    { status: 200 }
  );
}

export async function POST(request) {
  const expectedSecret = (process.env.MAIL_RELAY_SECRET || '').trim();
  const mailUser = (process.env.MAIL_USERNAME || '').trim();
  const mailPass = (process.env.MAIL_PASSWORD || '').replace(/\s+/g, '');
  const mailHost = (process.env.MAIL_HOST || 'smtp.gmail.com').trim();
  const mailPort = Number(process.env.MAIL_PORT || 465) || 465;
  const defaultFromEmail = (process.env.MAIL_FROM || mailUser).trim();

  if (!expectedSecret || !mailUser || !mailPass) {
    return Response.json(
      {
        success: false,
        error: 'Vercel Mail Relay chưa cấu hình đủ MAIL_RELAY_SECRET, MAIL_USERNAME hoặc MAIL_PASSWORD.',
      },
      { status: 503 }
    );
  }

  const providedSecret = request.headers.get('x-mail-relay-secret') || '';
  if (!safeSecretEquals(providedSecret, expectedSecret)) {
    return Response.json({ success: false, error: 'Unauthorized mail relay request.' }, { status: 401 });
  }

  let payload;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ success: false, error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const to = typeof payload?.to === 'string' ? payload.to.trim() : '';
  const subject = typeof payload?.subject === 'string' ? payload.subject.trim() : '';
  const html = typeof payload?.html === 'string' ? payload.html : '';
  const text = typeof payload?.text === 'string' ? payload.text : '';
  const fromName = typeof payload?.fromName === 'string' && payload.fromName.trim()
    ? payload.fromName.trim()
    : 'BanquetHub - Ẩm Thực Yến Tiệc';
  const priority = payload?.priority === '1' || payload?.priority === 'high' ? 'high' : 'normal';

  if (!to || !subject || (!html && !text)) {
    return Response.json(
      { success: false, error: 'Missing required fields: to, subject, and html/text.' },
      { status: 400 }
    );
  }

  try {
    const transporter = nodemailer.createTransport({
      host: mailHost,
      port: mailPort,
      secure: mailPort === 465,
      auth: {
        user: mailUser,
        pass: mailPass,
      },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });

    const safeDisplayName = fromName.replace(/"/g, '');
    const info = await transporter.sendMail({
      from: `"${safeDisplayName}" <${defaultFromEmail}>`,
      to,
      subject,
      html: html || undefined,
      text: text || undefined,
      priority,
    });

    return Response.json(
      {
        success: true,
        messageId: info.messageId || null,
      },
      { status: 200 }
    );
  } catch (err) {
    console.error('Vercel mail-relay SMTP error:', err);
    return Response.json(
      {
        success: false,
        error: err instanceof Error ? err.message : 'SMTP send failed.',
      },
      { status: 502 }
    );
  }
}
