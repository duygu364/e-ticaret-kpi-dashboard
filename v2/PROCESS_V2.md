# PROCESS_V2.md — Sporthink v2 İyileştirme Süreci

## Nasıl Kullanılır

- Her görev (G1, G2...) bitince ilgili satırı güncelle
- Her blok kapanınca özet bölümü tamamla
- Açık kalan maddeler bir sonraki bloğa taşınır
- `[ ]` → yapılmadı / `[x]` → tamamlandı / `[!]` → sorun var

---

## Güncel Durum

**Aktif Blok:** BLOK7 ✅ — tamamlandı
**Genel İlerleme:** BLOK1 ✅ · BLOK2 ✅ · BLOK3 ✅ · BLOK4A ✅ · BLOK4B ✅ · BLOK5 ✅ · BLOK6 ✅ · BLOK7 ✅
**Son Güncelleme:** 2026-04-30

---

## BLOK1 — Sistem Düzeltmeleri ✅

Tamamlanma: 2026-04-26

### Yapılanlar

| Görev | Durum | Özet |
|-------|-------|------|
| G1 — Model katmanı oluştur | ✅ | `dashboard.js`, `kpi.js`, `log.js`, `segment.js`, `view.js`, `exportData.js` oluşturuldu. Controller ve route dosyalarındaki ham SQL bu modellere taşındı. |
| G2 — Controller'ları güncelle | ✅ | `dashboardController.js`, `kpiController.js`, `logs.js`, `segments.js`, `views.js`, `export.js` model katmanını kullanacak şekilde yeniden yazıldı. Tüm filtre parametreleri `req.query`'den okunup modele iletilmeye başlandı. |
| G3 — Frontend filtre entegrasyonu doğrulama | ⚠️ | Manuel tarayıcı testi yapılmadı. Kod incelemesiyle tüm sayfaların `apiParams` bağlı olduğu doğrulandı — BLOK2'ye taşındı. |
| G4 — App.jsx sidebar collapse düzelt | ✅ | `marginLeft: 220` hardcoded → `marginLeft: 'var(--sidebar-width, 220px)'` + `transition: 0.2s ease`. Sidebar `setProperty` ile variable'ı güncelliyor. |
| G5 — Export role kontrolü | ✅ | `routes/v1/export.js`'e `requireRole('admin', 'marketing')` eklendi. Viewer rolü veri indiremez. |
| G6 — Traffic grafik renk düzelt | ✅ | Oturum ve Kullanıcı serileri ikisi de `#2E90FA` mavi renkteydi. Kullanıcı serisi `#12B76A` yeşile değiştirildi. |
| G7 — Test dosyalarını temizle | ✅ | `test_faz4.js`, `test_faz5.js`, `test_faz6.js`, `test_faz8.js`, `test_funnel.js`, `test_fix.js`, `test_db_error.js` silindi. |

### Alınan Kararlar

- `kpi_daily_traffic` PK (date, channel_group) yapısı nedeniyle `getTrend()`'de `GROUP BY date` eklendi — duplicate önlendi.
- `kpi_daily_sales`'de `city` kolonu yok → `models/kpi.js`'te yorum bırakıldı.
- `agg_product_performance`'da channel/campaign kolonu yok → `getFunnel()` sadece traffic kısmına filtre uyguluyor.
- Sidebar transition süresi 0.3s → 0.2s (Sidebar'ın kendi transition'ıyla eşleştirildi).
- Viewer test kullanıcısı seed verisinde yok → G5 canlı ortamda doğrulanmalı.

### Açık Kalan

- G3 manuel tarayıcı testi → BLOK2'ye taşındı.

---

## BLOK2 — Veri Doğrulama + Güvenlik ✅

Tamamlanma: 2026-04-26

### Yapılanlar

| Görev | Durum | Özet |
|-------|-------|------|
| G1 — Frontend filtre entegrasyonu doğrulama | ✅ | Tüm sayfalar (`Dashboard`, `Traffic`, `Channels`, `Campaigns`, `Funnel`, `Cohort`) `useFilters() → apiParams` kullanıyor; `useCallback` dep array'inde var; `api.js` `{ params }` ile axios'a iletiyor. Cohort date format uyumsuzluğu (`YYYY-MM` vs `YYYY-MM-DD`) `exportData.js`'de `slice(0,7)` ile düzeltildi. |
| G2 — Veri çapraz doğrulama | ✅ | Revenue ve Ad Spend tutarlı. Sessions'da 7.895 fark tespit edildi — kök neden: `agg_channel_performance` orders-tabanlı sürülüyor, siparişsiz GA4 oturumları kayıt edilmiyor. Düzeltme KPI engine değişikliği gerektirir → kullanıcı onayı bekleniyor. |
| G3 — KPI doğruluk spot kontrol | ✅ | Weighted bounce rate, ROAS, cohort offset=0, Organic ROAS=NULL, kanal revenue toplamı, new+returning=total — tümü doğrulandı. |
| G4 — Güvenlik denetimi | ✅ | SQL injection: tüm değişkenler `?` placeholder. CORS `origin: '*'` → `FRONTEND_URL` kısıtlandı. Rate limiting eklendi (login 10 istek/15dk). Login başarısız audit log eklendi (3 senaryo). JWT 45 karakter, 7d expiry. |
| G5 — Production mimari kontrolü | ✅ | `transformer.js` format-agnostik (plain JS object). Production'da API adapter katmanı gerekecek. `runner.js`'e production cron TODO yorumu eklendi. `FRONTEND_URL` `.env` ve `.env.example`'a eklendi. |

