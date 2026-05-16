'use strict';

const bcrypt = require('bcryptjs');
const jwt    = require('jsonwebtoken');
const env    = require('../config/env');
const userModel = require('../models/user');
const RoleModel = require('../models/role');
const { success, error } = require('../utils/formatters');
const { auditLog } = require('../utils/auditLogger');
const crypto = require('crypto');
const mailer = require('../utils/mailer');
const { emailWrapper, ctaButton, divider, linkFallback } = require('../utils/emailTemplates');
const notificationModel = require('../models/notification');

const ROLE_LABELS_TR = {
  admin: 'Admin', marketing: 'Pazarlama Yöneticisi',
  ecommerce: 'E-Ticaret Uzmanı', manager: 'Yönetici', viewer: 'Görüntüleyici',
};

// Admin için tüm izinler, viewer için sadece analytics view — DB'ye bakmaz
const ADMIN_PAGES = ['dashboard','channels','campaigns','products','traffic','funnel','cohort','import','segments','views','export','logs','settings','user_management'];
const VIEWER_ANALYTICS = ['dashboard','channels','campaigns','products','traffic','funnel','cohort'];

function buildAdminPermissions() {
  const perms = {};
  for (const p of ADMIN_PAGES) perms[p] = { can_view: true, can_create: true, can_delete: true, can_export: true };
  return perms;
}

function buildViewerPermissions() {
  const perms = {};
  for (const p of VIEWER_ANALYTICS) perms[p] = { can_view: true, can_create: false, can_delete: false, can_export: false };
  return perms;
}

async function getPermissionsForRole(role) {
  if (role === 'admin') return buildAdminPermissions();
  if (role === 'viewer') return buildViewerPermissions();
  return RoleModel.getPermissionsByRoleName(role);
}

/**
 * POST /api/v1/auth/login
 * Body: { email, password }
 */
async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json(error('VALIDATION_ERROR', 'email ve password zorunlu'));
    }

    const user = await userModel.findByEmail(email);
    if (!user) {
      await auditLog({ action: 'LOGIN_FAILED', tableName: 'users', recordId: email, ipAddress: req.ip });
      return res.status(401).json(error('INVALID_CREDENTIALS', 'E-posta veya şifre hatalı'));
    }

    if (user.status === 'invited') {
      return res.status(403).json(error('ACCOUNT_NOT_SETUP', 'Hesabınız henüz kurulmadı. Lütfen e-postanıza gelen davet linkini kullanın.'));
    }

    if (user.status === 'suspended') {
      return res.status(403).json(error('ACCOUNT_SUSPENDED', 'Hesabınız askıya alınmıştır.'));
    }

    if (!user.is_active) {
      await auditLog({ userId: user.id, action: 'LOGIN_FAILED', tableName: 'users', recordId: 'account_disabled', ipAddress: req.ip });
      return res.status(401).json(error('ACCOUNT_DISABLED', 'Hesabınız devre dışı'));
    }

    const passwordMatch = await bcrypt.compare(password, user.password_hash);
    if (!passwordMatch) {
      await auditLog({ userId: user.id, action: 'LOGIN_FAILED', tableName: 'users', recordId: 'wrong_password', ipAddress: req.ip });
      return res.status(401).json(error('INVALID_CREDENTIALS', 'E-posta veya şifre hatalı'));
    }

    const payload = { id: user.id, email: user.email, role: user.role, fullName: user.full_name };
    const token = jwt.sign(payload, env.jwt.secret, { expiresIn: env.jwt.expiresIn });

    await userModel.updateLastLogin(user.id);
    await auditLog({ userId: user.id, action: 'LOGIN', ipAddress: req.ip });

    const permissions = await getPermissionsForRole(user.role);
    res.json(success({ token, user: payload, permissions }));
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/v1/auth/logout
 * JWT stateless — sadece audit log kaydı
 */
