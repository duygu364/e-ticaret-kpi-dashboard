# roadmap_pages.md — Sporthink Sayfa Planı

> Bu dosya sayfa sayfa yapılacak değişiklikleri ve alınan kararları içerir.
> Claude Code bu dosyayı referans alarak çalışır.
> Güncel versiyon: konuşma ilerledikçe güncellenir.

---

## Sidebar Sayfa Sırası

1. Dashboard
2. Kanallar
3. Kampanyalar
4. Ürünler
5. Trafik
6. Dönüşüm Hunisi
7. Müşteri Sadakati
8. Import
9. Segmentler
10. Görünümler
11. Export
12. Loglar
13. Ayarlar

---

## Genel Kurallar

- Her sayfada gereksiz tekrar olmayacak — aynı grafik iki sayfada varsa anlam farkı olmalı
- Grafikler süs değil, aksiyon sinyali vermeli
- Boş durum mesajları bağlamsal olacak
- Filtre değişince "Önceki dönem" etiketi dinamik güncellenecek
- Tüm sayfalarda tarih filtresi mevcut

---

## Grafik Tipi — Sayfa Eşleştirmesi

| Grafik Tipi | Sayfa |
|---|---|
| KPI kartları | Dashboard, Kanallar, Kampanyalar, Trafik, Ürünler |
| Zaman serisi (line chart) | Dashboard, Trafik, Kampanyalar |
| Bar chart | Ürünler, Kanallar, Trafik |
| Donut chart | Kanallar |
| Funnel | Dönüşüm Hunisi |
| Heatmap | Müşteri Sadakati |
| Cohort analiz | Müşteri Sadakati |
| Scatter chart | Kampanyalar, Kanallar |
| Table view | Tüm sayfalarda |
| Pivot view | Analytics (ileriye bırakıldı) |

---

## Rol Sistemi

### Roller — Dinamik RBAC (FAZ 6'da tamamlandı)
- **Admin** — sistem rolü, tüm sayfalara tam erişim, değiştirilemez
- **Viewer** — sistem rolü, sadece analytics sayfaları (Dashboard→Cohort), değiştirilemez
- **Marketing / Ecommerce / Manager** — özel roller, admin Ayarlar > Rol & İzinler'den yönetir
- Yeni özel rol oluşturulabilir, silinebilir; sistem rolleri dokunulamaz

### Rol Yönetimi
- `roles` + `role_page_permissions` tabloları — FAZ 6'da oluşturuldu
- Ayarlar > Rol & İzinler sekmesi — toggle matrisi (satır=rol, sütun=sayfa×aksiyon)
- İzin değişikliği kullanıcının bir sonraki girişinde geçerli olur

---

## KONTROL EDİLECEKLER (Teknik)

- [x] KPI kartlarındaki "Önceki" etiketi — seçili filtreye göre dinamik mi? "Önceki Çeyrek / Önceki Ay" şeklinde açık yazılmalı
- [x] Dashboard Kanal Performansı tablosunda ROAS kolonu var ama veri gelmiyor — araştırılacak
- [x] Tüm kanalların CVR'ı %0.8 görünüyor — dummy veri hatası mı araştırılacak
- [x] Organic Video donut rengi mavi görünüyor — `channelColors.js` `'video'` standalone key bug, düzeltildi (2026-05-12)

---

## FAZ 9 — UI/UX Polish Kararları (2026-05-12)

> Test oturumunda onaylanan değişiklikler. Tüm maddeler `process_pages.md FAZ 9`'da takip edilmektedir.

### Tüm Analitik Sayfalar
- Widget yönetimi ("Sayfayı Özelleştir") — Dashboard'a ek olarak Kanallar, Kampanyalar, Ürünler, Trafik, Dönüşüm Hunisi, Müşteri Sadakati sayfalarına ekleniyor. Her sayfa kendi localStorage anahtarını kullanır.
- Insight kart dili — emrivaki değil tavsiye/öneri tonu. "Bu kanalı değerlendirin" → "Bu kanala dikkat etmek isteyebilirsiniz" formatı.
- Kısaltma tooltip'leri — CVR, ROAS, CTR, CPC, AOV gibi kısaltmalarda `cursor: help` kaldırılıyor; sadece tooltip gösterimi kalıyor.

### Dashboard
- Kanal Performansı tablosu özel `<table>`'dan `DataTable` bileşenine geçiyor (kolon sıralama desteği).

### Kanallar
- Donut renk bug fix: Organic Video yeşil tona düzeltildi ✅

### Kampanyalar
- 5x referans çizgisi açıklaması: scatter subtitle + küçük açıklama notu ekleniyor.
- Tablo arama kutusu: kampanya adında arama (temizlenmiş isim üzerinden).
- `formatCampaignName()`: `SP_Meta_` / `SP_Google_` / `SP_` / `DEMO_` önekleri kaldırılıyor, alt çizgi → boşluk. DB değeri değişmez.

### Ürünler
- "Filtre Ekle" butonu işlevsel hale geliyor: Ürünler sekmesinde Kategori + Marka dropdown. Filtre değişince API yeniden çağrılır. Markalar ve Kategoriler sekmelerinde filtre yok.

### Auth
- Şifremi Unuttum mesajı güncellendi ✅ (2026-05-12)
- Mail gönderimi async'e alınıyor (fire-and-forget) — yanıt beklenmeden dönülüyor.

---

# 1. DASHBOARD

**Hedef kullanıcı:** Yönetici
**Amaç:** 30 saniyede genel durumu görmek. Detay değil özet. "Durum ne?" sorusunu cevapla.

---

### KPI Kartları (üst bant) — 6 kart

| Kart | İçerik | Notlar |
|---|---|---|
| Toplam Ciro | Değer + önceki dönem | Önceki etiket dinamik |
| Sipariş Sayısı | Değer + önceki dönem | Önceki etiket dinamik |
| Ort. Sepet | Değer + önceki dönem | Önceki etiket dinamik |
| Dönüşüm Oranı | Değer + önceki dönem | Önceki etiket dinamik |
| Genel ROAS | Değer + Meta/Google kırılımı + mini trend çizgisi | Son 4 hafta trend |
| Toplam Harcama | Değer + Meta/Google kırılımı | Mevcut kırılım korunuyor |

---

### Grafikler (orta) — 2 grafik yan yana

**Sol — Gelir & Gider Trendi (line chart, iki çizgi):**
- Çizgi 1: Net Gelir (ciro)
- Çizgi 2: Toplam Reklam Harcaması
- Aynı grafikte, iki eksen
- Amaç: "Ne kazandım, ne harcadım" tek bakışta

**Sağ — Sipariş Adedi Trendi (line chart):**
- Tek çizgi, sipariş adedi
- Amaç: Ciro artıyor ama sipariş düşüyorsa AOV yükseliyor sinyali

---

### Insight Şeridi — grafiklerle tablo arasında, 3 kart

| Kart | İçerik | Ton |
|---|---|---|
| En verimli kanal | En yüksek ROAS'lı ücretli kanal adı + ROAS değeri | Yeşil / success |
| Gelir/Gider dengesi | Reklam maliyetinin cironun yüzdesi | Nötr |
| Dikkat sinyali | Önceki döneme göre en çok düşen metrik | Kırmızı / danger |

---

### Tablo (alt)

- 9 kanal, tümü gösterilir
- Mevcut kolonlar korunur
- ROAS kolonundaki veri sorunu çözülecek

---

### Kaldırılanlar

- ~~Kanal Dağılımı Donut~~ — tablo zaten gösteriyor, tekrar ediyor, kaldırıldı

---

# 2. KANALLAR

**Hedef kullanıcı:** Dijital Pazarlama Ekibi
**Amaç:** Hangi kanal verimli, hangisine para akıyor ama karşılık vermiyor? Yatırım kararı.

---

### KPI Kartları — 4 kart

| Kart | İçerik |
|---|---|
| Toplam Ücretli Harcama | Ücretli kanalların toplam reklam harcaması |
| Toplam Ücretli ROAS | Ücretli kanalların genel ROAS değeri |
| Organik Toplam Gelir | Organik kanalların ürettiği toplam gelir |
| En Yüksek CVR'li Kanal | Kanal adı + CVR değeri |

---

### Grafikler

**Donut Chart — Kanal Gelir Dağılımı:**
- Mevcut haliyle kalıyor
- Ortasına toplam gelir yazılacak ("TOPLAM ₺27.2M")

**Scatter Plot — Ücretli Kanallar:**
- X ekseni: Harcama
- Y ekseni: ROAS
- Baloncuk büyüklüğü: Ciro
- ROAS = 5x referans çizgisi eklenecek
- Hover tooltip: Kanal adı + ROAS + Harcama + Ciro
- Organik kanallar bu grafikte yok (harcamaları 0)

**Bar Chart — Organik Kanallar:**
- Her kanal için 3 bar yan yana: Oturum / CVR / Gelir
- Amaç: trafik kalitesi ve dönüşüm verimliliği karşılaştırması

---

### Tablo
- Mevcut kolonlar korunuyor

---

### Kaldırılanlar
- ~~Ciro vs Harcama yatay bar~~ — yanıltıcı, kaldırıldı

---

# 3. KAMPANYALAR

**Hedef kullanıcı:** Dijital Pazarlama Ekibi
**Amaç:** Hangi kampanyaya devam, hangisi kesilmeli, hangisinin bütçesi artırılmalı?

---

### Platform Kartları (üst) — Meta + Google, yan yana

Her iki kartta şu metrikler:

| Metrik | Açıklama |
|---|---|
| Harcama | Toplam reklam harcaması |
| ROAS | Reklam harcaması getirisi |
| CTR | Tıklama oranı |
| Tıklama | Toplam tıklama sayısı |
| CPC | Tıklama başı maliyet |
| Kampanya Sayısı | Platformdaki aktif kampanya adedi |

---

### Scatter Plot — Ana Grafik

- X ekseni: Harcama
- Y ekseni: ROAS
- Baloncuk büyüklüğü: Ciro
- ROAS = 5x referans çizgisi — "bu çizginin üstü verimli"
- Hover tooltip: Kampanya adı + ROAS + Harcama + Ciro
- Kampanyaya tıklayınca aşağıda haftalık ROAS trend çizgisi açılır

---

### Seçili Kampanya ROAS Trendi (alt sol)

- Haftalık line chart
- Kampanya seçilmemişse bu alan gizli
- Amaç: "Bu kampanya zamanla kötüleşiyor mu?" sorusunu cevapla

---

### Tablo (alt sağ)

- Mevcut kolonlar korunuyor
- ROAS renk kodlaması:
  - ≥5x → yeşil
  - 2–5x → sarı
  - <2x → kırmızı

---

### Kaldırılanlar

- ~~Top 10 Kampanya — Harcama vs Ciro yatay bar~~ — yanıltıcı, kaldırıldı

---

### İleriye Bırakılan — Demografik Performans Analizi

> **Fikir:** Meta ve Google Ads platformları yaş grubu × cinsiyet kırılımlı kampanya performansı verir (harcama, ROAS, CTR). Bu veri ads import akışına eklenirse Kampanyalar sayfasında demografik breakdown grafiği gösterilebilir.
>
> **Veri kaynağı:** `meta_ads` ve `google_ads` tabloları — demografik boyut kolonları eklenecek.
>
> **Ne gösterilecek:**
> - Yaş grubu × ROAS bar chart — hangi yaş segmenti reklamlara daha iyi yanıt veriyor?
> - Cinsiyet × Harcama/ROAS karşılaştırması
> - Scatter: Yaş × CTR
>
> **Bağımlılık:** Import pipeline'a demografik alan eklenmesi + ads tablolarına `age_group` / `gender` kolonu — FAZ 6 veya sonrası.

---

# 4. ÜRÜNLER

**Hedef kullanıcı:** E-ticaret Uzmanı
**Amaç:** Hangi ürün para kazandırıyor, hangi ürün görüntüleniyor ama satılmıyor?

> 🚧 Detaylı plan devam edecek

---

# 5. TRAFİK

**Hedef kullanıcı:** Dijital Pazarlama Ekibi
**Amaç:** Siteye kim geliyor, kalıyor mu, dönüşüyor mu?

---

### KPI Kartları — 5 kart

