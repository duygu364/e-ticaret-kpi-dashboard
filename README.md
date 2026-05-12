# Sporthink KPI Dashboard

Sporthink e-ticaret şirketinin pazarlama ve satış KPI dashboard'u. GA4, Meta Ads ve Google Ads verilerini tek ekranda toplar; KPI hesaplar, görselleştirir ve analiz araçları sunar.

> Tüm veriler demo CSV dosyaları üzerinden simüle edilmektedir. Canlı API bağlantısı kapsam dışıdır.

---

## Teknoloji Stacki

| Katman | Teknoloji |
|---|---|
| Veritabanı | MySQL 8.0 |
| Backend | Node.js + Express, REST API v1 |
| API Docs | Swagger (swagger-jsdoc) |
| Frontend | React + Tailwind CSS v4 |
| Grafikler | react-chartjs-2, chartjs-chart-funnel, chartjs-chart-matrix |
| Tablo | @tanstack/react-table |
| Auth | JWT |
| Container | Docker + Docker Compose |

---

## Kurulum

### Gereksinimler

- Node.js 18+
- MySQL 8.0
- npm

### 1. Repoyu klonla

```bash
git clone <repo-url>
cd sporthink
```

### 2. Veritabanını oluştur

```bash
mysql -u root -p -e "CREATE DATABASE sporthink CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -u root -p sporthink < database/schema/sporthink_schema.sql
```

### 3. Backend yapılandır

```bash
cd backend
cp .env.example .env
# .env dosyasını düzenle: DB_HOST, DB_USER, DB_PASSWORD, JWT_SECRET
npm install
```

### 4. Seed verisini yükle

```bash
node database/scripts/seedDatabase.js
```

### 5. Demo verisini import et

```bash
# Önce backend çalışıyor olmalı
node database/fixtures/demo/import_demo_data.js
```

Bu script şunları yapar:
- `kanal_eslemesi_demo.csv` — 10 kanal eşlemesi kaydı
- `kampanyalar_q2_2025.csv` — 8 Q2 2025 kampanya kaydı
- `ga4_trafik_nisan2025_bulk.csv` — 1.500 satır Nisan 2025 GA4 trafik verisi
- KPI motorunu yeniden çalıştırır

### 6. Sunucuları başlat

```bash
# Backend (port 3001)
cd backend && npm start

# Frontend (port 5173)
cd frontend && npm install && npm run dev
```

### Docker ile kurulum

```bash
docker-compose up -d
```

---

## Kullanıcı Bilgileri (Demo)

| Rol | E-posta | Şifre |
|---|---|---|
| Admin | admin@sporthink.com.tr | 123456 |
| Pazarlama | marketing@sporthink.com.tr | 123456 |
| Viewer | viewer@sporthink.com.tr | 123456 |

---

## Proje Yapısı

```
sporthink/
├── docs/                        # Schema, KPI kuralları, data mapping, API kuralları
├── database/
│   ├── schema/                  # MySQL DDL
│   ├── fixtures/demo/           # Demo CSV dosyaları + import script
│   └── scripts/                 # Seed script
├── backend/src/
│   ├── config/                  # DB + env yapılandırması
│   ├── importer/                # Import pipeline (parser → validator → transformer → importer)
│   ├── kpi/                     # KPI hesaplama motoru
│   ├── models/                  # SQL sorguları (ORM: basit CRUD, raw SQL: KPI/aggregation)
│   ├── routes/v1/               # REST endpoint'leri
│   ├── controllers/             # İş mantığı
│   ├── middleware/              # Auth, request logger, error handler
│   └── utils/                   # Response formatters, audit logger, DB helpers
└── frontend/src/
    ├── components/              # charts/, filters/, kpi/, layout/, tables/, ui/
    ├── pages/                   # 13 sayfa
    ├── hooks/                   # useFilters.js, useUrlSync.js
    └── services/                # api.js — tüm API çağrıları
```

---

## Sayfalar

| Sayfa | Açıklama |
|---|---|
| **Dashboard** | Hero KPI kartları, ciro trendi, kanal dağılımı, kampanya karşılaştırma |
| **Kanallar** | Kanal bazlı ciro, dönüşüm oranı, ROAS |
| **Kampanyalar** | Kampanya bazlı harcama vs gelir, ROAS sıralaması |
| **Trafik** | GA4 kaynak/medium analizi, bounce rate, oturum süresi |
| **Funnel** | 6 adımlı satış hunisi görselleştirmesi |
| **Cohort** | Ay bazlı retention heatmap |
| **Ürünler** | Ürün listesi, filtre, detay |
| **Import** | CSV yükleme, önizleme, kolon eşleme, commit, hata raporu |
| **Segmentler** | Kural tabanlı segment oluşturma ve önizleme |
| **Görünümler** | Kaydedilmiş filtre + layout kombinasyonları |
| **Export** | KPI tablolarını JSON / Excel olarak indirme |
| **Loglar** | Audit log + API log iki sekmeli görünüm |
| **Ayarlar** | Dark mode, bildirimler, widget yönetimi, API bağlantı durumu |

---

## API

Swagger dokümantasyonu: `http://localhost:3001/api/v1/docs`

Temel gruplar:

- `POST /api/v1/auth/login` — JWT al
- `GET /api/v1/dashboard/*` — Dashboard verileri
- `GET /api/v1/kpi/summary` — KPI özet
- `POST /api/v1/kpi/run` — KPI yeniden hesapla
- `POST /api/v1/imports` — Dosya yükle
- `POST /api/v1/imports/:id/commit` — Import onayla + KPI tetikle
- `GET /api/v1/export/:table` — Tablo export (JSON/XLSX)

Response formatı:
```json
{ "success": true, "data": {}, "meta": { "total": 0 } }
{ "success": false, "error": { "code": "", "message": "" } }
```

---

## Kritik Kurallar

**ROAS = `orders.net_revenue` / reklam harcaması**
Meta ve Google Ads pixel dönüşüm değerleri hiçbir zaman kullanılmaz.

**Bounce rate, pages_per_session, avg_session_duration → weighted average**
`SUM(değer × sessions) / SUM(sessions)` — basit AVG yanıltır.

**GA4 item-scoped + session-scoped aynı sorguda birleştirilemez**
`ga4_item_interactions` ile `ga4_traffic` JOIN yapılmaz.

**Google Ads maliyet alanları mikro birimdir → ÷ 1.000.000**

---

## Demo Verisi Üretme

GA4 bulk CSV'yi yeniden üretmek için:

```bash
node database/fixtures/demo/generate_ga4_bulk.js > database/fixtures/demo/ga4_trafik_nisan2025_bulk.csv
```

---

## Dokümantasyon

| Dosya | İçerik |
|---|---|
| `CLAUDE.md` | Mimari kararlar, kodlama standartları, kritik kurallar |
| `docs/schema.md` | Veritabanı şeması ve ilişkiler |
| `docs/kpi_rules.md` | KPI formülleri ve hesaplama mantığı |
| `docs/data_mapping.md` | Import dönüşüm kuralları |
| `docs/api_rules.md` | API endpoint kuralları ve auth |
| `process.md` | Tamamlanan geliştirme fazları ve kararlar |
| `roadmap.md` | Faz planı ve test kriterleri |
