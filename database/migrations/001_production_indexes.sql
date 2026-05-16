-- Production Indexes Migration
-- P-3: orders.order_status index (her KPI sorgusunda WHERE order_status IN (...) kullanılıyor)
-- P-4: order_date üzerinde fonksiyon çağrısı (DATE()) yerine doğrudan tarih aralığı sorgularını destekler
-- P-6: raw_* tablolarında import_id index (rollback ve duplicate check sorgularını hızlandırır)

ALTER TABLE orders
  ADD INDEX IF NOT EXISTS idx_orders_status      (order_status),
  ADD INDEX IF NOT EXISTS idx_orders_date        (order_date),
  ADD INDEX IF NOT EXISTS idx_orders_customer    (customer_id),
  ADD INDEX IF NOT EXISTS idx_orders_channel     (channel);

ALTER TABLE raw_ga4_traffic
  ADD INDEX IF NOT EXISTS idx_raw_ga4_traffic_import (import_id);

ALTER TABLE raw_ga4_item_interactions
  ADD INDEX IF NOT EXISTS idx_raw_ga4_items_import (import_id);

ALTER TABLE raw_meta_ads
  ADD INDEX IF NOT EXISTS idx_raw_meta_ads_import (import_id);

ALTER TABLE raw_meta_ads_breakdowns
  ADD INDEX IF NOT EXISTS idx_raw_meta_breakdowns_import (import_id);

ALTER TABLE raw_google_ads
  ADD INDEX IF NOT EXISTS idx_raw_google_ads_import (import_id);
