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
  const assetBaseUrl = (process.env.PUBLIC_ASSET_URL || 'https://redes-gpon-ft-txs.vercel.app').replace(/\/+$/, '');
  const digits = String(safeCode).split('');
  const digitCellsHtml = digits
    .map(
      (d) => `<td style="padding:0 4px;"><div style="width:44px;height:54px;line-height:54px;background-color:#ffffff;border:1px solid #cbd5e1;border-bottom:2px solid #0284c7;border-radius:8px;font-size:25px;font-weight:800;color:#0f172a;text-align:center;font-family:'Consolas','Courier New',monospace;">${d}</div></td>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="es">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Código de Seguridad - GPON Telecom</title></head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f1f5f9;padding:36px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:540px;background-color:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e2e8f0;box-shadow:0 4px 16px rgba(15,23,42,0.06);">
        <tr>
          <td style="background-color:#ffffff;padding:18px 28px 14px 28px;border-bottom:1px solid #e0f2fe;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
              <tr>
                <td valign="middle" align="left">
                  <img src="${assetBaseUrl}/email-logo-gpon.png" alt="GPON Telecom S.A. de C.V." width="138" style="display:block;width:138px;max-width:138px;height:auto;border:0;" />
                </td>
                <td valign="middle" align="right">
                  <span style="display:inline-block;background-color:#f0f9ff;border:1px solid #bae6fd;color:#0284c7;font-size:10.5px;font-weight:700;padding:4px 10px;border-radius:999px;letter-spacing:0.6px;text-transform:uppercase;">Seguridad FTTx</span>
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td style="background-color:#0284c7;padding:0;line-height:0;font-size:0;">
            <img src="${assetBaseUrl}/email-header-fiber-v2.gif" alt="Topología Óptica GPON Telecom" width="540" style="display:block;width:100%;max-width:540px;height:auto;border:0;" />
          </td>
        </tr>
        <tr>
          <td style="background:linear-gradient(135deg,#0284c7 0%,#0369a1 100%);background-color:#0284c7;padding:16px 28px 20px 28px;">
            <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:800;letter-spacing:-0.2px;line-height:1.25;">Restablecimiento de Contraseña</h1>
            <p style="margin:4px 0 0 0;color:#e0f2fe;font-size:12.5px;">Plataforma de Inventario y Mapeo Lógico GPON / FTTx</p>
          </td>
        </tr>
        <tr>
          <td style="padding:30px 28px 26px 28px;background-color:#ffffff;">
            <p style="margin:0 0 10px 0;color:#0f172a;font-size:15px;font-weight:700;">Hola, ${safeName}:</p>
            <p style="margin:0 0 24px 0;color:#475569;font-size:13.5px;line-height:1.65;">Recibimos una solicitud para restablecer tu acceso en <strong>GPON Telecom</strong>. Ingresa el siguiente código de verificación de 6 dígitos en la pantalla del sistema:</p>
            <div style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:22px 14px;text-align:center;margin:0 0 22px 0;">
              <div style="font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:1.4px;margin-bottom:14px;">Código de Verificación</div>
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" style="margin:0 auto;"><tr>${digitCellsHtml}</tr></table>
              <div style="margin-top:14px;font-size:12px;color:#64748b;">Código completo: <span style="font-family:'Consolas','Courier New',monospace;font-weight:700;color:#0f172a;background-color:#ffffff;border:1px solid #cbd5e1;padding:2px 8px;border-radius:5px;letter-spacing:1.5px;">${safeCode}</span></div>
              <div style="margin-top:10px;font-size:12px;color:#0369a1;font-weight:600;">Vigencia del código: 3 minutos</div>
            </div>
            <div style="background-color:#f8fafc;border:1px solid #e2e8f0;border-left:3px solid #0284c7;padding:12px 14px;border-radius:6px;">
              <p style="margin:0;color:#475569;font-size:12px;line-height:1.55;"><strong style="color:#0f172a;">Aviso de seguridad:</strong> Nunca compartas este código. Si tú no solicitaste el cambio, tu cuenta sigue protegida y puedes ignorar este mensaje.</p>
            </div>
          </td>
        </tr>
        <tr>
          <td style="background-color:#f8fafc;padding:16px 28px;text-align:center;border-top:1px solid #e2e8f0;">
            <p style="margin:0;color:#475569;font-size:11px;font-weight:600;">GPON TELECOM S.A. DE C.V. &bull; ISP Estado de México</p>
            <p style="margin:4px 0 0 0;color:#94a3b8;font-size:10.5px;">San José del Rincón, Edo. Méx. &bull; Red de Fibra Óptica GPON / FTTx</p>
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
