import { useEffect, useState, useCallback, useRef } from 'react';
import PageWrapper from '../../components/layout/PageWrapper';
import DataTable from '../../components/tables/DataTable';
import ApiConnectionPanel from './ApiConnectionPanel';
import {
  uploadImport, getImports, getImportPreview,
  commitImport, rollbackImport, getImportErrors,
  getChannelMappingsList,
} from '../../services/api';

const SOURCE_TABLES = [
  { value: 'ga4_traffic',           label: 'GA4 Trafik' },
  { value: 'ga4_item_interactions', label: 'GA4 Ürün Etkileşimleri' },
  { value: 'meta_ads',              label: 'Meta Ads' },
  { value: 'meta_ads_breakdowns',   label: 'Meta Ads Breakdown' },
  { value: 'google_ads',            label: 'Google Ads' },
  { value: 'orders',                label: 'Siparişler' },
  { value: 'order_items',           label: 'Sipariş Kalemleri' },
  { value: 'products',              label: 'Ürünler' },
  { value: 'customers',             label: 'Müşteriler' },
  { value: 'campaigns',             label: 'Kampanyalar' },
  { value: 'channel_mapping',       label: 'Kanal Eşleme' },
];

const CHANNEL_MAPPING_TABLES = new Set(['orders', 'ga4_traffic', 'ga4_item_interactions']);

const STATUS_CONFIG = {
  pending:     { label: 'Bekliyor',    bg: 'var(--color-warning-bg)',   color: 'var(--color-warning)' },
  previewed:   { label: 'Önizlendi',   bg: 'rgba(46,144,250,0.1)',      color: '#2E90FA' },
  committed:   { label: 'Tamamlandı',  bg: 'var(--color-success-bg)',   color: 'var(--color-success)' },
  failed:      { label: 'Hata',        bg: 'var(--color-danger-bg)',    color: 'var(--color-danger)' },
  rolled_back: { label: 'Geri Alındı', bg: 'var(--color-border-light)', color: 'var(--color-text-muted)' },
};

function StatusBadge({ status }) {
  const c = STATUS_CONFIG[status] ?? { label: status, bg: 'var(--color-border-light)', color: 'var(--color-text-secondary)' };
  return (
    <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 700, background: c.bg, color: c.color }}>
      {c.label}
    </span>
  );
}

// ── Adım 1: Dosya yükle ──────────────────────────────────────────────────────
function UploadStep({ sourceTable, setSourceTable, onUploaded }) {
  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState('');
  const inputRef = useRef();

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) setFile(f);
  };

  const handleUpload = async () => {
    if (!file) { setErr('Dosya seçmelisin'); return; }
    setUploading(true);
    setErr('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('source_table', sourceTable);
      const res = await uploadImport(fd);
      onUploaded(res.data.data);
    } catch (e) {
      setErr(e.response?.data?.error?.message ?? 'Yükleme başarısız');
    }
    setUploading(false);
  };

  const dropZoneStyle = {
    border: `2px dashed ${dragging ? '#2E90FA' : 'var(--color-border)'}`,
    borderRadius: 12,
    padding: '40px 24px',
    textAlign: 'center',
    cursor: 'pointer',
    background: dragging ? 'rgba(46,144,250,0.06)' : 'var(--color-bg-page)',
    transition: 'all 0.15s',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-text-secondary)', display: 'block', marginBottom: 6 }}>
          Hedef Tablo
        </label>
        <select
          value={sourceTable}
          onChange={e => setSourceTable(e.target.value)}
          style={{ padding: '9px 13px', borderRadius: 8, border: '1px solid var(--color-border)', fontSize: 13, background: 'var(--color-bg-page)', color: 'var(--color-text-primary)', outline: 'none', minWidth: 260 }}
        >
          {SOURCE_TABLES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
      </div>

      <div
        style={dropZoneStyle}
        onClick={() => inputRef.current?.click()}
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
      >
        <input ref={inputRef} type="file" accept=".csv,.xlsx,.json" style={{ display: 'none' }} onChange={e => setFile(e.target.files[0])} />
        {file ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 44, height: 44, borderRadius: 10, background: 'rgba(46,144,250,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2E90FA" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
            </div>
            <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-text-primary)' }}>{file.name}</p>
            <p style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>
              {(file.size / 1024).toFixed(1)} KB — değiştirmek için tıkla
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 48, height: 48, borderRadius: 12, background: 'var(--color-border-light)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
            </div>
            <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: 2 }}>
              Dosyayı buraya sürükle veya tıkla
            </p>
            <p style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>CSV, XLSX veya JSON — max 50 MB</p>
          </div>
        )}
      </div>

      {err && <p style={{ fontSize: 13, color: 'var(--color-danger)' }}>{err}</p>}

      <button
        onClick={handleUpload}
        disabled={!file || uploading}
        className="btn btn-primary btn-md"
        style={{ alignSelf: 'flex-start', opacity: (!file || uploading) ? 0.7 : 1 }}
      >
        {uploading ? 'Yükleniyor…' : 'Yükle ve Devam Et'}
      </button>
    </div>
  );
}

