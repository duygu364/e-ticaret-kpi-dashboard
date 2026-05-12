# Açık Notlar & İyileştirme Fikirleri

Burada planlanan (roadmap.md) veya tamamlanan (process.md) işler değil;
**fark edilmiş ama henüz karar verilmemiş** noktalar tutulur.

Her madde şu üç durumdan birindedir:
- **Açık** — henüz karar verilmedi
- **Karar verildi** — ne yapılacağı belli, roadmap.md'ye taşınacak
- **Reddedildi** — yapılmayacak, sebebi yazılı

---

## 🔴 Sonraki Oturumda Yapılacaklar (Öncelik Sırasıyla)

> 2026-04-27 oturumunda kararlaştırıldı. Sırayla ele alınacak.

1. ~~**Viewer Export 403 Testi**~~ — ✅ Tamamlandı 2026-04-29. viewer@test.com → 403, admin → 200, token yok → 401. Middleware sağlam.
2. ~~**Q1 Yeni Müşteri Cirosu = 0 Araştırması**~~ — ✅ Tamamlandı 2026-04-29. Hesaplama hatası yok; `kpi_daily_sales` Q1 2025 `new_customer_revenue` = ₺4.9M, API doğru dönüyor. Frontend'de bu alan hiç görüntülenmiyor.
3. ~~**KPI Summary Kanal Filtresi**~~ — ✅ Tamamlandı 2026-04-29. Swagger doc güncellendi, channel aktifken `meta.channel_scope: "traffic_only"` eklendi.
4. ~~**Sidebar ikonlar + bölüm gruplandırma**~~ — ✅ Tamamlandı 2026-04-30. Yeni ikonlar, ARAÇLAR bölümü ve Loglar/Ayarlar ayırıcısı uygulandı.
5. **7.895 Orphan GA4 Session** — KPI engine değişikliği gerekiyor, önce karar alınacak.
5. **JWT 7d → 8h** — Production geçişinde yapılacak, şimdilik bekleyecek.

---

## 🎨 UX / Arayüz

### KPI Kartı Trend Okları
**Durum:** Açık  
**Alan:** UX + Veri  
**Sorun:** Ok var ama kullanıcı neyle karşılaştırıldığını bilmiyor. Önceki dönem değeri gösterilmiyor. Önceki dönem sıfıra yakınsa %800 gibi aşırı değerler çıkabiliyor.  
**Seçenekler:**
- A) Tooltip: ok üstüne hover'da `"Önceki dönem: 01 Eki–31 Ara 2024 → ₺35.9M"` — sade, alan kaplamaz
- B) Kart altına ikinci satır: `↓ %25.3   Δ −₺9.1M` + `Önceki dönem (Q4 2024): ₺35.9M` — en görünür, hep erişilebilir
- C) Mini sparkline: % yerine eğri — en güçlü ama en büyük iş  
**Not:** `kpiPrev` state'i zaten çekiliyor, ekstra API isteği gerektirmez.  
**Karar gerekli:** Hangisi yapılsın?

---

### Aktif Filtre Badge Gösterimi
**Durum:** Açık  
**Alan:** UX  
**Sorun:** Filtre panelinin altında hangi filtrenin aktif olduğu belli değil.  
**Öneri:** Filtre paneli altında badge sırası: `01 Oca–31 Mar 2025 · Meta · İstanbul`  
**Kaynak:** `docs/ux_notes.md` #3

---

### DataTable Kolon Gizle/Göster
**Durum:** Açık  
**Alan:** UX  
**Sorun:** Kampanyalar gibi sayfalarda 8 kolon her zaman görünüyor.  
**Öneri:** Kolon toggle. `@tanstack/react-table` zaten projede.  
**Kaynak:** `docs/ux_notes.md` #6

---

### Boş Durum Mesajları Generik
**Durum:** Açık  
**Alan:** UX  
**Sorun:** Her yerde `"Veri bulunamadı"` — kullanıcı ne yapacağını bilmiyor.  
**Öneri:** Bağlamsal mesajlar. Örn: `"Bu tarih aralığında Meta verisi yok — filtreyi genişletmeyi deneyin."`  
**Kaynak:** `docs/ux_notes.md` #7

---

### Responsive Tasarım
**Durum:** Açık  
**Alan:** UX  
**Sorun:** Tüm grid'ler sabit 2 kolon, mobilde sidebar ekranı kapatır.  
**Not:** Büyük efor — tüm sayfalar + sidebar. Proaktif dokunma.  
**Kaynak:** `docs/ux_notes.md` #8

