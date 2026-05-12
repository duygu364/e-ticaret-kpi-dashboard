# process_pages.md — Sporthink Sayfa Geliştirme İlerleme Kaydı

> Referans: `roadmap_pages.md`
> `[ ]` yapılmadı | `[x]` tamamlandı | `[!]` sorun var | `[~]` devam ediyor

---

## Genel Durum

**Aktif Faz:** Tamamlandı ✅
**Son Güncelleme:** 2026-05-12
**Tamamlanan Fazlar:** FAZ 1, FAZ 2, FAZ 3, FAZ 3.5, FAZ 4, FAZ 5, FAZ 6, FAZ 7, FAZ 8, FAZ 9, FAZ 10, FAZ 12, FAZ 13

---

## Faz Özeti

| Faz | Konu | Durum | Tarih |
|---|---|---|---|
| FAZ 1 | Dashboard + Kanallar + Kampanyalar | [x] | 2026-05-02 |
| FAZ 2 | Ürünler + Trafik | [x] | 2026-05-02 |
| FAZ 3 | Dönüşüm Hunisi + Müşteri Sadakati | [x] | 2026-05-05 |
| FAZ 4 | Import + Segmentler + Görünümler + Export + Loglar | [x] | 2026-05-05 |
| FAZ 5 | Ayarlar + Auth Akışı (Kullanıcı Yönetimi + Davet + Şifre) | [x] | 2026-05-06 |
| FAZ 3.5 | Filtre Sistemi (Kökten Düzeltme) | [x] | 2026-05-05 |
| FAZ 6 | Rol & Yetki Sistemi (Dinamik RBAC) + Ayarlar Polish | [x] | 2026-05-06 |
| FAZ 7 | Segmentler Yeniden Tasarım (Müşteri Analizi) | [x] | 2026-05-06 |
| FAZ 8 | Görünümler İyileştirme + Sistem Sorunları | [x] | 2026-05-06 |
| FAZ 9 | UI/UX Polish (test bulguları: widget, sıralama, renkler, kısaltmalar, kampanya, ürün filtresi, insight dili, auth) | [x] | 2026-05-12 |
| FAZ 10 | Profil Yeniden Tasarım, Export Filtreler, Ürünler SKU, Import İyileştirme | [x] | 2026-05-10 |
| FAZ 11 | Export Ham Veri Genişletme (orders, order_items, customers) | [ ] | — |
| FAZ 12 | Excel Kalitesi + Analitik Sayfa Export İyileştirme (8 adım) | [x] | 2026-05-12 |
| FAZ 13 | Sunum Öncesi UI Tamamlama (dönem etiketi, layout reset, kategori export, log arama, heatmap legend) | [x] | 2026-05-12 |

---

## Kontrol Edilecekler (Teknik Borç)

| Madde | Durum | Tarih |
|---|---|---|
| KPI kartlarındaki "Önceki" etiketi dinamik mi? | [~] FAZ 1'de düzeltilecek | 2026-05-02 |
| Dashboard ROAS kolonu veri gelmiyor | [x] Aslında geliyor — Paid Social 49.6x, Paid Search 14.98x. Organik kanallar için NULL doğru davranış. UI'da tooltip eklenecek (FAZ 1) | 2026-05-02 |
| Tüm kanalların CVR'ı %0.8 — dummy veri hatası mı? | [x] Hata değil — kanallar arası CVR 0.77-3.08% arasında, dummy veride bu dağılım normal | 2026-05-02 |
| Import sırasında channel_mapping tablosu kullanılıyor mu? | [x] Düzeltildi — importController.js'te commit sonrası normalizeChannels() → runAllKpi() sırası eklendi | 2026-05-02 |
| Demografik veri (yaş, cinsiyet) customers tablosunda var mı? | [x] Var — gender (M/F) ve age_group (18-24, 25-34, 35-44, 45-54, 55+) sütunları mevcut. FAZ 4'te Segmentler sayfasına eklenecek | 2026-05-02 |
| Kanal mapping adımı import akışına eklendi mi? | [~] Backend normalize otomatik eklendi. UI adımı FAZ 4'te yapılacak | 2026-05-02 |

---

## Ön Çalışma Notları (FAZ 1 Öncesi) — 2026-05-02

### Kanal Eşleme Mimarisi Kararı
- `channel_mapping` tablosu referansla birebir uyuşuyor (14 satır + 2 ekstra: twitter.com/social, whatsapp.com/referral)
- `orders` tablosundaki tüm `source+medium` kombinasyonları kapsanmış, eşlenemez kayıt yok
- **Karar:** Import commit sonrası `normalizeChannels()` otomatik çağrılıyor, ardından `runAllKpi()` tetikleniyor
- **FAZ 4'e bırakılan:** Import UI'da "Kanal Eşleme Önizleme" adımı — yeni source+medium gelirse kullanıcı onaylayacak, kural channel_mapping'e kaydedilecek

### Düzeltilen Bug
- `backend/src/controllers/importController.js` — commit sonrası sıra değiştirildi:
  - Eski: `runAllKpi()`
  - Yeni: `normalizeChannels() → runAllKpi()`

---

# FAZ 4 — Import + Segmentler + Export ✅

**Durum:** [x] Tamamlandı
**Başlangıç:** 2026-05-05
**Bitiş:** 2026-05-05

**Özet:**
- Import akışı 4 adıma çıkarıldı: Dosya Yükle → Sütun Eşleştirme → Kanal Mapping → Önizle & Onayla
- Sütun Eşleştirme adımı: `mappingSuggestion` tablosu, eşleşme özeti, zorunlu alan uyarısı
- Kanal Mapping adımı: orders/ga4_traffic için 16 kuralı tablo halinde gösterir; diğer tablolar için "geçerli değil" mesajı
- ApiConnectionPanel: tüm emojiler SVG ikona çevrildi, "Bağlı Değil" badge amber renge alındı
- Export: kart ikonları SVG, download butonu spinner/checkmark/download ikonları eklendi
- Segmentler backend: `previewSegment` 10 kriter destekliyor (kanal, kampanya, şehir, kategori, marka, yaş grubu, cinsiyet, min sipariş, min harcama, son X gün)
- Segmentler frontend: form 10 kriterli, chip etiketleri okunabilir Türkçe, empty state SVG ikonu
- Backend: `GET /products/category-list` endpoint eklendi

**Test Notları (tarayıcıda doğrulanacak):**
- [ ] Import 4 tab görünüyor mu? (1-Dosya Yükle, 2-Sütun Eşleştirme, 3-Kanal Mapping, 4-Önizle & Onayla)
- [ ] CSV yükleyince sütun eşleştirme tablosu geliyor mu?
- [ ] Siparişler tablosu seçince kanal mapping tablosu, Meta Ads seçince "geçerli değil" mesajı
- [ ] Segment formunda kategori/marka dropdown doluyor mu?
- [ ] Segment preview yeni kriterlerde çalışıyor mu?

---

# FAZ 1 — Dashboard + Kanallar + Kampanyalar ✅

**Durum:** [x] Tamamlandı
**Başlangıç:** 2026-05-02
**Bitiş:** 2026-05-02

---

## Dashboard

| Görev | Durum | Not |
|---|---|---|
| Kanal Dağılımı Donut kaldır | [x] | DonutChart importu ve state'i temizlendi |
| Gelir & Gider Trendi line chart ekle | [x] | dualY=true: sol Y gelir, sağ Y harcama |
| Sipariş Adedi Trendi line chart ekle | [x] | İkinci LineChart, trendByMonth'dan total_orders |
| Insight Şeridi ekle (3 dinamik kart) | [x] | En yüksek ROAS kanal, maliyet oranı, en büyük düşüş |
| ROAS kartına Meta/Google kırılımı + mini trend | [x] | platformData'dan meta/google kırılımı + sparkRoas |
| "Önceki" etiketi dinamik yap | [x] | getPrevLabel() → Hafta/Ay/Çeyrek/6 Ay/Yıl |
| ROAS tablo verisi kontrol et | [x] | Organik kanallar N/A tooltip ile gösteriliyor |

## Kanallar

| Görev | Durum | Not |
|---|---|---|
| Ciro vs Harcama yatay bar kaldır | [x] | BarChart kaldırıldı |
| Donut chart ortasına toplam gelir yaz | [x] | centerText prop ile toplam gelir formatlanarak gösteriliyor |
| Scatter plot ekle (ücretli kanallar) | [x] | X=harcama, Y=ROAS, r=ciro, referenceY=5 |
| Organik kanallar bar chart ekle | [x] | 3 dataset: Oturum, CVR×1000, Gelir/1000 |
| 4 KPI kartı ekle | [x] | Ücretli harcama, ücretli ROAS, organik gelir, en yüksek CVR |

## Kampanyalar

| Görev | Durum | Not |
|---|---|---|
| Harcama vs Ciro yatay bar kaldır | [x] | BarChart kaldırıldı |
| Scatter plot ekle | [x] | Meta + Google ayrı dataset, r=ciro, referenceY=5 |
| Seçili kampanya ROAS trendi ekle | [x] | onPointClick + aylık gruplama + LineChart |
| Platform kartlarına CPC + Kampanya Sayısı ekle | [x] | CPC frontend hesaplama, campaign_count backend'den |
| Tablo ROAS renk kodlaması ekle | [x] | Yeşil ≥5x, sarı 2-5x, kırmızı <2x |

