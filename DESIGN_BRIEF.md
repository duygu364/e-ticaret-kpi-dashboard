# Sporthink KPI Dashboard - Tasarım Özeti (Design Brief)

## 1. MARKA KİMLİĞİ
- **Renkler:**
  - Brand: `#EE3423` (Hover: `#D42D1E`, Light: `#FDECEA`)
  - Dark: `#221F1F`
  - Success: `#12B76A` (Arka plan: `#ECFDF3`)
  - Danger: `#F04438` (Arka plan: `#FEF3F2`)
  - Warning: `#F79009` (Arka plan: `#FFFAEB`)
- **Font Ailesi:** `Futura PT` (Fallback: `Century Gothic`, `sans-serif`)
- **İkon Seti:** Tanımlı değil (Proje bağımlılıklarında *lucide-react*, *heroicons* vb. bulunmuyor, harici eklenebilir veya özel SVG kullanılabilir).
- **Dark Mode:** Var. `.dark` CSS sınıfı üzerinden yönetiliyor (Örn: arkaplan `#0F0F10`, kart arkaplanı `#1A1A1E`).
- **Tipografi Skalası:** Tanımlı değil (h1, h2, h3, caption için ayrılmış CSS değişkenleri yok. Inline stil kullanılıyor. KPI rakamları için özel bir tipografi tanımı yok, `window.innerWidth` kullanılarak JS içinde inline boyutlandırılıyor).
- **Spacing & Border-Radius Tokenlar:** Tanımlı değil (`--radius`, `--spacing` gibi global tokenlar eklenmemiş, inline `borderRadius: 14` veya `padding: '20px'` şeklinde stillendirme yapılmış).

## 2. SAYFA ENVANTERİ
- **Dashboard** | `/` | Kısmen/Tamam | Ana KPI'lar, Trend Çizgisi, Kanal ve Kampanya grafikleri, Kampanya tablosu.
- **Channels** | `/channels` | Kısmen/Tamam | Kanal bazlı metrikler ve veri tablosu.
- **Campaigns** | `/campaigns` | Kısmen/Tamam | Kampanya analizleri ve filtreleme.
- **Traffic** | `/traffic` | Kısmen/Tamam | Trafik KPI'ları (Oturum, Bounce Rate), Kullanıcı trendleri.
- **Funnel** | `/funnel` | Kısmen/Tamam | Dönüşüm hunisi grafiği ve adım adım dönüşüm oranları tablosu.
- **Cohort** | `/cohort` | Kısmen/Tamam | Hem Heatmap (`HeatmapChart`), hem özet KPI kartları, hem de veri tablosu aynı anda render ediliyor. *Veri kaynağı: `exportData('agg_cohort_retention')` endpoint'i.*
- **Products** | `/products` | Kısmen/Tamam | İki sekmeli yapı (Ürünler ve Markalar). Ciro, Satış, Sipariş, Görüntüleme, Sepete Ekle, Satın Al Oranı gibi metrikler sunuluyor. *Veri kaynağı: `getProductPerformance` ve `getProductBrands` endpoint'leri.*
- **Import** | `/import` | Tamam | Sürükle-bırak dosya yükleme, CSV/Sistem alan eşleştirme formu.
- **Segments** | `/segments` | Tamam | Müşteri segment kural oluşturucusu ve liste.
- **Views** | `/views` | Tamam | Kaydedilmiş filtre görünümleri tablosu.
- **Export** | `/export` | Tamam | Gelişmiş rapor indirme ekranı.
- **Logs** | `/logs` | Tamam | Sistem ve hata logları.
- **Settings** | `/settings` | Kısmen/Tamam | API yapılandırması ve kullanıcı ayarları.
- **Login** | `/login` | Tamam | Kullanıcı giriş ekranı.

