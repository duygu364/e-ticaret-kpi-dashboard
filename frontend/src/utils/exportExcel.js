import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';

// ── Sabitler ──────────────────────────────────────────────────────────────────

const FORMAT_MAP = {
  currency: '#,##0.00 "₺"',
  integer:  '#,##0',
  decimal:  '0.00',
  percent:  '0.00%',
  date:     'DD.MM.YYYY',
  month:    'MMM YYYY',
};

const PAGE_LABELS = {
  kanallar:         'Kanallar Raporu',
  kampanyalar:      'Kampanyalar Raporu',
  trafik:           'Trafik Analizi Raporu',
  donusum_hunisi:   'Dönüşüm Hunisi Raporu',
  musteri_sadakati: 'Müşteri Sadakati Raporu',
  urunler:          'Ürün Performansı Raporu',
  markalar:         'Marka Performansı Raporu',
  tam_rapor:        'Tam Dashboard Raporu',
};

// ── Yardımcılar ───────────────────────────────────────────────────────────────

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function nowStr() {
  return new Date().toLocaleString('tr-TR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

// Date → Excel serial date sayısı (xlsx@0.18.x datenum yok — manuel hesap)
function dateToSerial(d) {
  const msPerDay  = 24 * 60 * 60 * 1000;
  const epoch     = new Date(Date.UTC(1899, 11, 30)).getTime(); // Excel epoch: 30 Aralık 1899
  const utcMs     = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.round((utcMs - epoch) / msPerDay);
}

// YYYY-MM-DD veya YYYY-MM string → Excel serial date sayısı
function toExcelDate(raw, format) {
  if (!raw) return null;
  const s = String(raw).trim();
  let d;
  if (format === 'month' && /^\d{4}-\d{2}$/.test(s)) {
    d = new Date(s + '-01T00:00:00');
  } else if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
    d = new Date(s.slice(0, 10) + 'T00:00:00');
  } else {
    return raw;
  }
  if (isNaN(d)) return raw;
  return dateToSerial(d);
}

// null / undefined / "" / "—" / "-" → null (gerçek boş hücre)
function normalize(raw) {
  if (raw == null || raw === '' || raw === '—' || raw === '-') return null;
  return raw;
}

// kpiRow.value veya prevValue → sayısal veya string (geriye dönük uyumluluk)
function toKpiNumber(val, format) {
  if (val == null || val === '' || val === '—' || val === '-') return null;
  if (format && format !== 'text') {
    const n = Number(val);
    if (!isNaN(n)) return n;
  }
  return val; // string — eski format, olduğu gibi bırak
}

function buildFilterParts(f) {
  const parts = [];
  if (f.channel)                        parts.push(`Kanal: ${f.channel}`);
  if (f.campaign)                       parts.push(`Kampanya: ${f.campaign}`);
  if (f.platform)                       parts.push(`Platform: ${f.platform}`);
  if (f.brand)                          parts.push(`Marka: ${f.brand}`);
  if (f.category)                       parts.push(`Kategori: ${f.category}`);
  if (f.city)                           parts.push(`Şehir: ${f.city}`);
  if (f.device)                         parts.push(`Cihaz: ${f.device}`);
  if (f.gender)                         parts.push(`Cinsiyet: ${f.gender}`);
  if (f.age_group)                      parts.push(`Yaş Grubu: ${f.age_group}`);
  // Aralık filtreleri — camelCase (filters) ve snake_case (apiParams) desteği
  const revMin = f.revenueMin || f.revenue_min;
  const revMax = f.revenueMax || f.revenue_max;
  if (revMin || revMax)                 parts.push(`Ciro: ${revMin || '—'} – ${revMax || '—'} ₺`);
  const roasMin = f.roasMin || f.roas_min;
  const roasMax = f.roasMax || f.roas_max;
  if (roasMin || roasMax)               parts.push(`ROAS: ${roasMin || '—'} – ${roasMax || '—'}`);
  const ordMin = f.ordersMin || f.orders_min;
  const ordMax = f.ordersMax || f.orders_max;
  if (ordMin || ordMax)                 parts.push(`Sipariş: ${ordMin || '—'} – ${ordMax || '—'}`);
  return parts;
}

function colWidth(col, data) {
  if (col.format === 'currency') return 18;
  if (col.format === 'integer')  return Math.max(col.label.length + 4, 14);
  if (col.format === 'percent')  return 14;
  if (col.format === 'decimal')  return 12;
  if (col.format === 'date')     return 14;
  if (col.format === 'month')    return 14;
  const maxLen = data.reduce((mx, row) => Math.max(mx, String(row[col.key] ?? '').length), 0);
  return Math.min(Math.max(maxLen + 2, col.label.length + 4, 14), 50);
}

// ── Sayfa inşa fonksiyonları ──────────────────────────────────────────────────

// Detay tablosu — her sayfada aynı yapı
function buildSheet(data, columns) {
  const header = columns.map(c => c.label);

  const rows = data.map(row =>
    columns.map(col => {
      const raw = normalize(row[col.key]);
      if (raw == null) return null;

      if (col.format === 'date' || col.format === 'month') {
        return toExcelDate(raw, col.format);
      }
      if (col.format && col.format !== 'text') {
        const n = Number(raw);
        return isNaN(n) ? raw : n;
      }
      return raw;
    })
  );

  const ws = XLSX.utils.aoa_to_sheet([header, ...rows]);

  columns.forEach((col, ci) => {
    const fmt = FORMAT_MAP[col.format];
    if (!fmt) return;
    rows.forEach((_, ri) => {
      const addr = XLSX.utils.encode_cell({ r: ri + 1, c: ci });
      if (!ws[addr] || ws[addr].t !== 'n') return;
      ws[addr].z = fmt;
    });
  });

  ws['!cols'] = columns.map(col => ({ wch: colWidth(col, data) }));
  ws['!views'] = [{ state: 'frozen', ySplit: 1 }];
  return ws;
}

// Kapak sayfası — her Excel dosyasının ilk sheet'i
// filters: camelCase (dateFrom/dateTo) veya snake_case (date_from/date_to) her ikisi de desteklenir
function buildCoverSheet(reportName, filters = {}) {
  const filterParts = buildFilterParts(filters);
  const df = filters.dateFrom || filters.date_from;
  const dt = filters.dateTo   || filters.date_to;
  const periodLine = (df && dt) ? `${df} – ${dt}` : 'Tüm dönem';

  const aoa = [
    ['Sporthink — ' + reportName],
    [],
    ['Dönem:',       periodLine],
    ['Filtreler:',   filterParts.length > 0 ? filterParts.join(' | ') : 'Yok'],
    ['Oluşturulma:', nowStr()],
  ];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws['!cols'] = [{ wch: 16 }, { wch: 64 }];
  return ws;
}

// KPI özeti sayfası
// kpiRows: [{ label, value, prevValue?, format? }]
//   format: 'currency' | 'percent' | 'decimal' | 'integer' | 'text'
//   Geriye dönük: eski { label, value } (string) formatı da çalışır (format yoksa)
function buildKpiSheet(kpiRows) {
  const rows = kpiRows || [];
  const hasPrev = rows.some(r => r.prevValue != null);

  const header = hasPrev
    ? ['Metrik', 'Bu Dönem', 'Önceki Dönem', 'Değişim %']
    : ['Metrik', 'Değer'];

  const dataRows = rows.map(r => {
    const val  = toKpiNumber(r.value,     r.format);
    const prev = toKpiNumber(r.prevValue, r.format);

    let delta = null;
    if (hasPrev && typeof val === 'number' && typeof prev === 'number' && prev !== 0) {
      delta = (val - prev) / prev;
    }

    return hasPrev
      ? [r.label, val, prev ?? null, delta]
      : [r.label, val];
  });

  const ws = XLSX.utils.aoa_to_sheet([header, ...dataRows]);

  dataRows.forEach((_, ri) => {
    const kpi = rows[ri];
    const fmt = FORMAT_MAP[kpi.format];

    if (fmt) {
      const a1 = XLSX.utils.encode_cell({ r: ri + 1, c: 1 });
      if (ws[a1] && ws[a1].t === 'n') ws[a1].z = fmt;
    }
    if (hasPrev) {
      if (fmt) {
        const a2 = XLSX.utils.encode_cell({ r: ri + 1, c: 2 });
        if (ws[a2] && ws[a2].t === 'n') ws[a2].z = fmt;
      }
      const a3 = XLSX.utils.encode_cell({ r: ri + 1, c: 3 });
      if (ws[a3] && ws[a3].t === 'n') ws[a3].z = '+0.00%;-0.00%;—';
    }
  });

  ws['!cols'] = hasPrev
    ? [{ wch: 36 }, { wch: 20 }, { wch: 20 }, { wch: 14 }]
    : [{ wch: 36 }, { wch: 24 }];
  ws['!views'] = [{ state: 'frozen', ySplit: 1 }];
  return ws;
}

// ── Public API ────────────────────────────────────────────────────────────────

// Tekli sheet export (basit kullanım — kapak eklenmez)
export function exportToExcel(data, columns, fileName, sheetName = 'Sayfa1') {
  if (!data || data.length === 0) {
    alert('İndirilecek veri bulunamadı.');
    return;
  }
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, buildSheet(data, columns), sheetName);
  const name = `${fileName}_${todayStr()}.xlsx`;
  const buf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  saveAs(new Blob([buf], { type: 'application/octet-stream' }), name);
}