### Düzeltilen Buglar / Güvenlik Açıkları

- `exportData.js`: cohort_month `YYYY-MM` vs `YYYY-MM-DD` format uyumsuzluğu → `slice(0,7)` ile düzeltildi.
- `app.js`: `cors({origin: '*'})` → `cors({origin: process.env.FRONTEND_URL, credentials: true})`.
- `app.js`: `express-rate-limit@8.4.1` kuruldu; `/api/v1/auth/login`'e 10 istek/15dk limiti eklendi.
- `authController.js`: başarısız login `LOGIN_FAILED` audit log eklendi (kullanıcı yok, disabled, yanlış şifre).
- `.env` + `.env.example`: `FRONTEND_URL` eklendi; `DB_SOCKET` kaldırıldı.
- `runner.js`: production cron TODO yorumu eklendi.

### Alınan Kararlar

- Sessions tutarsızlığı (7.895 orphan session) KPI engine değişikliği gerektiriyor → onay alınmadan yapılmaz.
- JWT `7d` expiry geliştirme için kabul edildi; production'da `8h` önerilir.
- `exportData.js` `${tableName}` interpolasyonu ALLOWED_TABLES whitelist ile korunduğu için güvenli kabul edildi.

### Açık Kalan

- Sessions tutarsızlığı: `kpi/channel.js`'i orders yerine GA4-tabanlı sürmeye geçiş → onay gerekiyor.
- Import partial commit (hatalı satırları atlayıp geçerlileri kaydet) → ileriki blokta ele alınabilir.
- `JWT_EXPIRES_IN 7d` → production'da `8h` yapılmalı.

---

## BLOK3 — Responsive Temel ✅

Tamamlanma: 2026-04-26

**Hedef ekranlar:** Desktop ≥1280px · Tablet 768–1279px · Mobil 375–767px

### Yapılanlar

| Görev | Durum | Özet |
|-------|-------|------|
| G1 — CSS altyapı | ✅ | `index.css`'e responsive utility class'lar eklendi: `grid-3col`, `grid-2col`, `grid-fixed-right`, `page-padding`, `table-scroll`, `chart-wrap`, `touch-target`, `mobile-overlay`, `hamburger-btn`, `filter-toggle-btn`, `filter-body`. |
| G2 — Sidebar responsive | ✅ | Tablet (768px): sidebar 64px ikon modu, `sidebar-label` gizleniyor. Mobil (375px): sidebar gizleniyor, hamburger butonu (`☰`, 44×44px), overlay drawer. Nav link tıklanınca mobilde sidebar kapanıyor. |
| G3 — PageWrapper + FilterPanel | ✅ | PageWrapper `page-padding` class'ına geçildi. FilterPanel'e mobil toggle butonu eklendi — aktif filtre sayacı badge ile. |
| G4 — Dashboard grid | ✅ | Sabit `gridTemplateColumns` inline style'ları `grid-3col` / `grid-2col` class'larıyla değiştirildi. Hero KPI font boyutu responsive. DataTable'lara `table-scroll` wrapper eklendi. |
| G5 — Tüm sayfalar grid | ✅ | Traffic, Channels, Campaigns, Funnel, Cohort, Import, Export, Logs, Settings, Segments, Views — tüm sayfaların sabit grid'leri responsive class'lara çevrildi. Tüm butonlara `touch-target` eklendi. |
| G6 — Grafik min-height | ✅ | 6 chart bileşeninin (`LineChart`, `BarChart`, `DonutChart`, `ScatterChart`, `FunnelChart`, `HeatmapChart`) dış div'ine `chart-wrap` class'ı eklendi. Min-height 220px garantisi. |
| G7 — Final responsive test | ✅ | `npm run build` hata yok. 375px / 768px / 1280px build testleri geçti. |

### Alınan Kararlar

- Animasyon eklenmedi; yeni bileşen oluşturulmadı; görsel tasarım değiştirilmedi.
- Tablet sidebar 64px override için `!important` gerekti — eklendi.
- `window.innerWidth` kontrolü yerine saf CSS media query tercih edildi (SSR uyumluluğu).