## 3. LAYOUT YAPISI
- **Genel Layout:** Sol menü (Sidebar) + Sağ ana içerik alanı (`.main-content`) şeklinde kurgulanmış.
- **Sidebar:** Sayfaların çoğunu barındıran sabit navigasyon (Tablet'te ikon moduna küçülür).
- **Grid Sistemi:** `react-grid-layout` paketi projede kurulu ancak kod tabanında aktif olarak kullanılmıyor. Düzen statik CSS sınıflarıyla (`.grid-3col`, `.grid-2col`) sağlanıyor. Sürükle-bırak widget yapısı şu an yok.
- **Mobil Uyumluluk:** Temel seviyede düşünülmüş. Mobilde sidebar kaybolur, hamburger menü ve `.mobile-overlay` çıkar. Grafikler `min-height: 220px` alır.

## 4. AKTİF GRAFİKLER
Tüm grafiklerde **Chart.js (`react-chartjs-2`)** kullanılıyor:
- **LineChart:** Dashboard & Traffic sayfalarında (Ciro, Oturum, Kullanıcı trendleri). *Veri: `/dashboard/trend`*
- **BarChart:** Dashboard & Traffic sayfalarında (Kanal ve Kampanya kıyaslamaları). *Veri: `/dashboard/channel-performance`, vb.*
- **DonutChart:** Dashboard sayfasında (Kanal Gelir Dağılımı).
- **ScatterChart:** Dashboard sayfasında (ROAS vs Harcama kampanya kırılımı).
- **FunnelChart:** Funnel sayfasında (Oturumdan Satın Almaya Dönüşüm). *Veri: `/dashboard/funnel`*

## 5. VERİ ÖRNEKLERİ
`seeds` veya `fixtures/raw` klasörlerinde örnek DB datası bulunamadı, ancak `uploads/` klasöründe gerçekçi Müşteri ve Kampanya CSV örnekleri mevcut.

**Örnek API Yanıt Şemaları (Response Shapes):**
- `/kpi/summary`:
  ```json
  { "data": { "traffic": { "total_sessions": "1234", "avg_bounce_rate": "0.45" }, "sales": { "total_revenue": "10000" }, "ads": { "overall_roas": "5" } } }
  ```
- `/dashboard/trend`:
  ```json
  { "data": { "rows": [ { "date": "2024-01-01T00:00:00Z", "sessions": "100", "users": "90", "net_revenue": "500" } ] } }
  ```
- `/dashboard/funnel`:
  ```json
  { "data": { "funnel": [ { "name": "session_start", "value": 1000, "rate": null }, { "name": "view_item", "value": 500, "rate": 0.5 } ] } }
  ```
- `/dashboard/channel-performance`:
  ```json
  { "data": { "rows": [ { "channel_group": "Organic Search", "sessions": "500", "revenue": "2000", "roas": "0" } ] } }
  ```

## 6. FİLTRE SİSTEMİ
- **Global Filter State:** `dateFrom`, `dateTo`, `channel`, `campaign`, `device`, `city`, `revenueMin`, `revenueMax`, `roasMin`, `roasMax` gibi parametreler Context üzerinden yönetiliyor.
- **URL Sync:** Aktif çalışıyor (`useUrlSync.js`). Kullanıcı filtre uyguladığında URL güncelleniyor, sayfayı yenilese bile filtreler kaybolmuyor.
- **Cross-Filter (Tıklayarak Filtreleme):** Kısmen var. Dashboard'daki `DonutChart` üzerinden bir kanala tıklandığında global `channel` filtresi set ediliyor ve tüm sayfa o kanala göre tekrar hesaplanıyor.

## 7. KRİTİK SORUNLAR (Değerlendirme)
- **En Kötü 3 UX Sorunu:**
  1. Filtrelerin kapladığı alan: Gelişmiş filtreler geniş bir yer tutuyor ve mobilde ekranı çok daraltabilir.
  2. Tablolardaki (DataGrid) Etkileşim Eksikliği: Tablolarda bulk action (toplu seçim) veya satır içi hover/buton aksiyonları oldukça sınırlı.
  3. İkon Seti Eksikliği: Belirlenmiş tutarlı bir ikon mimarisi yok. 
- **En İyi Çalışan 3 Şey:**
  1. `.dark` mod uyumlu merkezileştirilmiş CSS token (`index.css`) yapısı harika bir temel oluşturuyor.
  2. URL ile anlık çalışan, sayfalar arası taşınan Context bazlı filtre senkronizasyonu oldukça güçlü.
  3. API çağrılarının optimizasyonu (`Promise.all` kullanımı) ve loading stateleri gayet pürüzsüz uygulanmış.
- **Tasarımcının Bilmesi Gereken 2-3 Teknik Kısıt:**
  1. Dashboard widget'ları `react-grid-layout` ile değil, standart CSS Grid ile statik yapılmış. Sürükle-bırak ve widget boyutlandırma yeteneği tasarıma eklenmemeli.
  2. Grafikler özel SVG / D3.js ile değil **Chart.js** kullanılarak oluşturulduğundan, tooltip ve etkileşim animasyonlarında kütüphane sınırlarına bağlı kalınmalı.
  3. Veri tablolarında `@tanstack/react-table` mantığı kullanılıyor, custom hücre tasarımları bu bileşen etrafında düşünülmeli.

## 8. MEVCUT KOD MİMARİSİ VE STİL KULLANIMI
- **Dashboard KPI Kartları Nasıl Yapılmış?** Herhangi bir `.kpi-card` gibi CSS `className` kullanılmamış. Tüm stiller `KpiCard.jsx` bileşeni içinde React inline `style={{...}}` objesi ile oluşturulmuş.
- **Grafiklerin Container Genişliği:** Grafikler özel bir widget component'ine sarılmamış. Doğrudan sayfa akışında `.grid-3col`, `.grid-2col` veya %100 genişlikte (`full-width`) standart `div`'ler içinde render ediliyorlar.
- **Tablolarda Stil (Hover, Stripe, Border):** 
  - **Hover:** CSS `hover` pseudo-class'ı tanımlı değil (sadece satır tıklanabilirse arka plan rengi JS ile değişiyor).
  - **Stripe (Zebra):** JS içerisinde index üzerinden (`i % 2 === 0`) satırlara şerit efekti verilmiş. 
  - **Border:** Tablo hücrelerinde (`td`, `th`) inline olarak `borderBottom: '1px solid var(--color-border)'` uygulanmış.
- **Sidebar'da Logo Gösterimi:** `<img src={...} />` etiketiyle `.png` dosyaları çağrılarak gösteriliyor (dark/light mod durumuna göre farklı dosya yükleniyor). SVG veya text bazlı bir logo kullanılmamış.

## 9. SİDEBAR VE YETKİLENDİRME (EK DETAYLAR)
- **Sidebar Menü Sırası:** Menüde herhangi bir başlık gruplandırması (örn. "Analytics", "Yönetim") bulunmuyor. Tüm linkler alt alta, şu statik sırayla listeleniyor:
  1. Dashboard
  2. Kanallar
  3. Kampanyalar
  4. Ürünler
  5. Trafik
  6. Dönüşüm Hunisi
  7. Müşteri Sadakati (Cohort)
  8. Import
  9. Segmentler
  10. Görünümler
  11. Export
  12. Loglar
  13. Ayarlar
- **Kullanıcı Rolü UI Farkları:** Frontend kodunda roller (Admin, Pazarlama, Viewer vb.) sadece Sidebar'ın en altında ve Ayarlar sayfasında "metin" olarak gösteriliyor. **Arayüzde role bağlı hiçbir buton gizleme, sekme kapatma veya sayfa engelleme mantığı yoktur.** Her kullanıcı şu an tüm UI elementlerini ve sayfaları aynı şekilde görüyor.
