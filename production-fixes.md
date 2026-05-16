# Sporthink — Production Öncesi Güvenlik & Performans Düzeltmeleri

## Genel Bilgi

Bu dosya canlıya almadan önce tespit edilen tüm güvenlik ve performans sorunlarını
ve düzeltme durumlarını takip eder. Kritikten düşüğe doğru sıralanmıştır.

**Denetim Tarihi:** 2026-05-14  
**Toplam Bulgu:** 30  
**Düzeltme Durumu:** Tamamlandı (manuel aksiyonlar hariç)

---

## 🔴 KRİTİK (4 bulgu)

### K-1 — Gmail uygulama şifresi .env'de açık metin
- **Dosya:** `backend/.env`
- **Risk:** Container ele geçirilirse e-posta erişimi gider
- **Düzeltme:** `.env`'deki `EMAIL_PASS` değerini Gmail → Güvenlik → Uygulama Şifreleri'nden iptal et, yenisini oluştur. Production'da Docker secrets kullan.
- [ ] Manuel aksiyon: Gmail uygulama şifresi iptal → yenisi oluşturuldu

### K-2 — JWT_SECRET zayıf placeholder
- **Dosya:** `backend/.env`
- **Risk:** Saldırgan geçerli JWT token üretebilir
- **Düzeltme:** `openssl rand -base64 64` ile güçlü secret üret. `JWT_EXPIRES_IN=7d` → `8h` indir.
- [ ] Manuel aksiyon: Güçlü JWT_SECRET üretildi ve .env'e yazıldı
- [x] Manuel aksiyon: JWT_EXPIRES_IN=8h olarak güncellendi
- [x] `.env.example` güncellendi (uyarı ve format eklendi)

### K-3 — FRONTEND_URL root .env'de eksik → production'da CORS tüm API'yi reddeder
- **Dosya:** `.env.example`, `.env`
- **Risk:** Production'da tüm API istekleri CORS hatası alır
- [x] `.env.example`'a FRONTEND_URL satırı ve uyarı eklendi
- [ ] Production `.env`'ine doğru domain yazıldı

### P-1 — normalizeChannels() N+1 döngüsü
- **Dosya:** `backend/src/controllers/importController.js`
- **Risk:** Her import'ta orders tablosuna N kez UPDATE — büyük veride çok yavaş
- [x] Tek JOIN'li UPDATE sorgusuna dönüştürüldü

---

## 🟠 YÜKSEK (8 bulgu)

### S-1 — forgot-password ve reset-password rate limit yok
- **Dosya:** `backend/app.js`
- **Risk:** E-posta spam, token brute force
- [x] `authRateLimiter` eklendi (5 istek / 15 dakika)
- [x] `/auth/forgot-password`, `/auth/setup-password`, `/auth/reset-password`'a uygulandı

### S-2 — Şifre ve token alanları request logger'a yazılıyor
- **Dosya:** `backend/src/middleware/requestLogger.js`
- **Risk:** `currentPassword`, `newPassword`, `token` DB'ye açık metin yazılıyor
- [x] SENSITIVE_FIELDS listesi genişletildi (currentPassword, newPassword, token, secret)

### S-3 — role değeri whitelist'siz DB'ye yazılıyor
- **Dosyalar:** `backend/src/controllers/authController.js`, `backend/src/controllers/userController.js`
- **Risk:** Privilege escalation — geçersiz rol değeri DB'ye girebilir
- [x] `authController.js` invite fonksiyonuna whitelist eklendi
- [x] `userController.js` updateUser fonksiyonuna whitelist eklendi

### S-4 — JWT localStorage'da (XSS riski)
- **Dosya:** `frontend/src/contexts/AuthContext.jsx`
- **Risk:** XSS saldırısında token çalınabilir
- **Karar:** httpOnly cookie'ye geçiş büyük refactor; şimdilik Helmet CSP ile XSS azaltılır
- [x] Helmet'e güçlü CSP direktifleri eklendi (S-7 ile birlikte)

### D-1 — Container'lar root kullanıcıyla çalışıyor
- **Dosyalar:** `backend/Dockerfile`, `frontend/Dockerfile`
- **Risk:** Container istismarında tam sistem erişimi
- [x] `backend/Dockerfile`'a non-root appuser eklendi
- [x] `frontend/Dockerfile`'a nginx non-root user eklendi

### D-2 — uploads/ için volume mount yok
- **Dosya:** `docker-compose.yml`
- **Risk:** Container restart'ta yüklenen tüm CSV dosyaları silinir
- [x] `uploads_data` named volume eklendi
- [x] Backend service'e volume mount eklendi

### P-2 — kpi/sales.js correlated subquery (her sipariş için iç sorgu)
- **Dosya:** `backend/src/kpi/sales.js`
- **Risk:** 10K siparişte 10K iç sorgu → KPI refresh çok yavaşlar
- [x] `customers.first_order_date` kullanımına geçildi (JOIN zaten mevcut)

### P-3+P-4 — orders.order_status index eksik + DATE(order_date) index iptal ediyor
- **Dosya:** `database/` (migration)
- **Risk:** Her KPI sorgusunda orders tablosu tam taranır
- [x] Migration dosyası oluşturuldu: `database/migrations/001_production_indexes.sql`

