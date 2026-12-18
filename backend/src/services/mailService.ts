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
                          <div style="width: 44px; height: 54px; line-height: 54px; background-color: #ffffff; border: 1.5px solid #7dd3fc; border-bottom: 3px solid #0284c7; border-radius: 10px; font-size: 26px; font-weight: 800; color: #0f172a; text-align: center; font-family: 'Consolas', 'Courier New', monospace; box-shadow: 0 2px 4px rgba(2, 132, 199, 0.08);">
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
<body style="margin: 0; padding: 0; background-color: #e2e8f0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #e2e8f0; padding: 32px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 560px; background-color: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #cbd5e1; box-shadow: 0 12px 28px -6px rgba(15, 23, 42, 0.14);">

          <!-- Banner Superior Animado de Fibra Óptica (Pulsos Fotónicos OLT -> ODF -> Splitter -> NAP) -->
          <tr>
            <td style="background-color: #060f22; padding: 0; line-height: 0; font-size: 0;">
              <img src="${assetBaseUrl}/email-header-fiber.gif" alt="Topología Óptica GPON Telecom" width="560" style="display: block; width: 100%; max-width: 560px; height: auto; border: 0;" />
            </td>
          </tr>

          <!-- Cabecera Institucional con Logotipo Oficial -->
          <tr>
            <td style="background: linear-gradient(180deg, #0a192f 0%, #0f172a 100%); background-color: #0a192f; padding: 18px 28px 22px 28px; border-bottom: 3px solid #0284c7;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td width="64" valign="middle" style="padding-right: 16px;">
                    <div style="width: 58px; height: 58px; background-color: #ffffff; border-radius: 12px; padding: 3px; text-align: center; border: 1px solid #38bdf8;">
                      <img src="${assetBaseUrl}/icon-192.png" alt="GPON Telecom" width="52" height="52" style="display: block; width: 52px; height: 52px; object-fit: contain; border-radius: 9px; border: 0;" />
                    </div>
                  </td>
                  <td valign="middle">
                    <div style="display: inline-block; background-color: #0c2d48; border: 1px solid #0284c7; border-radius: 999px; padding: 3px 10px; font-size: 10px; font-weight: 700; color: #38bdf8; text-transform: uppercase; letter-spacing: 1.2px; margin-bottom: 6px;">
                      SEGURIDAD NOC &bull; RED FTTX
                    </div>
                    <h1 style="margin: 0; color: #ffffff; font-size: 20px; font-weight: 800; letter-spacing: -0.3px; line-height: 1.25;">
                      Restablecimiento de Credencial
                    </h1>
                    <p style="margin: 4px 0 0 0; color: #94a3b8; font-size: 12px;">
                      GPON Telecom S.A. de C.V. &bull; Inventario y Mapeo Lógico
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Cuerpo Principal -->
          <tr>
            <td style="padding: 28px 28px 22px 28px;">
              <p style="margin: 0 0 10px 0; color: #0f172a; font-size: 15px; font-weight: 700;">
                Estimado(a) ${safeUserName},
              </p>
              <p style="margin: 0 0 22px 0; color: #475569; font-size: 13.5px; line-height: 1.65;">
                Recibimos una solicitud para restablecer tu clave de acceso en la plataforma operativa de <strong>GPON Telecom</strong>. Ingresa el siguiente código criptográfico de verificación en tu ventana activa:
              </p>

              <!-- Bóveda Visual de 6 Dígitos -->
              <div style="background: linear-gradient(180deg, #f0f9ff 0%, #f8fafc 100%); background-color: #f0f9ff; border: 1px solid #bae6fd; border-radius: 14px; padding: 22px 14px; text-align: center; margin: 0 0 22px 0;">
                <div style="font-size: 11px; font-weight: 800; color: #0369a1; text-transform: uppercase; letter-spacing: 1.4px; margin-bottom: 14px;">
                  Código PIN de Verificación
                </div>

                <table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" style="margin: 0 auto;">
                  <tr>
                    ${digitCellsHtml}
                  </tr>
                </table>

                <div style="margin-top: 14px; font-size: 12px; color: #475569;">
                  Copia rápida: <span style="font-family: 'Consolas', 'Courier New', monospace; font-weight: 800; color: #0f172a; background-color: #e0f2fe; padding: 2px 8px; border-radius: 5px; letter-spacing: 1.5px;">${resetCode}</span>
                </div>

                <div style="margin-top: 12px;">
                  <span style="display: inline-block; background-color: #fef2f2; border: 1px solid #fecaca; color: #dc2626; font-size: 11.5px; font-weight: 700; padding: 4px 12px; border-radius: 999px;">
                    Vigencia estricta: 3 minutos (180 segundos)
                  </span>
                </div>
              </div>

              ${resetLink ? `
              <div style="text-align: center; margin: 18px 0;">
                <a href="${resetLink}" style="background-color: #0284c7; color: #ffffff; text-decoration: none; padding: 11px 26px; border-radius: 8px; font-size: 13px; font-weight: 700; display: inline-block;">
                  Restablecer Contraseña
                </a>
              </div>
              ` : ''}

              <!-- Guía Rápida en 3 Pasos -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-bottom: 20px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px;">
                <tr>
                  <td width="33%" valign="top" style="padding: 12px 10px; text-align: center; border-right: 1px solid #e2e8f0;">
                    <div style="font-size: 11px; font-weight: 800; color: #0284c7; margin-bottom: 3px;">PASO 1</div>
                    <div style="font-size: 11.5px; color: #334155; font-weight: 600;">Copia los 6 dígitos</div>
                  </td>
                  <td width="34%" valign="top" style="padding: 12px 10px; text-align: center; border-right: 1px solid #e2e8f0;">
                    <div style="font-size: 11px; font-weight: 800; color: #0284c7; margin-bottom: 3px;">PASO 2</div>
                    <div style="font-size: 11.5px; color: #334155; font-weight: 600;">Valida en el portal</div>
                  </td>
                  <td width="33%" valign="top" style="padding: 12px 10px; text-align: center;">
                    <div style="font-size: 11px; font-weight: 800; color: #10b981; margin-bottom: 3px;">PASO 3</div>
                    <div style="font-size: 11.5px; color: #334155; font-weight: 600;">Define nueva clave</div>
                  </td>
                </tr>
              </table>

              <!-- Aviso de Seguridad -->
              <div style="background-color: #fffbeb; border: 1px solid #fde68a; border-left: 4px solid #f59e0b; padding: 12px 14px; border-radius: 8px;">
                <p style="margin: 0; color: #92400e; font-size: 11.5px; line-height: 1.55;">
                  <strong>Protocolo de Seguridad:</strong> El personal de NOC o Soporte Técnico nunca te solicitará este código. Si tú no iniciaste esta recuperación, tu cuenta permanece protegida y puedes descartar este correo.
                </p>
              </div>
            </td>
          </tr>

          <!-- Pie Institucional -->
          <tr>
            <td style="background-color: #0f172a; padding: 18px 28px; text-align: center; border-top: 1px solid #1e293b;">
              <p style="margin: 0; color: #e2e8f0; font-size: 11.5px; font-weight: 700; letter-spacing: 0.3px;">
                GPON TELECOM S.A. DE C.V. &bull; ISP ESTADO DE MÉXICO
              </p>
              <p style="margin: 5px 0 0 0; color: #94a3b8; font-size: 10.5px;">
                San José del Rincón, Edo. Méx. &bull; Gestión de Planta Externa GPON / FTTx (ITU-T G.984)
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