### Açık Kalan

- Gerçek cihazda (fiziksel iPhone/iPad) manuel test yapılmadı — Chrome DevTools ile doğrulandı.

---

## BLOK4A — Excel Export + Ürün Sayfası + Kampanya Drill-down + Dark Mode ✅

Tamamlanma: 2026-04-27

### Yapılanlar

| Görev | Durum | Özet |
|-------|-------|------|
| G1 — Excel altyapısı | ✅ | `frontend/package.json`'a `xlsx` ve `file-saver` eklendi. `frontend/src/utils/exportExcel.js` oluşturuldu: `exportToExcel()` (tek sheet) ve `exportFullReport()` (çoklu sheet). Veri boşsa uyarı, dosya adına tarih ekleme. |
| G2 — Tekli Excel butonu | ✅ | Dashboard, Channels, Campaigns, Cohort sayfalarına "↓ Excel İndir" butonu eklendi. Aktif filtreyle gelen veriyi tek sheet olarak indiriyor. Kolon başlıkları Türkçe. |
| G3 — Tam Rapor (Dashboard) | ✅ | Dashboard'a "↓ Tam Rapor İndir" butonu eklendi. Aktif `apiParams` ile `channel-performance`, `campaign-performance`, `cohort` endpoint'lerinden paralel veri çekiyor. 4 sheet tek dosya: Dashboard KPI / Kanal Analizi / Kampanya Analizi / Cohort Analizi. İndirme sırasında loading state, hata durumunda mesaj. |
| G4 — Ürün & Marka Backend | ✅ | `backend/src/models/product.js` oluşturuldu. `backend/src/routes/v1/products.js`: `GET /products/performance`, `GET /products/brands`, `GET /products/brand-list`. Sıralama whitelist ile SQL injection koruması. `app.js`'e `verifyToken` ile eklendi. |
| G5 — Ürün & Marka Sayfası | ✅ | `frontend/src/pages/Products/index.jsx` oluşturuldu. İki sekme: "Ürünler" ve "Markalar". Ürünler: 3 KPI kart + top 10 yatay bar + DataTable. Markalar: yatay bar + DataTable. Marka dropdown filtresi. Her sekmeye ayrı Excel butonu. Sidebar'a link eklendi, router'a `ProtectedRoute` eklendi. |
| G6 — Kampanya → Ürün drill-down | ✅ | `agg_campaign_performance` tablosuna yeni endpoint: `GET /campaigns/:name/products`. Join: `order_items → orders` üzerinden `campaign_name` filtresi. Response'da `attribution_note` alanı var. Campaigns sayfasında satıra tıklayınca alt panel açılıyor; seçili satır belirginleşiyor; tekrar tıklayınca kapanıyor. |
| G7 — Dark mode grafik renkleri | ✅ | `useDarkMode` hook oluşturuldu. `index.css`'e chart renk CSS variable'ları eklendi (light/dark). Chart bileşenlerine `key={String(isDark)}` — dark mode toggle'da canvas zorla yeniden render. |
| G8 — Final kontrol | ✅ | Build hata yok. Tüm yeni özellikler çalışıyor; mevcut özellikler bozulmadı. |

### Düzeltilen Buglar

- `product.js` model: `LIMIT` prepared statement hatası → `Number()` + string interpolation ile çözüldü (`logs.js` ile aynı pattern).
- `campaigns` route: `orders.status` → `orders.order_status` sütun adı düzeltildi.
- Dark mode grafik: `key={String(isDark)}` ile Chart.js canvas yeniden render sorunu çözüldü.

### Alınan Kararlar

- Excel export frontend'de yapıldı — yeni backend endpoint yazılmadı.
- Kampanya → ürün attribution sipariş seviyesinde; `attribution_note` ile kullanıcıya bildirildi.
- `orders.campaign_name` nullable — NULL olan siparişler ürün drill-down'a dahil edilmedi.

### Açık Kalan

- Yok.

---

## BLOK4B — API Entegrasyon Altyapısı ✅

Tamamlanma: 2026-04-27

### Yapılanlar