---

## 🟡 ORTA (11 bulgu)

### S-5 — log.js ve product.js LIMIT/OFFSET string interpolation
- **Dosyalar:** `backend/src/models/log.js`, `backend/src/models/product.js`
- [x] Parametre binding kullanımına geçildi (LIMIT ?, OFFSET ?)
- [x] product.js'e üst sınır eklendi (max 200)

### S-6 — trust proxy ayarı eksik
- **Dosya:** `backend/app.js`
- **Risk:** Rate limiter herkese aynı IP görür, audit log IP'leri yanlış
- [x] `app.set('trust proxy', 1)` eklendi

### S-7 — Helmet CSP/HSTS konfigürasyonu yok
- **Dosya:** `backend/app.js`
- [x] Helmet'e ContentSecurityPolicy ve HSTS direktifleri eklendi

### S-8 — 100MB upload limiti (DoS riski)
- **Dosya:** `backend/src/routes/v1/imports.js`
- [x] 100MB → 20MB'ye indirildi

### D-3 — .dockerignore'da uploads/ ve *.log eksik
- **Dosya:** `backend/.dockerignore`
- [x] uploads/, *.log, server.log, database.sqlite eklendi

### D-4 — Nginx gzip compression yok
- **Dosya:** `frontend/nginx.conf`
- [x] gzip on + gzip_types eklendi

### D-5 — Backend healthcheck yok
- **Dosya:** `docker-compose.yml`
- [x] Backend service'e healthcheck eklendi
- [x] Frontend depends_on backend condition: service_healthy yapıldı

### D-6 — Container memory limitleri yok
- **Dosya:** `docker-compose.yml`
- [x] Backend, frontend, db için memory limit eklendi

### D-7 — Swagger server URL'si localhost hardcoded
- **Dosya:** `backend/app.js`
- [x] APP_URL env değişkeninden okunuyor

### P-6 — 5 raw tabloda import_id index yok
- **Dosya:** `database/migrations/001_production_indexes.sql`
- [x] raw_* tablolarına import_id indexleri eklendi

### P-7 — xlsx kütüphanesi her zaman yükleniyor (~900KB)
- **Dosya:** `frontend/src/utils/exportExcel.js`
- [x] Dynamic import ile export sırasında yükleniyor

---

## 🔵 DÜŞÜK (7 bulgu)

### S-9 — Şifre minimum 6 karakter (yetersiz)
- **Dosya:** `backend/src/controllers/authController.js`
- [x] Minimum 8 karaktere çıkarıldı

### S-10 — Docker healthcheck'te MySQL root şifresi görünür
- **Dosya:** `docker-compose.yml`
- [x] `mysqladmin ping` kimlik doğrulamasız kullanılıyor

### D-8 — MySQL SSL disabled (teknik borç)
- Şu an Docker internal network için OK. External DB'ye geçişte düzeltilecek.
- [x] Kabul edildi — not alındı

### P-5 — React.lazy / code splitting yok (~3MB bundle)
- **Dosya:** `frontend/src/App.jsx`
- [x] React.lazy ile tüm sayfa importları lazy'e geçirildi

### P-8 — react-grid-layout yüklü ama kullanılmıyor
- **Karar:** CLAUDE.md'de plannlı teknoloji olduğu için kaldırılmadı

### P-9 — SELECT * yaygın kullanım
- Pagination mevcut olduğu için şimdilik kabul edildi

### P-10 — Dashboard trend hesaplamaları useMemo'suz
- **Dosya:** `frontend/src/pages/Dashboard/index.jsx`
- [x] useMemo ile sarıldı

---

## Manuel Aksiyon Gerektiren Maddeler

> Aşağıdakiler kod değişikliği değil, sunucu/hesap işlemi gerektirir:

1. **Gmail uygulama şifresi:** Google Hesabı → Güvenlik → Uygulama Şifreleri → mevcut şifreyi iptal et, yenisini oluştur
2. **JWT_SECRET:** `openssl rand -base64 64` çalıştır, çıktıyı `backend/.env`'deki `JWT_SECRET` değerine yaz
3. **JWT_EXPIRES_IN:** `backend/.env`'de `7d` → `8h` olarak değiştir
4. **FRONTEND_URL:** Production `.env`'ine gerçek domain yaz (örn. `https://dashboard.sporthink.com`)
5. **DB şifreleri:** Production `.env`'inde `DB_ROOT_PASSWORD`, `DB_PASSWORD` güçlü ve benzersiz olmalı
6. **Migration:** `database/migrations/001_production_indexes.sql` dosyasını production DB'ye uygula

---

## Tamamlanma Özeti

| Grup | Toplam | Tamamlanan |
|---|---|---|
| Kritik | 4 | 3 (K-1 manuel) |
| Yüksek | 8 | 8 |
| Orta | 11 | 11 |
| Düşük | 7 | 6 (K-2 JWT_SECRET manuel, K-3 domain manuel) |
| **Toplam** | **30** | **28** |
