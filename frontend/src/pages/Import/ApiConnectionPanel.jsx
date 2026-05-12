import { useEffect, useState } from 'react';
import { getIntegrationStatus, testIntegration } from '../../services/api';

const PLATFORM_ICONS = {
  ga4: (
    <div style={{ width: 38, height: 38, borderRadius: 10, background: 'rgba(234,67,53,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#EA4335" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>
    </div>
  ),
  googleAds: (
    <div style={{ width: 38, height: 38, borderRadius: 10, background: 'rgba(66,133,244,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#4285F4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
    </div>
  ),
  metaAds: (
    <div style={{ width: 38, height: 38, borderRadius: 10, background: 'rgba(24,119,242,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1877F2" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>
    </div>
  ),
};

const PLATFORM_META = {
  ga4: {
    label: 'Google Analytics 4',
    description: 'Trafik, oturum, dönüşüm ve ürün etkileşim verilerini çeker.',
    envDoc: 'GA4_PROPERTY_ID, GA4_CLIENT_EMAIL, GA4_PRIVATE_KEY',
  },
  googleAds: {
    label: 'Google Ads',
    description: 'Kampanya harcaması, gösterim ve tıklama verilerini çeker.',
    envDoc: 'GOOGLE_ADS_CLIENT_ID, GOOGLE_ADS_CLIENT_SECRET, GOOGLE_ADS_DEVELOPER_TOKEN, GOOGLE_ADS_REFRESH_TOKEN, GOOGLE_ADS_CUSTOMER_ID',
  },
  metaAds: {
    label: 'Meta Ads',
    description: 'Facebook & Instagram reklam performans verilerini çeker. Access Token her 60 günde yenilenmeli.',
    envDoc: 'META_APP_ID, META_APP_SECRET, META_ACCESS_TOKEN, META_AD_ACCOUNT_ID',
  },
};

function StatusBadge({ ready }) {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: '3px 10px',
      borderRadius: 20,
      fontSize: 11,
      fontWeight: 700,
      background: ready ? 'var(--color-success-bg)' : 'var(--color-warning-bg)',
      color: ready ? 'var(--color-success)' : 'var(--color-warning)',
    }}>
      {ready
        ? <><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg> Hazır</>
        : <><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg> Bağlı Değil</>
      }
    </span>
  );
}

function PlatformCard({ platformKey, platform }) {
  const meta = PLATFORM_META[platformKey] ?? {};
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await testIntegration(platformKey);
      setTestResult({ ok: true, data: res.data.data });
    } catch (e) {
      setTestResult({ ok: false, message: e.response?.data?.error?.message ?? 'Test başarısız' });
    }
    setTesting(false);
  };

  return (
    <div style={{
      background: 'var(--color-bg-card)',
      border: '1px solid var(--color-border)',
      borderRadius: 12,
      padding: '20px 22px',
      display: 'flex',
      flexDirection: 'column',
      gap: 14,
    }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
            {PLATFORM_ICONS[platformKey]}
            <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--color-text-primary)' }}>{meta.label}</span>
          </div>
          <p style={{ fontSize: 12, color: 'var(--color-text-secondary)', lineHeight: 1.5 }}>{meta.description}</p>
        </div>
        <StatusBadge ready={platform.ready} />
      </div>

      {!platform.ready && platform.missing?.length > 0 && (
        <div style={{ background: 'var(--color-bg-page)', borderRadius: 8, padding: '10px 14px' }}>
          <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 6 }}>
            Eksik Credentials
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {platform.missing.map(key => (
              <span key={key} style={{ fontSize: 12, fontFamily: 'monospace', color: 'var(--color-danger)' }}>
                {key}
              </span>
            ))}
          </div>
          <p style={{ fontSize: 11, color: 'var(--color-text-muted)', marginTop: 8 }}>
            Bu değişkenleri <code style={{ fontFamily: 'monospace', fontSize: 11 }}>backend/.env</code> dosyasına ekle.
          </p>
        </div>
      )}

      <div>
        <button
          onClick={handleTest}
          disabled={testing}
          style={{
            padding: '8px 18px',
            borderRadius: 8,
            fontSize: 13,
            fontWeight: 600,
            border: '1px solid var(--color-border)',
            background: 'transparent',
            color: 'var(--color-text-primary)',
            cursor: testing ? 'not-allowed' : 'pointer',
            opacity: testing ? 0.6 : 1,
          }}
        >
          {testing ? 'Test ediliyor…' : 'Bağlantıyı Test Et'}
        </button>

        {testResult && (
          <div style={{
            marginTop: 10,
            padding: '10px 14px',
            borderRadius: 8,
            background: testResult.ok && testResult.data?.ready ? 'var(--color-success-bg)' : 'var(--color-danger-bg)',
            border: `1px solid ${testResult.ok && testResult.data?.ready ? 'var(--color-success)' : 'var(--color-danger)'}`,
          }}>
            {testResult.ok ? (
              <p style={{ fontSize: 12, color: testResult.data?.ready ? 'var(--color-success)' : 'var(--color-danger)' }}>
                {testResult.data?.message}
              </p>
            ) : (
              <p style={{ fontSize: 12, color: 'var(--color-danger)' }}>{testResult.message}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ApiConnectionPanel() {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  useEffect(() => {
    getIntegrationStatus()
      .then(res => setStatus(res.data.data.platforms))
      .catch(() => setErr('Platform durumu yüklenemedi'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {[1, 2, 3].map(i => (
          <div key={i} style={{ height: 120, borderRadius: 12, background: 'var(--color-border-light)', animation: 'pulse 1.5s infinite' }} />
        ))}
      </div>
    );
  }

  if (err) {
    return <p style={{ fontSize: 13, color: 'var(--color-danger)' }}>{err}</p>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {Object.entries(status ?? {}).map(([key, platform]) => (
        <PlatformCard key={key} platformKey={key} platform={platform} />
      ))}

      <div style={{
        background: 'rgba(46,144,250,0.06)',
        border: '1px solid rgba(46,144,250,0.2)',
        borderRadius: 12,
        padding: '16px 20px',
        marginTop: 4,
      }}>
        <p style={{ fontSize: 12, fontWeight: 700, color: '#2E90FA', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          Production'a Geçiş
        </p>
        <p style={{ fontSize: 12, color: 'var(--color-text-secondary)', lineHeight: 1.7 }}>
          Credentials hazır olduğunda <code style={{ fontFamily: 'monospace', fontSize: 11 }}>backend/.env</code> dosyasına ekle.
          Ardından <code style={{ fontFamily: 'monospace', fontSize: 11 }}>backend/src/integrations/scheduler.js</code> içindeki
          <code style={{ fontFamily: 'monospace', fontSize: 11 }}> startScheduler()</code> çağrısını <code style={{ fontFamily: 'monospace', fontSize: 11 }}>app.js</code>'ten aktif et.
          Scheduler her gece 02:00'de (Europe/Istanbul) veriyi otomatik çeker.
        </p>
      </div>
    </div>
  );
}