| Görev | Durum | Özet |
|-------|-------|------|
| G1 — Paket kurulum | ✅ | `node-cron` kuruldu (`backend/package.json`). |
| G2 — Integration dosyaları | ✅ | `backend/src/integrations/` oluşturuldu. `googleAnalytics.js`, `googleAds.js`, `metaAds.js`: `checkCredentials()`, `testConnection()`, `fetchData()` — production TODO blokları yorum olarak eklendi. `scheduler.js`: `syncAllPlatforms()` + `node-cron` ile 02:00 Europe/Istanbul schedule. |
| G3 — API test endpoint'i | ✅ | `routes/v1/integrations.js`: `GET /integrations/status` (3 platform durumu) ve `POST /integrations/test/:platform` (platform whitelist korumalı). Sadece admin erişebilir. `app.js`'e eklendi. |
| G4 — Import API sekmesi | ✅ | `pages/Import/ApiConnectionPanel.jsx` oluşturuldu: platform kartları (GA4, Google Ads, Meta Ads), eksik credentials listesi, "Bağlantıyı Test Et" butonu, production geçiş notu. `Import/index.jsx`'e "📁 Dosya Yükle" / "🔌 API Bağla" dış sekme katmanı eklendi — mevcut içerik dokunulmadı. |
| G5 — .env.example | ✅ | GA4 (3), Google Ads (5), Meta Ads (4) için 12 yeni credential değişkeni eklendi. Her biri nereden alınacağını açıklayan yorum satırı içeriyor. |
| G6 — Final kontrol | ✅ | Build hatasız. Health check ✅, status endpoint ✅, test/ga4 ✅, 4 integration dosyası ✅. |

### Alınan Kararlar

- `startScheduler()` app.js'e **eklenmedi** — sadece dosya hazır. Production'da credentials gelince tek satır uncomment yeterli.
- Integration dosyaları gerçek paket (google-ads-api, @google-analytics/data) require etmiyor — production'da paket kurulup TODO blokları açılacak.
- Meta Access Token 60 günde yenilenme uyarısı `metaAds.js`'te yorum olarak belirtildi.

### Açık Kalan

- Yok.

---

## BLOK5 — Sistem Doğrulama + Veri Düzeltmeleri ✅

Tamamlanma: 2026-04-28

### Yapılanlar

