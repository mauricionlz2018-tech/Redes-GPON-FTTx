import path from 'path';
import dns from 'dns';
import dotenv from 'dotenv';
import nodemailer from 'nodemailer';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config();

// Forzar resolución IPv4 primero para evitar error ENETUNREACH en contenedores Linux/Render/Docker sin IPv6
if (dns.setDefaultResultOrder) {
  dns.setDefaultResultOrder('ipv4first');
}

export interface SendRecoveryEmailOptions {
  toEmail: string;
  userName: string;
  resetCode: string;
  resetLink?: string;
}

// Configuración del transporte SMTP con soporte específico para Gmail sobre IPv4 (SSL 465 con timeouts acotados)
function createTransporter() {
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').trim().replace(/\s+/g, '');

  if (!user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: {
      user,
      pass
    },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 12000,
    ...({
      family: 4,
      lookup: (hostname: string, _opts: any, cb: any) => {
        dns.lookup(hostname, { family: 4 }, cb);
      }
    } as any)
  });
}

export async function sendPasswordRecoveryEmail(options: SendRecoveryEmailOptions): Promise<{ success: boolean; message: string }> {
  const { toEmail, userName, resetCode, resetLink } = options;
  const fromUser = (process.env.SMTP_USER || '').trim();
  const fromAddress = process.env.SMTP_FROM || (fromUser ? `"GPON Telecom S.A. de C.V." <${fromUser}>` : 'no-reply@gpon-telecom.local');

  const safeUserName = String(userName || 'Usuario')
    .slice(0, 60)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
  const digits = String(resetCode || '000000').trim().slice(0, 6).split('');
  const assetBaseUrl = (process.env.PUBLIC_ASSET_URL || 'https://redes-gpon-ft-txs.vercel.app').replace(/\/+$/, '');
  const digitCellsHtml = digits
    .map(
      (d) => `
                        <td style="padding: 0 4px;">
                          <div style="width: 44px; height: 54px; line-height: 54px; background-color: #ffffff; border: 1px solid #cbd5e1; border-bottom: 2px solid #0284c7; border-radius: 8px; font-size: 25px; font-weight: 800; color: #0f172a; text-align: center; font-family: 'Consolas', 'Courier New', monospace;">
                            ${d}
                          </div>
                        </td>`
    )
    .join('');

  const htmlContent = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Código de Seguridad - GPON Telecom</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f1f5f9; padding: 36px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 540px; background-color: #ffffff; border-radius: 14px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 16px rgba(15, 23, 42, 0.06);">

          <!-- Barra Superior Blanca con Logotipo Oficial Limpio (Sin recuadros oscuros) -->
          <tr>
            <td style="background-color: #ffffff; padding: 18px 28px 14px 28px; border-bottom: 1px solid #e0f2fe;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td valign="middle" align="left">
                    <img src="${assetBaseUrl}/email-logo-gpon.png" alt="GPON Telecom S.A. de C.V." width="138" style="display: block; width: 138px; max-width: 138px; height: auto; border: 0;" />
                  </td>
                  <td valign="middle" align="right">
                    <span style="display: inline-block; background-color: #f0f9ff; border: 1px solid #bae6fd; color: #0284c7; font-size: 10.5px; font-weight: 700; padding: 4px 10px; border-radius: 999px; letter-spacing: 0.6px; text-transform: uppercase;">
                      Seguridad FTTx
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Encabezado Animado en Azul Cielo GPON (#0284c7) igual que la interfaz del sistema -->
          <tr>
            <td style="background-color: #0284c7; padding: 0; line-height: 0; font-size: 0;">
              <img src="${assetBaseUrl}/email-header-fiber-v2.gif" alt="Topología Óptica GPON Telecom" width="540" style="display: block; width: 100%; max-width: 540px; height: auto; border: 0;" />
            </td>
          </tr>

          <!-- Franja de Título en Azul Cielo Vibrante (#0284c7 -> #0369a1) -->
          <tr>
            <td style="background: linear-gradient(135deg, #0284c7 0%, #0369a1 100%); background-color: #0284c7; padding: 16px 28px 20px 28px;">
              <h1 style="margin: 0; color: #ffffff; font-size: 20px; font-weight: 800; letter-spacing: -0.2px; line-height: 1.25;">
                Restablecimiento de Contraseña
              </h1>
              <p style="margin: 4px 0 0 0; color: #e0f2fe; font-size: 12.5px;">
                Plataforma de Inventario y Mapeo Lógico GPON / FTTx
              </p>
            </td>
          </tr>

          <!-- Cuerpo Limpio Monocromático (Blanco + Azul Institucional + Gris Pizarra) -->
          <tr>
            <td style="padding: 30px 28px 26px 28px; background-color: #ffffff;">
              <p style="margin: 0 0 10px 0; color: #0f172a; font-size: 15px; font-weight: 700;">
                Hola, ${safeUserName}:
              </p>
              <p style="margin: 0 0 24px 0; color: #475569; font-size: 13.5px; line-height: 1.65;">
                Recibimos una solicitud para restablecer tu acceso en <strong>GPON Telecom</strong>. Ingresa el siguiente código de verificación de 6 dígitos en la pantalla del sistema:
              </p>

              <!-- Contenedor Minimalista del Código PIN -->
              <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 22px 14px; text-align: center; margin: 0 0 22px 0;">
                <div style="font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 1.4px; margin-bottom: 14px;">
                  Código de Verificación
                </div>

                <table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" style="margin: 0 auto;">
                  <tr>
                    ${digitCellsHtml}
                  </tr>
                </table>

                <div style="margin-top: 14px; font-size: 12px; color: #64748b;">
                  Código completo: <span style="font-family: 'Consolas', 'Courier New', monospace; font-weight: 700; color: #0f172a; background-color: #ffffff; border: 1px solid #cbd5e1; padding: 2px 8px; border-radius: 5px; letter-spacing: 1.5px;">${resetCode}</span>
                </div>

                <div style="margin-top: 10px; font-size: 12px; color: #0369a1; font-weight: 600;">
                  Vigencia del código: 3 minutos
                </div>
              </div>

              ${resetLink ? `
              <div style="text-align: center; margin: 18px 0;">
                <a href="${resetLink}" style="background-color: #0284c7; color: #ffffff; text-decoration: none; padding: 11px 26px; border-radius: 8px; font-size: 13px; font-weight: 700; display: inline-block;">
                  Restablecer Contraseña
                </a>
              </div>
              ` : ''}

              <!-- Nota de Seguridad Sobria (Sin amarillos ni rojos chillantes) -->
              <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-left: 3px solid #0284c7; padding: 12px 14px; border-radius: 6px;">
                <p style="margin: 0; color: #475569; font-size: 12px; line-height: 1.55;">
                  <strong style="color: #0f172a;">Aviso de seguridad:</strong> Nunca compartas este código. Si tú no solicitaste el cambio, tu cuenta sigue protegida y puedes ignorar este mensaje.
                </p>
              </div>
            </td>
          </tr>

          <!-- Pie Ligero y Limpio -->
          <tr>
            <td style="background-color: #f8fafc; padding: 16px 28px; text-align: center; border-top: 1px solid #e2e8f0;">
              <p style="margin: 0; color: #475569; font-size: 11px; font-weight: 600;">
                GPON TELECOM S.A. DE C.V. &bull; ISP Estado de México
              </p>
              <p style="margin: 4px 0 0 0; color: #94a3b8; font-size: 10.5px;">
                San José del Rincón, Edo. Méx. &bull; Red de Fibra Óptica GPON / FTTx
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const smtpUser = (process.env.SMTP_USER || '').trim();
  const smtpPass = (process.env.SMTP_PASS || '').trim().replace(/\s+/g, '');
  const mailerSecret = (process.env.MAILER_SECRET || '').trim();
  const isCloud = Boolean(
    process.env.RENDER ||
    process.env.RENDER_EXTERNAL_URL ||
    process.env.NODE_ENV === 'production'
  );

  const tryDirectSmtp = async (): Promise<{ success: boolean; message: string } | null> => {
    const transporter = createTransporter();
    if (!transporter) return null;

    try {
      await transporter.sendMail({
        from: fromAddress,
        to: toEmail,
        subject: `Código de Seguridad (${resetCode}) - GPON Telecom`,
        text: `Hola ${userName},\n\nTu código de recuperación para GPON Telecom es: ${resetCode}\nEste código tiene una vigencia estricta de 3 minutos.\n\nSi no realizaste esta solicitud, ignora este mensaje.`,
        html: htmlContent
      });

      console.log(`[SMTP Directo] Correo de recuperación enviado satisfactoriamente a: ${toEmail}`);
      return {
        success: true,
        message: `Código enviado satisfactoriamente a ${toEmail}. Revisa tu bandeja de entrada o carpeta de spam.`
      };
    } catch (error: any) {
      console.error('[SMTP ERROR] Error al enviar correo vía Gmail:', error);
      let detail = error.message || 'Error al comunicarse con el servidor de correo.';
      if (detail.includes('Invalid login') || detail.includes('Username and Password not accepted') || detail.includes('535-5.7.8')) {
        detail = 'Credenciales de Gmail incorrectas. Recuerda usar una "Contraseña de aplicación" de 16 caracteres de Google.';
      }
      return { success: false, message: detail };
    }
  };

  let relayErrorDetail = '';
  const tryVercelRelay = async (): Promise<{ success: boolean; message: string } | null> => {
    try {
      const vercelMailerUrl = process.env.VERCEL_MAILER_URL || 'https://redes-gpon-ft-txs.vercel.app/api/send-mail';
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 12000);

      const response = await fetch(vercelMailerUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-mailer-secret': mailerSecret
        },
        body: JSON.stringify({
          toEmail,
          userName,
          resetCode
        }),
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      const data: any = await response.json().catch(() => ({}));
      if (response.ok && data?.success) {
        console.log(`[Vercel Relay HTTPS] Correo enviado satisfactoriamente a: ${toEmail}`);
        return {
          success: true,
          message: `Código enviado satisfactoriamente a ${toEmail}. Revisa tu bandeja de entrada o carpeta de spam.`
        };
      }
      relayErrorDetail = data?.message ? `Relay HTTP ${response.status}: ${data.message}` : `Relay HTTP ${response.status}`;
    } catch (err: any) {
      relayErrorDetail = err?.message || 'Fallo de red hacia relay HTTPS';
      console.warn('[Vercel Relay HTTPS info]:', relayErrorDetail);
    }
    return null;
  };

  // En entorno local probar primero SMTP directo con backend/.env (evita depender de Vercel)
  if (!isCloud) {
    const directRes = await tryDirectSmtp();
    if (directRes?.success) return directRes;
    const relayRes = await tryVercelRelay();
    if (relayRes?.success) return relayRes;
    if (directRes) return directRes;
  } else {
    // En la nube (Render Free bloquea puertos SMTP 465/587): intentar primero Relay HTTPS (443) y luego SMTP directo IPv4
    const relayRes = await tryVercelRelay();
    if (relayRes?.success) return relayRes;
    const directRes = await tryDirectSmtp();
    if (directRes?.success) return directRes;
    if (
      directRes &&
      !directRes.message.includes('ETIMEDOUT') &&
      !directRes.message.includes('ECONNREFUSED') &&
      !directRes.message.includes('ENETUNREACH')
    ) {
      return directRes;
    }
  }

  const missingCloudVars = !smtpUser || !smtpPass;
  const errorMsg = missingCloudVars
    ? 'Falta configurar SMTP_USER, SMTP_PASS y MAILER_SECRET en las variables de entorno del servidor (Render y Vercel), o en backend/.env si ejecutas en local.'
    : `No se pudo despachar el correo (${relayErrorDetail || 'puerto SMTP bloqueado en servidor cloud'}). Verifica MAILER_SECRET en Render y Vercel.`;
  console.error(`[SMTP ERROR] ${errorMsg}`);
  return {
    success: false,
    message: errorMsg
  };
}
