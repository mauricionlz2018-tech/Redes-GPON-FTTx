const dns = require('dns');
const nodemailer = require('nodemailer');

if (dns.setDefaultResultOrder) {
  dns.setDefaultResultOrder('ipv4first');
}

module.exports = async function handler(req, res) {
  const allowedOrigin = process.env.ALLOWED_ORIGIN || 'http://localhost:3000';
  res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-mailer-secret');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, message: 'Método no permitido' });
  }

  const expectedSecret = process.env.MAILER_SECRET;
  const providedSecret = req.headers['x-mailer-secret'];
  if (!expectedSecret || providedSecret !== expectedSecret) {
    return res.status(401).json({ success: false, message: 'No autorizado' });
  }

  const { toEmail, userName, resetCode, htmlContent, smtpUser: bodyUser, smtpPass: bodyPass } = req.body || {};

  if (!toEmail || !resetCode) {
    return res.status(400).json({ success: false, message: 'toEmail y resetCode son requeridos' });
  }

  const smtpUser = (process.env.SMTP_USER || bodyUser || '').trim();
  const smtpPass = (process.env.SMTP_PASS || bodyPass || '').trim().replace(/\s+/g, '');
  if (!smtpUser || !smtpPass) {
    return res.status(503).json({ success: false, message: 'Servicio SMTP no configurado en el servidor' });
  }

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
      to: toEmail,
      subject: `Código de Seguridad (${resetCode}) - GPON Telecom`,
      text: `Hola ${userName || 'Usuario'},\n\nTu código de recuperación para GPON Telecom es: ${resetCode}\nEste código tiene una vigencia estricta de 3 minutos.\n\nSi no realizaste esta solicitud, ignora este mensaje.`,
      html: htmlContent
    });

    return res.status(200).json({
      success: true,
      message: `Código enviado satisfactoriamente a ${toEmail}. Revisa tu bandeja de entrada o carpeta de spam.`
    });
  } catch (error) {
    console.error('[Vercel Mailer Error]:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Error al despachar correo'
    });
  }
};
