'use strict';

const { pool } = require('../../backend/src/config/database');

const PAGES = [
  'dashboard', 'channels', 'campaigns', 'products', 'traffic', 'funnel', 'cohort',
  'import', 'segments', 'views', 'export', 'logs', 'settings', 'user_management',
];

// page_key → { can_view, can_create, can_delete, can_export }
const DEFAULT_PERMISSIONS = {
  marketing: {
    dashboard:       { can_view: 1, can_create: 0, can_delete: 0, can_export: 0 },
    channels:        { can_view: 1, can_create: 0, can_delete: 0, can_export: 0 },
    campaigns:       { can_view: 1, can_create: 0, can_delete: 0, can_export: 0 },
    products:        { can_view: 1, can_create: 0, can_delete: 0, can_export: 0 },
    traffic:         { can_view: 1, can_create: 0, can_delete: 0, can_export: 0 },
    funnel:          { can_view: 1, can_create: 0, can_delete: 0, can_export: 0 },
    cohort:          { can_view: 1, can_create: 0, can_delete: 0, can_export: 0 },
    import:          { can_view: 1, can_create: 1, can_delete: 0, can_export: 0 },
    segments:        { can_view: 1, can_create: 1, can_delete: 1, can_export: 0 },
    views:           { can_view: 1, can_create: 1, can_delete: 1, can_export: 0 },
    export:          { can_view: 1, can_create: 0, can_delete: 0, can_export: 1 },
    logs:            { can_view: 1, can_create: 0, can_delete: 0, can_export: 0 },
    settings:        { can_view: 1, can_create: 0, can_delete: 0, can_export: 0 },
    user_management: { can_view: 0, can_create: 0, can_delete: 0, can_export: 0 },
  },
  ecommerce: {
    dashboard:       { can_view: 1, can_create: 0, can_delete: 0, can_export: 0 },
    channels:        { can_view: 0, can_create: 0, can_delete: 0, can_export: 0 },
    campaigns:       { can_view: 0, can_create: 0, can_delete: 0, can_export: 0 },
    products:        { can_view: 1, can_create: 0, can_delete: 0, can_export: 0 },
    traffic:         { can_view: 1, can_create: 0, can_delete: 0, can_export: 0 },
    funnel:          { can_view: 1, can_create: 0, can_delete: 0, can_export: 0 },
    cohort:          { can_view: 1, can_create: 0, can_delete: 0, can_export: 0 },
    import:          { can_view: 0, can_create: 0, can_delete: 0, can_export: 0 },
    segments:        { can_view: 1, can_create: 1, can_delete: 1, can_export: 0 },
    views:           { can_view: 1, can_create: 1, can_delete: 1, can_export: 0 },
    export:          { can_view: 1, can_create: 0, can_delete: 0, can_export: 1 },
    logs:            { can_view: 0, can_create: 0, can_delete: 0, can_export: 0 },
    settings:        { can_view: 1, can_create: 0, can_delete: 0, can_export: 0 },
    user_management: { can_view: 0, can_create: 0, can_delete: 0, can_export: 0 },
  },
  manager: {
    dashboard:       { can_view: 1, can_create: 0, can_delete: 0, can_export: 0 },
    channels:        { can_view: 1, can_create: 0, can_delete: 0, can_export: 0 },
    campaigns:       { can_view: 1, can_create: 0, can_delete: 0, can_export: 0 },
    products:        { can_view: 1, can_create: 0, can_delete: 0, can_export: 0 },
    traffic:         { can_view: 1, can_create: 0, can_delete: 0, can_export: 0 },
    funnel:          { can_view: 1, can_create: 0, can_delete: 0, can_export: 0 },
    cohort:          { can_view: 1, can_create: 0, can_delete: 0, can_export: 0 },
    import:          { can_view: 0, can_create: 0, can_delete: 0, can_export: 0 },
    segments:        { can_view: 1, can_create: 0, can_delete: 0, can_export: 0 },
    views:           { can_view: 1, can_create: 1, can_delete: 1, can_export: 0 },
    export:          { can_view: 1, can_create: 0, can_delete: 0, can_export: 1 },
    logs:            { can_view: 0, can_create: 0, can_delete: 0, can_export: 0 },
    settings:        { can_view: 1, can_create: 0, can_delete: 0, can_export: 0 },
    user_management: { can_view: 0, can_create: 0, can_delete: 0, can_export: 0 },
  },
  // viewer — sistem rolü, DB'ye yazılmaz; middleware'de hardcoded olarak yönetilir
  // admin  — sistem rolü, DB'ye yazılmaz; her zaman tam yetki
};