async function logout(req, res, next) {
  try {
    if (req.user) {
      await auditLog({ userId: req.user.id, action: 'LOGOUT', ipAddress: req.ip });
    }
    res.json(success({ message: 'Çıkış yapıldı' }));
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/auth/me
 * Token'dan okunan kullanıcı bilgisi (verifyToken middleware sonrası)
 */
async function me(req, res, next) {
  try {
    const user = await userModel.findById(req.user.id);
    if (!user) {
      return res.status(404).json(error('NOT_FOUND', 'Kullanıcı bulunamadı'));
    }
    res.json(success({ user }));
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/v1/auth/invite (Admin Only)
 */
const VALID_ROLES = ['admin', 'marketing', 'ecommerce', 'manager', 'viewer'];

async function invite(req, res, next) {
  try {
    const { email, fullName, role } = req.body;
    if (!email || !fullName || !role) {
      return res.status(400).json(error('VALIDATION_ERROR', 'Tüm alanları doldurun'));
    }

    if (!VALID_ROLES.includes(role)) {
      return res.status(400).json(error('VALIDATION_ERROR', `Geçersiz rol. İzin verilen roller: ${VALID_ROLES.join(', ')}`));
    }

    // Domain kısıtlaması — ALLOWED_DOMAINS boşsa herkese açık
    const allowedDomains = (process.env.ALLOWED_DOMAINS || '').split(',').map(d => d.trim()).filter(Boolean);
    if (allowedDomains.length > 0) {
      const emailDomain = email.split('@')[1]?.toLowerCase();
      if (!allowedDomains.includes(emailDomain)) {
        return res.status(400).json(error('DOMAIN_NOT_ALLOWED', `Yalnızca şu domain(ler)den davet gönderilebilir: ${allowedDomains.join(', ')}`));
      }
    }

    // Check if exists
    let user = await userModel.findByEmail(email);
    if (user) {
      return res.status(400).json(error('ALREADY_EXISTS', 'Bu e-posta adresi zaten kullanımda'));
    }

    // Create user as invited
    const userId = await userModel.create({ email, fullName, role, status: 'invited' });
    
    // Create token
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
    await userModel.createPasswordResetToken(userId, token, expiresAt);

    // Send email
    const frontUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const setupUrl = `${frontUrl}/setup-password/${token}`;
    
    const roleLabel = ROLE_LABELS_TR[role] || role;
    await mailer.sendMail({
      to: email,
      subject: 'Sporthink KPI Dashboard — Hesabınız Oluşturuldu',
      html: emailWrapper(`
        <p style="margin:0 0 6px;font-size:13px;font-weight:600;color:#EE3423;text-transform:uppercase;letter-spacing:0.8px;">Hesap Aktivasyonu</p>
        <p style="margin:0 0 12px;font-size:24px;font-weight:700;color:#221F1F;line-height:1.3;">Hoş Geldiniz, ${fullName}</p>
        <p style="margin:0 0 28px;font-size:14px;color:#667085;line-height:1.7;">
          Sporthink KPI Dashboard sistemine erişim yetkisi tanımlandı.
          Hesabınızı aktifleştirmek ve şifrenizi belirlemek için aşağıdaki butona tıklayın.
        </p>

        ${ctaButton(setupUrl, 'Hesabımı Aktifleştir →')}

        ${divider()}

        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="background:#F9F9FB;border-radius:10px;padding:20px 24px;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="width:50%;vertical-align:top;padding-right:16px;">
                    <p style="margin:0 0 5px;font-size:11px;font-weight:700;color:#98A2B3;text-transform:uppercase;letter-spacing:0.6px;">Ad Soyad</p>
                    <p style="margin:0;font-size:14px;font-weight:600;color:#221F1F;">${fullName}</p>
                    <p style="margin:3px 0 0;font-size:12px;color:#667085;">${email}</p>
                  </td>
                  <td style="width:50%;vertical-align:top;padding-left:16px;border-left:1px solid #E4E7EC;">
                    <p style="margin:0 0 5px;font-size:11px;font-weight:700;color:#98A2B3;text-transform:uppercase;letter-spacing:0.6px;">Yetki Seviyesi</p>
                    <p style="margin:0;font-size:14px;font-weight:600;color:#221F1F;">${roleLabel}</p>
                    <p style="margin:3px 0 0;font-size:12px;color:#667085;">Sporthink KPI Dashboard</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>

        ${divider()}

        <p style="margin:0;font-size:12px;color:#98A2B3;line-height:1.7;">
          Bu aktivasyon linki <strong style="color:#667085;">24 saat</strong> geçerlidir.
          Süre dolduğunda sistem yöneticinizden yeni bir davet talep edebilirsiniz.
        </p>
        ${linkFallback(setupUrl)}
      `)
    });

    await auditLog({ userId: req.user.id, action: 'INVITE_USER', tableName: 'users', recordId: userId, ipAddress: req.ip });

    await notificationModel.create({
      userId: req.user.id,
      title: 'Yeni Kullanıcı Davet Edildi',
      body: `${fullName} (${email}) için sisteme davet gönderildi.`,
      type: 'info',
      link: '/settings'
    });

    res.json(success({ message: 'Davet e-postası başarıyla gönderildi.' }));
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/v1/auth/forgot-password
 */
async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json(error('VALIDATION_ERROR', 'E-posta gerekli'));

    const user = await userModel.findByEmail(email);
    if (user && user.is_active && user.status !== 'suspended') {
      const token = crypto.randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + 1 * 60 * 60 * 1000); // 1 hour
      await userModel.createPasswordResetToken(user.id, token, expiresAt);

      const frontUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
      const resetUrl = `${frontUrl}/setup-password/${token}`;

      // Fire-and-forget: yanıt maili beklemeden dönüyor
      mailer.sendMail({
        to: email,
        subject: 'Sporthink KPI Dashboard — Şifre Sıfırlama',
        html: emailWrapper(`
          <p style="margin:0 0 6px;font-size:13px;font-weight:600;color:#EE3423;text-transform:uppercase;letter-spacing:0.8px;">Güvenlik İşlemi</p>
          <p style="margin:0 0 12px;font-size:24px;font-weight:700;color:#221F1F;line-height:1.3;">Şifre Sıfırlama Talebi</p>
          <p style="margin:0 0 28px;font-size:14px;color:#667085;line-height:1.7;">
            <strong style="color:#221F1F;">${email}</strong> adresine bağlı Sporthink KPI Dashboard
            hesabı için bir şifre sıfırlama talebinde bulunuldu.
            Şifrenizi güncellemek için aşağıdaki butona tıklayın.
          </p>

          ${ctaButton(resetUrl, 'Yeni Şifremi Belirle →')}

          ${divider()}

          <table width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td style="background:#FFFAEB;border-left:3px solid #F79009;border-radius:0 6px 6px 0;padding:14px 18px;">
                <p style="margin:0;font-size:13px;color:#B54708;line-height:1.7;">
                  <strong>Bu işlemi siz başlatmadıysanız</strong> şifreniz değişmeyecektir.
                  Güvenliğiniz için bu e-postayı silebilir, herhangi bir işlem yapmanıza gerek yoktur.
                </p>
              </td>
            </tr>
          </table>

          ${divider()}

          <p style="margin:0;font-size:12px;color:#98A2B3;line-height:1.7;">
            Bu link <strong style="color:#667085;">1 saat</strong> geçerlidir.
            Süre dolduğunda giriş sayfasındaki "Şifremi Unuttum" bağlantısını tekrar kullanabilirsiniz.
          </p>
          ${linkFallback(resetUrl)}
        `)
      }).catch(err => console.error('[mailer] Şifre sıfırlama maili gönderilemedi:', err.message));
      auditLog({ userId: user.id, action: 'PASSWORD_RESET_REQUEST', ipAddress: req.ip }).catch(() => {});
    }
    
    // Always return success to prevent email enumeration
    res.json(success({ message: 'Bu e-posta adresine ait bir hesap varsa şifre sıfırlama bağlantısı gönderildi.' }));
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/v1/auth/setup-password
 * Handles both invite setup and forgot password reset
 */
async function setupPassword(req, res, next) {
  try {
    const { token, password } = req.body;
    if (!token || !password || password.length < 8) {
      return res.status(400).json(error('VALIDATION_ERROR', 'Geçersiz token veya şifre (en az 8 karakter)'));
    }

    const tokenRow = await userModel.findToken(token);
    if (!tokenRow) {
      return res.status(400).json(error('INVALID_TOKEN', 'Geçersiz veya süresi dolmuş link.'));
    }

    if (new Date() > new Date(tokenRow.expires_at)) {
      await userModel.deleteToken(token);
      return res.status(400).json(error('EXPIRED_TOKEN', 'Bu linkin süresi dolmuş. Lütfen yeni bir talepte bulunun.'));
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    await userModel.updatePassword(tokenRow.user_id, hashedPassword);
    await userModel.deleteToken(token);

    await auditLog({ userId: tokenRow.user_id, action: 'PASSWORD_UPDATED', ipAddress: req.ip });

    res.json(success({ message: 'Şifreniz başarıyla oluşturuldu/güncellendi. Şimdi giriş yapabilirsiniz.' }));
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/v1/auth/me
 * Body: { firstName, lastName, phone, jobTitle }
 * Geriye dönük uyumluluk için { fullName } da kabul edilir.
 */
async function updateMe(req, res, next) {
  try {
    const { firstName, lastName, phone, jobTitle, fullName } = req.body;

    const updateData = {};

    if (firstName !== undefined || lastName !== undefined) {
      // Yeni format: firstName + lastName
      const current = await userModel.findById(req.user.id);
      const newFirst = firstName !== undefined ? (firstName.trim() || null) : current.first_name;
      const newLast  = lastName  !== undefined ? (lastName.trim()  || null) : current.last_name;
      updateData.firstName = newFirst;
      updateData.lastName  = newLast;
      updateData.fullName  = [newFirst, newLast].filter(Boolean).join(' ') || current.full_name;
    } else if (fullName !== undefined) {
      // Eski format: fullName tek alan
      if (!fullName.trim()) {
        return res.status(400).json(error('VALIDATION_ERROR', 'Ad Soyad boş bırakılamaz'));
      }
      updateData.fullName = fullName.trim();
    }

    if (phone    !== undefined) updateData.phone    = phone    ? phone.trim()    : null;
    if (jobTitle !== undefined) updateData.jobTitle = jobTitle ? jobTitle.trim() : null;

    if (!Object.keys(updateData).length) {
      return res.status(400).json(error('VALIDATION_ERROR', 'Güncellenecek alan bulunamadı'));
    }

    await userModel.update(req.user.id, updateData);
    const user = await userModel.findById(req.user.id);
    await auditLog({ userId: req.user.id, action: 'PROFILE_UPDATED', ipAddress: req.ip });
    res.json(success({ user }));
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/v1/auth/change-password
 * Body: { currentPassword, newPassword }
 */
async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || newPassword.length < 8) {
      return res.status(400).json(error('VALIDATION_ERROR', 'Mevcut şifre ve en az 8 karakterli yeni şifre gerekli'));
    }
    const user = await userModel.findByEmail(req.user.email);
    if (!user) return res.status(404).json(error('NOT_FOUND', 'Kullanıcı bulunamadı'));

    const match = await bcrypt.compare(currentPassword, user.password_hash);
    if (!match) return res.status(400).json(error('INVALID_PASSWORD', 'Mevcut şifre hatalı'));

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await userModel.updatePassword(req.user.id, hashedPassword);
    await auditLog({ userId: req.user.id, action: 'PASSWORD_CHANGED', ipAddress: req.ip });
    res.json(success({ message: 'Şifreniz başarıyla güncellendi' }));
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/users/me/permissions
 * Kullanıcının güncel rol izinlerini döner (rol değişikliği sonrası yenileme için)
 */
async function getMyPermissions(req, res, next) {
  try {
    const permissions = await getPermissionsForRole(req.user.role);
    res.json(success({ role: req.user.role, permissions }));
  } catch (err) {
    next(err);
  }
}

module.exports = { login, logout, me, invite, forgotPassword, setupPassword, updateMe, changePassword, getMyPermissions };
