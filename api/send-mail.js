const crypto = require('crypto');
const dns = require('dns');
const nodemailer = require('nodemailer');

if (dns.setDefaultResultOrder) {
  dns.setDefaultResultOrder('ipv4first');
}

// Control anti-abuso en memoria por instancia serverless (máx 3 correos / 10 min por destinatario, 10 por IP)
const recipientHits = new Map();
const ipHits = new Map();
const WINDOW_MS = 10 * 60 * 1000;

function checkQuota(map, key, maxHits) {
  const now = Date.now();
  const entry = map.get(key);
  if (!entry || now > entry.resetAt) {
    map.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return true;
  }
  if (entry.count >= maxHits) {
    return false;
  }
  entry.count += 1;
  return true;
}

function escapeHtml(str) {
  return String(str || '')
    .slice(0, 60)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeSecretMatch(expected, provided) {
  if (typeof expected !== 'string' || typeof provided !== 'string') return false;
  if (expected.length < 20) return false;
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(provided, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function buildLockedHtmlTemplate(safeName, safeCode) {
  return `<!DOCTYPE html>
<html lang="es">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#1e293b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" style="max-width:540px;background:#ffffff;border-radius:8px;overflow:hidden;border:1px solid #e2e8f0;">
        <tr>
          <td style="background:#0f172a;padding:24px 28px;border-bottom:3px solid #0284c7;">
            <div style="font-size:11px;font-weight:700;color:#38bdf8;text-transform:uppercase;letter-spacing:1.5px;">GPON TELECOM S.A. DE C.V.</div>
            <h1 style="margin:4px 0 0 0;color:#ffffff;font-size:19px;font-weight:700;">Restablecimiento de Credencial de Acceso</h1>
          </td>
        </tr>
        <tr>
          <td style="padding:28px;">
            <p style="margin:0 0 14px 0;color:#0f172a;font-size:14px;font-weight:600;">Estimado(a) ${safeName},</p>
            <p style="margin:0 0 20px 0;color:#475569;font-size:13px;line-height:1.6;">Introduce el siguiente código de verificación en el sistema de <strong>GPON Telecom</strong>:</p>
            <div style="background:#f1f5f9;border:1px solid #cbd5e1;border-radius:6px;padding:20px;text-align:center;margin:20px 0;">
              <div style="font-size:11px;font-weight:700;color:#475569;text-transform:uppercase;letter-spacing:1px;">Código de Verificación (PIN)</div>
              <div style="font-size:32px;font-weight:800;letter-spacing:10px;color:#0f172a;margin:8px 0;font-family:'Consolas','Courier New',monospace;">${safeCode}</div>
              <div style="font-size:12px;color:#dc2626;font-weight:600;">Vigencia estricta de 3 minutos</div>
            </div>
            <p style="margin:16px 0 0 0;color:#64748b;font-size:11px;">Si no solicitaste este código, puedes ignorar este mensaje de forma segura.</p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, message: 'Método no permitido' });
  }

  // 1. Autenticación criptográfica en tiempo constante (sin CORS abierto a navegadores)
  const expectedSecret = (process.env.MAILER_SECRET || '').trim();
  const providedSecret = String(req.headers['x-mailer-secret'] || '').trim();
  if (!safeSecretMatch(expectedSecret, providedSecret)) {
    return res.status(401).json({ success: false, message: 'No autorizado' });
  }

  // 2. Validación estricta anti-spam / anti-inyección (imposibilita enviar phishing o enlaces externos)
  const { toEmail, userName, resetCode } = req.body || {};
  const cleanEmail = String(toEmail || '').trim().toLowerCase();
  const cleanCode = String(resetCode || '').trim();

  const strictEmailRegex = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/;
  const strictPinRegex = /^\d{6}$/;

  if (!strictEmailRegex.test(cleanEmail) || cleanEmail.length > 120) {
    return res.status(400).json({ success: false, message: 'Formato de destinatario inválido' });
  }
  if (!strictPinRegex.test(cleanCode)) {
    return res.status(400).json({ success: false, message: 'El código debe ser estrictamente numérico de 6 dígitos' });
  }

  // 3. Cuota anti-ráfaga por IP y por destinatario
  const clientIp = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
  if (!checkQuota(ipHits, clientIp, 10) || !checkQuota(recipientHits, cleanEmail, 3)) {
    return res.status(429).json({ success: false, message: 'Límite temporal de envíos alcanzado. Intenta más tarde.' });
  }

  const smtpUser = (process.env.SMTP_USER || '').trim();
  const smtpPass = (process.env.SMTP_PASS || '').trim().replace(/\s+/g, '');
  if (!smtpUser || !smtpPass) {
    return res.status(503).json({ success: false, message: 'Servicio SMTP no configurado en el servidor' });
  }

  const safeName = escapeHtml(userName || 'Usuario');

  try {
    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      family: 4,
      lookup: (hostname, _opts, cb) => {
        dns.lookup(hostname, { family: 4 }, cb);
      },
      auth: {
        user: smtpUser,
        pass: smtpPass
      }
    });

    await transporter.sendMail({
      from: `"GPON Telecom S.A. de C.V." <${smtpUser}>`,
      to: cleanEmail,
      subject: `Código de Seguridad (${cleanCode}) - GPON Telecom`,
      text: `Hola ${safeName},\n\nTu código de recuperación para GPON Telecom es: ${cleanCode}\nVigencia estricta: 3 minutos.\n\nSi no realizaste esta solicitud, ignora este mensaje.`,
      html: buildLockedHtmlTemplate(safeName, cleanCode)
    });

    return res.status(200).json({
      success: true,
      message: `Código enviado satisfactoriamente a ${cleanEmail}.`
    });
  } catch (error) {
    console.error('[Vercel Mailer Error]:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Error al despachar correo'
    });
  }
};