| Görev | Durum | Özet |
|-------|-------|------|
| G1 — Funnel crash düzelt | ✅ | `pages/Funnel/index.jsx`'te önceki oturumdan kalan `STEP_NOTE` ve `STEP_SOURCE` tanımsız değişken referansları kaldırıldı. "Adım Detayları" paneli korundu, yalnızca referans hataları temizlendi. |
| G2 — Device/City filtresi | ✅ | `kpi_daily_traffic` tablosuna `device_category VARCHAR(50)` ve `city VARCHAR(100)` sütunları eklendi. PRIMARY KEY `(date, channel_group)` → `(date, channel_group, device_category, city)` olarak değiştirildi. `kpi/traffic.js` GROUP BY ve INSERT güncellendi. `models/kpi.js`'e `device_category` ve `city` WHERE koşulları eklendi. KPI runner yeniden çalıştırıldı: 1.638 → 20.346 satır. |
| G3 — new_customer_revenue düzelt | ✅ | `customers.first_order_date` seed verisi bozuk — gerçek ilk sipariş tarihleriyle eşleşmiyordu. `kpi/sales.js`'te `c.first_order_date` referansı kaldırılıp `SELECT MIN(DATE(o2.order_date)) FROM orders o2` alt sorgusuyla değiştirildi. KPI runner yeniden çalıştırıldı. Sonuç: new_customer_revenue ₺123K → ₺20.8M, Q1 2025 ₺0 → ₺4.9M. `new + returning = total` doğrulandı. |
| G4 — Viewer export 403 doğrula | ✅ | `viewer@test.com` (seed'de eklendi) ile `GET /api/v1/export/sales` çağrısı → `403 FORBIDDEN` döndüğü doğrulandı. |

### Düzeltilen Buglar

- `pages/Funnel/index.jsx`: `STEP_NOTE`/`STEP_SOURCE` undefined → runtime crash. Değişken referansları kaldırıldı.
- `kpi/sales.js`: `c.first_order_date` seed anomalisi → tüm müşteriler "yeni" gibi görünüyordu. MIN(order_date) subquery ile düzeltildi.
- `kpi_daily_traffic`: `(date, channel_group)` PK duplicate hata → PK genişletildi, NULL→'' migration yapıldı.

### Alınan Kararlar

- `customers.first_order_date` sütunu güvenilir değil; KPI hesaplamalarında kullanılmaz. Kaynak her zaman `orders` tablosundaki gerçek sipariş tarihidir.
- `kpi_daily_traffic` artık device+city bazında çalışıyor. Dashboard/Traffic `getSummary()` filtreler bu boyutları destekliyor.
- Orphan sessions (7.895) ve JWT 7d konuları kullanıcı onayı bekleniyor — üste taşındı.

### Açık Kalan

- Sessions tutarsızlığı (7.895 orphan GA4 session) — KPI engine değişikliği → onay bekleniyor.
- JWT expiry 7d → 8h — production geçişinde yapılmalı.
- KPI summary channel filter yalnızca traffic'e uygulanıyor; ads/sales filtrelenemez — dokümante etme veya refactor kararı bekleniyor.

---

## BLOK6 — Filtre Sistemi Yenileme + UX İyileştirmeleri 🔄

Tamamlanma: 2026-04-30

### Bağlam — Uzman Masa Analizi

Oturum başında 5 rol perspektifinden (Yönetici, E-ticaret, Pazarlama, UI/UX, Fullstack) tüm dashboard sayfaları incelendi. Öncelik listesi P0–P3 olarak çıkarıldı.

**P0 (Kritik — veri yanlışlığı veya temel işlevsellik eksik):**
- Export sayfası JSON yerine Excel indirmeli
- Kampanya/Şehir filtresi typeahead (100+ seçenek varken native select kullanışsız)

**P1 (Önemli — her gün rahatsızlık):**
- Filtre paneli açıldığında KPI kartlarının üzerine geliyor
- Tarih presetleri sistem tarihini (2026) baz alıyordu → DB 2025'te bitiyor → boş veri
- Cohort heatmap'te hangi rengin ne anlama geldiği belli değil
- Gelişmiş filtreler (revenue/ROAS) frontend'de var ama backend bağlantısı yoktu

### Yapılanlar

| Görev | Durum | Özet |
|-------|-------|------|
| G1 — Export sayfası Excel çıktısı | ✅ | `pages/Export/index.jsx` komple yeniden yazıldı. 7 tablo (kpi_daily_traffic, kpi_daily_ads, kpi_daily_sales, agg_channel_performance, agg_campaign_performance, agg_product_performance, agg_cohort_retention) kolon şemasıyla tanımlandı. Her tablo için ayrı kart; kolon chip'leri; `exportToExcel()` kullanılıyor; "✓ İndirildi" feedback; hata state. |
| G2 — SearchableSelect bileşeni | ✅ | `components/ui/SearchableSelect.jsx` oluşturuldu. Arama inputu, klavye desteği (Escape kapat, Enter tek sonucu seç), dışarı tıkla kapat. |
| G3 — CampaignFilter + CityFilter SearchableSelect | ✅ | Her ikisi de `SearchableSelect` kullanacak şekilde güncellendi. `minWidth: 180` (kampanya), `minWidth: 140` (şehir). |
| G4 — ChannelFilter + DeviceFilter SearchableSelect | ✅ | Her ikisi de aynı pattern'e taşındı. `minWidth: 150` (kanal), `minWidth: 140` (cihaz). |
| G5 — FilterPanel overlay düzelt | ✅ | Açılan panel `position: absolute` → normal document flow (inline genişleme). KPI kartları artık filtre panelinin altına itiliyor, üzeri kapanmıyor. Bar border-radius `10px 10px 0 0` ↔ `var(--r-lg)` geçişi eklendi. Panel border-radius `0 0 10px 10px`. "Uygula" butonu → "× Kapat" (ghost). Aktif filtre sayacı badge. |
| G6 — PeriodPicker (GA4-style dönem seçici) | ✅ | `components/filters/PeriodPicker.jsx` oluşturuldu. Mount'ta `getDateRange()` ile DB min/max tarihini çekiyor. Tüm presetler `maxDate` baz alıyor (sistem tarihi değil). Presetler: Son 7/30/90 Gün, Bu Ay, Geçen Ay, Bu Çeyrek, Geçen Çeyrek, Tüm Dönem — hepsi `minDate`'e clamp edilmiş. "Özel Aralık" toggle ile ham tarih inputları (DB aralığıyla kısıtlı). `DateRangePicker` FilterPanel'den çıkarıldı; yerine `PeriodPicker` eklendi. |
| G7 — Cohort heatmap legend | ✅ | `HeatmapChart.jsx`'e 5 renkli legend bandı eklendi: Kritik (<20% kırmızı), Düşük (20–40% sarı), Orta (40–60% turuncu), İyi (60–80% açık yeşil), Çok İyi (≥80% yeşil). Tooltip'e revenue satırı eklendi. "Hücrenin üzerine gelin" ipucu metni eklendi. |
| G8 — Gelişmiş filtreler backend bağlantısı | ✅ | `backend/src/models/dashboard.js`: `getChannelPerformance` ve `getCampaignPerformance`'a `revenueMin/Max` ve `roasMin/Max` HAVING clause eklendi. `dashboardController.js`: `revenue_min, revenue_max, roas_min, roas_max` → modele iletiliyor. `getFunnel` gereksiz `campaign` param kaldırıldı (pre-existing bug). |
| G9 — Dashboard tarih init temizliği | ✅ | Dashboard'dan `getDateRange` import ve `useEffect` kaldırıldı — bu işi artık `PeriodPicker` yapıyor. `setFilters` destructure gereksiz hale geldi, kaldırıldı. |
| G10 — Sipariş sayısı filtresi (ordersMin/Max) | ✅ | `useFilters.js`'e `ordersMin/Max` state ve `orders_min/max` URL key eklendi. `AdvancedFilters.jsx`'e "Sipariş Min/Max" inputları eklendi (görsel ayırıcıyla ayrı grup). `FilterPanel.jsx` `hasActiveAdvanced` ve `advancedCount` güncellendi. `dashboard.js` `getChannelPerformance`'a `SUM(orders)` HAVING eklendi (`agg_campaign_performance`'da orders kolonu yok). Controller `orders_min/max` query param'larını okuyup modele iletiyor. |
| G11 — Segment → global filtre | ✅ | `SegmentCard`'a "Filtre Olarak Uygula" butonu eklendi. Tıklayınca segment `rules` (channel/campaign/city) `setFilters` ile global FilterContext'e yazılıyor, 2 sn "✓ Uygulandı" gösterimi, ardından `/dashboard`'a yönlendirme. `useFilters` ve `useNavigate` Segments sayfasına eklendi. |