| Kart | Ne anlama gelir | Eşik / Uyarı |
|---|---|---|
| Toplam Oturum | Genel trafik hacmi | Önceki döneme göre renk + etiket |
| Hemen Çıkma (Bounce Rate) | Trafik kalitesi — yüksekse yanlış kitle | >%60 → ⚠ Yüksek Çıkış |
| CVR | Trafiğin satışa dönüşümü | <%0.5 → ⚠ Düşük Dönüşüm |
| Sayfa Başı Süre | İçerik ilgi çekiyor mu | Önceki döneme göre renk + etiket |
| Sayfa/Oturum | Kullanıcı siteyi geziyor mu | <2 → ⚠ Düşük Gezinti |

**Kartların altına okuma kılavuzu (tek satır):**
"Bu metrikleri birlikte okuyun — Bounce Rate düşük ama CVR de düşükse kullanıcı geziyor ama satın almıyor."

**Kart renk kodlaması:**
- Kötüleşmişse → kart kenarı sarı/kırmızı + "↑ Geçen döneme göre kötüleşti"
- İyileşmişse → yeşil + "↓ İyileşiyor"

---

### Trafik Trendi Grafiği (line chart)

- Ana çizgi: Oturum
- İkinci eksen: Bounce Rate
- Amaç: Trafik artıyor ama bounce rate de artıyorsa → kalitesiz trafik sinyali

---

### Kanal Bazlı Performans (bar chart)

- Her kanal için 3 bar yan yana: Oturum / Bounce Rate / CVR
- Bounce rate yüksek kanalın barı otomatik turuncu/kırmızı ton alır
- Amaç: Hangi kanal kaliteli trafik getiriyor — bir bakışta görünsün

---

### Kaldırılanlar

- ~~Benzersiz Kullanıcı kartı~~ — yerine Sayfa Başı Süre ve Sayfa/Oturum geldi
- ~~Oturum + Kullanıcı paralel çizgi~~ — yerine Oturum + Bounce Rate ikili grafik geldi

---

# 6. DÖNÜŞÜM HUNİSİ

**Hedef kullanıcı:** E-ticaret Uzmanı
**Amaç:** Nerede müşteri kaybediyoruz?

> 🚧 Detaylı plan devam edecek

---

# 7. MÜŞTERİ SADAKATİ

**Hedef kullanıcı:** E-ticaret Uzmanı
**Amaç:** Müşteri sadakati nasıl, tekrar alım var mı?

### Kararlar
- Heatmap kalsın, hücre içine değer yazılmaz
- Hover tooltip mevcut haliyle iyi — retention %, aktif müşteri, gelir gösteriyor
- Eklenecek: Ortalama retention eğrisi — tüm kohortların ortalaması, line chart
- Eklenecek: Kohort başına ortalama gelir

> 🚧 Detaylı plan devam edecek

---

# 8. IMPORT

**Hedef kullanıcı:** Admin / Yönetici
**Amaç:** Sisteme dışarıdan veri aktarma

> 🚧 Henüz konuşulmadı

---

# 9. SEGMENTLER

**Hedef kullanıcı:** E-ticaret Uzmanı / Pazarlama
**Amaç:** Hedef kitle analizleri için müşteri segment kural oluşturma

> 🚧 Henüz konuşulmadı

---

# 10. GÖRÜNÜMLER

**Hedef kullanıcı:** Tüm roller
**Amaç:** Kaydedilmiş filtre kombinasyonlarını listeleme ve uygulama

> 🚧 Henüz konuşulmadı

---

# 11. EXPORT

**Hedef kullanıcı:** Tüm roller
**Amaç:** Raporları dışa aktarma

> 🚧 Henüz konuşulmadı

---

# 12. LOGLAR

**Hedef kullanıcı:** Admin
**Amaç:** Sistem işlemleri ve hata takibi

> 🚧 Henüz konuşulmadı

---

# 13. AYARLAR

**Hedef kullanıcı:** Tüm roller (admin ekstra tab görür)

### Tab Yapısı

| Tab | Kimler görür | İçerik |
|---|---|---|
| Genel | Herkes | Profil düzenleme (ad soyad), şifre değiştirme, e-posta |
| Görünüm | Herkes | Karanlık mod toggle, varsayılan tarih aralığı |
| Bildirimler | Herkes | Bildirim türleri açma/kapatma toggle |
| Kullanıcı Yönetimi | Sadece Admin | Kullanıcı listesi, ekleme, silme, rol atama |
| Rol & İzinler | Sadece Admin | Rol listesi, sayfa izinleri, widget izinleri |

### Eksiklikler — Eklenecekler
- Profil düzenleme (ad soyad kaydedilebilir değil şu an)
- Şifre değiştirme formu yok — eklenecek

### Bildirimler
- Açma/kapatma toggle ile kontrol
- Sabit bildirim tipleri:
  - ROAS eşik altına düştü
  - Haftalık rapor hazır
  - Veri import başarılı/başarısız
  - Bütçe kullanım oranı aşıldı
- Bildirim özelleştirme (kullanıcı bazlı eşik vb.) → ileriye bırakıldı

---

## İleriye Bırakılan Kararlar

| Madde | Sebep |
|---|---|
| Bildirim özelleştirme (kullanıcı bazlı eşik) | Detay sonra belirlenecek |
| Drag-drop dashboard düzeni | Gereksiz karmaşıklık, production'a bırakıldı |
| ~~Dinamik rol-izin mimarisi genişletmesi~~ | FAZ 6'da tamamlandı |
| YoY karşılaştırma modu | Production verisi şart |
| Pivot view | Analytics sayfasıyla birlikte ileriye bırakıldı |
| **Demografik analiz — Müşteri Sadakati** | `customers` tablosuna age_group/gender eklenecek — FAZ 6 |
| **Demografik analiz — Kampanyalar** | Ads import pipeline'a demografik alan eklenecek — FAZ 6 |

---

## FAZ 6 — Demografik Analiz (İleriye Bırakıldı)

> Bu faz FAZ 5 tamamlandıktan sonra planlanacak. Önkoşul: DB şema değişikliği.

### Veri Modeli Değişiklikleri

- `customers` tablosuna eklenecek: `age_group` (enum: 18-24, 25-34, 35-44, 45-54, 55+), `gender` (enum: M, F, unspecified)
- `meta_ads` / `google_ads` tablolarına eklenecek: `age_group`, `gender` kolonları (ads platformlarının demografik breakdown verisi)
- Seed data güncellenir, import pipeline'a yeni alanlar eklenir

### Müşteri Sadakati Sayfasına Eklenecek

- Yaş grubu × Ay+1 retention bar chart
- Cinsiyet × tekrar alım geliri karşılaştırması
- "En sadık demografik segment" KPI kartı

### Kampanyalar Sayfasına Eklenecek

- Yaş grubu × ROAS bar chart (Meta/Google Ads verisi)
- Cinsiyet × harcama / CTR karşılaştırması
- Filtre: Yaş grubu dropdown + Cinsiyet toggle

---

# 4. ÜRÜNLER (Güncellendi)

**Hedef kullanıcı:** E-ticaret Uzmanı (Yönetici arada bakar)
**Amaç:** Hangi ürün para kazandırıyor, hangisi görüntüleniyor ama satılmıyor? Marka ve kategori bazında performans.

---

## Sekme 1 — Ürünler

### KPI Kartları — 4 kart

| Kart | İçerik | Ton |
|---|---|---|
| Toplam Ciro | Değer + önceki dönem | Nötr |
| En Çok Satan Ürün | Ürün adı + satış adedi | Yeşil |
| En Yüksek Sepet→Satış Oranı | Ürün adı + oran | Yeşil |
| Dikkat: Düşük Dönüşüm | En çok görüntülenip az satılan ürün adı | Kırmızı |

### Bar Chart

- Her ürün için 2 bar yan yana:
  - Bar 1: Toplam Ciro → koyudan açığa mavi gradyan
  - Bar 2: Satın Alma Oranı → koyudan açığa yeşil gradyan
- Bar rengi aynı zamanda kategoriye göre ayrışır
- Satın alma oranı düşükse ⚠ işareti otomatik gelir
- Top 10 ürün gösterilir, marka/kategori filtresiyle daraltılabilir
- Grafiğin altında okuma kılavuzu: "Mavi bar yüksek ama yeşil düşükse bu ürün ilgi çekiyor ama satılmıyor — fiyat veya içerik gözden geçirin."

### Akıllı Tablo

- Mevcut kolonlar korunur (Ürün, Marka, Kategori, Satış, Sipariş, Ciro, Görüntüleme, Sepete Ekle, Sepet Oranı, Satın Al Oranı)
- Görüntüleme→Dönüşüm oranı kolonu eklenir — renk kodlanır (yeşil/sarı/kırmızı)
- Sepet terk uyarısı: sepet oranı yüksek ama satın alma düşükse ⚠ işareti

---

## Sekme 2 — Markalar

### KPI Kartları — 3 kart

| Kart | İçerik | Ton |
|---|---|---|
| En Yüksek Cirolu Marka | Marka adı + ciro | Yeşil |
| En Verimli Marka | Ürün başına en yüksek ciro — marka adı + değer | Yeşil |
| Dikkat: En Çok Düşen Marka | Önceki döneme göre en çok düşen | Kırmızı |

### Bar Chart

- Her marka için 2 bar yan yana:
  - Bar 1: Toplam Ciro → koyudan açığa mavi gradyan
  - Bar 2: Ürün Başına Ortalama Ciro → koyudan açığa yeşil gradyan
- Hover tooltip otomatik yorum içerir:
  - Örn: "19 ürünle ₺1.4M — ürün başına ₺78K, Columbia'dan daha verimli"
- Grafiğin altında okuma kılavuzu: "Toplam ciro yüksek ama ürün başına düşükse marka ürün çeşitliliğiyle büyüyor demektir."

### Tablo

- Mevcut kolonlar korunur (Marka, Ürün Sayısı, Satış, Sipariş, Ciro)
- Önceki döneme göre ciro değişimi kolonu eklenir — yeşil ok yukarı, kırmızı ok aşağı

---

## Sekme 3 — Kategori Analizi

### KPI Kartları — 3 kart

| Kart | İçerik | Ton |
|---|---|---|
| En Yüksek Cirolu Kategori | Kategori adı + ciro | Yeşil |
| En Hızlı Büyüyen Kategori | Önceki döneme göre en çok artan | Yeşil |
| Dikkat: En Çok Düşen Kategori | Önceki döneme göre en çok düşen | Kırmızı |

### Kategori Trendi Bar Chart

- Her kategori için 2 bar yan yana: Önceki dönem (gri) + Bu dönem (mavi)
- Büyüme/küçülme tek bakışta görünür
- Gradyan yok — dönem karşılaştırması renk farkıyla okunur

### Pivot Tablo

- Mevcut haliyle korunur — Kategori × Marka ciro dağılımı
- Hücre rengi yoğunluk göstergesi olarak kalır

---

## Genel Renk Gradyan Kuralı (tüm sayfalarda uygulanır)

- Tek metrik sıralanıyorsa → koyudan açığa gradyan kullanılır
- Koyu = yüksek değer, Açık = düşük değer
- İki farklı metrik yan yana bar olarak gösteriliyorsa → her bar kendi gradyanını taşır
- Bu kural şu sayfalarda uygulanır: Ürünler, Markalar, Kanallar, Dashboard kanal tablosu ROAS sütunu

---

# 6. DÖNÜŞÜM HUNİSİ (Güncellendi)

**Hedef kullanıcı:** E-ticaret Uzmanı (Yönetici arada bakar)
**Amaç:** Müşteriyi nerede kaybediyoruz? Hangi adımda en büyük düşüş var?

---

### KPI Kartları — 3 kart

