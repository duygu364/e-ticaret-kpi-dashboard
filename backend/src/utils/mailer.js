'use strict';

const nodemailer = require('nodemailer');
const fs = require('fs');
const path = require('path');

const LOGO_PATH = path.join(__dirname, '../assets/logo-black.png');

let transporter;

async function createTransporter() {
  if (process.env.EMAIL_HOST) {
    transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: Number(process.env.EMAIL_PORT) || 587,
      secure: process.env.EMAIL_PORT === '465',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });
  } else {
    console.log('[Mailer] EMAIL_HOST tanımlı değil — Ethereal test hesabı oluşturuluyor.');
    const testAccount = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: { user: testAccount.user, pass: testAccount.pass },
    });
  }
}

async function sendMail({ to, subject, html }) {
  try {
    if (!transporter) await createTransporter();

    const fromName    = process.env.EMAIL_FROM_NAME    || 'Sporthink Dashboard';
    const fromAddress = process.env.EMAIL_FROM_ADDRESS || process.env.EMAIL_USER || 'noreply@sporthink.com';

    const attachments = [];
    if (fs.existsSync(LOGO_PATH)) {
      attachments.push({
        filename: 'logo.png',
        path: LOGO_PATH,
        cid: 'brandlogo'
      });
    }

    const info = await transporter.sendMail({
      from: `"${fromName}" <${fromAddress}>`,
      to,
      subject,
      html,
      attachments
    });

    if (!process.env.EMAIL_HOST) {
      console.log('────────────────────────────────────────────');
      console.log(`[Mailer] Test e-postası gönderildi → ${to}`);
      console.log(`[Mailer] Preview URL: ${nodemailer.getTestMessageUrl(info)}`);
      console.log('────────────────────────────────────────────');
    }
    return true;
  } catch (err) {
    console.error('[Mailer] Gönderim hatası:', err.message);
    return false;
  }
}

module.exports = { sendMail };
