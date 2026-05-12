'use strict';

const { pool } = require('../../backend/src/config/database');

async function run() {
  const conn = await pool.getConnection();
  try {
    console.log('FAZ 10 — Adım 1: Profil alanları migration başlıyor...\n');

    // 1. Kolonları ekle (IF NOT EXISTS yerine önce kontrol et)
    const [cols] = await conn.query(`
      SELECT COLUMN_NAME FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users'
        AND COLUMN_NAME IN ('first_name','last_name','phone','job_title')
    `);
    const existing = cols.map(r => r.COLUMN_NAME);

    const toAdd = [
      { name: 'first_name', def: "VARCHAR(100) NULL DEFAULT NULL AFTER full_name" },
      { name: 'last_name',  def: "VARCHAR(100) NULL DEFAULT NULL AFTER first_name" },
      { name: 'phone',      def: "VARCHAR(30)  NULL DEFAULT NULL AFTER last_name" },
      { name: 'job_title',  def: "VARCHAR(100) NULL DEFAULT NULL AFTER phone" },
    ];

    for (const col of toAdd) {
      if (existing.includes(col.name)) {
        console.log(`  ⏭  '${col.name}' zaten var, atlanıyor`);
      } else {
        await conn.query(`ALTER TABLE users ADD COLUMN ${col.name} ${col.def}`);
        console.log(`  ✓  '${col.name}' kolonu eklendi`);
      }
    }

    // 2. Mevcut full_name → first_name / last_name split
    const [users] = await conn.query(
      `SELECT id, full_name FROM users WHERE first_name IS NULL AND full_name IS NOT NULL`
    );
    console.log(`\n  ${users.length} kullanıcı için isim bölme yapılıyor...`);

    for (const u of users) {
      const trimmed = (u.full_name || '').trim();
      const spaceIdx = trimmed.indexOf(' ');
      const firstName = spaceIdx === -1 ? trimmed : trimmed.slice(0, spaceIdx);
      const lastName  = spaceIdx === -1 ? ''       : trimmed.slice(spaceIdx + 1).trim();
      await conn.query(
        `UPDATE users SET first_name = ?, last_name = ? WHERE id = ?`,
        [firstName || null, lastName || null, u.id]
      );
      console.log(`  ✓  id=${u.id} "${trimmed}" → first="${firstName}" last="${lastName}"`);
    }

    // 3. Sonuç doğrulama
    const [result] = await conn.query(
      `SELECT id, full_name, first_name, last_name, phone, job_title FROM users ORDER BY id`
    );
    console.log('\n  --- Doğrulama ---');
    for (const r of result) {
      console.log(`  id=${r.id} | full_name="${r.full_name}" | first="${r.first_name}" last="${r.last_name}"`);
    }

    console.log('\n✅ Migration tamamlandı.');
  } catch (err) {
    console.error('\n❌ Migration hatası:', err.message);
    throw err;
  } finally {
    conn.release();
    pool.end();
  }
}

run().catch(() => process.exit(1));