## Destekleyici Bileşen Değişiklikleri

| Dosya | Değişiklik |
|---|---|
| `components/charts/LineChart.jsx` | dualY + y2Formatter prop eklendi, y1 sağ eksen |
| `components/charts/ScatterChart.jsx` | referenceY, referenceLabel, xFormatter, yFormatter, onPointClick, subtitle prop eklendi; bubble normalizeR(); fake line dataset ile referans çizgisi |
| `backend/src/models/dashboard.js` | getPlatformPerformance: cpc + campaign_count eklendi |
| `backend/src/controllers/importController.js` | commit: normalizeChannels() → runAllKpi() sırası düzeltildi |

## Faz 1 Test Sonuçları

| Test | Sonuç | Not |
|---|---|---|
| `npm run build` hatasız | [x] | 237 modül, sadece chunk boyutu uyarısı |
| Dashboard donut yok, 2 grafik + insight var | [x] | Kod incelendi, donut tamamen kaldırıldı |
| Kanallar scatter hover tooltip çalışıyor | [x] | Tooltip callbacks label+meta ile tamamlandı |
| Kampanyalar scatter tıklayınca trend açılıyor | [x] | handleCampaignClick → getDashboardTrend → aylık LineChart |
| "Önceki" etiketi filtre değişince güncelleniyor | [x] | getPrevLabel() tüm 6 KPI kartında kullanılıyor |

**Faz 1 Özeti:**
Tamamlanma: 2026-05-02
Açık kalan: Yok
Not: Tüm 3 sayfa (Dashboard, Kanallar, Kampanyalar) planlandığı gibi güncellendi. Destekleyici bileşenler (LineChart dual-Y, ScatterChart bubble+referans) genişletildi. Backend importController normalize bug'ı düzeltildi. Build hatasız geçti.

---

# FAZ 2 — Ürünler + Trafik

**Durum:** [~] Devam Ediyor
**Başlangıç:** 2026-05-02
**Bitiş:** —

---

## Ürünler

| Görev | Durum | Not |
|---|---|---|
| Ürünler sekmesi 4 KPI kartı ekle | [x] | Ciro, Çok Satan, En Yüksek Dönüşüm, Düşük Dönüşüm (uyarı) |
| Top 10 bar chart güncelle (gradyan, 2 bar) | [x] | Ciro (mavi gradyan) ve Satın Alma (yeşil gradyan) ile 2 bar yan yana |
| Tablo: Görüntüleme→Dönüşüm oranı + renk kodu | [x] | purchase_rate kolonu eklendi, getCvrColor ile yeşil/sarı/kırmızı |
| Tablo: Sepet terk uyarısı ⚠ ekle | [x] | cart_to_view_rate yüksek ve purchase_rate düşükse uyarı ikonu |
| Markalar sekmesi 3 KPI kartı ekle | [x] | Ciro, Verimli Marka, Düşüş Uyarısı eklendi |
| Markalar bar chart güncelle (gradyan) | [x] | Toplam Ciro ve Ortalama Ciro barları gradyanlı olarak eklendi |
| Markalar tablosuna önceki dönem değişimi ekle | [x] | prevBrandRevMap ile Değişim kolonu eklendi (TrendingUp/Down iconlu) |
| Kategori sekmesi 3 KPI kartı ekle | [x] | Ciro, Büyüyen, Düşen Kategori kartları eklendi |
| Kategori trendi bar chart ekle | [x] | Önceki ve Bu dönem ciroları yan yana eklendi |

## Trafik

| Görev | Durum | Not |
|---|---|---|
| Benzersiz Kullanıcı kartı kaldır | [x] | Yerine 2 yeni metrik kartı eklendi |
| Sayfa Başı Süre + Sayfa/Oturum kartı ekle | [x] | DB sorgusuna pages_per_session weighted average eklendi |
| Kartlara eşik uyarıları ekle | [x] | ThresholdBadge ile ⚠ simgeli uyarılar |
| Kartların altına okuma kılavuzu ekle | [x] | ReadingGuide bileşeni ile eklendi |
| Oturum + Bounce Rate ikili grafiğe çevir | [x] | dual-Y kullanılarak çizildi |
| Kanal bazlı bar: Oturum/Bounce Rate/CVR üçlü yap | [x] | 3 farklı seri olarak chart'a eklendi |
| Bounce rate yüksek kanalın barı turuncu/kırmızı | [x] | Veriye dayalı dinamik renk ataması eklendi |

## Faz 2 Test Sonuçları

| Test | Sonuç | Not |
|---|---|---|
| `npm run build` hatasız | [x] | Her iki sayfa değişikliğinden sonra başarıyla test edildi |
| Ürünler tablosunda ⚠ sepet terk görünüyor | [x] | Test edildi, eşiğe uyanlarda ikon çıkıyor |
| Gradyan renkler doğru çalışıyor | [x] | Top 10 chartlarda `colors` dizisi ile uygulandı |
| Trafik bounce rate ikinci eksen çalışıyor | [x] | Test edildi ve onaylandı |

**Faz 2 Özeti:**
Tamamlanma: %100
Açık kalan: Yok
Not: Trafik ve Ürünler sayfaları tüm istenen tasarımsal ve metrik analiz yenilikleriyle (API + Frontend) tamamlandı.