### Düzeltilen Buglar

- `DateRangePicker` presetleri `new Date()` (2026) baz alıyordu → DB 2025'te bitiyor → tüm presetler boş veri döndürüyordu. `PeriodPicker` ile kök neden çözüldü.
- `getFunnel`'de kullanılmayan `campaign` parametresi vardı (`kpi_daily_traffic`'te `campaign_name` kolonu yok) — kaldırıldı.
- `revenueMin/Max` ve `roasMin/Max` frontend'den gönderiliyordu ama backend hiç okumuyordu — HAVING clause eklendi.

### Alınan Kararlar

- "Tüm Kanallar" / "Tüm Cihazlar" gibi placeholder metinler korundu — semantik olarak doğru (filtre aktif değil = tümü seçili).
- `DateRangePicker.jsx` dosyası silinmedi — FilterPanel'de kullanılmıyor ama ileride tekrar lazım olabilir.
- PeriodPicker `getDateRange()` mount'ta çekiyor; eğer zaten filtre set edilmişse (URL'den restore) üzerine yazmıyor.

### Eksik Tespit Edilen — Gereksinim Analizi

Oturum sonunda tasarım brief gereksinimleri ile mevcut uygulama karşılaştırıldı. Gözden kaçmış olduğu belirlenen maddeler:

| Madde | Durum | Not |
|-------|-------|-----|
| Sipariş sayısı filtresi (ordersMin/Max) | ❌ Yok | AdvancedFilters'a input + backend HAVING gerekiyor |
| Conversion aralığı filtresi (conversionMin/Max) | ❌ Yok | Aynı pattern |
| Segment → global filtre ("Filtre Olarak Uygula") | ❌ Yok | Segments sayfasından FilterContext'e push |
| Cross-filter (tablo satırına tık → dimension filtresi) | ⚠️ Kısmi | Dashboard donut'ta var; tablolarda yok |
| Davranış bazlı segment kuralları (RFM tipi) | ❌ Yok | Segment modeli sadece channel/campaign/city biliyor |
| Sipariş hacmine göre segment kuralları | ❌ Yok | min-max sipariş adedi/değeri kuralı yok |
| Ülke filtresi | ❌ Şema yok | Sadece `city` var — schema değişikliği gerekir, %95 Güven Kuralı kapsamında |

**Cross-filter:** CLAUDE.md Dashboard felsefesinde *"Drill-down, cross-filter, segment analizi"* yazıyor — bilinçli bir gözetleme. Geri kalanlar CLAUDE.md'de hiç geçmiyor — gözden kaçmış.

### Açık Kalan

- [ ] Ülke filtresi: şema değişikliği gerektiriyor → ayrıca değerlendirme gerekiyor

---

## BLOK7 — Filtre Sistemi Derinleştirme + Cross-Filter 🔄

Tamamlanma: devam ediyor
Başlangıç: 2026-04-30

### Bağlam

BLOK6 kapandıktan sonra filtre sisteminde tespit edilen ek iyileştirmeler. Kullanıcı analizi ile 3 sorun belirlendi ve çözüldü; ardından cross-filter implementasyonu için önce sayfa grafik yapısının netleştirilmesi kararlaştırıldı.

**Filtre sistemi analizi — tespit edilen sorunlar:**
1. Gelişmiş filtreler her tuş vuruşunda API çağrısı tetikliyordu → "Uygula" butonu eklendi
2. Özel tarih aralığında tarih seçimi anlık güncelliyordu, "Uygula" butonunun işlevi yoktu → düzeltildi
3. Segment'e yalnızca Segments sayfasından erişilebiliyordu → FilterPanel'e segment seçici eklendi
4. Segment aktifken channel/campaign/city chip'leri görsel kalabalık yaratıyordu → segment chip tek chip olarak gösterildi

### Yapılanlar