// Analitik sayfa raporu — 3 sheet: Hakkında + KPI Özeti + Detay Tablosu
// pageName:     slug ('kanallar', 'kampanyalar', …) — dosya adı + kapak için
// kpiRows:      [{ label, value, prevValue?, format? }]
// tableData:    veri dizisi
// tableColumns: [{ key, label, format? }]
// filters:      { dateFrom, dateTo, channel, platform, brand, category, … }
export function exportPageReport(pageName, kpiRows, tableData, tableColumns, filters = {}) {
  const reportLabel = PAGE_LABELS[pageName] ?? pageName;
  const wb = XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(wb, buildCoverSheet(reportLabel, filters), 'Hakkında');
  XLSX.utils.book_append_sheet(wb, buildKpiSheet(kpiRows), 'KPI Özeti');

  if (tableData && tableData.length > 0 && tableColumns && tableColumns.length > 0) {
    XLSX.utils.book_append_sheet(wb, buildSheet(tableData, tableColumns), 'Detay Tablosu');
  }

  const dateTag = (filters.dateFrom && filters.dateTo)
    ? `${filters.dateFrom}_${filters.dateTo}`
    : todayStr();
  const name = `sporthink_${pageName}_${dateTag}.xlsx`;
  const buf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  saveAs(new Blob([buf], { type: 'application/octet-stream' }), name);
}