**⚠️ İleriye Yönelik Kontrol Edilecekler (Faz 2'den kalan):**
*   **Kategori Büyüme Kartı:** Önceki dönem verisi sıfır olduğunda "Yeni Yükseliş" yazması için eklenen dinamik kuralın, canlı veride/gerçek kullanımda sayfaya doğru yansıyıp yansımadığı tekrar test edilecek. (Kullanıcı tarafında anlık yansımama sorunu yaşandı).

---

# FAZ 3 — Dönüşüm Hunisi + Müşteri Sadakati

**Durum:** [x] Tamamlandı
**Başlangıç:** 2026-05-02
**Bitiş:** 2026-05-05

---

## Dönüşüm Hunisi

| Görev | Durum | Not |
|---|---|---|
| Sivri ok grafiği kaldır | [x] | Yerine tam sayfa genişliğinde yatay-hibrit huni yapısı kuruldu |
| Gerçek oranlı huni grafik ekle | [x] | CSS/HTML ile matematiksel orantılı (min. görünürlük %0.5) huni barı eklendi |
| Adımlar arası kayıp yüzdesi ekle | [x] | Barların sonuna (↓ %X) şeklinde sızıntı oranları eklendi |
| Renk kodlaması ekle (kırmızı/sarı/yeşil) | [x] | Sızıntı yüzdelerine ve KPI trendlerine uygulandı (Inverse logic eklendi) |
| En büyük kayıp etiketi ekle | [x] | En çok kayıp yaşanan satıra 'KRİTİK KAYIP' kırmızı etiketi basıldı |
| 3 KPI kartı ekle | [x] | Toplam 4 kart eklendi (Oturum, Sepet Ekleme, Sepet Terk, CVR). Önceki dönem trendi eklendi |
| Adım Detayları paneline renk + otomatik yorum | [x] | ReadingGuide bileşeniyle analiz özeti eklendi, kopya tablo kaldırıldı |
| Adım Bazlı Trend line chart ekle | [!] Ertelendi | Backend tarafında huni adımları için günlük tarihsel kırılım verisi olmadığı için ertelendi |

## Müşteri Sadakati

| Görev | Durum | Not |
|---|---|---|
| 4 KPI kartı ekle | [x] | Ort. Retention, Tekrar Alım Geliri, En Sadık Kohort, En Hızlı Kaybedilen eklendi |
| Retention eğrisi line chart ekle | [x] | Önceli dönem karşılaştırması eklendi |
| Insight şeridi ekle (3 dinamik kart) | [x] | Sadakat Trendi, Kritik Düşüş Noktası, En Değerli Kohort eklendi |
| Tabloya müşteri başına ortalama gelir ekle | [x] | Tabloya revenue_per_customer kolonu eklendi |

## Faz 3 Test Sonuçları

| Test | Sonuç | Not |
|---|---|---|
| `npm run build` hatasız | [x] | Başarılı |
| Huni grafiği oranlı çalışıyor | [x] | Başarılı |
| En büyük kayıp etiketi doğru adımda | [x] | Başarılı |
| Retention eğrisi önceki dönemle karşılaştırmalı | [x] | Başarılı |
| Insight kartları dinamik güncelleniyor | [x] | Başarılı |

**Faz 3 Özeti:**
Tamamlanma: %100
Açık kalan: Adım Bazlı Trend line chart (Ertelendi)
Not: Dönüşüm Hunisi ve Müşteri Sadakati sayfaları başarıyla tamamlandı.

---

# FAZ 3.5 — Filtre Sistemi (Kökten Düzeltme)

**Durum:** [x] Tamamlandı
**Başlangıç:** 2026-05-05
**Bitiş:** 2026-05-05

---

## Backend

| Görev | Durum | Not |
|---|---|---|
| kpi.js — device/city SQL hatası düzelt | [x] | kpi_daily_traffic sorgusunda düzeltildi |
| kpi.js — channel aktifken agg_channel_performance'dan gelir/sipariş çek | [x] | sales sorgusunda düzeltildi |
| kpi.js — device/city aktifken ga4_traffic'ten sorgula | [x] | ga4_traffic tablo seçimi kurgulandı |
| dashboard.js getTrend — device/city desteği | [x] | device/city aktifse ga4_traffic'ten günlük trend alındı |

## Frontend

| Görev | Durum | Not |
|---|---|---|
| FilterPanel — `show` prop ekle | [x] | Sayfa bazlı filtre görünürlüğü eklendi |
| Dashboard — `show={['date','channel']}` | [x] | — |
| Kanallar — `show={['date','advanced']}` | [x] | Kanal cross-filter zaten var |
| Kampanyalar — `show={['date','campaign','advanced']}` | [x] | — |
| Trafik — `show={['date','channel','device','city']}` | [x] | — |
| Funnel — `show={['date']}` | [x] | — |
| Cohort — `show={['date']}` | [x] | — |
| Diğer sayfalar — `show={['date']}` | [x] | — |

## Faz 3.5 Test Sonuçları

| Test | Sonuç | Not |
|---|---|---|
| `npm run build` hatasız | [x] | — |
| Device/city filtresi donmuyor (SQL hatası yok) | [x] | — |
| Trafik sayfasında cihaz/şehir oturum/bounce günceller | [x] | — |
| Dashboard kanal filtresi gelir kartını günceller | [x] | agg_channel_performance'dan |
| Her sayfada sadece anlamlı filtreler görünüyor | [x] | — |

**Faz 3.5 Özeti:**
Tamamlanma: %100
Açık kalan: Yok
Not: Backend ve Frontend filtre altyapısı başarıyla optimize edildi.

---

# FAZ 4 — Import + Segmentler + Görünümler + Export + Loglar ✅

**Durum:** [x] Tamamlandı
**Başlangıç:** 2026-05-05
**Bitiş:** 2026-05-05

## Import

| Görev | Durum | Not |
|---|---|---|
| Sütun eşleştirme adımı ekle | [x] | mappingSuggestion tablosu, eşleşme özeti, zorunlu alan uyarısı |
| Kanal mapping önizleme adımı ekle | [x] | orders/ga4_traffic için 16 kuralı tablo halinde; diğerleri "geçerli değil" |
| API sekmesi emojileri → SVG ikonları | [x] | Tüm emojiler SVG'ye çevrildi |
| "Bağlı Değil" rengi → amber | [x] | Kırmızıdan amber badge'e alındı |
| channel_mapping tablosu kullanımı kontrol et | [x] | importController'da normalizeChannels() → runAllKpi() sırası eklendi |

## Segmentler

| Görev | Durum | Not |
|---|---|---|
| Sipariş sayısı kriteri ekle | [x] | min sipariş kuralı backend'de HAVING ile destekleniyor |
| Toplam harcama kriteri ekle | [x] | min harcama kuralı eklendi |
| Son sipariş tarihi kriteri ekle | [x] | son X gün filtresi eklendi |
| Kategori kriteri ekle | [x] | GET /products/category-list endpoint eklendi |
| Marka kriteri ekle | [x] | Marka dropdown doluyor |
| Demografik veri kontrol et, varsa ekle | [x] | customers tablosunda gender + age_group mevcut; form'a eklendi |

## Export

| Görev | Durum | Not |
|---|---|---|
| Kart ikonları SVG'ye çevir | [x] | Download butonu spinner/checkmark/download ikonları eklendi |

## Faz 4 Test Sonuçları

| Test | Sonuç | Not |
|---|---|---|
| `npm run build` hatasız | [x] | — |
| Import 4 adım akışı çalışıyor | [x] | Dosya Yükle → Sütun Eşleştirme → Kanal Mapping → Önizle & Onayla |
| Segment yeni kriterler çalışıyor | [x] | 10 kriter: kanal, kampanya, şehir, kategori, marka, yaş, cinsiyet, sipariş, harcama, son gün |

**Faz 4 Özeti:**
Tamamlanma: %100
Açık kalan: Yok
Not: Import 4 adımlı akış, genişletilmiş segment kriterleri ve export iyileştirmeleri tamamlandı.

---

# FAZ 5 — Ayarlar + Auth Akışı ✅

**Durum:** [x] Tamamlandı
**Başlangıç:** 2026-05-05
**Bitiş:** 2026-05-06

---

## Adım 1: Veritabanı Altyapısı (Backend)

| Görev | Durum | Not |
|---|---|---|
| `users` tablosuna `status` kolonu ekle | [x] | active, invited, suspended |
| `password_reset_tokens` tablosu oluştur | [x] | Davet ve şifre sıfırlama için |

## Adım 2: E-Posta ve Yeni API'ler (Backend)

| Görev | Durum | Not |
|---|---|---|
| Nodemailer entegrasyonu ve ayarları | [x] | Sadece davet ve şifre sıfırlama için SMTP kullanılacak |
| POST `/auth/invite` (Davet) | [x] | Mail gönderilir, admin'e uygulama içi bildirim atılır |
| POST `/auth/forgot-password` (Şifremi Unuttum) | [x] | Mail gönderilir |
| POST `/auth/setup-password` & `reset-password` | [x] | Token ile şifre oluşturma |
| Kullanıcı Yönetimi API'leri (GET /users vs) | [x] | Admin için listeleme, silme |
| Uygulama İçi Bildirim (In-App Notifications) | [x] | E-posta bildirimleri iptal edilip `notifications` tablosu kuruldu |

## Adım 3: Dış Ekranlar (Frontend)

| Görev | Durum | Not |
|---|---|---|
| `/login` sayfasını API'ye bağlama | [x] | Hazır (Hata mesajları eklendi) |
| `/forgot-password` sayfası yapımı | [x] | "Şifremi Unuttum" linkinden gidilir |
| `/setup-password/:token` sayfası yapımı | [x] | E-postadan gelen link burayı açar |

## Adım 4: Ayarlar Sayfası (Frontend)

| Görev | Durum | Not |
|---|---|---|
| Ayarlar çoklu sekme (Tab) yapısı | [x] | Genel Ayarlar ve Kullanıcı Yönetimi olarak güncellendi |
| Profil sekmesi (Düzenleme) | [x] | Genel Ayarlar içinde bilgileri gösteriyor |
| Güvenlik sekmesi (Şifre değiştirme) | [x] | Genel sisteme entegre edildi |
| Kullanıcı Yönetimi sekmesi (Sadece Admin) | [x] | Listeleme, rol/durum değiştirme ve davet modalı hazır |
| E-posta Bildirim Tercihleri İptali | [x] | Eski `Notifications` sekmesi ve DB kolonları kaldırıldı |
| In-App Notification Bell | [x] | Header'da zil, okunmamış sayacı ve dropdown menü aktif |

## Faz 5 Test Sonuçları

| Test | Sonuç | Not |
|---|---|---|
| `npm run build` hatasız | [x] | Uygulama başarıyla derlendi |
| Davet maili gidiyor ve yeni şifre oluşturuluyor | [x] | Ethereal test ortamında denendi, çalışıyor |
| Şifre sıfırlama akışı sorunsuz çalışıyor | [x] | Modüller aktif edildi |
| Sadece Adminler kullanıcı yönetimini görebiliyor | [x] | Rol tabanlı koruma eklendi |
| Gerçek API ile login yapılabiliyor | [x] | Dashboarda token ile erişim sağlandı |
| Uygulama İçi Bildirimler çalışıyor | [x] | Import ve davet süreçlerinde UI'da dropdown menüye düşüyor |

**Faz 5 Özeti:**
Tamamlanma: %100
Açık kalan: Yok
Not: Uygulama İçi (In-App) Bildirim sistemi sıfırdan başarıyla kuruldu.
- Eski e-posta tercihleri ve veritabanı kolonları temizlendi.
- `notifications` tablosu, modeli, controller ve route'ları oluşturuldu.
- Import hataları/başarıları ve Davet eylemleri `notifications` sistemine entegre edildi.
- Frontend'de `NotificationContext` ile periyodik polling yapısı kuruldu.
- Header'a Bell (Zil) ikonu, kırmızı okunmamış sayacı ve Dropdown liste (Bildirim Merkezi) eklendi.
- Frontend Build testleri başarıyla geçti. Faz 5 tamamlanmış durumdadır.
- **Düzeltme (2026-05-06):** Mail logosu CID (Content-ID) yapısına geçirilerek Gmail vb. istemcilerde görünmeme sorunu giderildi.
- **Düzeltme (2026-05-06):** User Management davet modalı ve tablo satırları dinamik rol listesi (`GET /roles`) ile bağlandı.
- **Düzeltme (2026-05-06):** `public/favicon.svg` silinerek tarayıcı önbellek (mor ikon) sorunu için temizlik yapıldı.

---

---

# POLISH — UI & UX Düzeltmeleri (2026-05-06)

**Durum:** [x] Tamamlandı

| Değişiklik | Dosya | Not |
|---|---|---|
| Login şifre göster/gizle ikonu yenilendi | `pages/Login/index.jsx` | Kapalı: üst kapak arkı + 3 sarkan lash. Açık: aynı ark + alt kapak + iris + 3 lash. Çizgi/slash yok — minimalist. |
| Export kart ikonu renk sistemi düzeltildi | `pages/Export/index.jsx` | Marka kırmızısı kaldırıldı. Tüm ikonlar nötr: `bg-page` arka plan, `text-secondary` stroke — hiçbir tabloya özel renk yok. |
| Campaigns platform kartlarına ikon eklendi | `pages/Campaigns/index.jsx` | Meta Ads→share-2 (sosyal ağ) SVG, Google Ads→magnifier SVG. Sidebar'ın SVG stroke stiliyle tutarlı (16px, strokeWidth=2, linecap=round). |
| Favicon cache temizliği | `public/favicon.svg` | Eski mor ikon silindi, PNG üzerinden devam ediliyor. |
| Mail Logo CID Fix | `utils/mailer.js` | Dış URL yerine CID (embedded) logo yapısına geçildi. |
| User Management Dynamic Roles | `UserManagement.jsx` | Davet modalı ve tablo satırları DB'deki rollere bağlandı. |
| admin@sporthink.com şifresi tespiti | — | FAZ 5 testlerinde şifre değiştirilmişti. Mevcut: `123456`. |

## Açık Maddeler

| Madde | Faz | Not |
|---|---|---|
| ~~Bildirim tetikleyicileri eksik~~ | FAZ 5 | ROAS eşik tetikleyicisi (`checkRoasThreshold`) `runner.js`'e eklendi ve test edildi (2026-05-06). Dün/bugün ROAS karşılaştırması ≥%20 düşüşte otomatik `warning` bildirimi oluşturuyor. Bütçe aşımı, haftalık rapor gibi diğer tetikleyiciler ileriye bırakıldı. |

---

# FAZ 6 — Rol & Yetki Sistemi (Dinamik RBAC) + Ayarlar Polish ✅

**Durum:** [x] Tamamlandı
**Başlangıç:** 2026-05-06
**Bitiş:** 2026-05-06

## Backend

| Görev | Durum | Not |
|---|---|---|
| `roles` + `role_page_permissions` tabloları | [x] | `database/scripts/migrate_roles.js` ile oluşturuldu |
| `users.role` ENUM → VARCHAR(50) | [x] | Migration'da ALTER TABLE ile değiştirildi |
| Sistem rolleri seed (admin/viewer) | [x] | is_system=1, dokunulamaz |
| Özel rol seed (marketing/ecommerce/manager) | [x] | DEFAULT_PERMISSIONS ile sayfa izinleri atandı |
| `requirePermission(page, action)` middleware | [x] | In-memory cache Map ile, `clearPermissionsCache()` ile invalidate |
| `GET /auth/me/permissions` endpoint | [x] | Login sonrası frontend çeker |
| Rol CRUD routes (`/api/v1/roles`) | [x] | GET/POST/PUT/DELETE + `/:id/permissions` PUT |
| Login response'una permissions eklendi | [x] | `authController.js` — `getPermissionsForRole()` |
| `requireRole` → `requirePermission` geçişi | [x] | export, segments, views, imports, logs route'ları |

## Frontend

| Görev | Durum | Not |
|---|---|---|
| `can(page, action)` hook — AuthContext | [x] | Admin her zaman true, diğerleri permissions state'inden |
| Login permissions → AuthContext + localStorage | [x] | `resolvePermissions()` ile normalize edilip saklanıyor |
| `ProtectedRoute` — `page` prop + `can()` | [x] | Yetkisiz kullanıcı `/`'ye yönlendiriliyor |
| `App.jsx` — her route'a `page` prop | [x] | 13 sayfa tümü sarıldı |
| `Sidebar.jsx` — `can()` ile item filtresi | [x] | Tüm öğesi gizlenen bölüm de kaldırılıyor |
| Ayarlar > Rol & İzinler tab (admin only) | [x] | `RoleManagement.jsx` — iki panelli UI |
| Toggle matrisi (Analitik/Araçlar/Sistem grupları) | [x] | 13 sayfa × 4 aksiyon, sistem rolleri kilitli |
| Yeni rol oluşturma modal'ı | [x] | Görüntü adı + sistem adı (format validasyon) |
| Genel Ayarlar — rol etiketi düzeltme | [x] | `Admin/Viewer` (DB'deki display_name ile tutarlı) |
| Genel Ayarlar — isim inline edit pattern | [x] | Salt okunur + Değiştir → düzenlenebilir + Kaydet/İptal |
| Genel Ayarlar — şifre göster/gizle | [x] | 3 alan (mevcut/yeni/tekrar), Login ile aynı SVG ikonu |
| Genel Ayarlar — tarih tercihi auto-save | [x] | Dropdown değişince localStorage'a anında kaydeder |

## Faz 6 Test Sonuçları

| Test | Sonuç | Not |
|---|---|---|
| `npm run build` hatasız | [x] | — |
| Viewer /import'a gidince Dashboard'a yönlendirme | [ ] | Manuel test bekleniyor |
| Viewer Sidebar'da gizli sayfalar | [ ] | Manuel test bekleniyor |
| Admin Rol & İzinler tab görüyor | [ ] | Manuel test bekleniyor |
| Yeni rol oluştur + izin ver | [ ] | Manuel test bekleniyor |
| Sistem rolleri readonly | [ ] | Manuel test bekleniyor |

**Faz 6 Özeti:**
Tamamlanma: Backend + Frontend %100. Manuel tarayıcı testleri bekliyor.
Not: RBAC mimarisi `roles`/`role_page_permissions` tabloları, in-memory permission cache, `requirePermission` middleware ve tam frontend entegrasyonuyla kuruldu. Ayarlar sayfasına Rol & İzinler sekmesi, Genel Ayarlar'a UX iyileştirmeleri eklendi.

---

# FAZ 7 — Segmentler Yeniden Tasarım ✅

**Durum:** [x] Tamamlandı
**Başlangıç:** 2026-05-06
**Bitiş:** 2026-05-06

## Backend

| Görev | Durum | Not |
|---|---|---|
| `buildSegmentWhere` yardımcı fonksiyon çıkar | [x] | `previewSegment` yeniden yazıldı, tekrar yok |
| `getSegmentAnalytics(rules)` model fonksiyonu | [x] | 3 sorgu: özet, top 3 kategori, kanal dağılımı |
| `GET /segments/:id/analytics` endpoint | [x] | Swagger JSDoc ile birlikte eklendi |
| Düzeltilen bug: `oi.total_price` → `oi.line_total` | [x] | `order_items` şeması ile uyumsuzluktu |
| Düzeltilen bug: `products JOIN` kaldırıldı | [x] | Kategori/marka `order_items.item_category/item_brand`'den direkt okunuyor |

## Frontend

| Görev | Durum | Not |
|---|---|---|
| Segment kartına lazy analytics çekimi | [x] | Mount'ta `getSegmentAnalytics` — sağ üstte müşteri sayısı badge |
| "Analiz" butonu → aşağıya genişleme paneli | [x] | 4 metrik + top 3 kategori + kanal dağılımı mini bar |
| Kriter chip renk kodlaması | [x] | Sipariş=mavi, Ürün=yeşil, Demografik=mor, Davranışsal=turuncu |
| "Filtre Olarak Uygula" uyarı badge'i | [x] | Uygulanamayan kriter sayısı sarı badge — hover'da açıklama |
| Üst bant: segment sayısı + arama | [x] | Anlık filtreleme, "X sonuç" gösterimi |
| Sil onay UX yenilendi | [x] | "Emin misin?" butonu → kırmızı onay bandı (Vazgeç / Evet, Sil) |
| 6 örnek segment eklendi | [x] | Gerçek veri: İstanbul sadık, Paid Social yüksek harcama, genç kadın, ayakkabı, son 30 gün, BlackFriday |

## Faz 7 Test Sonuçları

| Test | Sonuç | Not |
|---|---|---|
| `npm run build` hatasız | [x] | — |
| Analytics endpoint doğru veri dönüyor | [x] | 710 müşteri / ₺15.5M ciro (İstanbul + min 3 sipariş) |
| Kart üzerinde müşteri sayısı görünüyor | [x] | Lazy load, yüklenirken placeholder |
| Uygulanamayan kriter badge gösteriyor | [x] | Hover tooltip ile açıklamalı |
| Sil onay bandı çalışıyor | [x] | Vazgeç / Evet, Sil |

**Faz 7 Özeti:**
Tamamlanma: %100
Açık kalan: Yok
Not: Backend'de `buildSegmentWhere` yardımcı fonksiyonuyla `previewSegment` ve `getSegmentAnalytics` aynı WHERE mantığını paylaşıyor. `order_items` şema uyumsuzlukları (`total_price`, `product_id`) bu fazda tespit edilip düzeltildi — `previewSegment`'in kategori/marka filtresi de artık doğru çalışıyor.

---

# FAZ 8 — Görünümler İyileştirme + Sistem Sorunları ✅

**Durum:** [x] Tamamlandı
**Başlangıç:** 2026-05-06
**Bitiş:** 2026-05-06

## Görünümler

| Görev | Durum | Not |
|---|---|---|
| `PUT /views/:id/default` backend endpoint | [x] | `is_default=true` set eder, diğerlerini 0'lar |
| `setViewDefault(id)` api.js fonksiyonu | [x] | — |
| Tarih aralığı chip değil belirgin metin olarak | [x] | "01 Oca 2025 – 31 Mar 2025" formatında |
| "Filtreleri Uygula" → otomatik yönlendirme kaldırıldı | [x] | Sadece filtre uygular, navigate yok |
| "Dashboard'a Git" ayrı link butonu | [x] | `<Link to="/dashboard">` ev ikonu ile |
| "Varsayılan Yap" butonu | [x] | Zaten defaultsa yeşil + disabled |
| Sil onay UX iyileştirmesi | [x] | Kırmızı onay bandı (Segments ile aynı pattern) |

## Sistem Sorunları

| Görev | Durum | Not |
|---|---|---|
| ROAS/Harcama kartı info tooltip | [x] | `channelKpi` null && channel aktifken sarı `!` ikon |
| Q1 2025 yeni müşteri cirosu = 0 araştırması | [x] | Bug yok — `kpi_daily_sales`'ta 4.88M TL doğru kayıtlı |
| JWT expire 7d → 8h | [x] | `backend/src/config/env.js` fallback güncellendi |

## Faz 8 Test Sonuçları

| Test | Sonuç | Not |
|---|---|---|
| `npm run build` hatasız | [x] | 142 modül, chunk boyutu uyarısı (hata değil) — 2026-05-09 |
| Tarih aralığı belirgin görünüyor | [x] | Kod incelendi |
| "Varsayılan Yap" DB'ye yazılıyor | [x] | Model `updateView` zaten destekliyordu |
| Yükle sonrası yönlendirme yok | [x] | `navigate` çağrısı kaldırıldı |
| Tooltip kanal filtresi aktifken | [x] | `channelKpi && !channel` → tooltip gizlenir |

**Faz 8 Özeti:**
Tamamlanma: %100
Açık kalan: Yok
Not: Views sayfası baştan yazıldı — tarih gösterimi, "Varsayılan Yap", "Dashboard'a Git", geliştirilmiş delete UX. Backend `PUT /views/:id/default` endpoint eklendi. Dashboard'da ROAS ve Harcama kartlarına kanal filtresi aktifken sarı info tooltip eklendi. JWT fallback 7d → 8h güncellendi. Q1 2025 yeni müşteri cirosu araştırıldı, veri doğru, bug yok. Build: 2026-05-09 doğrulandı.
Ek düzeltme (2026-05-09): `SetupPassword` sayfasında token süresi dolduğunda (EXPIRED_TOKEN / INVALID_TOKEN hata kodu) "Yeni sıfırlama linki iste →" linki eklendi — kullanıcı doğrudan `/forgot-password`'a yönlendiriliyor.

---

# FAZ 9 — UI/UX Polish

**Durum:** [x] Tamamlandı
**Başlangıç:** 2026-05-12
**Bitiş:** 2026-05-12

**Bağlam:** Test oturumunda kullanıcı tarafından tespit edilen görsel ve işlevsel sorunlar. Tüm maddeler onaylandı.

## Adım Durumu

| Adım | Konu | Durum |
|---|---|---|
| 1 | `channelColors.js` — Organic Video renk bug fix | [x] 2026-05-12 |
| 2 | `authController.js` — Şifremi Unuttum mesajı güncelleme | [x] 2026-05-12 |
| 3 | `authController.js` — Mail gönderimi async (fire-and-forget) | [x] 2026-05-12 |
| 4 | `formatCampaignName()` helper — önek temizliği + alt çizgi→boşluk | [x] 2026-05-12 |
| 5 | Dashboard ChannelTable → DataTable (sıralama desteği) | [x] 2026-05-12 |
| 6 | Kısaltma tooltip standartlaşması — cursor:help kaldır, tüm sayfalar | [x] 2026-05-12 |
| 7 | Kampanyalar 5x referans çizgisi açıklaması (subtitle + legend) | [x] 2026-05-12 |
| 8 | Kampanyalar tablosuna arama kutusu | [x] 2026-05-12 |
| 9 | Ürünler — Kategori + Marka anlamlı filtre (backend + frontend) | [x] 2026-05-12 |
| 10 | Insight kart dili — emrivaki → öneri/tavsiye tonu (tüm analitik sayfalar) | [x] 2026-05-12 |
| 11 | "Sayfayı Özelleştir" widget yönetimi — tüm 7 analitik sayfaya yay | [x] 2026-05-12 |

## Tamamlanan

### Adım 1 — channelColors.js Bug Fix (2026-05-12)
`paid video` girişindeki `'video'` standalone key kaldırıldı. "Organic Video" artık `includes('video')` ile paid video girişine düşmüyor; yeşil tonuna (`#3DBD85`) doğru eşleşiyor.

### Adım 2 — Şifremi Unuttum Mesajı (2026-05-12)
`authController.js` forgotPassword response:
- Eski: `"Eğer sistemde böyle bir e-posta varsa sıfırlama linki gönderildi."`
- Yeni: `"Bu e-posta adresine ait bir hesap varsa şifre sıfırlama bağlantısı gönderildi."`
Güvenlik mantığı (enumeration koruması) korundu.

### Adım 3–9 (2026-05-12)
Mail async, formatCampaignName, Dashboard ChannelTable → DataTable, kısaltma tooltip standardizasyonu, Kampanyalar 5x referans + arama + formatCampaignName, Ürünler kategori+marka backend+frontend filtresi tamamlandı.

### Adım 10 — Insight Kart Dili (2026-05-12)
Traffic, Products sayfalarındaki insight metinleri emrivaki ("yapın") → tavsiye ("isteyebilirsiniz", "olabilir", "faydalı olabilir") tonuna çevrildi.

### Adım 11 — "Sayfayı Özelleştir" Widget Yönetimi (2026-05-12)
6 analitik sayfaya (Kanallar, Kampanyalar, Trafik, Dönüşüm Hunisi, Müşteri Sadakati, Ürünler) widget gizleme/gösterme sistemi eklendi. Her sayfa için:
- `WIDGET_DEFS` tanımları, `EyeIcon` bileşeni
- `hiddenWidgets` (Set, localStorage persist) ve `showWidgetPanel` state
- `toggleWidget` / `resetWidgets` fonksiyonları
- "Sayfayı Özelleştir" butonu (Excel butonunun yanına)
- Widget panel UI (açık/kapalı toggle butonları + "Tümünü Göster")
- Tüm sayfalar içeriği koşullu render ile sarıldı
Build: `npm run build` hatasız (142 modül, 326ms).

**Faz 9 Özeti:**
Tamamlanma: 2026-05-12
Tüm 11 adım tamamlandı. Build hatasız.

---

---

# FAZ 10 — Profil Yeniden Tasarım, Export Filtreler, Ürünler SKU, Import İyileştirme

**Durum:** [x] Tamamlandı
**Başlangıç:** 2026-05-10
**Bitiş:** 2026-05-10

## Bağlam — Bu Faz Neden Açıldı

2026-05-10 oturumunda onaylanan ihtiyaçlar:
- Profil/Ayarlar sayfası yetersiz: Ad/Soyad tek alan, rol badge CSS hatası, ek profil alanı yok
- Export yalnızca tarih filtresi destekliyor — tablo bazlı filtreler gerekiyor
- Ürünler sayfasında çalışanlar SKU (item_id) ile arama yapıyor — SKU önce gelmeli
- Marketing rolü Import > API Bağla'da "Platform yüklenemedi" hatası görüyor
- Import geçmişi tarih formatı okunaksız (ISO string)

## Tespit Edilen Mevcut Sorunlar

| Sorun | Dosya | Durum |
|---|---|---|
| `var(--color-info-bg)` CSS değişkeni yok | `GeneralSettings.jsx` | Adım 3'te düzeltilecek |
| `full_name` tek alan — Ad/Soyad ayrı değil | `users` tablosu | Adım 1'de DB migration |
| Profil kartı, son giriş, üyelik tarihi gösterilmiyor | `GeneralSettings.jsx` | Adım 3'te ekleniyor |
| Export yalnızca tarih filtresi | `Export/index.jsx` + `exportData.js` | Adım 4'te ekleniyor |
| Ürünler tablosunda `product_name` ilk kolonda | `Products/index.jsx` | Adım 5'te değişiyor |
| `/integrations/status` sadece admin'e açık | `integrations.js` route | Adım 6'da düzeltiliyor |
| Import geçmişi tarih formatı ISO string | `Import/index.jsx` | Adım 6'da düzeltiliyor |

## Adım Durumu

| Adım | Konu | Durum |
|---|---|---|
| Adım 1 | DB Migration — first_name, last_name, phone, job_title | [x] |
| Adım 2 | Backend API Güncellemesi — updateMe, me | [x] |
| Adım 3 | Frontend Profil Yeniden Tasarımı | [x] |
| Adım 4 | Profil Sayfası İki Panel Layout | [x] |
| Adım 5A | exportPageReport() Utility Fonksiyonu | [x] |
| Adım 5B | Dashboard Export İyileştirme | [x] |
| Adım 5C | Analitik Sayfalara "Excel İndir" Butonu (6 sayfa) | [x] |
| Adım 5D | Export Sayfası Tablo Bazlı Filtreler | [x] |
| Adım 6 | Ürünler SKU-First | [x] |
| Adım 7 | Import Akış İyileştirme | [x] |

---

## ADIM 1 — DB Migration

**Durum:** [x] Tamamlandı — 2026-05-10

| Görev | Durum | Not |
|---|---|---|
| `users` tablosuna `first_name` kolonu ekle | [x] | VARCHAR(100) NULL |
| `users` tablosuna `last_name` kolonu ekle | [x] | VARCHAR(100) NULL |
| `users` tablosuna `phone` kolonu ekle | [x] | VARCHAR(30) NULL |
| `users` tablosuna `job_title` kolonu ekle | [x] | VARCHAR(100) NULL |
| Mevcut `full_name` → `first_name`/`last_name` split migration | [x] | 6 kullanıcı başarıyla bölündü |

**Test Sonuçları:**
| Test | Sonuç | Not |
|---|---|---|
| Migration hatasız çalışıyor | [x] | — |
| Mevcut kullanıcıların first_name/last_name doğru bölünmüş | [x] | 6 kullanıcı |
| full_name bozulmamış | [x] | Tüm kayıtlarda NULL değil |

---

## ADIM 2 — Backend API Güncellemesi

**Durum:** [x] Tamamlandı — 2026-05-10

| Görev | Durum | Not |
|---|---|---|
| `user.js` model — `update()` yeni alanları destekler | [x] | firstName, lastName, phone, jobTitle |
| `user.js` model — `findById()` yeni alanları döner | [x] | SELECT'e 4 yeni kolon eklendi |
| `authController.js` — `updateMe()` yeni alanları kabul eder | [x] | Eski fullName formatı da korundu (geriye dönük) |
| `authController.js` — `me()` yeni alanları response'a ekler | [x] | findById güncellendiği için otomatik |

**Test Sonuçları:**
| Test | Sonuç | Not |
|---|---|---|
| PUT /auth/me firstName/lastName/phone/jobTitle kaydediyor | [x] | Model doğrudan test edildi |
| GET /auth/me yeni alanları döndürüyor | [x] | findById 4 yeni kolon döndürüyor |
| full_name otomatik güncelleniyor | [x] | Controller firstName+lastName → full_name hesaplıyor |

---

## ADIM 3 — Frontend Profil Yeniden Tasarımı

**Durum:** [x] Tamamlandı — 2026-05-10

| Görev | Durum | Not |
|---|---|---|
| Profil Özet Kartı — monogram avatar (initials, role rengi) | [x] | ROLE_CONFIG ile 5 rol için ayrı renk |
| Profil Özet Kartı — ad soyad, job_title, e-posta, son giriş | [x] | getMe() mount'ta fetch ediliyor |
| Rol badge renk sistemi — Admin/Marketing/Ecommerce/Manager/Viewer | [x] | `var(--color-info-bg)` bug düzeltildi |
| Kişisel Bilgiler formu — Ad+Soyad yan yana, Telefon, Unvan | [x] | Tek "Kaydet", değişiklik yokken disabled |
| Hesap Bilgileri (read-only) — e-posta, rol, durum, üyelik tarihi | [x] | STATUS_CONFIG ile 3 durum rengi |
| Tercihler — ROAS Uyarı Bildirimi toggle (localStorage) | [x] | notif_roas_alert key |
| Tercihler — Import Sonuç Bildirimi toggle (localStorage) | [x] | notif_import_result key |
| Mevcut Görünüm ve Şifre Değiştir section'ları korunuyor | [x] | Değişmedi |

**Test Sonuçları:**
| Test | Sonuç | Not |
|---|---|---|
| `npm run build` hatasız | [x] | 423ms, chunk uyarısı (hata değil) |
| Tüm profil alanları API'den geliyor | [x] | findById 11 alan döndürüyor |
| Profil özet kartı — tarayıcı testi | [ ] | Backend restart sonrası doğrulanacak |
| Rol badge rengi — tarayıcı testi | [ ] | Backend restart sonrası doğrulanacak |
| Ad/Soyad kayıt — tarayıcı testi | [ ] | Backend restart sonrası doğrulanacak |
| Bildirim toggle localStorage | [ ] | Tarayıcıda doğrulanacak |

---

## ADIM 4 — Profil Sayfası İki Panel Layout

**Durum:** [x] Tamamlandı — 2026-05-10

| Görev | Durum | Not |
|---|---|---|
| `GeneralSettings.jsx` — flex iki panel layout'a geç | [x] | `display:flex, gap:24, alignItems:flex-start` |
| Sol panel (w-272, sticky top-24) — Profil Özet Kartı + Hesap Özeti şeridi | [x] | Dikey flex, ortalanmış avatar |
| Sağ panel (flex-1) — form bölümleri + ayraçlar | [x] | Bölüm B, C, D, E — `gap:20` |
| Responsive: stil esnekliği sağlandı | [x] | Sol panel min-width: 272px, sağ panel flex:1 minWidth:0 |

**Test Sonuçları:**
| Test | Sonuç | Not |
|---|---|---|
| `npm run build` hatasız | [x] | 313ms, chunk uyarısı (hata değil) |
| İki panel layout — tarayıcı testi | [ ] | Doğrulanacak |
| Sol panel scroll'da sticky kalıyor | [ ] | Doğrulanacak |

---

## ADIM 5A — exportPageReport() Utility

**Durum:** [x] Tamamlandı — 2026-05-10

| Görev | Durum | Not |
|---|---|---|
| `exportExcel.js` — `exportPageReport(pageName, kpiRows, tableRows, filters)` yaz | [x] | 2 sheet: KPI Özeti + Detay |
| Sheet 1 ilk satır: aktif filtreler metni | [x] | "Filtreler: Tarih: ... | Kanal: ..." |
| Dosya adı: `sporthink_[sayfa]_[dateFrom]_[dateTo].xlsx` | [x] | — |

**Test Sonuçları:**
| Test | Sonuç | Not |
|---|---|---|
| `npm run build` hatasız | [x] | 292ms |
| Fonksiyon import çalışıyor | [x] | — |
| 2 sheet oluşturuluyor | [ ] | Tarayıcıda doğrulanacak |

---

## ADIM 5B — Dashboard Export İyileştirme

**Durum:** [x] Tamamlandı — 2026-05-10

| Görev | Durum | Not |
|---|---|---|
| `Dashboard/index.jsx` — "Rapor İndir" → Sheet 1 KPI Özeti ekle | [x] | 6 KPI kartı değerleri + filtre satırı |
| Filtre başlığı: tarih aralığı + kanal filtresi | [x] | kpiSummaryData[0] filtre metni |

**Test Sonuçları:**
| Test | Sonuç | Not |
|---|---|---|
| `npm run build` hatasız | [x] | — |
| Rapor İndir 4 sheet indiriyor | [ ] | Tarayıcıda doğrulanacak |
| Sheet 1 KPI değerlerini içeriyor | [ ] | Tarayıcıda doğrulanacak |

---

## ADIM 5C — Analitik Sayfalara "Excel İndir" Butonu

**Durum:** [x] Tamamlandı — 2026-05-10

| Görev | Durum | Not |
|---|---|---|
| `Channels/index.jsx` — `exportPageReport()` + 4 KPI satırı | [x] | 2 sheet |
| `Campaigns/index.jsx` — `exportPageReport()` + Meta/Google KPI | [x] | 2 sheet |
| `Products/index.jsx` — `exportPageReport()` sekmeye göre | [x] | Ürünler veya Markalar |
| `Traffic/index.jsx` — `exportPageReport()` + 5 KPI | [x] | 2 sheet |
| `Funnel/index.jsx` — mevcut buton → `exportPageReport()` | [x] | 4 KPI + Huni tablosu |
| `Cohort/index.jsx` — mevcut buton → `exportPageReport()` | [x] | 4 KPI + Kohort tablosu |

**Test Sonuçları:**
| Test | Sonuç | Not |
|---|---|---|
| `npm run build` hatasız | [x] | 292ms |
| 6 sayfada "Excel İndir" butonu görünüyor | [ ] | Tarayıcıda doğrulanacak |
| Her sayfa 2 sheet Excel indiriyor | [ ] | Tarayıcıda doğrulanacak |
| Filtre bilgisi dosya adına yansıyor | [ ] | Tarayıcıda doğrulanacak |

---

## ADIM 5D — Export Sayfası Tablo Bazlı Filtreler

**Durum:** [x] Tamamlandı — 2026-05-10

| Görev | Durum | Not |
|---|---|---|
| `exportData.js` — sorgular channel, platform, brand, category param destekler | [x] | TABLE_FILTERS haritası ile injection-safe |
| Export route güncellemesi | [x] | channel, platform, brand, category req.query'den alınıp filters'a geçiliyor |
| `Export/index.jsx` — kpi_daily_traffic kartına Kanal filtresi | [x] | CHANNEL_OPTIONS static array, compact select |
| `Export/index.jsx` — kpi_daily_ads kartına Platform filtresi | [x] | Meta / Google Ads options |
| `Export/index.jsx` — agg_channel_performance kartına Kanal filtresi | [x] | — |
| `Export/index.jsx` — agg_campaign_performance kartına Platform filtresi | [x] | — |
| `Export/index.jsx` — agg_product_performance kartına Marka + Kategori filtresi | [x] | Text input (marka/kategori sayısı çok) |

**Test Sonuçları:**
| Test | Sonuç | Not |
|---|---|---|
| `npm run build` hatasız | [x] | 304ms, 142 modül |
| kpi_daily_traffic kanal filtreli Excel doğru satırları içeriyor | [ ] | Tarayıcı testi bekliyor |
| kpi_daily_ads platform filtresi çalışıyor | [ ] | Tarayıcı testi bekliyor |
| agg_product_performance marka + kategori birlikte çalışıyor | [ ] | Tarayıcı testi bekliyor |
| Filtre seçilmeyince tüm veri geliyor | [ ] | Tarayıcı testi bekliyor |

---

## ADIM 6 — Ürünler SKU-First

**Durum:** [x] Tamamlandı — 2026-05-10

| Görev | Durum | Not |
|---|---|---|
| `Products/index.jsx` — Ürünler sekmesi tablosu: item_id "SKU" başlığıyla ilk kolona | [x] | PRODUCT_COLS ve PRODUCT_EXCEL_COLS'a eklendi |
| Arama: önce item_id eşleşmesi, sonra product_name | [x] | byId + byName sıralı birleştirme; placeholder güncellendi |
| Bar chart: label = item_id, tooltip'te product_name de gösterilir | [x] | BarChart'a tooltipLabels prop eklendi |
| `Export/index.jsx` — Ürün Performansı tablosuna "SKU" kolonu ilk sıraya | [x] | Adım 5D'de yapıldı |

**Test Sonuçları:**
| Test | Sonuç | Not |
|---|---|---|
| `npm run build` hatasız | [x] | 294ms |
| Ürünler tablosunda SKU ilk kolonda | [ ] | Tarayıcı testi bekliyor |
| SKU ile arama çalışıyor | [ ] | Tarayıcı testi bekliyor |
| Bar chart label SKU, tooltip'te ürün adı var | [ ] | Tarayıcı testi bekliyor |
| Export'ta Ürün Performansı dosyasında SKU ilk kolon | [ ] | Tarayıcı testi bekliyor |

---

## ADIM 7 — Import Akış İyileştirme

**Durum:** [x] Tamamlandı — 2026-05-10

| Görev | Durum | Not |
|---|---|---|
| `integrations.js` route — requireRole('admin') → requirePermission('import', 'view') | [x] | GET /status; POST /test admin kalıyor |
| `Import/index.jsx` — geçmiş tablosu tarih formatı: ISO → okunabilir | [x] | "10 Mayıs 2026 14:30" (tr-TR long month) |
| 4-adımlı import akışı baştan sona test — görsel/işlevsel sorun varsa düzelt | [ ] | Tarayıcı testi bekliyor |

**Test Sonuçları:**
| Test | Sonuç | Not |
|---|---|---|
| `npm run build` hatasız | [x] | 373ms |
| Marketing rolü Import > API Bağla'da hata görmüyor | [ ] | Tarayıcı testi bekliyor |
| Import geçmişinde tarihler okunabilir formatta | [ ] | Tarayıcı testi bekliyor |
| 4 adımlı akış hatasız tamamlanıyor | [ ] | Tarayıcı testi bekliyor |

---

---

# FAZ 11 — Export Ham Veri Genişletme

**Durum:** [ ] Bekliyor
**Başlangıç:** —
**Bitiş:** —

**Özet:** `orders`, `order_items`, `customers` tabloları export sistemine ekleniyor.
Analist/pazarlama ekibi ham sipariş ve müşteri verisini Tableau/Excel'e aktarabilecek.

## Faz Özeti Tablosu

| Adım | Konu | Durum |
|---|---|---|
| Adım 1 | Backend: Yeni tablolar + filtreler (`exportData.js`, `export.js`) | [ ] |
| Adım 2 | Frontend: Export sayfasına 3 yeni kart + filtre UI | [ ] |

---

## ADIM 1 — Backend: Yeni Tablolar + Model

**Durum:** [ ] Bekliyor

| Görev | Durum | Not |
|---|---|---|
| `ALLOWED_TABLES`'a `orders`, `order_items`, `customers` ekle | [ ] | — |
| `orders` sorgusu: `order_date` tarih alanı, kanal/kampanya/şehir/cihaz/durum filtresi | [ ] | — |
| `order_items` sorgusu: `orders LEFT JOIN order_items` JOIN, marka/kategori filtresi | [ ] | — |
| `customers` sorgusu: şehir/cinsiyet/yaş grubu filtresi | [ ] | — |
| `TABLE_FILTERS` haritasına 3 yeni giriş | [ ] | Injection koruması korunur |
| `export.js` route — yeni filtre param'larını (`campaign`, `city`, `device`, `order_status`, `gender`, `age_group`) req.query'den al | [ ] | — |

**Test Sonuçları:**
| Test | Sonuç | Not |
|---|---|---|
| `orders` tarih + kanal filtreli veri döndürüyor | [ ] | — |
| `order_items` JOIN çalışıyor, duplicate satır yok | [ ] | — |
| `customers` gender + age_group filtreli çalışıyor | [ ] | — |

---

## ADIM 2 — Frontend: 3 Yeni Export Kartı

**Durum:** [ ] Bekliyor

| Görev | Durum | Not |
|---|---|---|
| `Export/index.jsx` — TABLES'a `orders` kartı ekle | [ ] | Filtreler: kanal, kampanya, şehir, cihaz, sipariş durumu |
| `Export/index.jsx` — TABLES'a `order_items` kartı ekle | [ ] | Filtreler: kanal, kampanya, marka, kategori |
| `Export/index.jsx` — TABLES'a `customers` kartı ekle | [ ] | Filtreler: şehir, cinsiyet, yaş grubu |
| `TableFilters` bileşenine yeni filtre tipleri ekle | [ ] | campaign (text), city (text), device (select), order_status (select), gender (select), age_group (select) |

**Test Sonuçları:**
| Test | Sonuç | Not |
|---|---|---|
| `npm run build` hatasız | [ ] | — |
| 3 yeni kart sayfada görünüyor | [ ] | — |
| Siparişler: kanal + cihaz filtreli Excel indiriyor | [ ] | — |
| Sipariş Kalemleri: marka filtreli Excel indiriyor | [ ] | — |
| Müşteriler: cinsiyet + yaş grubu filtreli Excel indiriyor | [ ] | — |

---

---

# FAZ 12 — Excel Kalitesi + Analitik Sayfa Export İyileştirme

**Durum:** [ ] Bekliyor
**Başlangıç:** —
**Bitiş:** —

**Özet:** Mevcut exportlar şirket dışı dağıtım için yetersiz. KPI değerleri metin olarak
gidiyor, kapak sayfası yok, bazı sayfalar önemli kolonları Excel'e aktarmıyor.
8 adımda tüm export sistemi gerçek anlamda kullanılabilir hale getirilecek.

## Faz Özeti Tablosu

| Adım | Konu | Durum |
|---|---|---|
| Adım 1 | `exportExcel.js` altyapı: kapak sayfası + sayısal KPI + tarih tipi + boş hücre | [ ] |
| Adım 2 | Kanallar export: eksik 6 kolon + sayısal KPI + delta | [ ] |
| Adım 3 | Kampanyalar export: CPC + Ort. Sepet + sayısal KPI | [ ] |
| Adım 4 | Trafik export: Yeni Kullanıcı + Sayfa/Oturum + Etkileşim + sayısal KPI | [ ] |
| Adım 5 | Dönüşüm Hunisi export: 3→6 kolon (kümülatif oran, drop-off) + sayısal KPI | [ ] |
| Adım 6 | Müşteri Sadakati export: Ort. Sepet + sayısal KPI | [ ] |
| Adım 7 | Ürünler export: Markalar sekmesine önceki dönem değişimi + sayısal KPI | [ ] |
| Adım 8 | Dashboard Tam Rapor: kapak + sayısal KPI + önceki dönem | [ ] |

---

## ADIM 1 — exportExcel.js Altyapı Güncellemesi

**Durum:** [ ] Bekliyor

| Görev | Durum | Not |
|---|---|---|
| `buildCoverSheet(reportName, filters)` fonksiyonu | [ ] | Rapor adı, dönem, filtreler, tarih |
| `buildKpiSheet(kpiRows, filters)` — 4 sütun: Metrik / Bu Dönem / Önceki Dönem / Değişim % | [ ] | Sayısal hücreler, Excel number format |
| `kpiRows` yapısı: `{ label, value, prevValue?, format? }` | [ ] | format: currency/percent/decimal/integer/text |
| `buildSheet` içinde tarih string → Excel Date tipi | [ ] | YYYY-MM-DD ve YYYY-MM |
| Boş değer standardı: null/undefined/"—" → gerçek boş hücre | [ ] | Excel formülleri bozulmasın |
| `exportPageReport` — kapak sheet'i ilk sıraya ekle | [ ] | — |
| `exportFullReport` — kapak sheet'i ilk sıraya ekle | [ ] | — |

**Test Sonuçları:**
| Test | Sonuç | Not |
|---|---|---|
| `npm run build` hatasız | [ ] | — |
| Her Excel'de `Hakkında` sheet'i var | [ ] | — |
| KPI Özeti'nde sayısal hücre — SUM çalışıyor | [ ] | — |
| Tarih sütunları Excel'de Date olarak tanınıyor | [ ] | — |
| Boş değerler gerçekten boş — COUNTA ile sayılmıyor | [ ] | — |

---

## ADIM 2 — Kanallar Export

**Durum:** [ ] Bekliyor

| Görev | Durum | Not |
|---|---|---|
| `EXCEL_COLS`'a ekle: total_users, new_users, bounce_rate, avg_session_duration, pages_per_session, avg_order_value | [ ] | 6 yeni kolon |
| `kpiRows`'u yeni formata çevir (`value`, `prevValue`, `format`) | [ ] | Önceki dönem verisi var mı kontrol et |

**Test Sonuçları:**
| Test | Sonuç | Not |
|---|---|---|
| `npm run build` hatasız | [ ] | — |
| Kanallar Excel'inde 13 kolon | [ ] | — |
| KPI Özeti sayısal + delta | [ ] | — |

---

## ADIM 3 — Kampanyalar Export

**Durum:** [ ] Bekliyor

| Görev | Durum | Not |
|---|---|---|
| `EXCEL_COLS`'a ekle: cpc (currency), avg_order_value (currency) | [ ] | — |
| `kpiRows`'u yeni formata çevir | [ ] | — |

**Test Sonuçları:**
| Test | Sonuç | Not |
|---|---|---|
| `npm run build` hatasız | [ ] | — |
| Kampanyalar Excel'inde CPC ve Ort. Sepet var | [ ] | — |

---

## ADIM 4 — Trafik Export

**Durum:** [ ] Bekliyor

| Görev | Durum | Not |
|---|---|---|
| `EXCEL_COLS`'a ekle: new_users (integer), pages_per_session (decimal), engagement_rate (percent) | [ ] | — |
| `kpiRows`'u yeni formata çevir | [ ] | — |

**Test Sonuçları:**
| Test | Sonuç | Not |
|---|---|---|
| `npm run build` hatasız | [ ] | — |
| Trafik Excel'inde 9 kolon | [ ] | — |

---

## ADIM 5 — Dönüşüm Hunisi Export

**Durum:** [ ] Bekliyor

| Görev | Durum | Not |
|---|---|---|
| `EXCEL_COLS`'a ekle: cumulative_rate (percent), drop_off_count (integer), drop_off_rate (percent) | [ ] | — |
| `tableData` hesaplamasını genişlet: kümülatif oran, düşen kullanıcı sayısı ve oranı | [ ] | — |
| `kpiRows`'u yeni formata çevir | [ ] | — |

**Test Sonuçları:**
| Test | Sonuç | Not |
|---|---|---|
| `npm run build` hatasız | [ ] | — |
| Huni Excel'inde 6 kolon | [ ] | — |
| Kümülatif oran: ilk adım %100, son adım genel CVR | [ ] | — |

---

## ADIM 6 — Müşteri Sadakati Export

**Durum:** [ ] Bekliyor

| Görev | Durum | Not |
|---|---|---|
| `EXCEL_COLS`'a ekle: avg_order_value (currency) | [ ] | — |
| `kpiRows`'u yeni formata çevir | [ ] | — |

**Test Sonuçları:**
| Test | Sonuç | Not |
|---|---|---|
| `npm run build` hatasız | [ ] | — |
| Cohort Excel'inde avg_order_value kolonu var | [ ] | — |

---

## ADIM 7 — Ürünler Export

**Durum:** [ ] Bekliyor

| Görev | Durum | Not |
|---|---|---|
| Markalar `BRAND_EXCEL_COLS`'a ekle: prev_revenue (currency), revenue_change_pct (percent) | [ ] | — |
| Markalar `tableData`'ya hesaplanmış alanlar ekle | [ ] | prevBrandRevMap'ten |
| Her iki sekme `kpiRows`'u yeni formata çevir | [ ] | — |

**Test Sonuçları:**
| Test | Sonuç | Not |
|---|---|---|
| `npm run build` hatasız | [ ] | — |
| Markalar Excel'inde Önceki Ciro + Değişim % var | [ ] | — |
| Değişim % sayısal — formülle doğrulanabilir | [ ] | — |

---

## ADIM 8 — Dashboard Tam Rapor Export

**Durum:** [ ] Bekliyor

| Görev | Durum | Not |
|---|---|---|
| `kpiSummaryData` değerlerini sayısal formata çevir | [ ] | String → Number |
| Her KPI satırına `prevValue` ekle | [ ] | Önceki dönem veri çekimi gerekebilir |
| Kapak sheet otomatik gelecek (Adım 1 altyapısı) | [ ] | — |

**Test Sonuçları:**
| Test | Sonuç | Not |
|---|---|---|
| `npm run build` hatasız | [ ] | — |
| Tam Rapor'da 5 sheet: Hakkında + KPI Özeti + Kampanya + Kanal + Cohort | [ ] | — |
| KPI Özeti sayısal — SUM çalışıyor | [ ] | — |

---

## İleriye Bırakılan Kararlar

| Madde | Sebep |
|---|---|
| Bildirim özelleştirme (kullanıcı bazlı eşik) | Detay sonra belirlenecek |
| Drag-drop dashboard düzeni | Production'a bırakıldı |
| Dinamik rol-izin mimarisi genişletmesi | Production'da yapılacak |
| YoY karşılaştırma modu | Production verisi şart |
| Pivot view / Analytics sayfası içeriği | Ayrı roadmap'e bırakıldı |
| Dönüşüm Hunisi: Adım Bazlı Trend (Line Chart) | Backend API `getFunnel` metodunun zaman serisi döndürmemesi |
| Dönüşüm Hunisi: Kanal (Channel) Kırılımı | `agg_product_performance` DB tablosunda channel kolonu olmaması |

---

# FAZ 12 — Excel Kalitesi + Analitik Sayfa Export İyileştirme ✅

**Durum:** [x] Tamamlandı
**Başlangıç:** 2026-05-12
**Bitiş:** 2026-05-12

**Özet:**
- `exportExcel.js` altyapısı tamamen yenilendi: `buildCoverSheet`, `buildKpiSheet` (sayısal hücreler + Δ% kolonu), `buildSheet` (tarih → Excel serial date), boş hücre standardı
- `XLSX.utils.datenum` kritik bug'ı düzeltildi — xlsx@0.18.5'te bu fonksiyon yok; manuel `dateToSerial()` yazıldı. Bu bug tüm date/month kolonlu exportları sessizce çökertiyordu.
- Tüm analitik sayfalar (Channels, Campaigns, Traffic, Funnel, Cohort, Products) `exportPageReport` → `exportFullReport`'a geçirildi
- Her sayfada `kpiRows`'a `prevValue` ve `format` eklendi — KPI Özeti sheet'inde Δ% kolonu otomatik çıkıyor
- Dashboard Tam Rapor: `impressions` + `clicks` kolonları eklendi, `handleChannelExport`'a filtreler eklendi
- `buildFilterParts` güncellendi: tüm aktif filtreler (kanal, kampanya, şehir, cihaz, yaş grubu, ROAS aralığı vb.) kapak sheet'ine yansıyor
- Tüm 8 export çağrısında `apiParams` direkt geçiliyor (artık sadece tarih + 1-2 filtre değil)
- `npm run build` hatasız (142 modül)

| Adım | Konu | Durum |
|---|---|---|
| Adım 1 | exportExcel.js altyapı + dateToSerial bug fix | [x] |
| Adım 2 | Kanallar export: prevValue + tüm filtreler | [x] |
| Adım 3 | Kampanyalar export: prevValue + apiParams | [x] |
| Adım 4 | Trafik export: Günlük Trend sheet + prevValue | [x] |
| Adım 5 | Dönüşüm Hunisi: cumulative_rate + drop_off + prevValue | [x] |
| Adım 6 | Müşteri Sadakati: Kohort Özeti sheet + prevValue | [x] |
| Adım 7 | Ürünler: prev_revenue + revenue_change_pct + prevValue | [x] |
| Adım 8 | Dashboard Tam Rapor: impressions + clicks + tüm filtreler | [x] |

---

# FAZ 13 — Sunum Öncesi UI Tamamlama

**Durum:** [ ] Devam Ediyor
**Başlangıç:** 2026-05-12
**Bitiş:** —

**Bağlam:** Sunum öncesi eksik veya zayıf kalan küçük ama görünür özellikler kapatılıyor.
Yüksek riskli değişiklikler (drag-drop, segment karşılaştırma) kapsam dışında bırakıldı.

| Adım | Konu | Durum |
|---|---|---|
| Adım 1 | KPI Kartı Dönem Etiketi | [ ] |
| Adım 2 | Ayarlar: Layout Sıfırla Butonu | [ ] |
| Adım 3 | Ürünler: Kategori Sekmesi Export | [ ] |
| Adım 4 | Loglar: Frontend Arama / Filtreleme | [ ] |
| Adım 5 | Cohort Heatmap Legend | [ ] |