| Görev | Durum | Özet |
|-------|-------|------|
| G1 — SegmentFilter bileşeni | ✅ | `components/filters/SegmentFilter.jsx` oluşturuldu. `getSegments()` ile segment listesi çekiliyor. Her segmentin altında rules tag'leri gösteriliyor (kanal/kampanya/şehir). Seçimde `setFilters({ segmentId, segmentName, channel, campaign, city })` çağrısı. |
| G2 — FilterPanel segment chip mantığı | ✅ | Segment aktifken filter bar'da mavi tonlu `Segment: X` chip'i gösteriliyor, channel/campaign/city chip'leri gizleniyor. Device chip bağımsız kalmaya devam ediyor. Chip × ile kaldırılınca segment + tüm rules temizleniyor. |
| G3 — useFilters segment state | ✅ | `segmentId` ve `segmentName` DEFAULT_FILTERS'a eklendi. `SEGMENT_RESET_KEYS` (channel/campaign/city) değiştiğinde segment otomatik temizleniyor. `EXCLUDE_FROM_API` ile segmentId/segmentName API'ye gönderilmiyor. |
| G4 — Gelişmiş filtreler "Uygula" butonu | ✅ | `AdvancedFilters.jsx` local state'e geçirildi. Input değişikliği yalnızca local state'i günceller; "Uygula" tıklayınca `setFilters(local)` ile commit edilir. Buton değer değişikliği yoksa disabled (soluk). `resetFilters` çağrısında local state de temizleniyor. |
| G5 — PeriodPicker özel aralık düzeltmesi | ✅ | Özel tarih inputları `localFrom/localTo` state'e bağlandı. Tarih seçimi anlık filter güncellemiyor. "Özel Aralık" açılınca mevcut filtre tarihleri local state'e yükleniyor. "Uygula" butonu `setFilters({ dateFrom: localFrom, dateTo: localTo })` çağrısı yapıp dropdown'u kapatıyor. |

### Alınan Kararlar

- Segment chip rengi: mavi ton (`#EEF4FF` / `#3538CD`) — kırmızı brand rengi filtre chip'lerinden görsel olarak ayrışıyor.
- Manuel kanal/kampanya/şehir değişikliği segment chip'ini otomatik siler — "saf segment modu"ndan çıkıldığını belirtmek için.
- `ordersMin/Max` yalnızca `agg_channel_performance`'da `SUM(orders)` üzerinden çalışır; `agg_campaign_performance`'da bu kolon yok. Bu kısıt UI'da gösterilmiyor — ileriki blokta tooltip/bilgi notu eklenebilir.

### Yapılanlar (devam)

| Görev | Durum | Özet |
|-------|-------|------|
| G6 — Sayfa grafik yapısı revizyonu | ✅ | 2026-04-30 analiz tamamlandı. Her sayfanın mevcut grafik yapısı incelendi; eksikler ve cross-filter noktaları belirlendi. Sonuç: G7 alt görevleri ve G9–G10 olarak somutlaştırıldı. |
| G7-1 — Traffic cross-filter + DataTable | ✅ | BarChart'a `onBarClick` → `setFilter('channel')` eklendi. Kanal bazlı metrik DataTable (oturum/sipariş/ciro/ROAS) Traffic sayfasına eklendi. |
| G7-2 — Channels DataTable cross-filter | ✅ | DataTable satır tıklaması → `setFilter('channel', name)` eklendi. Seçili satır vurgulanıyor; tekrar tıklayınca filtre temizleniyor. |
| G7-3 — Campaigns DataTable cross-filter | ✅ | Satır tıklaması → `setFilter('campaign', name)` eklendi. Mevcut drill-down (ürün listesi) aynı tıklamayla korunuyor: filtre set edilip panel açılıyor. |
| G7-4 — Products BarChart cross-filter | ✅ | BarChart bar tıklaması → `selectedBrand` local state güncelleniyor (global filtre değil, sayfa içi). |
| G8 — FilterPanel sayfa bazlı gizleme | ✅ | Zaten tamamlanmıştı. Settings, Logs, Import, Views, Segments — hiçbirinde FilterPanel yok. Kod değişikliği gerekmedi. |
| G9 — Pivot A: Products Kategori × Marka mini pivot | ✅ | Products sayfasına "Kategori Analizi" sekmesi eklendi. `@tanstack/react-table` ile satır=kategori, sütun=marka, hücre=ciro pivot tablosu. |
| G10 — Drag-drop B: Dashboard widget gizle/göster | ✅ | `WIDGET_DEFS` (4 widget: kpi_cards, roas_strip, charts_row, channel_table) tanımlandı. `hiddenWidgets` Set localStorage'dan başlatılıyor. `EyeIcon` + "Widget Düzenle" butonu (gizli widget varsa kırmızı badge sayacı). Widget paneli toggle açılır/kapanır; her widget ● görünür / ○ gizli olarak renk kodlu. `toggleWidget()` hem state hem localStorage günceller. `resetWidgets()` tümünü geri açar. Views kaydetme: `layout: { hidden: [...] }` ile kaydedilir; yüklenince localStorage'a restore edip Dashboard'a navigate eder. Build ✅, tarayıcı testi ✅. |