---

## 📊 Veri & Analitik

### Yeni Müşteri Cirosu Q1 2025'te Sıfır
**Durum:** ✅ Kapatıldı — 2026-04-29  
**Alan:** Veri  
**Sonuç:** Hesaplama hatası yok.
- `orders`'ta `is_new_customer` kolonu yok — `kpi/sales.js` `MIN(order_date)` correlated subquery ile yeni müşteriyi hesaplıyor (doğru yaklaşım)
- Q1 2025'te ilk siparişi olan **970 müşteri** var
- `kpi_daily_sales.new_customer_revenue` Q1 2025: **₺4.9M** (Oca ₺2M, Şub ₺1.5M, Mar ₺1.4M)
- API `new_customer_revenue: 4,883,089` döndürüyor ✅
- Frontend'de `new_customer_revenue` hiç görüntülenmiyor — Dashboard'da bu kart yok
- `↓ %100` gözlemi KPI run öncesi boş tabloya yapılan eski testten kaynaklanıyordu

---

### 7.895 Orphan GA4 Session
**Durum:** Açık — bilinen tasarım kısıtı  
**Alan:** Veri  
**Sorun:** `agg_channel_performance` sipariş-tabanlı çalışıyor; siparişsiz 7.895 GA4 traffic oturumu bu tabloya girmiyor.  
**Etki:** Kanal bazlı oturum sayıları gerçekte daha yüksek olabilir.  
**Not:** Sistemin temel attribution kararıyla (GA4 referans) çelişiyor — sessiz beklesin, production'da gerçek veri gelince yeniden değerlendir.

---

### KPI Summary Kanal Filtresi Tutarsızlığı
**Durum:** ✅ Kısmen çözüldü — 2026-04-29 (Seçenek A uygulandı)  
**Alan:** Veri + Backend  
**Sorun:** `/api/v1/kpi/summary` channel filtresiyle çağrıldığında yalnızca `traffic` bölümü etkileniyor; `ads` ve `sales` kanal bazlı aggregation içermiyor.  
**Yapılan:** Swagger doc'a parametre açıklamaları ve uyarı notu eklendi. Channel aktifken response'a `meta.channel_scope: "traffic_only"` ekleniyor.  
**Dashboard etkisi yok:** Dashboard channel aktifken zaten `agg_channel_performance` kullanıyor — kullanıcı yanlış veri görmüyor.  

**Açık karar — B seçeneği (kanal bazlı tam filtreleme):**  
**Durum:** Açık — karar verilmedi, önce iş tarafıyla konuşulmalı  
**Konu:** `kpi_daily_sales` ve `kpi_daily_ads` tablolarını channel bazlı hale getirmek için DB şema değişikliği ve KPI engine yeniden yazımı gerekiyor. Büyük iş, yapı bozulma riski var.  
**Eksik analiz:** Kanal bazlı günlük trend (time series) şu an hiçbir yerde yok — ihtiyaç var mı belirsiz.  
**Sonraki adım:** Pazarlama ekibinin "kanal bazlı günlük trend grafikleri" ihtiyacı var mı? Varsa B planlanır.

---

## 🔧 Backend & API

### Viewer Rolü Export 403 Testi
**Durum:** ✅ Tamamlandı — 2026-04-29  
**Alan:** Backend  
**Sonuç:** `viewer@test.com` (id:3) için JWT üretildi, `GET /api/v1/export?table=kpi_daily_traffic` çağrıldı.
- Viewer → `403 FORBIDDEN` ✅
- Admin → `200 OK` ✅
- Token yok → `401 UNAUTHORIZED` ✅
`requireRole('admin','marketing')` middleware doğru çalışıyor, düzeltme gerekmedi.

---

### JWT Süresi 7 Gün
**Durum:** Açık — karar gerekli  
**Alan:** Backend / Güvenlik  
**Sorun:** Mevcut JWT TTL 7 gün. Güvenlik açısından kısa tutulması önerilir (8 saat?).  
**Not:** Refresh token mekanizması yok; TTL kısalırsa kullanıcı sık logout olur. İkisi birlikte değerlendirilmeli.

---

## 🔐 Yetkilendirme & Rol Sistemi

