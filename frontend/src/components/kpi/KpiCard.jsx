function Skeleton({ width = '100%', height = 14, radius = 4 }) {
  return (
    <div style={{ width, height, borderRadius: radius }} className="skeleton" />
  );
}

export default function KpiCard({
  label,
  value,
  prevValue,
  prevLabel = 'Önceki',
  trend,
  loading,
  color = 'var(--color-brand)',
  // geriye dönük uyumluluk — artık kullanılmıyor
  sparkData,
  sparkColor,
  hero,
  subtitle,
  skuTag,
  isText = false,
  inverseTrend = false,
}) {
  if (loading) {
    return (
      <div className="kpi-card">
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: 'var(--color-gray-200)', borderRadius: 'var(--r-lg) var(--r-lg) 0 0' }} />
        <Skeleton width="45%" height={9} />
        <Skeleton width="60%" height={hero ? 30 : 22} radius={4} />
        <Skeleton width="70%" height={9} />
      </div>
    );
  }

  const isPos = trend != null && trend >= 0;
  const isGood = inverseTrend ? !isPos : isPos;

  return (
    <div className="kpi-card">
      {/* Accent bar */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0,
        height: 3,
        background: color,
        borderRadius: 'var(--r-lg) var(--r-lg) 0 0',
      }} />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', minHeight: 64 }}>
        {/* Left side: Label + Value */}
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <p style={{
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: '.05em',
            textTransform: 'uppercase',
            color: 'var(--color-text-muted)',
            marginBottom: 4,
          }}>
            {label}
          </p>
          <p style={{
            fontSize: isText ? 15 : (hero ? 32 : 28),
            fontWeight: 700,
            letterSpacing: isText ? '0' : '-.03em',
            color: 'var(--color-text-primary)',
            fontVariantNumeric: isText ? 'normal' : 'tabular-nums',
            lineHeight: isText ? 1.3 : 1,
            whiteSpace: isText ? 'normal' : 'nowrap',
          }}>
            {value ?? '—'}
          </p>
          {skuTag && (
            <span style={{
              display: 'inline-block',
              marginTop: 4,
              fontSize: 10,
              fontWeight: 500,
              fontFamily: 'monospace',
              letterSpacing: '.03em',
              color: 'var(--color-text-muted)',
            }}>
              {skuTag}
            </span>
          )}
        </div>

        {/* Right side: Trend + Prev Value */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', justifyContent: 'center', textAlign: 'right', gap: 6 }}>
          {trend != null && (
            <span style={{
              display: 'inline-flex', alignItems: 'center', gap: 2,
              fontSize: 11, fontWeight: 700,
              padding: '3px 8px',
              borderRadius: 'var(--r-full)',
              background: isGood ? 'var(--color-success-bg)' : 'var(--color-danger-bg)',
              color: isGood ? 'var(--color-success)' : 'var(--color-danger)',
            }}>
              {isPos ? '↑' : '↓'} {Math.abs(trend * 100).toFixed(1)}%
            </span>
          )}
          {prevValue != null ? (
            <span style={{ fontSize: 10, color: 'var(--color-text-muted)', fontVariantNumeric: 'tabular-nums' }}>
              {prevLabel}: <strong style={{ color: 'var(--color-text-secondary)' }}>{prevValue}</strong>
            </span>
          ) : subtitle ? (
            <span style={{ fontSize: 10, color: 'var(--color-text-muted)' }}>{subtitle}</span>
          ) : null}
        </div>
      </div>
    </div>
  );
}