// ── Adım 2: Sütun Eşleştirme ─────────────────────────────────────────────────
function ColumnMappingStep({ previewData, onNext, onBack }) {
  if (!previewData) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, padding: '40px 0' }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-muted)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ animation: 'spin 1s linear infinite' }}>
          <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
        </svg>
        <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>Sütun bilgisi yükleniyor…</p>
      </div>
    );
  }

  const suggestions = previewData.mappingSuggestion ?? [];
  const matched   = suggestions.filter(s => s.matched).length;
  const total     = suggestions.length;
  const unmatched = suggestions.filter(s => !s.matched && s.required);
  const hasErrors = unmatched.length > 0;

  const TYPE_LABELS = { date: 'Tarih', string: 'Metin', int: 'Tam Sayı', decimal: 'Ondalık' };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Özet */}
      <div style={{
        display: 'flex', gap: 16, flexWrap: 'wrap',
        background: hasErrors ? 'var(--color-danger-bg)' : 'var(--color-success-bg)',
        border: `1px solid ${hasErrors ? 'var(--color-danger)' : 'var(--color-success)'}`,
        borderRadius: 10, padding: '14px 18px', alignItems: 'center',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {hasErrors ? (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-danger)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-success)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
          )}
          <span style={{ fontSize: 13, fontWeight: 700, color: hasErrors ? 'var(--color-danger)' : 'var(--color-success)' }}>
            {matched} / {total} sütun eşleşti
          </span>
        </div>
        <span style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
          Dosya: <strong>{previewData.headers?.length ?? 0}</strong> sütun — Tahmini <strong>{(previewData.totalRows ?? 0).toLocaleString('tr-TR')}</strong> satır
        </span>
      </div>

      {/* Zorunlu eşleşmeyen sütunlar */}
      {hasErrors && (
        <div style={{ background: 'var(--color-danger-bg)', border: '1px solid var(--color-danger)', borderRadius: 8, padding: '12px 16px' }}>
          <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-danger)', marginBottom: 8 }}>
            Eksik Zorunlu Sütunlar — dosyanda şu başlıkların olması gerekiyor:
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {unmatched.map(s => (
              <code key={s.csvColumn} style={{ fontSize: 11, padding: '2px 8px', borderRadius: 4, background: 'rgba(240,68,56,0.12)', color: 'var(--color-danger)', fontFamily: 'monospace' }}>
                {s.csvColumn}
              </code>
            ))}
          </div>
        </div>
      )}

      {/* Eşleştirme tablosu */}
      <div style={{ border: '1px solid var(--color-border)', borderRadius: 10, overflow: 'hidden' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 80px 80px 50px', background: 'var(--color-bg-page)', padding: '8px 14px', borderBottom: '1px solid var(--color-border)' }}>
          {['CSV Sütunu', 'DB Sütunu', 'Tip', 'Zorunlu', ''].map((h, i) => (
            <span key={i} style={{ fontSize: 10, fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</span>
          ))}
        </div>
        <div style={{ maxHeight: 320, overflowY: 'auto' }}>
          {suggestions.map((s, i) => (
            <div key={s.dbColumn} style={{
              display: 'grid', gridTemplateColumns: '1fr 1fr 80px 80px 50px',
              padding: '9px 14px',
              borderBottom: i < suggestions.length - 1 ? '1px solid var(--color-border-light)' : 'none',
              background: !s.matched && s.required ? 'rgba(240,68,56,0.04)' : 'transparent',
              alignItems: 'center',
            }}>
              <code style={{ fontSize: 11, fontFamily: 'monospace', color: s.matched ? 'var(--color-text-primary)' : 'var(--color-text-muted)' }}>
                {s.csvColumn}
              </code>
              <code style={{ fontSize: 11, fontFamily: 'monospace', color: 'var(--color-text-secondary)' }}>
                {s.dbColumn}
              </code>
              <span style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>
                {TYPE_LABELS[s.type] ?? s.type}
              </span>
              <span style={{ fontSize: 11, color: s.required ? 'var(--color-text-secondary)' : 'var(--color-text-muted)' }}>
                {s.required ? 'Evet' : 'Hayır'}
              </span>
              <span style={{ display: 'flex', justifyContent: 'center' }}>
                {s.matched ? (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--color-success)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                ) : s.required ? (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--color-danger)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                ) : (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                )}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10 }}>
        <button
          onClick={onBack}
          style={{ padding: '10px 20px', borderRadius: 8, fontSize: 13, fontWeight: 600, border: '1px solid var(--color-border)', background: 'transparent', color: 'var(--color-text-secondary)', cursor: 'pointer' }}
        >
          Geri
        </button>
        <button onClick={onNext} disabled={hasErrors} className="btn btn-primary btn-md" style={{ opacity: hasErrors ? 0.5 : 1 }}>
          Devam Et
        </button>
      </div>
    </div>
  );
}

// ── Adım 4: Kanal Mapping Önizleme ───────────────────────────────────────────
function ChannelMappingStep({ sourceTable, onNext, onBack }) {
  const [mappings, setMappings] = useState(null);
  const [loading, setLoading] = useState(true);

  const applicable = CHANNEL_MAPPING_TABLES.has(sourceTable);

  useEffect(() => {
    if (!applicable) { setLoading(false); return; }
    getChannelMappingsList()
      .then(r => setMappings(r.data.data ?? []))
      .catch(() => setMappings([]))
      .finally(() => setLoading(false));
  }, [applicable]);

  if (!applicable) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ background: 'var(--color-bg-page)', border: '1px solid var(--color-border)', borderRadius: 10, padding: '20px 24px', textAlign: 'center' }}>
          <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-text-secondary)', marginBottom: 6 }}>Bu adım geçerli değil</p>
          <p style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>
            Kanal eşleştirme yalnızca <strong>Siparişler</strong> ve <strong>GA4</strong> tabloları için uygulanır.
            Seçilen tablo için bu adım atlanabilir.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={onBack} style={{ padding: '10px 20px', borderRadius: 8, fontSize: 13, fontWeight: 600, border: '1px solid var(--color-border)', background: 'transparent', color: 'var(--color-text-secondary)', cursor: 'pointer' }}>Geri</button>
          <button onClick={onNext} className="btn btn-primary btn-md">Devam Et</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ background: 'rgba(46,144,250,0.06)', border: '1px solid rgba(46,144,250,0.2)', borderRadius: 10, padding: '14px 18px' }}>
        <p style={{ fontSize: 13, fontWeight: 600, color: '#2E90FA', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 7 }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          Kanal Grubu Eşleştirmesi
        </p>
        <p style={{ fontSize: 12, color: 'var(--color-text-secondary)', lineHeight: 1.6 }}>
          İmport sırasında <code style={{ fontFamily: 'monospace', fontSize: 11 }}>source</code> + <code style={{ fontFamily: 'monospace', fontSize: 11 }}>medium</code> kombinasyonları aşağıdaki kurallara göre <strong>channel_group</strong>'a dönüştürülür.
          Eşleşme bulunamayanlar <strong>Other</strong> olarak atanır.
        </p>
      </div>

      {loading ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '20px 0', color: 'var(--color-text-muted)', fontSize: 13 }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ animation: 'spin 1s linear infinite' }}><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
          Yükleniyor…
        </div>
      ) : mappings.length === 0 ? (
        <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>Kanal eşleştirme kuralı bulunamadı.</p>
      ) : (
        <div style={{ border: '1px solid var(--color-border)', borderRadius: 10, overflow: 'hidden' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', background: 'var(--color-bg-page)', padding: '8px 14px', borderBottom: '1px solid var(--color-border)' }}>
            {['Kaynak (source)', 'Medium', 'Kanal Grubu'].map((h, i) => (
              <span key={i} style={{ fontSize: 10, fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</span>
            ))}
          </div>
          <div style={{ maxHeight: 320, overflowY: 'auto' }}>
            {mappings.map((m, i) => (
              <div key={i} style={{
                display: 'grid', gridTemplateColumns: '1fr 1fr 1fr',
                padding: '8px 14px',
                borderBottom: i < mappings.length - 1 ? '1px solid var(--color-border-light)' : 'none',
                alignItems: 'center',
              }}>
                <code style={{ fontSize: 12, fontFamily: 'monospace', color: 'var(--color-text-secondary)' }}>{m.source ?? m.session_source ?? '—'}</code>
                <code style={{ fontSize: 12, fontFamily: 'monospace', color: 'var(--color-text-secondary)' }}>{m.medium ?? m.session_medium ?? '—'}</code>
                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-text-primary)' }}>{m.channel_group}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={{ display: 'flex', gap: 10 }}>
        <button
          onClick={onBack}
          style={{ padding: '10px 20px', borderRadius: 8, fontSize: 13, fontWeight: 600, border: '1px solid var(--color-border)', background: 'transparent', color: 'var(--color-text-secondary)', cursor: 'pointer' }}
        >
          Geri
        </button>
        <button onClick={onNext} className="btn btn-primary btn-md">
          Devam Et
        </button>
      </div>
    </div>
  );
}

// ── Adım 4: Önizle & Onayla ──────────────────────────────────────────────────
function PreviewStep({ importRecord, previewData, onCommit, onRollback, onBack }) {
  const [committing, setCommitting] = useState(false);
  const [rolling, setRolling] = useState(false);
  const [result, setResult] = useState(null);
  const [err, setErr] = useState('');

  const handleCommit = async () => {
    setCommitting(true);
    setErr('');
    try {
      const res = await commitImport(importRecord.importId);
      setResult(res.data.data);
      onCommit();
    } catch (e) {
      setErr(e.response?.data?.error?.message ?? 'Commit başarısız');
    }
    setCommitting(false);
  };

  const handleRollback = async () => {
    setRolling(true);
    try {
      await rollbackImport(importRecord.importId);
      onRollback();
    } catch (e) {
      setErr(e.response?.data?.error?.message ?? 'Geri alma başarısız');
    }
    setRolling(false);
  };

  if (result) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ background: 'var(--color-success-bg)', border: '1px solid var(--color-success)', borderRadius: 12, padding: '20px 24px' }}>
          <p style={{ fontSize: 16, fontWeight: 700, color: 'var(--color-success)', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
            Import tamamlandı
          </p>
          <div style={{ display: 'flex', gap: 32, flexWrap: 'wrap' }}>
            <div>
              <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', marginBottom: 4 }}>Toplam Satır</p>
              <p style={{ fontSize: 24, fontWeight: 700, color: 'var(--color-text-primary)' }}>{result.totalRows ?? 0}</p>
            </div>
            <div>
              <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', marginBottom: 4 }}>Başarılı Satır</p>
              <p style={{ fontSize: 24, fontWeight: 700, color: 'var(--color-success)' }}>{result.successRows ?? 0}</p>
            </div>
            <div>
              <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', marginBottom: 4 }}>Hatalı Satır</p>
              <p style={{ fontSize: 24, fontWeight: 700, color: result.errorRows > 0 ? 'var(--color-danger)' : 'var(--color-text-muted)' }}>{result.errorRows ?? 0}</p>
            </div>
            {result.durationMs != null && (
              <div>
                <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', marginBottom: 4 }}>Yüklenme Süresi</p>
                <p style={{ fontSize: 24, fontWeight: 700, color: 'var(--color-text-primary)' }}>
                  {result.durationMs < 1000
                    ? `${result.durationMs} ms`
                    : `${(result.durationMs / 1000).toFixed(1)} s`}
                </p>
              </div>
            )}
          </div>
          <p style={{ fontSize: 12, color: 'var(--color-text-muted)', marginTop: 12 }}>
            KPI yeniden hesaplama arka planda başlatıldı.
          </p>
        </div>
      </div>
    );
  }

  if (!previewData) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '40px 0', color: 'var(--color-text-muted)', fontSize: 13 }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ animation: 'spin 1s linear infinite' }}><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
        Önizleme yükleniyor…
      </div>
    );
  }

  const rows = previewData.rows ?? [];
  const columns = rows.length > 0
    ? Object.keys(rows[0]).slice(0, 8).map(k => ({ key: k, label: k, sortable: false }))
    : [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ background: 'var(--color-bg-page)', borderRadius: 8, padding: '12px 16px', display: 'flex', gap: 24, flexWrap: 'wrap' }}>
        <span style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
          <strong>Dosya:</strong> {importRecord.filename}
        </span>
        <span style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
          <strong>Hedef Tablo:</strong> {SOURCE_TABLES.find(t => t.value === importRecord.sourceTable)?.label ?? importRecord.sourceTable}
        </span>
        <span style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
          <strong>Önizleme:</strong> ilk {rows.length} satır gösteriliyor
        </span>
      </div>

      {rows.length > 0 ? (
        <div className="table-scroll"><DataTable columns={columns} rows={rows} pageSize={10} /></div>
      ) : (
        <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>Önizleme verisi boş</p>
      )}

      {err && <p style={{ fontSize: 13, color: 'var(--color-danger)' }}>{err}</p>}

      <div style={{ display: 'flex', gap: 10 }}>
        <button onClick={onBack} style={{ padding: '10px 20px', borderRadius: 8, fontSize: 13, fontWeight: 600, border: '1px solid var(--color-border)', background: 'transparent', color: 'var(--color-text-secondary)', cursor: 'pointer' }}>
          Geri
        </button>
        <button
          onClick={handleCommit}
          disabled={committing}
          className="btn btn-primary btn-md"
          style={{ opacity: committing ? 0.7 : 1 }}
        >
          {committing ? 'İşleniyor…' : 'Onayla ve DB\'ye Yaz'}
        </button>
        <button
          onClick={handleRollback}
          disabled={rolling}
          style={{ padding: '10px 20px', borderRadius: 8, fontSize: 13, fontWeight: 600, border: '1px solid var(--color-border)', background: 'transparent', color: 'var(--color-danger)', cursor: rolling ? 'not-allowed' : 'pointer' }}
        >
          {rolling ? '…' : 'İptal Et'}
        </button>
      </div>
    </div>
  );
}

