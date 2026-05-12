const { pool } = require('../../backend/src/config/database');

async function migrate() {
  try {
    console.log('Dropping notification_prefs from users...');
    try {
      await pool.query('ALTER TABLE users DROP COLUMN notification_prefs');
      console.log('notification_prefs dropped.');
    } catch (e) {
      if (e.code === 'ER_CANT_DROP_FIELD_OR_KEY') {
        console.log('notification_prefs already dropped or does not exist.');
      } else {
        throw e;
      }
    }

    console.log('Creating notifications table...');
    await pool.query(`
      CREATE TABLE IF NOT EXISTS notifications (
          id              INT             AUTO_INCREMENT PRIMARY KEY,
          user_id         INT             NULL     COMMENT 'NULL ise global (herkese açık) bildirim',
          title           VARCHAR(255)    NOT NULL,
          body            TEXT            NOT NULL,
          type            ENUM('info', 'success', 'warning', 'error') NOT NULL DEFAULT 'info',
          is_read         TINYINT(1)      NOT NULL DEFAULT 0,
          link            VARCHAR(500)    NULL     COMMENT 'Tıklanınca gidilecek sayfa rotası',
          created_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,

          CONSTRAINT fk_notifications_user
              FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);
    console.log('notifications table created.');

    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

migrate();