// Çoklu sheet export (Dashboard tam rapor vb.)
// sheets:  [{ data, columns, sheetName }]
// options: { filters?, reportName? }
export function exportFullReport(sheets, fileName, options = {}) {
  const { filters = {}, reportName, kpiRows } = (typeof options === 'object' && !Array.isArray(options))
    ? options
    : {};
  const valid = sheets.filter(s => s.data && s.data.length > 0);
  if (valid.length === 0 && (!kpiRows || kpiRows.length === 0)) {
    alert('İndirilecek veri bulunamadı.');
    return;
  }
  const wb = XLSX.utils.book_new();

  const label = reportName ?? PAGE_LABELS[fileName] ?? fileName;
  XLSX.utils.book_append_sheet(wb, buildCoverSheet(label, filters), 'Hakkında');

  if (kpiRows && kpiRows.length > 0) {
    XLSX.utils.book_append_sheet(wb, buildKpiSheet(kpiRows), 'KPI Özeti');
  }

  valid.forEach(({ data, columns, sheetName }) => {
    XLSX.utils.book_append_sheet(wb, buildSheet(data, columns), sheetName);
  });

  const name = `${fileName}_${todayStr()}.xlsx`;
  const buf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  saveAs(new Blob([buf], { type: 'application/octet-stream' }), name);
}