// ── Import geçmiş tablosu ─────────────────────────────────────────────────────
function ImportHistory({ refreshKey }) {
  const [imports, setImports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errors, setErrors] = useState({});
  const [loadingErrors, setLoadingErrors] = useState({});
  const [rollingBack, setRollingBack] = useState({});

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getImports();
      setImports(res.data.data ?? []);
    } catch (_) {}
    setLoading(false);
  }, []);

  useEffect(() => { fetch(); }, [fetch, refreshKey]);

  const toggleErrors = async (id) => {
    if (errors[id]) { setErrors(e => { const n = { ...e }; delete n[id]; return n; }); return; }
    setLoadingErrors(e => ({ ...e, [id]: true }));
    try {
      const res = await getImportErrors(id);
      setErrors(e => ({ ...e, [id]: res.data.data ?? [] }));
    } catch (_) {
      setErrors(e => ({ ...e, [id]: [] }));
    }
    setLoadingErrors(e => ({ ...e, [id]: false }));
  };

  const handleRollback = async (id) => {
    if (!window.confirm('Bu import geri alınacak. Eklenen veriler silinecek. Devam edilsin mi?')) return;
    setRollingBack(r => ({ ...r, [id]: true }));
    try {
      await rollbackImport(id);
      setImports(prev => prev.map(imp => imp.id === id ? { ...imp, status: 'rolled_back' } : imp));
    } catch (_) {}
    setRollingBack(r => ({ ...r, [id]: false }));
  };

  if (loading) {
    return <div style={{ height: 120, borderRadius: 12, background: 'var(--color-border-light)' }} />;
  }

  if (imports.length === 0) {
    return (
      <div style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)', borderRadius: 12, padding: '40px 24px', textAlign: 'center' }}>
        <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>Henüz import geçmişi yok</p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {imports.map(imp => (
        <div key={imp.id} style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)', borderRadius: 12, padding: '16px 20px' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 10 }}>
            <div>
              <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: 3 }}>{imp.filename}</p>
              <p style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>
                {SOURCE_TABLES.find(t => t.value === imp.source_table)?.label ?? imp.source_table}
                {' · '}
                {imp.created_at ? new Date(imp.created_at).toLocaleString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''}
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <StatusBadge status={imp.status} />
              {imp.status === 'committed' && (
                <button
                  onClick={() => handleRollback(imp.id)}
                  disabled={rollingBack[imp.id]}
                  style={{ fontSize: 11, fontWeight: 600, color: 'var(--color-danger)', border: '1px solid var(--color-danger)', borderRadius: 6, background: 'transparent', padding: '3px 10px', cursor: rollingBack[imp.id] ? 'not-allowed' : 'pointer', opacity: rollingBack[imp.id] ? 0.6 : 1 }}
                >
                  {rollingBack[imp.id] ? 'Geri alınıyor…' : 'Geri Al'}
                </button>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', marginBottom: 10 }}>
            {imp.total_rows != null && (
              <span style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>Toplam: <strong>{imp.total_rows}</strong></span>
            )}
            {imp.success_rows != null && (
              <span style={{ fontSize: 12, color: 'var(--color-success)' }}>Başarılı: <strong>{imp.success_rows}</strong></span>
            )}
            {imp.error_rows > 0 && (
              <span style={{ fontSize: 12, color: 'var(--color-danger)' }}>Hatalı: <strong>{imp.error_rows}</strong></span>
            )}
            {imp.completed_at && imp.started_at && (() => {
              const ms = new Date(imp.completed_at) - new Date(imp.started_at);
              const label = ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`;
              return <span style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>Süre: <strong>{label}</strong></span>;
            })()}
          </div>

          {imp.error_rows > 0 && (
            <div>
              <button
                onClick={() => toggleErrors(imp.id)}
                style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-brand)', border: 'none', background: 'transparent', cursor: 'pointer', padding: 0 }}
              >
                {loadingErrors[imp.id] ? 'Yükleniyor…' : errors[imp.id] ? '▲ Hataları Gizle' : '▼ Hataları Göster'}
              </button>

              {errors[imp.id] && (
                <div style={{ marginTop: 10, maxHeight: 200, overflowY: 'auto', background: 'var(--color-bg-page)', borderRadius: 8, padding: '10px 12px' }}>
                  {errors[imp.id].length === 0 ? (
                    <p style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>Hata detayı bulunamadı</p>
                  ) : errors[imp.id].map((e, i) => (
                    <div key={i} style={{ fontSize: 11, padding: '4px 0', borderBottom: i < errors[imp.id].length - 1 ? '1px solid var(--color-border-light)' : 'none' }}>
                      <span style={{ color: 'var(--color-text-muted)', marginRight: 8 }}>Satır {e.row_number}:</span>
                      <span style={{ color: 'var(--color-danger)' }}>{e.error_message}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// ── Ana sayfa ─────────────────────────────────────────────────────────────────
const STEPS = ['upload', 'mapping', 'channel', 'preview'];
const STEP_NAMES = {
  upload:  'Dosya Yükle',
  mapping: 'Sütun Eşleştirme',
  channel: 'Kanal Mapping',
  preview: 'Önizle & Onayla',
};
const STEP_DESCS = {
  upload:  'Hedef tabloyu seç, dosyayı yükle',
  mapping: 'CSV sütunlarının DB ile uyumunu kontrol et',
  channel: 'source/medium → channel_group dönüşümünü incele',
  preview: 'İlk 10 satırı gözden geçir, DB\'ye yaz',
};

export default function Import() {
  const [mainTab, setMainTab]           = useState('file');
  const [activeStep, setActiveStep]     = useState('upload');
  const [sourceTable, setSourceTable]   = useState('ga4_traffic');
  const [importRecord, setImportRecord] = useState(null);
  const [previewData, setPreviewData]   = useState(null);
  const [historyKey, setHistoryKey]     = useState(0);

  const handleUploaded = async (record) => {
    setImportRecord(record);
    setPreviewData(null);
    setActiveStep('mapping');
    try {
      const res = await getImportPreview(record.importId);
      setPreviewData(res.data.data);
    } catch (_) {}
  };

  const handleCommitted = () => setHistoryKey(k => k + 1);

  const handleRolledBack = () => {
    setImportRecord(null);
    setPreviewData(null);
    setActiveStep('upload');
    setHistoryKey(k => k + 1);
  };

  const goBack = () => {
    const idx = STEPS.indexOf(activeStep);
    if (idx > 0) setActiveStep(STEPS[idx - 1]);
  };

  const goNext = () => {
    const idx = STEPS.indexOf(activeStep);
    if (idx < STEPS.length - 1) setActiveStep(STEPS[idx + 1]);
  };

  const mainTabStyle = (key) => ({
    padding: '10px 22px',
    fontSize: 13,
    fontWeight: 700,
    border: 'none',
    borderBottom: mainTab === key ? '2px solid var(--color-brand)' : '2px solid transparent',
    background: 'transparent',
    color: mainTab === key ? 'var(--color-brand)' : 'var(--color-text-secondary)',
    cursor: 'pointer',
    transition: 'color 0.15s',
    display: 'inline-flex',
    alignItems: 'center',
    gap: 7,
  });

  const stepTabStyle = (key) => {
    const isCurrent = activeStep === key;
    const idx       = STEPS.indexOf(key);
    const curIdx    = STEPS.indexOf(activeStep);
    const isDisabled = idx > curIdx && key !== 'upload';
    return {
      padding: '9px 18px',
      fontSize: 12,
      fontWeight: 600,
      border: 'none',
      borderBottom: isCurrent ? '2px solid var(--color-brand)' : '2px solid transparent',
      background: 'transparent',
      color: isCurrent ? 'var(--color-brand)' : isDisabled ? 'var(--color-text-muted)' : 'var(--color-text-secondary)',
      cursor: isDisabled ? 'not-allowed' : 'pointer',
      transition: 'color 0.15s',
      opacity: isDisabled ? 0.5 : 1,
    };
  };

  return (
    <PageWrapper
      title="Veri İçe Aktarma"
      subtitle="CSV dosyası yükle veya doğrudan API bağlantısı kur"
    >
      {/* Dış sekme */}
      <div style={{ display: 'flex', borderBottom: '1px solid var(--color-border)', marginBottom: 24, padding: '0 4px' }}>
        <button style={mainTabStyle('file')} onClick={() => setMainTab('file')}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
          Dosya Yükle
        </button>
        <button style={mainTabStyle('api')} onClick={() => setMainTab('api')}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/><path d="M4.93 4.93a10 10 0 0 0 0 14.14"/></svg>
          API Bağla
        </button>
      </div>

      {mainTab === 'file' && (
        <>
          <div className="grid-fixed-right" style={{ alignItems: 'flex-start' }}>

            {/* Sol: Adım kartı */}
            <div style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)', borderRadius: 12, overflow: 'hidden' }}>
              {/* Adım tabları */}
              <div style={{ display: 'flex', borderBottom: '1px solid var(--color-border)', padding: '0 4px', overflowX: 'auto' }}>
                {STEPS.map((step, stepIdx) => (
                  <button
                    key={step}
                    style={stepTabStyle(step)}
                    onClick={() => {
                      const idx    = STEPS.indexOf(step);
                      const curIdx = STEPS.indexOf(activeStep);
                      if (idx <= curIdx) setActiveStep(step);
                    }}
                  >
                    {stepIdx + 1} — {STEP_NAMES[step]}
                  </button>
                ))}
              </div>

              <div style={{ padding: 24 }}>
                {activeStep === 'upload' && (
                  <UploadStep
                    sourceTable={sourceTable}
                    setSourceTable={setSourceTable}
                    onUploaded={handleUploaded}
                  />
                )}
                {activeStep === 'mapping' && importRecord && (
                  <ColumnMappingStep
                    previewData={previewData}
                    onNext={goNext}
                    onBack={goBack}
                  />
                )}
                {activeStep === 'channel' && importRecord && (
                  <ChannelMappingStep
                    sourceTable={sourceTable}
                    onNext={goNext}
                    onBack={goBack}
                  />
                )}
                {activeStep === 'preview' && importRecord && (
                  <PreviewStep
                    importRecord={importRecord}
                    previewData={previewData}
                    onCommit={handleCommitted}
                    onRollback={handleRolledBack}
                    onBack={goBack}
                  />
                )}
              </div>
            </div>

            {/* Sağ: İpuçları */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)', borderRadius: 12, padding: '18px 20px' }}>
                <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 12 }}>
                  Import Akışı
                </p>
                {STEPS.map((step, stepIdx) => ({ n: String(stepIdx + 1), label: STEP_NAMES[step], desc: STEP_DESCS[step] })).map(s => (
                  <div key={s.n} style={{ display: 'flex', gap: 12, marginBottom: 12, alignItems: 'flex-start' }}>
                    <span style={{ width: 22, height: 22, borderRadius: '50%', background: 'var(--color-brand)', color: '#fff', fontSize: 11, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      {s.n}
                    </span>
                    <div>
                      <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: 2 }}>{s.label}</p>
                      <p style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>{s.desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ background: 'var(--color-warning-bg)', border: '1px solid var(--color-warning)', borderRadius: 12, padding: '14px 16px' }}>
                <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-warning)', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                  Dikkat
                </p>
                <p style={{ fontSize: 12, color: 'var(--color-text-secondary)', lineHeight: 1.6 }}>
                  Aynı tarih aralığındaki daha önce yüklenmiş veri varsa duplicate uyarısı alırsın.
                  Import onaylandıktan sonra KPI tabloları otomatik güncellenir.
                </p>
              </div>
            </div>
          </div>

          {/* Import Geçmişi */}
          <div style={{ marginTop: 32 }}>
            <p style={{ fontSize: 15, fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: 14 }}>Import Geçmişi</p>
            <ImportHistory refreshKey={historyKey} />
          </div>
        </>
      )}

      {mainTab === 'api' && <ApiConnectionPanel />}
    </PageWrapper>
  );
}
