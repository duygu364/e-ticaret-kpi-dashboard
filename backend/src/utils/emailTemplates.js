'use strict';

// Logo backend'den statik olarak servis edilir — Ethereal preview'da localhost'tan yüklenir
const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:3001';

function emailWrapper(bodyHtml) {
  const logoUrl = `${BACKEND_URL}/assets/logo-white.png`;
  return `<!DOCTYPE html>
<html lang="tr">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#F5F6F8;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#F5F6F8;padding:48px 0;">
    <tr><td align="center">
      <table width="580" cellpadding="0" cellspacing="0" style="max-width:580px;width:100%;">

        <!-- Header -->
        <tr>
          <td style="background:#FFFFFF;border-radius:14px 14px 0 0;padding:36px 48px;border:1px solid #E4E7EC;border-bottom:none;">
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td width="120">
                  <img src="cid:brandlogo" alt="Sporthink" height="30" style="display:block;height:30px;width:auto;border:0;">
                </td>
                <td align="right" style="vertical-align:middle;">
                  <span style="font-size:13px;color:#101828;letter-spacing:0.5px;text-transform:uppercase;font-weight:800;font-family:'Inter',-apple-system,BlinkMacSystemFont,sans-serif;">KPI DASHBOARD</span>
                </td>
              </tr>
            </table>
          </td>
        </tr>
        
        <!-- Kırmızı ayırıcı şerit -->
        <tr>
          <td style="background:#EE3423;height:4px;line-height:4px;font-size:0;">&nbsp;</td>
        </tr>

        <!-- Body -->
        <tr>
          <td style="background:#FFFFFF;padding:44px 48px;border-left:1px solid #E4E7EC;border-right:1px solid #E4E7EC;">
            ${bodyHtml}
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="background:#F9FAFB;border:1px solid #E4E7EC;border-top:none;border-radius:0 0 14px 14px;padding:24px 48px;text-align:center;">
            <p style="margin:0;font-size:12px;color:#98A2B3;">Bu e-posta Sporthink KPI Dashboard sistemi tarafından otomatik olarak gönderilmiştir.</p>
            <p style="margin:8px 0 0;font-size:12px;color:#98A2B3;">Sporthink &copy; ${new Date().getFullYear()}</p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

function ctaButton(href, text) {
  return `<table cellpadding="0" cellspacing="0" style="margin:32px 0;">
  <tr>
    <td style="background:#EE3423;border-radius:8px;">
      <a href="${href}" style="display:inline-block;padding:14px 32px;font-size:15px;font-weight:700;color:#FFFFFF;text-decoration:none;letter-spacing:0.3px;">${text}</a>
    </td>
  </tr>
</table>`;
}

function divider() {
  return `<div style="height:1px;background:#E4E7EC;margin:28px 0;"></div>`;
}

function linkFallback(href) {
  return `<p style="margin:0;font-size:12px;color:#98A2B3;">Buton çalışmıyorsa bu bağlantıyı kopyalayın:<br>
    <a href="${href}" style="color:#EE3423;word-break:break-all;">${href}</a></p>`;
}

module.exports = { emailWrapper, ctaButton, divider, linkFallback };