async function migrate() {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // 1. roles tablosu
    console.log('Creating roles table...');
    await conn.query(`
      CREATE TABLE IF NOT EXISTS roles (
        id           INT          AUTO_INCREMENT PRIMARY KEY,
        name         VARCHAR(50)  NOT NULL UNIQUE COMMENT 'Kod adı — URL ve JWT uyumlu',
        display_name VARCHAR(100) NOT NULL,
        description  TEXT         NULL,
        is_system    TINYINT(1)   NOT NULL DEFAULT 0 COMMENT '1 = silinemez ve izinleri değiştirilemez',
        created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 2. role_page_permissions tablosu
    console.log('Creating role_page_permissions table...');
    await conn.query(`
      CREATE TABLE IF NOT EXISTS role_page_permissions (
        id         INT          AUTO_INCREMENT PRIMARY KEY,
        role_id    INT          NOT NULL,
        page_key   VARCHAR(50)  NOT NULL COMMENT 'dashboard, import, export, segments vb.',
        can_view   TINYINT(1)   NOT NULL DEFAULT 0,
        can_create TINYINT(1)   NOT NULL DEFAULT 0,
        can_delete TINYINT(1)   NOT NULL DEFAULT 0,
        can_export TINYINT(1)   NOT NULL DEFAULT 0,
        UNIQUE KEY uq_role_page (role_id, page_key),
        CONSTRAINT fk_rpp_role FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE
      )
    `);

    // 3. users.role ENUM → VARCHAR
    console.log('Altering users.role ENUM -> VARCHAR...');
    try {
      await conn.query(`ALTER TABLE users MODIFY COLUMN role VARCHAR(50) NOT NULL DEFAULT 'viewer'`);
      console.log('users.role altered.');
    } catch (e) {
      if (e.message && e.message.includes('Duplicate')) {
        console.log('users.role already VARCHAR, skipping.');
      } else {
        throw e;
      }
    }

    // 4. Sistem rolleri seed (admin ve viewer)
    console.log('Seeding system roles...');
    await conn.query(`
      INSERT IGNORE INTO roles (name, display_name, description, is_system) VALUES
        ('admin',  'Admin',   'Tam yetki — tüm sayfalar ve işlemler', 1),
        ('viewer', 'Görüntüleyici', 'Sadece analitik sayfaları görüntüleyebilir', 1)
    `);

    // 5. Varsayılan özel roller seed
    console.log('Seeding default custom roles...');
    await conn.query(`
      INSERT IGNORE INTO roles (name, display_name, description, is_system) VALUES
        ('marketing', 'Pazarlama Yöneticisi', 'Tüm analitik sayfalar, import, export ve segmentler', 0),
        ('ecommerce', 'E-Ticaret Uzmanı',     'Ürünler, trafik, huni, kohort, export ve segmentler', 0),
        ('manager',   'Yönetici',              'Tüm analitik sayfalar ve export — operasyonel sayfalara erişim yok', 0)
    `);

    // 6. Özel roller için page permissions seed
    console.log('Seeding role page permissions...');
    for (const [roleName, pagePerms] of Object.entries(DEFAULT_PERMISSIONS)) {
      const [[role]] = await conn.query('SELECT id FROM roles WHERE name = ?', [roleName]);
      if (!role) { console.warn(`Role ${roleName} not found, skipping permissions.`); continue; }

      for (const [pageKey, perms] of Object.entries(pagePerms)) {
        await conn.query(`
          INSERT INTO role_page_permissions (role_id, page_key, can_view, can_create, can_delete, can_export)
          VALUES (?, ?, ?, ?, ?, ?)
          ON DUPLICATE KEY UPDATE
            can_view = VALUES(can_view), can_create = VALUES(can_create),
            can_delete = VALUES(can_delete), can_export = VALUES(can_export)
        `, [role.id, pageKey, perms.can_view, perms.can_create, perms.can_delete, perms.can_export]);
      }
      console.log(`  Permissions seeded for role: ${roleName}`);
    }

    await conn.commit();
    console.log('\nMigration completed successfully.');
  } catch (err) {
    await conn.rollback();
    console.error('Migration failed:', err);
    throw err;
  } finally {
    conn.release();
    process.exit(0);
  }
}

migrate();