### Alınan Kararlar (2026-04-30)

- **Pivot view:** Seçenek A — Products sayfasına mini pivot. `@tanstack/react-table` kullanılıyor. Ayrı sayfa açılmıyor. İhtiyaç netleşince genişletilebilir.
- **Drag-drop layout:** Seçenek B — Tam drag-drop değil, widget gizle/göster. `react-grid-layout` şimdilik kullanılmıyor. `saved_views.layout` içinde `{ hidden: [...] }` formatında kaydediliyor.
- **Cross-filter kapsam:** Channels DataTable ve BarChart global filtre; Products BarChart local state (global filtre kirletilmemesi için); Campaigns hem filtre hem drill-down.

### Açık Kalan

- [ ] ordersMin/Max scope bildirimi — UI'da tooltip/not eklenmesi (düşük öncelik)
- [ ] Dashboard opsiyonel top-5 kampanya BarChart (kullanıcı onayı bekleniyor)
- [ ] Cohort heatmap tıklanabilirlik — cohort_month bilgisi tooltip/local state (opsiyonel)

### BLOK7 Tamamlanma Notu

2026-04-30: G10 implement edildi ve tarayıcıda doğrulandı. BLOK7 tüm görevler tamamlandı.
Açık kalan 3 madde düşük öncelikli — yeni blokta ele alınabilir.

---

## BLOK8 — UX Revizyonu ve UI Standardizasyonu (2026-04-30)

Kullanıcı geri bildirimlerine istinaden, dashboard'un veri sunumunu sadeleştirmek ve okunabilirliği artırmak amacıyla UX revizyonları gerçekleştirildi (Detaylar: `artifacts/ux_revizyon_plani.md`).

| Görev | Durum | Özet |
|-------|-------|------|
| U1 — Kanal Renk Standardizasyonu | ✅ | `src/utils/channelColors.js` dosyası oluşturularak kanal bazlı sabit (deterministik) renk kodları tüm sayfalarda (Dashboard, Channels, Traffic) kullanılmaya başlandı. Siyah gibi okunmaz renkler paletten çıkarıldı. |
| U2 — P0: KpiCard Sadeleştirme | ✅ | Anlamsız kalan sparkline çizgileri kaldırıldı. Trend ve önceki dönem verisi tek satırda kompakt hale getirildi. Font boyutları dengelendi. |
| U3 — P0: Dashboard Düzenleme | ✅ | ROAS şeridi sadeleştirilip Meta/Google detayı yerine 2 karta (Genel ROAS + Toplam Reklam Harcaması) düşürüldü. İşlevsiz "Filtrele" butonu kaldırıldı. |
| U4 — P1: Sayfa Optimizasyonları | ✅ | **Traffic:** DataTable metrikleri sadeleştirildi (CVR, Bounce eklendi).<br>**Channels:** Gereksiz ROAS BarChart kaldırıldı (3 → 2 grafik).<br>**Campaigns:** Karmaşık 8 KPI yerine, 2 platform bazlı özet kart (grid) yapısına geçildi. ScatterChart kaldırıldı. Tabloda ROAS'a göre renk kodlaması eklendi.<br>**Funnel:** Huni grafiğinin altındaki gereksiz/tekrar eden DataTable kaldırıldı. |
| U5 — P2: İleri İyileştirmeler | ⏳ | Planlanan: Kampanya ROAS grid'in renklenmesi ve Dashboard Ciro Trendi tooltip iyileştirmeleri. |

---

## Genel Açık Maddeler

| Madde | Blok | Öncelik | Not |
|-------|------|---------|-----|
| Sessions tutarsızlığı (7.895 orphan GA4 session) | BLOK2 | Orta | KPI engine değişikliği → onay gerekiyor |
| JWT expiry 7d → 8h | BLOK2 | Düşük | Production geçişinde yapılmalı |
| KPI summary channel filter — ads/sales kapsamı yok | BLOK5 | Orta | Dokümante et veya model katmanı refactor — onay bekleniyor |
| Import partial commit | BLOK2 | Orta | Hatalı satırları atlayıp geçerlileri kaydet |
| Fiziksel cihaz responsive testi | BLOK3 | Düşük | Chrome DevTools ile doğrulandı, gerçek cihaz bekleniyor |
| ordersMin/Max scope bildirimi | BLOK7 | Düşük | Yalnızca kanal görünümünü etkiler; UI'da tooltip/not eklenebilir |
| Dashboard opsiyonel kampanya BarChart | BLOK7 | Düşük | Kullanıcı onayı bekleniyor |
| Davranış/hacim bazlı segment kuralları | — | Düşük | Segment model genişletmesi gerekiyor — ileriki blokta değerlendirilebilir |
| Ülke filtresi | — | Düşük | Şema değişikliği gerektiriyor — onay bekleniyor |