| Kart | İçerik | Ton |
|---|---|---|
| Genel Dönüşüm Oranı | Oturumdan satın almaya toplam oran | Nötr |
| En Büyük Kayıp Noktası | Adım adı + kayıp yüzdesi | Kırmızı (#DC2626) + ⚠ Dikkat |
| Ödeme Terk Oranı | Ödemeye başlayıp tamamlamayanlar | Kırmızı (#DC2626) + ⚠ Dikkat |

Kartların altında okuma kılavuzu: "Kırmızı adımlar öncelikli iyileştirme noktalarınızı gösterir."

---

### Huni Grafik (düzeltilmiş)

- Her adımın genişliği gerçek kullanıcı sayısıyla orantılı
- Adımlar arası geçiş yüzdesi büyük yazıyla gösterilir
- Renk kodlaması:
  - Kırmızı (#DC2626) = kritik kayıp + ⚠ simge
  - Sarı = orta kayıp
  - Yeşil = iyi geçiş
- En büyük kayıp adımına otomatik etiket: "⚠ En büyük kayıp burada"

---

### Adım Detayları (sağ panel)

- Mevcut liste korunur
- Her adıma renk kodlaması eklenir
- Sayının yanına otomatik yorum:
  - Örn: "Bu adımda kullanıcıların %84.9'u çıkıyor — ürün sayfası içeriği gözden geçirilmeli"

---

### Adım Bazlı Trend (alt — küçük grafik)

- Her adımın geçiş oranı haftalık line chart
- Amaç: "Sepete ekleme oranı bu hafta düştü mü?" sorusunu cevaplar
- **GÜNCELLEME (05.05.2026):** Backend veritabanında huni adımları için günlük tarihsel kırılım verisi olmadığı için bu bölüm *İleriye Bırakıldı*.

---

### Kanal Bazlı Huni (Filtreleme)

- **GÜNCELLEME (05.05.2026):** Ürün olaylarının tutulduğu `agg_product_performance` tablosunda kanal (channel) kolonu bulunmadığı için, kanal kırılımlı huni özelliği *İleriye Bırakıldı*.

---

### Adımlar (sabit, değişmez)

1. Oturum Başlangıcı
2. Ürün Görüntüleme
3. Sepete Ekle
4. Ödeme Başlat
5. Satın Alma
6. Dönüşüm (GA4)

---

## Genel Renk Sistemi (tüm sayfalarda geçerli)

| Anlam | Renk | Kullanım |
|---|---|---|
| Marka | #EE3423 | Buton, aktif sekme, sidebar — veri rengi olarak kullanılmaz |
| Kritik/Uyarı | #DC2626 | Düşüş, kayıp, uyarı kartı — simge + yazı ile desteklenir |
| Orta | Sarı/Amber | Orta performans |
| İyi/Başarı | Yeşil | Yüksek performans |
| Nötr/Bilgi | Mavi | Trafik, genel veri |

**Kritik uyarı kuralı:** Renk tek başına yeterli değil — her kritik uyarıda ⚠ simge + "Dikkat" veya "Kritik" yazısı da eklenir. Böylece marka kırmızısı ile uyarı kırmızısı karıştırılmaz.

---

# 7. MÜŞTERİ SADAKATİ (Güncellendi)

**Hedef kullanıcı:** E-ticaret Uzmanı (Yönetici üst kısma bakar)
**Amaç:** Müşteri geri dönüyor mu? Ne kadar hızlı kaybediyoruz? Geri dönen müşteri ne kadar değerli?

---

### KPI Kartları — 4 kart

| Kart | İçerik | Ton |
|---|---|---|
| Ortalama Retention (Ay+1) | Tüm kohortların ay+1 ortalaması | Renk kodlu |
| Tekrar Alım Geliri | Geri dönen müşterilerden gelen toplam gelir | Yeşil |
| En Sadık Kohort | En yüksek retention oranına sahip ay | Yeşil |
| Dikkat: En Hızlı Kaybedilen | En düşük ay+1 retention'ına sahip kohort | Kırmızı + ⚠ |

Kartların altında okuma kılavuzu: "Ay+1 retention %30'un altındaysa müşteri edinim maliyetiniz geri dönmüyor olabilir."

---

### Grafikler (orta) — yan yana

**Sol — Retention Eğrisi (line chart):**
- Tüm kohortların ortalaması tek çizgi
- X ekseni: Ay farkı, Y ekseni: Retention yüzdesi
- Yanında önceki dönem karşılaştırma çizgisi — "sadakat artıyor mu azalıyor mu"
- Amaç: Yönetici de anlayabilir, sade ve net

**Sağ — Heatmap:**
- Mevcut haliyle korunuyor
- Hücre içine değer yazılmaz
- Hover tooltip: Retention %, Aktif müşteri, Gelir

---

### Insight Şeridi — 3 dinamik kart

- Kartlar kurala göre tetiklenir, veri değişince otomatik güncellenir
- Boş kalmaz — koşul sağlanmıyorsa o kart gizlenir

| Kart | Tetiklenme Koşulu | Ton |
|---|---|---|
| Sadakat Trendi | Önceki döneme göre retention arttıysa | Yeşil |
| Kritik Düşüş Noktası | Ay+1 retention %30 altındaysa | Kırmızı + ⚠ |
| En Değerli Kohort | En yüksek tekrar alım gelirli kohort | Yeşil |

---

### Kohort Gelir Tablosu (alt)

- Mevcut tablo korunuyor
- Müşteri başına ortalama gelir kolonu ekleniyor
- Amaç: "Hangi kohort daha sadık, hangi kohort daha değerli" karşılaştırması

---

### Filtre

- Sadece tarih filtresi — kohort analizi doğası gereği tarih bazlı çalışır
- Kanal/cihaz filtresi şimdilik yok — ileriye bırakıldı

---

### İleriye Bırakılan — Demografik Retention Analizi

> **Fikir:** Müşteri sadakatinin yaş grubu ve cinsiyete göre kırılımı çok değerli — "25-34 yaş kadın müşteri mi daha sadık?" sorusunu cevaplayabilir.
>
> **Veri kaynağı:** `customers` tablosunda `age_group` / `gender` kolonları olması gerekir. Şu an bu kolonlar yok. GA4 demografik verisi alternatif olabilir ama %40-60 "bilinmiyor" sorunu var.
>
> **Ne gösterilecek:**
> - Yaş grubu × Ay+1 retention bar chart
> - Cinsiyet × tekrar alım geliri karşılaştırması
> - En sadık demografik segment KPI kartı
>
> **Yapılması gereken:**
> 1. `customers` tablosuna `age_group` (enum: 18-24, 25-34, 35-44, 45-54, 55+) ve `gender` (enum: M, F, unspecified) ekle
> 2. Seed data güncelle
> 3. Import pipeline'a müşteri demografisi ekle
> 4. Bu sayfaya "Demografiye Göre Retention" bölümü ekle
>
> **Bağımlılık:** customers tablosu şema değişikliği — FAZ 6 veya sonrası.

---

## Genel Filtre Sistemi (tüm sayfalarda geçerli)

### 1. Katman — Tarih yanında hızlı filtreler

Her sayfada en kritik 1-2 filtre tarih filtresinin yanında direkt görünür:

| Sayfa | Hızlı Filtre |
|---|---|
| Dashboard | — |
| Kanallar | Kanal dropdown |
| Kampanyalar | Meta/Google toggle |
| Ürünler | Marka dropdown, Kategori dropdown |
| Trafik | Kanal dropdown |
| Dönüşüm Hunisi | Kanal dropdown |
| Müşteri Sadakati | — |

### 2. Katman — Gelişmiş filtre paneli

- Mevcut "Filtreler Açık" panel yapısı korunuyor
- Her sayfada panel içeriği sayfaya göre değişiyor — anlamsız filtreler görünmüyor

| Sayfa | Panel Filtreleri |
|---|---|
| Dashboard | Kanallar, Cihazlar |
| Kanallar | Kanallar |
| Kampanyalar | Kampanyalar, Gelir/ROAS/Sipariş Min-Max |
| Ürünler | Marka, Kategori, Gelir Min-Max |
| Trafik | Kanallar, Cihazlar, Şehirler |
| Dönüşüm Hunisi | Kanallar, Cihazlar |
| Müşteri Sadakati | — |

---

# 8. IMPORT (Veri İçe Aktarma)

**Hedef kullanıcı:** Admin / Yönetici
**Amaç:** Sisteme dışarıdan veri aktarma — CSV/XLSX yükleme ve API bağlantısı

---

### Dosya Yükle Sekmesi — Güncellenmiş Akış

Mevcut 4 adım → 6 adıma çıkarılıyor:

1. Hedef tablo seç
2. Dosyayı yükle (CSV, XLSX, JSON — max 50MB)
3. **Sütun eşleştirme** — CSV sütunları ile DB alanları eşleştirilir, sistem otomatik tahmin eder, kullanıcı onaylar veya düzeltir
4. **Kanal mapping önizleme** — GA4 verisi yükleniyorsa source/medium → channel_group dönüşümü gösterilir, kullanıcı onaylar
5. Önizle — ilk 10 satır kontrol
6. Onayla — tüm veri DB'ye yazılır, KPI güncellenir

### API Bağla Sekmesi

- Emoji ikonlar → lucide-react ikonlarıyla değiştirilecek
- "Bağlı Değil" durumu kırmızı yerine → gri veya amber/turuncu olacak (marka kırmızısıyla karışmasın)
- Mevcut yapı korunuyor

### Kontrol Edilecekler

- [x] Import sırasında channel_mapping tablosu kullanılıyor mu? — Claude Code kontrol edecek
- [x] Demografik veri (yaş, cinsiyet) customers tablosunda var mı? — kontrol ettir, varsa Segmentler'e ekle

---

# 9. SEGMENTLER

**Hedef kullanıcı:** E-ticaret Uzmanı / Pazarlama
**Amaç:** Müşteri grubu tanımla, o grubun KPI'larını gör

**Temel karar (FAZ 7):** Segmentler "filtre kısayolu" değil, müşteri analiz aracıdır.
Segment = kural seti + o kuralın ürettiği müşteri grubunun metrikleri.
Görünümler sayfası filtre kısayollarını karşılar; Segmentler müşteri analizini karşılar.

---

### Segment Kriterleri (mevcut, tamamlandı)

| Kriter | Grup |
|---|---|
| Kanal, Kampanya, Şehir | Sipariş Kriterleri |
| Kategori, Marka | Ürün Kriterleri |
| Yaş Grubu, Cinsiyet | Demografik Kriterler |
| Min. Sipariş, Min. Harcama, Son X Gün | Davranışsal Kriterler |

---

### Segment Detay Paneli (FAZ 7'de eklenecek)

Segment kartına tıklanınca açılır. Gösterir:

| Metrik | Kaynak |
|---|---|
| Müşteri Sayısı | orders + customers JOIN |
| Toplam Ciro | orders.net_revenue SUM |
| Ortalama Sepet (AOV) | net_revenue / sipariş COUNT |
| Sipariş Sayısı | orders COUNT |
| Top 3 Kategori | order_items JOIN products GROUP BY |
| Kanal Dağılımı (%) | orders.channel GROUP BY |

Backend: `GET /api/v1/segments/:id/analytics`
Frontend: Kart tıklanınca aşağıya genişleme paneli açılır.

---

### "Filtre Olarak Uygula" Davranışı (FAZ 7'de düzeltilecek)

Sadece uygulanabilir kriterler global filtreye geçer (kanal / kampanya / şehir).
Uygulanamayan kriterler (yaş, marka, kategori, min sipariş) için uyarı badge'i:
"Bu segmentin 4 kriteri dashboard filtrelerine uygulanamaz."

---

# 10. GÖRÜNÜMLER

**Hedef kullanıcı:** Tüm roller
**Amaç:** Kaydedilmiş filtre kombinasyonlarını listeleme ve tekrar uygulama

### Kararlar (FAZ 8'de iyileştirilecek)

- Tarih aralığını kart başlığı altında belirgin göster — chip değil, "01 Oca – 31 Mar 2025" formatı
- "Varsayılan Yap" butonu ekle — `PUT /api/v1/views/:id/default` endpoint gerekiyor
- "Yükle" sadece filtreleri uygulasın, otomatik Dashboard yönlendirmesi kaldırılsın
- "Dashboard'a Git" ayrı link butonu olsun
- Boş durum mesajı mevcut ve açıklayıcı — korunuyor

---

# 11. EXPORT (Veri Dışa Aktarma)

**Hedef kullanıcı:** Tüm roller
**Amaç:** KPI ve aggregation tablolarını Excel formatında indir

### Kararlar
- Emoji ikonlar → lucide-react ikonlarıyla değiştirilecek
- Kart yapısı ve içerik korunuyor
- Tarih filtresi mevcut ve çalışıyor
- Mevcut raporlar yeterli: Günlük Trafik KPI, Günlük Reklam KPI, Günlük Satış KPI, Kanal Performansı, Kampanya Performansı, Ürün Performansı, Kohort Tutma

---

# 12. LOGLAR

**Hedef kullanıcı:** Admin
**Amaç:** Sistem işlemleri ve API istek geçmişi takibi

### Kararlar
- Mevcut yapı iyi — Denetim Logları + API Logları sekme yapısı korunuyor
- Değişiklik yok

---

## Genel İkon Kuralı (tüm sayfalarda)

- Emoji kullanımı yasak — hiçbir sayfada emoji olmayacak
- Tüm ikonlar lucide-react kütüphanesinden seçilecek
- İkon seçimi bağlamsal olacak — süs değil, anlam taşıyacak

---

## KONTROL EDİLECEKLER — Güncel Liste

- [x] KPI kartlarındaki "Önceki" etiketi — seçili filtreye göre dinamik mi?
- [x] Dashboard Kanal Performansı tablosunda ROAS kolonu veri gelmiyor — araştırılacak
- [x] Tüm kanalların CVR'ı %0.8 görünüyor — dummy veri hatası mı?
- [x] Import sırasında channel_mapping tablosu kullanılıyor mu?
- [x] Demografik veri (yaş, cinsiyet) customers tablosunda var mı?
- [x] Kanal mapping adımı import akışına eklendi mi?

---

# UYGULAMA FAZLARI

Her faz sonunda build testi + görsel onay zorunlu. Geçmeden bir sonraki faza başlanmaz.

---

## FAZ 1 — Dashboard + Kanallar + Kampanyalar

### Dashboard
- [x] Kanal Dağılımı Donut kaldır
- [x] Gelir & Gider Trendi line chart ekle (ciro + harcama, iki eksen)
- [x] Sipariş Adedi Trendi line chart ekle
- [x] Insight Şeridi ekle (3 dinamik kart)
- [x] ROAS kartına Meta/Google kırılımı + mini trend çizgisi ekle
- [x] "Önceki" etiketi dinamik yap — "Önceki Çeyrek / Önceki Ay" şeklinde
- [x] ROAS tablo verisi kontrol et, veri geliyorsa düzelt

### Kanallar
- [x] Ciro vs Harcama yatay bar kaldır
- [x] Donut chart ortasına toplam gelir yaz
- [x] Scatter plot ekle (ücretli kanallar — X: Harcama, Y: ROAS, baloncuk: Ciro, 5x referans çizgisi)
- [x] Organik kanallar bar chart ekle (Oturum / CVR / Gelir)
- [x] 4 KPI kartı ekle

### Kampanyalar
- [x] Harcama vs Ciro yatay bar kaldır
- [x] Scatter plot ekle (X: Harcama, Y: ROAS, baloncuk: Ciro, 5x referans çizgisi)
- [x] Seçili kampanya ROAS trendi ekle (kampanya seçilince açılır)
- [x] Platform kartlarına CPC ve Kampanya Sayısı ekle
- [x] Tablo ROAS renk kodlaması ekle

### Faz 1 Test Kriterleri
- [x] `npm run build` hatasız geçmeli
- [x] Dashboard'da donut yok, 2 grafik + insight şeridi var
- [x] Kanallar scatter plot çalışıyor, hover tooltip açılıyor
- [x] Kampanyalar scatter'da kampanyaya tıklayınca trend açılıyor
- [x] "Önceki" etiketi filtre değişince güncelleniyor

---

## FAZ 2 — Ürünler + Trafik

### Ürünler
- [x] Ürünler sekmesi: 4 KPI kartı ekle
- [x] Top 10 bar chart güncelle — 2 bar yan yana, gradyan renk
- [x] Tablo: Görüntüleme→Dönüşüm oranı kolonu + renk kodu ekle
- [x] Tablo: Sepet terk uyarısı ⚠ işareti ekle
- [x] Markalar sekmesi: 3 KPI kartı ekle
- [x] Markalar bar chart güncelle — Toplam Ciro + Ürün Başına Ortalama Ciro, gradyan
- [x] Markalar tablosuna önceki dönem değişimi kolonu ekle
- [x] Kategori sekmesi: 3 KPI kartı ekle
- [x] Kategori trendi bar chart ekle (önceki dönem gri, bu dönem mavi)

### Trafik
- [x] Benzersiz Kullanıcı kartı kaldır
- [x] Sayfa Başı Süre + Sayfa/Oturum kartı ekle
- [x] Kartlara eşik uyarıları ekle (⚠ Yüksek Çıkış vb.)
- [x] Kartların altına okuma kılavuzu ekle
- [x] Oturum + Kullanıcı çizgisi → Oturum + Bounce Rate ikili grafiğe çevir
- [x] Kanal bazlı bar: Oturum / Bounce Rate / CVR üçlü bar yap
- [x] Bounce rate yüksek kanalın barı turuncu/kırmızı ton alsın

### Faz 2 Test Kriterleri
- [x] `npm run build` hatasız geçmeli
- [x] Ürünler tablosunda ⚠ işareti sepet terk durumunda görünüyor
- [x] Gradyan renkler doğru çalışıyor — koyu yüksek, açık düşük
- [x] Trafik grafiğinde bounce rate ikinci eksen olarak çalışıyor

---

## FAZ 3 — Dönüşüm Hunisi + Müşteri Sadakati

### Dönüşüm Hunisi
- [x] Sivri ok grafiği kaldır
- [x] Gerçek oranlı huni grafik ekle — her adım genişliği kullanıcı sayısıyla orantılı
- [x] Adımlar arası kayıp yüzdesi büyük yazıyla ekle
- [x] Renk kodlaması: kırmızı kritik, sarı orta, yeşil iyi
- [x] En büyük kayıp adımına "⚠ En büyük kayıp burada" etiketi
- [x] 3 KPI kartı ekle
- [x] Adım Detayları paneline renk kodu + otomatik yorum ekle
- [x] Adım Bazlı Trend line chart ekle (alt kısım)

### Müşteri Sadakati
- [x] 4 KPI kartı ekle
- [x] Retention eğrisi line chart ekle (sol — ortalama + önceki dönem karşılaştırması)
- [x] Heatmap mevcut haliyle korunuyor
- [x] Insight şeridi ekle (3 dinamik kart)
- [x] Tabloya müşteri başına ortalama gelir kolonu ekle

### Faz 3 Test Kriterleri
- [x] `npm run build` hatasız geçmeli
- [x] Huni grafiği oranlı çalışıyor — oturum çok geniş, satın alma çok ince
- [x] En büyük kayıp etiketi doğru adımda görünüyor
- [x] Retention eğrisi önceki dönemle karşılaştırmalı çalışıyor
- [x] Insight kartları dinamik — veri değişince güncelleniyor

---

## FAZ 3.5 — Filtre Sistemi (Kökten Düzeltme)

> **Arka plan:** Cihaz/şehir filtreleri SQL hatası veriyordu (kpi_daily_traffic'te bu sütunlar yok).
> Kanal filtresi gelir/sipariş kartını etkilemiyordu (kpi_daily_sales'te kanal boyutu yok).
> FilterPanel tüm sayfalarda aynıydı — anlamsız filtreler de görünüyordu.

### Hangi sayfada hangi filtreler

| Sayfa | Tarih | Kanal | Kampanya | Cihaz | Şehir | Gelişmiş |
|---|---|---|---|---|---|---|
| Dashboard | ✅ | ✅ | — | — | — | — |
| Kanallar | ✅ | — | — | — | — | ✅ ciro/roas/sipariş |
| Kampanyalar | ✅ | — | ✅ | — | — | ✅ ciro/roas |
| Ürünler | ✅ | — | — | — | — | — |
| Trafik | ✅ | ✅ | — | ✅ | ✅ | — |
| Dönüşüm Hunisi | ✅ | — | — | — | — | — |
| Müşteri Sadakati | ✅ | — | — | — | — | — |
| Diğerleri | ✅ | — | — | — | — | — |

> Kanallar sayfasında kanal dropdown yok — cross-filter donut/scatter tıklamayla zaten çalışıyor.
> Cihaz/Şehir filtreleri sadece traffic metriklerini etkiler (gelir/sipariş etkilenmez — mimari kısıt).

### Backend Yapılacaklar

- [x] `kpi.js` — device/city koşullarını kpi_daily_traffic sorgusundan kaldır (SQL hatası düzelt)
- [x] `kpi.js` — channel filtresi aktifken gelir/sipariş `agg_channel_performance`'dan çek (`kpi_daily_sales` yerine)
- [x] `kpi.js` — device/city filtresi aktifken traffic metriklerini `ga4_traffic` ham tablosundan sorgula
- [x] `dashboard.js` `getTrend` — device/city aktifken `ga4_traffic`'ten günlük trend döndür

### Frontend Yapılacaklar

- [x] `FilterPanel.jsx` — `show` prop ekle: her sayfa hangi filtrelerin görüneceğini belirtir
- [x] `Dashboard/index.jsx` — `show={['date','channel']}` geç
- [x] `Channels/index.jsx` — `show={['date','advanced']}` geç (kanal dropdown kaldır)
- [x] `Campaigns/index.jsx` — `show={['date','campaign','advanced']}` geç
- [x] `Traffic/index.jsx` — `show={['date','channel','device','city']}` geç
- [x] `Funnel/index.jsx` — `show={['date']}` geç
- [x] `Cohort/index.jsx` — `show={['date']}` geç
- [x] Diğer sayfalar — `show={['date']}` geç

### İleriye Bırakılanlar (Bu fazda yapılmayacak)

| Madde | Sebep |
|---|---|
| Ürünler sayfası Marka/Kategori filtresi | Backend endpoint + frontend birlikte — FAZ 4'te |
| Conversion aralığı gelişmiş filtresi | Düşük öncelik |
| Kampanya sayfası Platform toggle (Meta/Google) | FAZ 4'te küçük eklenti olarak |

### Faz 3.5 Test Kriterleri

- [x] `npm run build` hatasız geçmeli
- [x] Device/city filtresi seçince uygulama donmuyor (SQL hatası yok)
- [x] Trafik sayfasında cihaz/şehir filtresi oturum/bounce kartlarını güncelliyor
- [x] Dashboard'da kanal filtresi seçince gelir kartı da güncellenmiyor değil — agg_channel_performance'dan geliyor
- [x] Her sayfada sadece o sayfaya anlamlı filtreler görünüyor
- [x] Tarih filtresi her sayfada hâlâ çalışıyor

---

## FAZ 4 — Import + Segmentler + Görünümler + Export + Loglar

### Import
- [x] Import akışına Sütun Eşleştirme adımı ekle (adım 2)
- [x] Import akışına Kanal Mapping Önizleme adımı ekle (adım 3)
- [x] API Bağla sekmesindeki emojileri SVG ikonlarıyla değiştir
- [x] "Bağlı Değil" rengi kırmızıdan amber'e çevir
- [x] channel_mapping tablosunun import sırasında kullanıldığı doğrulandı

### Segmentler
- [x] Segment oluşturma formuna yeni kriterler ekle: Sipariş sayısı, Toplam harcama, Son sipariş tarihi, Kategori, Marka
- [x] Demografik veri DB'de var — Yaş + Cinsiyet kriterleri eklendi
- [x] Çoklu kriter kombinasyonu backend'de HAVING + subquery ile destekleniyor

### Export
- [x] Kart ikonlarındaki emojileri SVG ikonlarıyla değiştir
- [x] Download butonu — spinner / checkmark / download SVG ikonları eklendi

### Backend
- [x] GET /products/category-list endpoint eklendi

### Faz 4 Test Kriterleri
- [x] `npm run build` hatasız geçiyor
- [x] Import akışı 4 adım tarayıcıda doğrulanacak (dosya yükle → sütun eşleştirme → kanal mapping → önizle)
- [x] Sütun eşleştirme tablosu CSV yüklenince görünüyor mu?
- [x] Kanal mapping adımı orders/ga4_traffic için tablo, diğerleri için "geçerli değil" mesajı gösteriyor mu?
- [x] Segment formunda kategori/marka/yaş/cinsiyet dropdown'ları doluyor mu?
- [x] Segment preview yeni kriterlerde doğru sayı dönüyor mu?
- [x] Hiçbir sayfada emoji yok

---

## FAZ 5 — Ayarlar + Auth Akışı (Kullanıcı Yönetimi + Rol Sistemi + Davet + Şifre)

---

### Şifre & Kimlik Doğrulama Mimarisi

**Temel felsefe: Admin hiçbir zaman kullanıcının şifresini bilmez.**

**Kullanıcı Ekleme Akışı (Admin tarafı):**
1. Admin "Kullanıcı Ekle" formuna e-posta + rol seçer, gönderir
2. Backend: `users` tablosuna kayıt oluşturur (şifre henüz yok, `status: pending`)
3. Backend: `password_reset_tokens` tablosuna token üretir (24 saat geçerli, tek kullanım)
4. Sistem kullanıcıya "Hesabınız oluşturuldu, şifrenizi belirleyin" e-postası gönderir
5. Kullanıcı linke tıklar → `/setup-password/:token` sayfası açılır
6. Kullanıcı şifresini belirler → token geçersiz olur, `users.status: active` olur
7. Kullanıcı artık giriş yapabilir

**Şifremi Unuttum Akışı (Login sayfası):**
1. Login sayfasında "Şifremi Unuttum" linki
2. E-posta girer, gönderir
3. Backend: yeni reset token üretir (1 saat geçerli), e-posta gönderir
4. Kullanıcı linke tıklar → `/reset-password/:token` sayfası
5. Yeni şifre belirler → token geçersiz olur

**Güvenlik kuralları:**
- Token: kriptografik random (32 byte hex), veritabanında hash'li saklanır
- Token tek kullanımlık ve süreli (setup: 24h, reset: 1h)
- Kullanılmış token geçersiz
- E-posta servisi: nodemailer + SMTP (`.env`'de yapılandırılır)
- Login'de brute force koruması: 5 başarısız girişte 15 dakika bekleme

---

### Backend Yapılacaklar

- [x] `password_reset_tokens` tablosu oluştur (token_hash, user_id, type, expires_at, used_at)
- [x] `users` tablosuna `status` kolonu ekle (pending / active / disabled)
- [x] `POST /auth/invite` — admin kullanıcı davet eder, e-posta gönderir
- [x] `POST /auth/setup-password` — token + yeni şifre → hesap aktif eder
- [x] `POST /auth/forgot-password` — e-posta alır, reset token gönderir
- [x] `POST /auth/reset-password` — token + yeni şifre → şifreyi günceller
- [x] E-posta şablonları: davet maili + şifre sıfırlama maili (Türkçe, sade)
- [x] Nodemailer konfigürasyonu `.env`'e ekle (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM)
- [x] Brute force koruması: `login_attempts` veya rate limiter middleware
- [x] `GET /users` — kullanıcı listesi (admin only)
- [x] `PUT /users/:id/role` — rol değiştirme (admin only)
- [x] `DELETE /users/:id` — kullanıcı devre dışı bırakma, silme yok (audit log bozulur)

### Frontend Yapılacaklar

**Login sayfası:**
- [x] "Şifremi Unuttum" linki ekle
- [x] Forgot password formu (e-posta giriş adımı)
- [x] Başarı mesajı: "E-posta adresinize gönderildi, 1 saat içinde kullanın"

**Yeni sayfalar:**
- [x] `/setup-password/:token` — ilk şifre kurulum sayfası
- [x] `/reset-password/:token` — şifre yenileme sayfası
- [x] Token geçersizse: "Bu link süresi dolmuş veya kullanılmış" sayfası

**Ayarlar — Genel tab:**
- [x] Profil düzenleme — ad soyad kaydedilebilir hale getir
- [x] Şifre değiştirme formu (mevcut şifre + yeni şifre + onay)

**Ayarlar — Uygulama İçi Bildirimler (Header Bell):**
- [x] Eski e-posta tercihleri tablosu/sekmesi kaldırıldı
- [x] Uygulama içi (In-App) bildirim `notifications` tablosu kuruldu
- [x] Header'a Bell ikonu, okunmamış sayacı ve dropdown listesi eklendi
- [x] Import işlemleri ve Yeni Davetlerde admin'e otomatik bildirim düşmesi sağlandı
**Ayarlar — Kullanıcı Yönetimi tab (sadece admin):**
- [x] Kullanıcı listesi: isim, e-posta, rol, durum (aktif/pending/devre dışı)
- [x] "Kullanıcı Davet Et" butonu → modal (e-posta + rol seç)
- [x] Davet gönderilince "Davet gönderildi, linki açmalarını bekleyin" mesajı
- [x] Rol değiştirme — inline dropdown
- [x] Kullanıcı devre dışı bırakma (sil değil, durdur)
- [x] Bekleyen davetler için "Daveti Yenile" butonu (yeni token gönderir)

**Ayarlar — Rol & İzinler tab (sadece admin):**
- [x] Rol listesi — dinamik (DB'den çekilir)
- [x] Sayfa bazlı erişim toggle matrisi (Görüntüle/Oluştur/Sil/Export)
- [x] Yeni rol oluşturma modal'ı
- [x] Sistem rolleri (admin/viewer) readonly badge ile göster

### Faz 5 Test Kriterleri
- [x] `npm run build` hatasız geçmeli
- [x] Admin yeni kullanıcı ekleyince e-posta gönderiliyor (veya konsola log basılıyor dev'de)
- [x] `/setup-password/:token` sayfası çalışıyor — şifre kaydediliyor, token geçersiz oluyor
- [x] `/reset-password/:token` şifremi unuttum akışı çalışıyor
- [x] Süresi dolmuş token hata mesajı gösteriyor
- [x] Admin rol değiştirince kullanıcı bir sonraki girişte yeni rol ile çalışıyor
- [x] Viewer rolü Ayarlar → Kullanıcı Yönetimi tab'ını görmüyor
- [x] Şifre değiştirme formu çalışıyor
- [x] In-App bildirimleri başarıyla çekiliyor ve Header'daki Bell ikonu okunmamış sayısını (badge) doğru gösteriyor
- [x] Bildirimler dropdown üzerinden tıklandığında okundu olarak işaretleniyor ve okunmamış sayısı güncelleniyor
- [x] Tümünü okundu işaretle (Mark all as read) butonu çalışıyor
- [x] Mail logosu CID (embedded) olarak eklendi, Gmail uyumluluğu sağlandı (Fix)

---

## FAZ 6 — Rol & Yetki Sistemi (Dinamik RBAC)

### Mimari Karar

DB'ye 2 yeni tablo:
- `roles` — id, name, display_name, description, is_system, created_at
- `role_page_permissions` — role_id, page_key, can_view, can_create, can_delete, can_export

`users.role` ENUM → VARCHAR olarak değiştirilir.

Sistem rolleri (silinemez, izin değiştirilemez): `admin` (tam yetki), `viewer` (sadece analytics view)
Varsayılan özel roller (admin yönetir): `marketing`, `ecommerce`, `manager`

### Sayfa & Aksiyon Matrisi

| Sayfa | view | create | delete | export |
|---|---|---|---|---|
| Dashboard–Cohort (7 analytics) | ✓ | — | — | — |
| Import | ✓ | ✓ | — | — |
| Segmentler | ✓ | ✓ | ✓ | — |
| Görünümler | ✓ | ✓ | ✓ | — |
| Export | ✓ | — | — | ✓ |
| Loglar | ✓ | — | — | — |
| Ayarlar | ✓ | — | — | — |
| Kullanıcı Yönetimi | ✓ | ✓ | ✓ | — |

### Backend Yapılacaklar

- [x] DB migration: `roles` + `role_page_permissions` tabloları oluştur
- [x] Seed: sistem rolleri (admin/viewer) + varsayılan özel roller (marketing/ecommerce/manager) ekle
- [x] `users.role` ENUM → VARCHAR migration
- [x] `requirePermission(page, action)` middleware ekle — in-memory cache ile
- [x] `GET /api/v1/auth/me/permissions` endpoint — login sonrası frontend çeker
- [x] `GET /api/v1/roles` — rol listesi (admin only)
- [x] `POST /api/v1/roles` — yeni rol oluştur (admin only)
- [x] `PUT /api/v1/roles/:id` — rol display_name/description güncelle (admin only, non-system)
- [x] `DELETE /api/v1/roles/:id` — rol sil (admin only, non-system, kullanıcısı yoksa)
- [x] `PUT /api/v1/roles/:id/permissions` — rol izinlerini güncelle (admin only, non-system)
- [x] Login response'una permissions objesi ekle
- [x] Mevcut `requireRole(...)` çağrılarını `requirePermission(...)` ile değiştir

### Frontend Yapılacaklar

- [x] `useAuth()` hook'una `can(page, action)` fonksiyonu ekle
- [x] Login response permissions → AuthContext'e + localStorage'a yaz
- [x] `ProtectedRoute` — `page` prop ekle, `can(page, 'view')` ile yönlendir
- [x] `App.jsx` — her route'a `page` prop geç
- [x] `Sidebar.jsx` — `can(page, 'view')` false olanları gizle
- [x] Ayarlar — "Rol & İzinler" tab ekle (sadece admin görsün)
- [x] Rol & İzinler tab: toggle matrisi (satır=rol, sütun=sayfa+aksiyon), gruplu (Analitik/Araçlar/Sistem)
- [x] Yeni rol oluşturma modal'ı
- [x] Sistem rolleri (admin/viewer) readonly kilidi ile göster
- [x] Genel Ayarlar — isim alanı inline edit (Değiştir/Kaydet/İptal pattern)
- [x] Genel Ayarlar — şifre alanlarına göz ikonu (göster/gizle)
- [x] Genel Ayarlar — rol etiketi Admin/Viewer (DB ile tutarlı)
- [x] Genel Ayarlar — tarih tercihi auto-save, gereksiz buton kaldırıldı

### Faz 6 Test Kriterleri (Tamamlandı - 2026-05-06)

- [x] `npm run build` hatasız geçmeli
- [x] Viewer /import'a gitmeye çalışınca Dashboard'a yönlendiriliyor
- [x] Viewer Sidebar'da Import/Loglar/Ayarlar görünmüyor
- [x] Admin Ayarlar > Rol & İzinler tab'ı görüyor, viewer görmüyor
- [x] Admin yeni rol oluşturup sayfa izni verebiliyor
- [x] O rolle login olan kullanıcı sadece izin verilen sayfaları görüyor
- [x] Sistem rolleri (admin/viewer) Rol & İzinler'de readonly
- [x] Davet modalı ve kullanıcı tablosu DB'deki rolleri dinamik çeker (Fix)

---

## FAZ 7 — Segmentler Yeniden Tasarım

### Backend Yapılacaklar

- [x] `GET /api/v1/segments/:id/analytics` endpoint ekle
  - Döner: müşteri_sayısı, sipariş_sayısı, toplam_ciro, ort_sepet, top3_kategori[], kanal_dağılımı{}
  - Segment kurallarını orders + customers JOIN ile dinamik WHERE/HAVING olarak uygular

### Frontend Yapılacaklar

- [x] Segment kartına tıklanınca analytics detay paneli açılır (aşağıya genişleme)
- [x] Detay paneli: ciro, AOV, müşteri/sipariş sayısı, top 3 kategori chip'leri, kanal dağılımı mini bar
- [x] Kart üzerinde segment boyutunu göster — lazy load (kart render'ında arka planda çeker)
- [x] "Filtre Olarak Uygula" — uygulanamayan kriterler için uyarı badge'i
- [x] Kriter gruplarını renk/ikon ile ayırt et (sipariş=mavi, ürün=yeşil, demografik=mor, davranışsal=turuncu)
- [x] Üst bant: toplam segment sayısı + arama input'u

### Faz 7 Test Kriterleri

- [x] `npm run build` hatasız geçmeli
- [x] Segment kartına tıklayınca analytics paneli açılıyor
- [x] Ciro/AOV/müşteri/sipariş sayısı doğru geliyor
- [x] "Filtre Olarak Uygula" uygulanamayan kriterler için uyarı gösteriyor
- [x] Kart üzerinde müşteri/sipariş sayısı görünüyor

---

## FAZ 8 — Görünümler İyileştirme + Sistem Sorunları

### Görünümler

- [x] Tarih aralığını kart başlığı altında belirgin göster (chip değil)
- [x] "Varsayılan Yap" butonu — `PUT /api/v1/views/:id/default` endpoint ekle
- [x] "Yükle" otomatik yönlendirmeyi kaldır, sadece filtre uygulasın
- [x] "Dashboard'a Git" ayrı link butonu ekle

### Sistem Sorunları

- [x] Kanal filtresi tooltip: ROAS/Harcama kartlarına "Platform bazlı, kanal filtresinden etkilenmez" info ikonu
- [x] Q1 2025 yeni müşteri cirosu = 0 araştır (seed verisi mi, bug mu?) — Veri var, bug yok: kpi_daily_sales'ta 4.88M TL kayıtlı
- [x] JWT 7d → 8h güncelle (`.env.example` + `env.js`)

### Faz 8 Test Kriterleri

- [ ] `npm run build` hatasız geçmeli
- [x] Görünüm kartında tarih aralığı belirgin görünüyor
- [x] "Varsayılan Yap" çalışıyor, is_default DB'ye yazılıyor
- [x] "Yükle" sonrası otomatik yönlendirme yok
- [x] Kanal filtresi aktifken ROAS kartında info tooltip görünüyor

---

## FAZ 9 — UI/UX Polish

### Dashboard

- [ ] Hero metric: Toplam Ciro, Sipariş Adedi, Dönüşüm Oranı — 3 büyük kart sayfanın en üstüne taşı
- [ ] Aktif filtre badge: FilterPanel'de kaç filtre aktif olduğunu göster

### Sidebar

- [ ] Collapse toggle ekle — dar mod: sadece ikonlar görünür, genişliği küçülür
- [ ] Tercih localStorage'da saklansın

### KPI Kartları

- [ ] Δ mutlak fark ekle (örn: "+₺124K önceki döneme göre")
- [ ] Önceki dönem değerini küçük font ile kartın altında göster

### Grafikler & Tablolar

- [ ] Grafik renk sırası düzelt: `#2E90FA → #12B76A → #F79009 → #7A5AF8 → #221F1F → #EE3423` — kırmızı son sıra
- [ ] DataTable'a kolon gizle/göster butonu ekle

### Faz 9 Test Kriterleri

- [ ] `npm run build` hatasız geçmeli
- [ ] Dashboard 3 hero metric en üstte görünüyor
- [ ] Sidebar collapse çalışıyor, tercih sayfa yenilemede korunuyor
- [ ] Aktif filtre badge sayısı doğru
- [ ] Grafiklerde kırmızı renk son sırada

---

## FAZ 10 — Profil Layout, Export Yenileme, Ürünler SKU, Import İyileştirme

> **Onaylandı: 2026-05-10.** Adım adım uygulanır — her adım test edilmeden bir sonrakine geçilmez.
> **7 adım:** Adım 1-3 tamamlandı. Adım 4: profil iki panel. Adım 5 (A-D): export kapsamlı yenileme. Adım 6: SKU. Adım 7: import.

---

### ADIM 1 — DB Migration (Profil Alanları)

**Kapsam:** `users` tablosuna 4 yeni kolon eklenir.

| Kolon | Tip | Açıklama |
|---|---|---|
| `first_name` | VARCHAR(100) NULL | Ad (ayrı alan) |
| `last_name` | VARCHAR(100) NULL | Soyad (ayrı alan) |
| `phone` | VARCHAR(30) NULL | Telefon, opsiyonel |
| `job_title` | VARCHAR(100) NULL | Unvan/Pozisyon, opsiyonel |

- `full_name` korunur — e-posta şablonları, audit log, token akışı bunu kullanıyor
- Migration sırasında mevcut `full_name` ilk boşluktan `first_name`/`last_name`'e bölünür
- Kayıt sırasında `full_name = first_name + ' ' + last_name` olarak güncellenir

**Test Kriterleri — Adım 1:**
- [ ] Migration hatasız çalışıyor
- [ ] Mevcut kullanıcıların `first_name`/`last_name` doğru bölünmüş
- [ ] `full_name` bozulmamış

---

### ADIM 2 — Backend API Güncellemesi (Profil)

**Kapsam:** Model ve controller güncellenir.

- [ ] `user.js` model → `update()` fonksiyonu `firstName`, `lastName`, `phone`, `jobTitle` kabul eder; `full_name` otomatik güncellenir
- [ ] `user.js` model → `findById()` yeni alanları döner
- [ ] `authController.js` → `updateMe()` yeni alanları kabul eder
- [ ] `authController.js` → `me()` yeni alanları response'a ekler

**Test Kriterleri — Adım 2:**
- [ ] `PUT /auth/me` ile `firstName`, `lastName`, `phone`, `jobTitle` gönderilebiliyor
- [ ] `GET /auth/me` yeni alanları döndürüyor
- [ ] `full_name` otomatik güncelleniyor (`firstName + ' ' + lastName`)

---

### ADIM 3 — Frontend Profil Yeniden Tasarımı

**Kapsam:** `GeneralSettings.jsx` baştan yazılır. 4 bölüm:

**Bölüm A — Profil Özet Kartı (read-only, sayfanın en üstü)**
- Monogram avatar: initials (Ad + Soyadın baş harfleri), role göre renk
- Ad Soyad büyük font, altında `job_title`
- E-posta, Son giriş tarihi (human-readable)
- Rol badge — doğru renkle:
  - Admin: `brand-light` arka plan + `brand` yazı
  - Marketing / E-ticaret / Manager: açık mavi arka plan + koyu mavi yazı
  - Viewer: `border-light` arka plan + `text-muted` yazı
- `var(--color-info-bg)` bug düzeltilir

**Bölüm B — Kişisel Bilgiler (form, düzenlenebilir)**
- Ad (first_name) + Soyad (last_name) → yan yana
- Telefon (opsiyonel)
- Unvan / Pozisyon (opsiyonel)
- "Değişiklikleri Kaydet" tek butonu — değişiklik yokken disabled

**Bölüm C — Hesap Bilgileri (read-only)**
- E-posta
- Rol (badge)
- Hesap Durumu (Aktif / Davetli / Askıya Alındı)
- Üyelik tarihi

**Bölüm D — Tercihler**
- Karanlık Mod toggle (mevcut)
- Varsayılan Tarih Aralığı (mevcut)
- ROAS Uyarı Bildirimi toggle (localStorage)
- Import Sonuç Bildirimi toggle (localStorage)
- "Bu tarayıcıda saklanır" açıklama notu

**Şifre Değiştir section:** mevcut haliyle korunuyor.

**Test Kriterleri — Adım 3:**
- [ ] `npm run build` hatasız geçmeli
- [ ] Profil özet kartı doğru bilgileri gösteriyor
- [ ] Monogram doğru harfleri gösteriyor
- [ ] Rol badge rengi role göre doğru
- [ ] Ad/Soyad ayrı alanda düzenlenebiliyor, kayıt çalışıyor
- [ ] `full_name` değişiklikten sonra header/notification'da güncelleniyor
- [ ] Telefon ve unvan opsiyonel — boş bırakılabilir
- [ ] Bildirim toggle'ları localStorage'a yazıyor/okuyor

---

### ADIM 4 — Profil Sayfası İki Panel Layout

**Kapsam:** `GeneralSettings.jsx` tek sütun → iki panel düzenine geçirilir. İçerik değişmez, sadece yerleşim değişir.

**Sol Panel (sticky, yaklaşık 1/3 genişlik):**
- Profil Özet Kartı (Adım 3'te yapılan bölüm A) — salt okunur
- Kullanıcı sayfayı kaydırırken sol panel sabit kalır (`sticky top-6`)
- Kartın altına küçük bir "Hesap Bilgileri" özet şeridi: rol + üyelik tarihi

**Sağ Panel (kaydırılabilir, yaklaşık 2/3 genişlik):**
- Kişisel Bilgiler formu (Bölüm B)
- Hesap Bilgileri (Bölüm C)
- Görünüm + Bildirim Tercihleri (Bölüm D)
- Şifre Değiştir (Bölüm E)
- Bölümler arası `border-t border-border` ayraç

**Layout yapısı:**
```
<div class="flex gap-6">
  <aside class="w-72 flex-shrink-0 sticky top-6 self-start"> ← Sol
  <div class="flex-1 space-y-6"> ← Sağ
```

- [ ] `GeneralSettings.jsx` — iki sütunlu flex layout'a geç
- [ ] Sol panel: Profil Özet Kartı + küçük Hesap Özeti şeridi
- [ ] Sağ panel: Form bölümleri + ayraçlar
- [ ] Responsive: `md:flex-row flex-col` (mobilde tek sütun)

**Test Kriterleri — Adım 4:**
- [ ] `npm run build` hatasız geçmeli
- [ ] Masaüstünde sol-sağ iki panel görünüyor
- [ ] Sol panel scroll'da sabit kalıyor
- [ ] Mobil (< md) tek sütun görünüyor

---

### ADIM 5 — Export Kapsamlı Yenileme

**Kapsam:** Tüm analitik sayfalara filtre-bilinçli Excel çıktısı + Export sayfasına tablo bazlı filtreler.

---

#### 5A — `exportPageReport()` Utility Fonksiyonu

**Dosya:** `frontend/src/utils/exportExcel.js` (var, genişletilecek)

```js
exportPageReport(pageName, kpiRows, tableRows, filters)
```
- Sheet 1 — "KPI Özeti": KPI kartlarından derlenen satırlar + aktif filtreler başlıkta
- Sheet 2 — "Detay Tablosu": tablodaki tüm satırlar
- Dosya adı: `sporthink_[sayfa]_[dateFrom]_[dateTo].xlsx`
- Sheet 1 ilk satır: "Filtreler: Tarih: Q1 2025 | Kanal: Paid Social | Platform: Meta"

- [ ] `exportExcel.js` — `exportPageReport(pageName, kpiRows, tableRows, filters)` fonksiyonu yaz

**Test Kriterleri — 5A:**
- [ ] Fonksiyon export edilebiliyor (import çalışıyor)
- [ ] 2 sheet oluşturuluyor
- [ ] Filtre satırı Sheet 1'de görünüyor

---

#### 5B — Dashboard Export İyileştirme

**Mevcut durum:** "Rapor İndir" butonu var, 3 sheet indiriyor (Kampanya / Kanal / Cohort) ama KPI özeti yok.

**Yeni durum:**
- Sheet 1 — "KPI Özeti": 6 KPI kartının değerleri + filtre bilgisi
- Sheet 2 — "Kanal Performansı": mevcut
- Sheet 3 — "Kampanya Performansı": mevcut
- Sheet 4 — "Kohort Özeti": mevcut

- [ ] `Dashboard/index.jsx` — "Rapor İndir" butonunu `exportPageReport()` benzeri mantıkla güncelle (KPI sheet ekle)
- [ ] Filtre başlığı: aktif tarih aralığı + kanal filtresi

**Test Kriterleri — 5B:**
- [ ] Rapor İndir 4 sheet indiriyor
- [ ] Sheet 1 KPI değerlerini içeriyor
- [ ] Filtre bilgisi doğru yansıyor

---

#### 5C — Analitik Sayfalara "Excel İndir" Butonu

Her sayfa kendi state'indeki veriyi (zaten yüklenmiş) dışa aktarır — ek API çağrısı yok.

| Sayfa | KPI Sheet İçeriği | Detay Sheet |
|---|---|---|
| Kanallar | Ücretli Harcama, Ücretli ROAS, Organik Gelir, En Yüksek CVR | Kanal tablosu |
| Kampanyalar | Her platform: Harcama, ROAS, CTR, CPC | Kampanya tablosu |
| Ürünler | Ciro, En Çok Satan, En Yüksek Dönüşüm, Dikkat | Aktif sekme tablosu (Ürünler/Markalar/Kategoriler) |
| Trafik | Oturum, Bounce, CVR, Sayfa/Oturum, Sayfa Süresi | Kanal performans tablosu |
| Dönüşüm Hunisi | Genel CVR, En Büyük Kayıp Noktası, Ödeme Terk | Huni adımları tablosu |
| Müşteri Sadakati | Ort. Retention, Tekrar Alım Geliri, En Sadık Kohort | Kohort tablosu |

- [ ] `Channels/index.jsx` — "Excel İndir" butonu → `exportPageReport()` çağrısı
- [ ] `Campaigns/index.jsx` — "Excel İndir" butonu ekle
- [ ] `Products/index.jsx` — "Excel İndir" butonu (aktif sekmeye göre sheet içeriği)
- [ ] `Traffic/index.jsx` — "Excel İndir" butonu
- [ ] `Funnel/index.jsx` — mevcut export butonunu `exportPageReport()` ile değiştir
- [ ] `Cohort/index.jsx` — mevcut export butonunu `exportPageReport()` ile değiştir

**Buton konumu:** Her sayfada sayfa başlığı sağında, tarih filtresinin yanı (mevcut sayfalarda üst bar'da).

**Test Kriterleri — 5C:**
- [ ] `npm run build` hatasız geçmeli
- [ ] 6 sayfada "Excel İndir" butonu görünüyor
- [ ] Her sayfa 2-sheet Excel indiriyor (KPI Özeti + Detay)
- [ ] Filtre aktifken dosya adında filtre bilgisi yansıyor
- [ ] Boş state'te buton disabled veya uyarı veriyor

---

#### 5D — Export Sayfası Tablo Bazlı Filtreler

**Kapsam:** Her tablo kartı kendi filtrelerine kavuşur — ham tablo indirmesi için.

| Tablo | Filtreler |
|---|---|
| kpi_daily_traffic | Kanal, Cihaz |
| kpi_daily_ads | Platform (Meta / Google) |
| agg_channel_performance | Kanal |
| agg_campaign_performance | Platform |
| agg_product_performance | Marka, Kategori |
| kpi_daily_sales | — (tarih yeterli) |
| agg_cohort_retention | — (tarih yeterli) |

- [x] Backend: `exportData.js` — her sorgu `channel`, `platform`, `brand`, `category` parametrelerini destekler
- [x] Backend: export route güncellemesi
- [x] Frontend: her kart altına kendi filtre UI'ını ekle (compact dropdown'lar)
- [x] Tarih filtresi tüm tablolarda korunur
- [x] Filtre seçili değilken "Tümü" olarak davranır

**Test Kriterleri — 5D:**
- [x] `npm run build` hatasız geçmeli
- [ ] kpi_daily_traffic — Kanal filtresi seçilince indirilen Excel sadece o kanalın verisini içeriyor
- [ ] kpi_daily_ads — Platform seçilince sadece Meta veya Google satırları geliyor
- [ ] agg_product_performance — Marka + Kategori filtresi birlikte çalışıyor
- [ ] Filtre seçilmeyince tüm veri geliyor

---

### ADIM 6 — Ürünler SKU-First

**Kapsam:** Ürünler sayfası ve Export sayfasında `item_id` önce gelir.

- [x] `Products/index.jsx` — Ürünler sekmesi tablo: `item_id` "SKU" başlığıyla ilk kolona taşınır
- [x] Arama input'u: önce `item_id` eşleşmesi, sonra `product_name`
- [x] Bar chart: label = `item_id`, tooltip'te `product_name` de gösterilir
- [x] `Export/index.jsx` — Ürün Performansı tablosu: `item_id` "SKU" olarak ilk sıraya eklenir

**Test Kriterleri — Adım 6:**
- [x] `npm run build` hatasız geçmeli
- [ ] Ürünler tablosunda SKU ilk kolonda
- [ ] "ABC123" gibi bir SKU ile arama yapınca doğru ürün geliyor
- [ ] Bar chart label'ı SKU gösteriyor, tooltip'te ürün adı var
- [ ] Export'ta Ürün Performansı dosyasında SKU ilk kolon

---

### ADIM 7 — Import Akış İyileştirme

**Kapsam:** Yetki düzeltmesi ve tarih formatı.

- [x] `routes/v1/integrations.js` → `/integrations/status` endpoint'i: `requireRole('admin')` → `requirePermission('import', 'view')` — Marketing rolü artık hata görmez
- [x] `Import/index.jsx` — import geçmişi tablosundaki tarih formatı: ISO string → "10 May 2026, 14:30" formatına çevrilir
- [ ] 4-adımlı import akışını baştan sona test et — görsel veya işlevsel sorun varsa düzelt

**Test Kriterleri — Adım 7:**
- [x] `npm run build` hatasız geçmeli
- [ ] Marketing rolüyle giriş yapınca Import > API Bağla sekmesi "Platform yüklenemedi" hatası vermiyor
- [ ] Import geçmişinde tarihler okunabilir formatta
- [ ] 4 adımlı akış (Dosya Yükle → Sütun Eşleştirme → Kanal Mapping → Önizle) hatasız tamamlanıyor

---

## FAZ 11 — Export Ham Veri Genişletme

> **Neden:** Mevcut export sadece KPI/aggregation tablolarını sunuyor. Analist ve
> pazarlama ekibinin Tableau/Excel'de kendi analizini yapabilmesi için ham sipariş,
> sipariş kalemi ve müşteri verisi gerekiyor.

### ADIM 1 — Backend: Yeni Tablolar + Model

**Kapsam:** `exportData.js` modeli genişletilir; 3 yeni sorgu tipi eklenir.

**Yeni tablolar ve filtreler:**

| Tablo (anahtar) | Kaynak | Filtreler |
|---|---|---|
| `orders` | `orders` tablosu | tarih, kanal, kampanya, şehir, cihaz, sipariş durumu |
| `order_items` | `orders JOIN order_items` | tarih, kanal, kampanya, marka, kategori |
| `customers` | `customers` tablosu | şehir, cinsiyet, yaş grubu |

**`orders` kolonları:**
`order_id, order_date, customer_id, city, device, channel, campaign_name, coupon_code, product_count, order_revenue, shipping_cost, discount_amount, refund_amount, net_revenue, order_status, payment_method`

**`order_items` kolonları (JOIN):**
`order_date, order_id, channel, campaign_name, item_id, item_name, item_category, item_brand, quantity, unit_price, line_total, discount_amount`

**`customers` kolonları:**
`customer_id, customer_name, city, gender, age_group, registration_source, registration_date, first_order_date, last_order_date, total_orders, total_revenue, is_newsletter_subscriber`

- [ ] `exportData.js` — `ALLOWED_TABLES`'a `orders`, `order_items`, `customers` ekle
- [ ] `exportData.js` — `orders` için tarih alanı `order_date`, filtreler: `channel`, `campaign_name`, `city`, `device`, `order_status`
- [ ] `exportData.js` — `order_items` için JOIN sorgusu (orders LEFT JOIN order_items), tarih alanı `o.order_date`, filtreler: `channel`, `campaign_name`, `brand` (item_brand), `category` (item_category)
- [ ] `exportData.js` — `customers` için tarih filtresi yok (registration_date aralığı opsiyonel), filtreler: `city`, `gender`, `age_group`
- [ ] `TABLE_FILTERS` haritasına 3 yeni giriş ekle — injection koruması korunur

**Test Kriterleri — Adım 1:**
- [ ] `orders` endpoint'i tarih aralığı + kanal filtreli satırlar döndürüyor
- [ ] `order_items` JOIN sorgusu çalışıyor, tekrar satır üretmiyor
- [ ] `customers` gender + age_group filtreli çalışıyor
- [ ] Filtre verilmeyince tüm kayıtlar geliyor (LIMIT 50000)

---

### ADIM 2 — Frontend: Export Sayfasına 3 Yeni Kart

**Kapsam:** `Export/index.jsx` — TABLES dizisine 3 yeni kart, her birine uygun filtreler.

**`orders` kartı filtreleri:**
- Kanal: dropdown (CHANNEL_OPTIONS)
- Kampanya: text input
- Şehir: text input
- Cihaz: dropdown (mobile / desktop / tablet)
- Sipariş Durumu: dropdown (completed / cancelled / refunded / pending / shipped)

**`order_items` kartı filtreleri:**
- Kanal: dropdown
- Kampanya: text input
- Marka: text input
- Kategori: text input

**`customers` kartı filtreleri:**
- Şehir: text input
- Cinsiyet: dropdown (M / F)
- Yaş Grubu: dropdown (18-24 / 25-34 / 35-44 / 45-54 / 55+)

- [ ] `Export/index.jsx` — TABLES dizisine `orders`, `order_items`, `customers` kartları ekle
- [ ] Her kart için `cols` ve `tableFilters` tanımla
- [ ] `TableFilters` bileşenine `campaign`, `city`, `device`, `order_status`, `gender`, `age_group` filtre tiplerini ekle
- [ ] Backend route `export.js` — yeni filtre parametrelerini `req.query`'den al ve `filters`'a geçir

**Test Kriterleri — Adım 2:**
- [ ] `npm run build` hatasız geçmeli
- [ ] 3 yeni kart Export sayfasında görünüyor
- [ ] Siparişler: kanal + cihaz filtreli Excel indiriyor
- [ ] Sipariş Kalemleri: marka filtreli Excel indiriyor
- [ ] Müşteriler: cinsiyet + yaş grubu filtreli Excel indiriyor
- [ ] Her kartta filtre seçilmezse tüm veri (max 50000 satır) geliyor

---

## FAZ 12 — Excel Kalitesi + Analitik Sayfa Export İyileştirme

> **Neden:** Mevcut exportlar şirket dışı dağıtım için yetersiz.
> KPI değerleri metin olarak gidiyor (Excel'de toplanamaz), önceki dönem karşılaştırması yok,
> kapak sayfası yok (alıcı hangi raporu aldığını bilmiyor), bazı sayfalar mevcut
> verinin önemli bir kısmını Excel'e aktarmıyor.
> Hedef: Export alan kişi Excel'i açtığında ne olduğunu anlasın ve veriyle çalışabilsin.

---

### ADIM 1 — `exportExcel.js` Temel Kalite Güncellemesi

**Kapsam:** Tüm export fonksiyonlarını etkileyen altyapı değişiklikleri.

**A — Kapak Sayfası (tüm exportlara)**

Her Excel dosyasının ilk sheet'i standart bir kapak olacak:

| Satır | İçerik |
|---|---|
| 1 | Sporthink — [Rapor Adı] |
| 2 | Dönem: [dateFrom] – [dateTo] |
| 3 | Aktif Filtreler: [kanal / platform / marka / …] |
| 4 | Oluşturulma: [tarih saat] |
| 5 | (boş) |

Kapak sheet adı: `Hakkında`

**B — KPI Özeti sayısal format**

Şu an: değerler string olarak gidiyor → `"₺1.234,56"`, `"%23,50"`, `"12.4x"`
Olması gereken: sayısal hücre + Excel number format → Excel'de toplanabilir, filtrelenebilir

KPI özeti tablosu yeni yapısı:

| Metrik | Bu Dönem | Önceki Dönem | Değişim % |
|---|---|---|---|
| Toplam Ciro | 1234567.89 | 987654.32 | 24.99 |

- `kpiRows` yapısı değişecek: `{ label, value, prevValue?, format? }`
- `format`: `'currency'`, `'percent'`, `'decimal'`, `'integer'`, `'text'`
- Önceki dönem ve delta sütunu opsiyonel — `prevValue` verilmemişse o sütunlar boş

**C — Boş hücre standardı**

Şu an: `"—"` string → Excel formülleri bozuluyor
Olması gereken: gerçek boş hücre (null/undefined → `''`)

**D — Tarih hücresi tipi**

Şu an: `"2024-01-15"` string
Olması gereken: Excel Date tipi — `XLSX.utils.datenum()` ile dönüştür → Excel'de filtre/sıralama çalışır

- [ ] `exportExcel.js` — `buildCoverSheet(reportName, filters)` fonksiyonu yaz
- [ ] `exportExcel.js` — `exportPageReport` yeni `kpiRows` yapısını destekler hale getir (`value`, `prevValue`, `format`)
- [ ] `exportExcel.js` — `buildKpiSheet(kpiRows, filters)` — 4 sütunlu tablo (Metrik / Bu Dönem / Önceki Dönem / Değişim %)
- [ ] `exportExcel.js` — `buildSheet` içinde tarih string'ini Excel Date'e dönüştür (YYYY-MM-DD ve YYYY-MM formatları)
- [ ] `exportExcel.js` — boş değer (`null`, `undefined`, `""`, `"—"`) → gerçek boş hücre
- [ ] `exportFullReport` — kapak sheet'ini ilk sıraya ekle
- [ ] `exportPageReport` — kapak sheet'ini ilk sıraya ekle

**Test Kriterleri — Adım 1:**
- [ ] `npm run build` hatasız geçmeli
- [ ] Her Excel dosyasında `Hakkında` adlı ilk sheet var
- [ ] KPI Özeti sheet'inde sayısal hücreler var — Excel'de SUM formülü çalışıyor
- [ ] Önceki dönem ve Değişim % kolonları doluysa gösteriliyor
- [ ] Tarih sütunları Excel'de Date olarak tanınıyor
- [ ] Boş değerler Excel'de gerçekten boş (COUNTA ile sayılmıyor)

---

### ADIM 2 — Kanallar Sayfası Export İyileştirme

**Şu an Excel'e giden kolonlar:** Kanal, Oturum, Sipariş, Ciro, Harcama, ROAS, CVR
**Sayfada var ama Excel'de YOK:** Kullanıcı, Yeni Kullanıcı, Bounce Rate, Sayfa/Oturum, Ort. Sepet Değeri

**KPI Özeti şu an:** 4 satır string metin
**KPI Özeti olması gereken:** Sayısal + önceki dönem + delta (Adım 1 altyapısı kullanılır)

- [ ] `Channels/index.jsx` — `EXCEL_COLS`'a ekle: `total_users`, `new_users`, `bounce_rate` (percent), `avg_session_duration` (decimal), `pages_per_session` (decimal), `avg_order_value` (currency)
- [ ] `Channels/index.jsx` — `kpiRows`'u yeni formata çevir: `{ label, value, prevValue, format }`
- [ ] KPI Özeti'ne önceki dönem değerleri ekle (zaten `prevProducts` benzeri prev veri çekiliyor mu kontrol et)

**Test Kriterleri — Adım 2:**
- [ ] `npm run build` hatasız geçmeli
- [ ] Kanallar Excel'inde 13 kolon var (6 yeni eklendi)
- [ ] KPI Özeti sheet'inde önceki dönem ve delta var

---

### ADIM 3 — Kampanyalar Sayfası Export İyileştirme

**Şu an Excel'e giden kolonlar:** Kampanya, Platform, Harcama, Ciro, ROAS, Gösterim, Tıklama, CTR
**Sayfada var ama Excel'de YOK:** CPC, Ort. Sepet Değeri

**KPI Özeti şu an:** 6 satır string metin (Meta ve Google için harcama/ROAS/CTR)
**KPI Özeti olması gereken:** Sayısal + delta

- [ ] `Campaigns/index.jsx` — `EXCEL_COLS`'a ekle: `cpc` (currency), `avg_order_value` (currency)
- [ ] `Campaigns/index.jsx` — `kpiRows`'u yeni formata çevir

**Test Kriterleri — Adım 3:**
- [ ] `npm run build` hatasız geçmeli
- [ ] Kampanyalar Excel'inde CPC ve Ort. Sepet kolonları var

---

### ADIM 4 — Trafik Sayfası Export İyileştirme

**Şu an Excel'e giden kolonlar:** Kanal, Oturum, Kullanıcı, CVR, Bounce Rate, Ort. Süre
**Sayfada var ama Excel'de YOK:** Yeni Kullanıcı, Sayfa/Oturum, Etkileşim Oranı

**KPI Özeti şu an:** 5 satır string
**KPI Özeti olması gereken:** Sayısal + delta

- [ ] `Traffic/index.jsx` — `EXCEL_COLS`'a ekle: `new_users` (integer), `pages_per_session` (decimal), `engagement_rate` (percent)
- [ ] `Traffic/index.jsx` — `kpiRows`'u yeni formata çevir

**Test Kriterleri — Adım 4:**
- [ ] `npm run build` hatasız geçmeli
- [ ] Trafik Excel'inde 9 kolon var (3 yeni eklendi)

---

### ADIM 5 — Dönüşüm Hunisi Sayfası Export İyileştirme

**Şu an Excel'e giden kolonlar:** Adım, Kullanıcı Sayısı, Önceki Adıma Göre Oran — sadece 3 kolon, çok yetersiz
**Olması gereken:** Her adım için kapsamlı analiz tablosu

**Yeni tablo yapısı:**

| Adım | Kullanıcı | Kümülatif Oran | Adım Oranı | Düşen Kullanıcı | Düşüş Oranı |
|---|---|---|---|---|---|
| Oturum Başlangıcı | 50.000 | %100 | — | — | — |
| Ürün Görüntüleme | 38.000 | %76 | %76 | 12.000 | %24 |
| … | | | | | |

**KPI Özeti:** Şu an 4 satır string → Sayısal + delta

- [ ] `Funnel/index.jsx` — `EXCEL_COLS`'a ekle: `cumulative_rate` (percent), `drop_off_count` (integer), `drop_off_rate` (percent)
- [ ] `Funnel/index.jsx` — `tableData` hesaplamasını genişlet: kümülatif oran, düşen kullanıcı sayısı ve oranı
- [ ] `Funnel/index.jsx` — `kpiRows`'u yeni formata çevir

**Test Kriterleri — Adım 5:**
- [ ] `npm run build` hatasız geçmeli
- [ ] Huni Excel'inde 6 kolon var
- [ ] Kümülatif oran ilk adımda %100, son adımda genel CVR
- [ ] Düşen kullanıcı sayısı: oturum − ürün görüntüleme = doğru sayı

---

### ADIM 6 — Müşteri Sadakati Sayfası Export İyileştirme

**Şu an Excel'e giden kolonlar:** Kohort Ayı, Toplam Müşteri, Ay Farkı, Aktif Müşteri, Retention Oranı, Gelir
**Sayfada var ama Excel'de YOK:** Ort. Sepet Değeri

**KPI Özeti:** 4 satır string → Sayısal + delta

- [ ] `Cohort/index.jsx` — `EXCEL_COLS`'a ekle: `avg_order_value` (currency)
- [ ] `Cohort/index.jsx` — `kpiRows`'u yeni formata çevir

**Test Kriterleri — Adım 6:**
- [ ] `npm run build` hatasız geçmeli
- [ ] Cohort Excel'inde `avg_order_value` kolonu var

---

### ADIM 7 — Ürünler Sayfası Export İyileştirme

**Ürünler sekmesi şu an:** 10 kolon — eksik yok, yeterli
**Markalar sekmesi şu an:** Marka, Ürün Sayısı, Satış, Sipariş, Ciro — eksik: **Önceki dönem değişimi %**
(Sayfada gösteriliyor ama Excel'e gitmiyor)

**KPI Özeti:** Her iki sekme için → sayısal + delta

- [ ] `Products/index.jsx` — Markalar `BRAND_EXCEL_COLS`'a ekle: `prev_revenue` (currency), `revenue_change_pct` (percent)
- [ ] `Products/index.jsx` — Markalar `tableData`'ya `prev_revenue` ve `revenue_change_pct` hesaplanmış alan ekle
- [ ] `Products/index.jsx` — `kpiRows`'u (her iki sekme) yeni formata çevir

**Test Kriterleri — Adım 7:**
- [ ] `npm run build` hatasız geçmeli
- [ ] Markalar Excel'inde Önceki Ciro ve Değişim % kolonları var
- [ ] Değişim % Excel'de sayısal — formülle doğrulanabilir

---

### ADIM 8 — Dashboard Tam Rapor Export İyileştirme

**Şu an:** KPI Özeti + Kampanya Analizi + Kanal Analizi + Cohort Analizi (4 sheet)
**Olması gereken:**
- Kapak sheet (Adım 1 ile otomatik gelecek)
- KPI Özeti: sayısal + önceki dönem + delta (şu an string)
- Kampanya, Kanal, Cohort sheet'leri: mevcut eksik kolonlar tamamlanmış hali

- [ ] `Dashboard/index.jsx` — `kpiSummaryData` içindeki değerleri sayısal formata çevir
- [ ] `Dashboard/index.jsx` — her KPI satırına `prevValue` ekle
- [ ] Kampanya ve Kanal sheet kolonlarını ADIM 2-3 ile uyumlu hale getir

**Test Kriterleri — Adım 8:**
- [ ] `npm run build` hatasız geçmeli
- [ ] Dashboard Tam Rapor Excel'inde `Hakkında` kapak sheet'i var
- [ ] KPI Özeti sheet'inde sayısal değerler — SUM formülü çalışıyor
- [ ] 5 sheet: Hakkında + KPI Özeti + Kampanya + Kanal + Cohort

---

## FAZ 13 — Sunum Öncesi UI Tamamlama

**Amaç:** Sunuma girilmeden önce eksik veya yarım kalan küçük ama görünür özellikler kapatılır.
Yüksek riskli değişiklikler (drag-drop, segment karşılaştırma) bu fazda yoktur.

---

### ADIM 1 — KPI Kartı Dönem Etiketi

**Şu an:** Trend oku var, ama "önceki" etiketinin hangi dönemi kapsadığı belirsiz.
**Olması gereken:** KpiCard'da `prevPeriod` veya `prevLabel` prop'u ile "vs. Oca – Mar 2025" gibi dinamik etiket gösterilmeli.

- [ ] `KpiCard.jsx` — `prevLabel` prop'u ekle, trend badge altına küçük metin olarak göster
- [ ] Dashboard, Channels, Campaigns, Traffic, Funnel, Cohort, Products — `prevLabel` değeri `getPrevLabel()` ile hesaplanan string'i gönder

**Test Kriterleri:**
- [ ] `npm run build` hatasız
- [ ] Tarih filtresi değişince dönem etiketi güncelleniyor
- [ ] prevValue yoksa etiket görünmüyor (gizli kalıyor)

---

### ADIM 2 — Ayarlar: Layout Sıfırla Butonu

**Şu an:** Widget gizle/göster var, ama sıfırlamak için her sayfaya tek tek gidip "Tümünü Göster" tıklamak gerekiyor.
**Olması gereken:** Ayarlar > Genel Ayarlar'da "Tüm Sayfa Düzenlerini Sıfırla" butonu — tek tıkla tüm localStorage widget ayarlarını temizler.

- [ ] `GeneralSettings.jsx` — "Sayfa Düzenleri" bölümü ekle
- [ ] Butona tıklanınca `localStorage`'dan tüm `*_hidden_widgets` key'lerini temizle
- [ ] Onay toast/mesajı göster

**Test Kriterleri:**
- [ ] `npm run build` hatasız
- [ ] Buton tıklandıktan sonra tüm sayfalarda gizlenen widget'lar tekrar görünüyor
- [ ] Sıfırlama toast mesajı çıkıyor

---

### ADIM 3 — Ürünler: Kategori Sekmesi Export

**Şu an:** `handleExport` sadece TAB_PRODUCTS ve TAB_BRANDS sekmelerini destekliyor. Kategori sekmesinde Excel indir çalışmıyor.
**Olması gereken:** TAB_CATEGORY için 3. branch eklenir. `categoryGrowth` array'i pivot verisinden oluşturulur.

- [ ] `Products/index.jsx` — `handleExport`'a `TAB_CATEGORY` branch'i ekle
- [ ] `CATEGORY_EXCEL_COLS` tanımla: `category` (text), `curr_rev` (currency), `prev_rev` (currency), `change` (percent)
- [ ] `categoryGrowth` verisini tabloya dönüştür; `kpiRows`'a topCategory + fastestCat + worstCat ekle
- [ ] `exportFullReport` çağrısı ile export et

**Test Kriterleri:**
- [ ] `npm run build` hatasız
- [ ] Kategori sekmesinde Excel indir çalışıyor
- [ ] Excel'de Kategori, Bu Dönem Ciro, Önceki Dönem Ciro, Değişim % kolonları var

---

### ADIM 4 — Loglar: Frontend Arama / Filtreleme

**Şu an:** Denetim ve API logları gösteriliyor ama arama/filtreleme yok.
**Olması gereken:** Tablonun üstüne basit bir text input — `action`, `method`, `path`, `user_email` alanlarında frontend-side anlık filtreleme.

- [ ] `Logs/index.jsx` — arama input alanı ekle (state: `searchQuery`)
- [ ] `filteredRows` = `rows.filter(r => her alan searchQuery içeriyor mu)` — büyük/küçük harf duyarsız
- [ ] `DataTable`'a `filteredRows` geçir, sonuç sayısını göster

**Test Kriterleri:**
- [ ] `npm run build` hatasız
- [ ] Arama kutusuna yazınca tablo anlık güncelleniyor
- [ ] Arama temizlenince tüm kayıtlar geri geliyor

---

### ADIM 5 — Cohort Heatmap Legend

**Şu an:** Renk skalası (yeşil→kırmızı) ne anlama geldiği açıklanmıyor.
**Olması gereken:** Heatmap'in altına veya yanına küçük bir legend kutusu — "%0 → %100" renk skalası ve kısa açıklama.

- [ ] `HeatmapChart.jsx` — legend bileşeni ekle (gradient bar + "Düşük / Yüksek" etiketi)
- [ ] Renk skalası mevcut `getColor()` fonksiyonuyla tutarlı

**Test Kriterleri:**
- [ ] `npm run build` hatasız
- [ ] Heatmap altında legend görünüyor
- [ ] Legend renkleri chart ile birebir eşleşiyor

---

### Genel Test Kriterleri (FAZ 13)

- [ ] `npm run build` hatasız — tüm adımlar sonrasında
- [ ] 5 adımın tamamı tarayıcıda doğrulanmış