### Dinamik Rol-İzin Mimarisi
**Durum:** Açık — danışılmalı, karar verilmedi  
**Alan:** Backend + DB + Frontend  
**Konu:** Şu an `users.role ENUM('admin','marketing','viewer')` var. Gerçek sistemde çok daha spesifik roller olacak (ör. SEO uzmanı, marka müdürü, raporlama ekibi).  
**Planlanan mimari:**
- `users.role` → `ENUM` yerine `VARCHAR(50)` (mevcut veri korunur)
- Yeni `roles` tablosu — dinamik rol tanımları
- Yeni `role_permissions (role, page_key, allowed)` tablosu — hangi rol hangi sayfayı görür
- Backend: `/admin/users` + `/admin/permissions` endpoint'leri
- Frontend: `PermissionsContext` + `/admin/users` + `/admin/permissions` sayfaları
- Mevcut `requireRole` middleware dokunulmaz — kritik endpoint'ler korunmaya devam eder  
**Neden danışılmalı:** Bu bir mimari karar; kurumsal rol yapısı (kaç rol, hangi isimler, granülarite) ürün sahibi/patron kararı. Teknik taraf netleşti, iş tarafı karar gerektiriyor.  
**Teknik özet:** Sistem bozulmaz, tamamen additive. Tek riskli adım `users.role` ENUM→VARCHAR migration — veri kaybı yok ama onay alınmadan yapılmaz.  
**Sonraki adım:** İş tarafında karar alındıktan sonra DB migration → backend → frontend sırasıyla uygulanır.

---

### Kullanıcı Kayıt Sistemi (Admin Kontrolü)
**Durum:** Açık — dinamik rol kararına bağlı  
**Alan:** Backend + Frontend  
**Konu:** Public signup yok; admin tek kayıt yetkisi. `/admin/users` sayfasından kullanıcı oluşturma + rol atama.  
**Not:** Dinamik rol mimarisinin parçası — birlikte ele alınacak.

---

## ✅ Alınan Kararlar (2026-04-30)

### Pivot View
**Karar:** Seçenek A — Products sayfasına "Kategori Analizi" sekmesi olarak mini pivot.
`@tanstack/react-table` ile satır=kategori, sütun=marka, hücre=ciro. Ayrı sayfa açılmıyor.
İhtiyaç netleşince (örn. kanal × kampanya gibi ek boyutlar) genişletilebilir.

### Drag-drop Layout
**Karar:** Seçenek B — Tam drag-drop değil, widget gizle/göster.
Dashboard'daki her widget toggle ile gizlenebilir. Tercih `saved_views.layout` içinde
`{ hidden: ['scatter', 'donut', ...] }` formatında kaydedilir. `react-grid-layout` şimdilik kullanılmıyor.
İhtiyaç netleşip kullanıcıların gerçek layout düzenlemesi istediği anlaşılınca tam drag-drop uygulanır.

### Cross-filter Kapsam (BLOK7)
**Karar:** 
- Channels DataTable satır tıklaması → global `channel` filtresi
- Traffic BarChart tıklaması → global `channel` filtresi  
- Campaigns DataTable satır tıklaması → global `campaign` filtresi + mevcut drill-down korunuyor
- Products BarChart tıklaması → local `selectedBrand` state (global kirletilmemesi için)

---

## 🤔 Karar Bekleyenler

### Kök Dizindeki Tek Kullanımlık MD Dosyaları
**Durum:** Açık — onay gerekli  
**Dosyalar:** `summary.md` (143 satır), `PROJE_ANALIZ_RAPORU.md` (872 satır), `AUDIT_REPORT.md` (229 satır)  
**Öneri:** Aktif kullanılmıyorsa silinebilir — kök dizini temizler.  
**Not:** Silmeden önce içerik gözden geçirilmeli.

---

### Karşılaştırma Modu Seçici (YoY vs Önceki Dönem)
**Durum:** Açık — uzun vadeli  
**Alan:** UX + Backend  
**Sorun:** Şu an trend okları sadece "önceki dönem" (aynı uzunlukta, hemen önceki) ile karşılaştırıyor. "Geçen yıl aynı dönem" karşılaştırması (YoY) pazarlama ekipleri için çok daha anlamlı.  
**Kısıt:** Seed data sadece 6 ay (Eki 2024 – Mar 2025). YoY için production verisi şart.  
**Not:** Şimdi değil, production'a geçişte değerlendir.
