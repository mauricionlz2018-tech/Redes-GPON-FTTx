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
      (d) => `<td style="padding:0 4px;"><div style="width:44px;height:54px;line-height:54px;background-color:#ffffff;border:1.5px solid #7dd3fc;border-bottom:3px solid #0284c7;border-radius:10px;font-size:26px;font-weight:800;color:#0f172a;text-align:center;font-family:'Consolas','Courier New',monospace;box-shadow:0 2px 4px rgba(2,132,199,0.08);">${d}</div></td>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="es">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Código de Seguridad - GPON Telecom</title></head>
<body style="margin:0;padding:0;background-color:#e2e8f0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1e293b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#e2e8f0;padding:32px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background-color:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #cbd5e1;box-shadow:0 12px 28px -6px rgba(15,23,42,0.14);">
        <tr>
          <td style="background-color:#060f22;padding:0;line-height:0;font-size:0;">
            <img src="${assetBaseUrl}/email-header-fiber.gif" alt="Topología Óptica GPON Telecom" width="560" style="display:block;width:100%;max-width:560px;height:auto;border:0;" />
          </td>
        </tr>
        <tr>
          <td style="background:linear-gradient(180deg,#0a192f 0%,#0f172a 100%);background-color:#0a192f;padding:18px 28px 22px 28px;border-bottom:3px solid #0284c7;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
              <tr>
                <td width="64" valign="middle" style="padding-right:16px;">
                  <div style="width:58px;height:58px;background-color:#ffffff;border-radius:12px;padding:3px;text-align:center;border:1px solid #38bdf8;">
                    <img src="${assetBaseUrl}/icon-192.png" alt="GPON Telecom" width="52" height="52" style="display:block;width:52px;height:52px;object-fit:contain;border-radius:9px;border:0;" />
                  </div>
                </td>
                <td valign="middle">
                  <div style="display:inline-block;background-color:#0c2d48;border:1px solid #0284c7;border-radius:999px;padding:3px 10px;font-size:10px;font-weight:700;color:#38bdf8;text-transform:uppercase;letter-spacing:1.2px;margin-bottom:6px;">SEGURIDAD NOC &bull; RED FTTX</div>
                  <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:800;letter-spacing:-0.3px;line-height:1.25;">Restablecimiento de Credencial</h1>
                  <p style="margin:4px 0 0 0;color:#94a3b8;font-size:12px;">GPON Telecom S.A. de C.V. &bull; Inventario y Mapeo Lógico</p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td style="padding:28px 28px 22px 28px;">
            <p style="margin:0 0 10px 0;color:#0f172a;font-size:15px;font-weight:700;">Estimado(a) ${safeName},</p>
            <p style="margin:0 0 22px 0;color:#475569;font-size:13.5px;line-height:1.65;">Recibimos una solicitud para restablecer tu clave de acceso en la plataforma operativa de <strong>GPON Telecom</strong>. Ingresa el siguiente código criptográfico de verificación en tu ventana activa:</p>
            <div style="background:linear-gradient(180deg,#f0f9ff 0%,#f8fafc 100%);background-color:#f0f9ff;border:1px solid #bae6fd;border-radius:14px;padding:22px 14px;text-align:center;margin:0 0 22px 0;">
              <div style="font-size:11px;font-weight:800;color:#0369a1;text-transform:uppercase;letter-spacing:1.4px;margin-bottom:14px;">Código PIN de Verificación</div>
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" style="margin:0 auto;"><tr>${digitCellsHtml}</tr></table>
              <div style="margin-top:14px;font-size:12px;color:#475569;">Copia rápida: <span style="font-family:'Consolas','Courier New',monospace;font-weight:800;color:#0f172a;background-color:#e0f2fe;padding:2px 8px;border-radius:5px;letter-spacing:1.5px;">${safeCode}</span></div>
              <div style="margin-top:12px;"><span style="display:inline-block;background-color:#fef2f2;border:1px solid #fecaca;color:#dc2626;font-size:11.5px;font-weight:700;padding:4px 12px;border-radius:999px;">Vigencia estricta: 3 minutos (180 segundos)</span></div>
            </div>
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-bottom:20px;background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;">
              <tr>
                <td width="33%" valign="top" style="padding:12px 10px;text-align:center;border-right:1px solid #e2e8f0;"><div style="font-size:11px;font-weight:800;color:#0284c7;margin-bottom:3px;">PASO 1</div><div style="font-size:11.5px;color:#334155;font-weight:600;">Copia los 6 dígitos</div></td>
                <td width="34%" valign="top" style="padding:12px 10px;text-align:center;border-right:1px solid #e2e8f0;"><div style="font-size:11px;font-weight:800;color:#0284c7;margin-bottom:3px;">PASO 2</div><div style="font-size:11.5px;color:#334155;font-weight:600;">Valida en el portal</div></td>
                <td width="33%" valign="top" style="padding:12px 10px;text-align:center;"><div style="font-size:11px;font-weight:800;color:#10b981;margin-bottom:3px;">PASO 3</div><div style="font-size:11.5px;color:#334155;font-weight:600;">Define nueva clave</div></td>
              </tr>
            </table>
            <div style="background-color:#fffbeb;border:1px solid #fde68a;border-left:4px solid #f59e0b;padding:12px 14px;border-radius:8px;">
              <p style="margin:0;color:#92400e;font-size:11.5px;line-height:1.55;"><strong>Protocolo de Seguridad:</strong> El personal de NOC o Soporte Técnico nunca te solicitará este código. Si tú no iniciaste esta recuperación, tu cuenta permanece protegida y puedes descartar este correo.</p>
            </div>
          </td>
        </tr>
        <tr>
          <td style="background-color:#0f172a;padding:18px 28px;text-align:center;border-top:1px solid #1e293b;">
            <p style="margin:0;color:#e2e8f0;font-size:11.5px;font-weight:700;letter-spacing:0.3px;">GPON TELECOM S.A. DE C.V. &bull; ISP ESTADO DE MÉXICO</p>
            <p style="margin:5px 0 0 0;color:#94a3b8;font-size:10.5px;">San José del Rincón, Edo. Méx. &bull; Gestión de Planta Externa GPON / FTTx (ITU-T G.984)</p>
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
