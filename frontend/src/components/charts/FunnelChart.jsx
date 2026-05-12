import React from 'react';
import { formatNumber } from '../../utils/format';

const card = {
  background: 'var(--color-bg-card)',
  border: '1px solid var(--color-border)',
  borderRadius: 12,
  overflow: 'hidden'
};

const STEP_LABELS = {
  session_start:  'Oturum Başlangıcı',
  view_item:      'Ürün Görüntüleme',
  add_to_cart:    'Sepete Ekle',
  begin_checkout: 'Ödeme Başlat',
  purchase:       'Satın Alma',
  conversion:     'Dönüşüm (GA4)',
};

export default function FunnelChart({ steps = [], maxDropIdx = -1, loading }) {
  
  if (loading) return (
    <div style={{...card, padding: 24}}>
       <div style={{ height: 400, borderRadius: 8, background: 'var(--color-border-light)' }} />
    </div>
  );

  if (!steps.length) return (
    <div style={{ ...card, padding: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', height: 400 }}>
      <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>Veri bulunamadı</p>
    </div>
  );

  const maxValue = Math.max(...steps.map(s => s.value));

  return (
    <div style={card}>
      {/* Header */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: '180px 1fr 120px 140px 140px', 
        padding: '16px 24px', 
        borderBottom: '1px solid var(--color-border)', 
        background: 'var(--color-bg-page)', 
        fontSize: 12, 
        fontWeight: 600, 
        color: 'var(--color-text-secondary)' 
      }}>
        <div>Adım</div>
        <div>Huni Akışı</div>
        <div style={{ textAlign: 'right' }}>Kullanıcı Sayısı</div>
        <div style={{ textAlign: 'right' }}>Önceki Adımdan</div>
        <div style={{ textAlign: 'right' }}>Başlangıca Göre</div>
      </div>
      
      {/* Rows */}
      <div style={{ padding: '8px 0' }}>
        {steps.map((step, index) => {
           const widthPct = maxValue > 0 ? (step.value / maxValue) * 100 : 0;
           const diffRate = index > 0 && steps[index - 1].value > 0 
             ? (step.value - steps[index - 1].value) / steps[index - 1].value : 0;
           const isDrop = diffRate < 0;
           const absRate = Math.abs(diffRate);
           const totalRate = steps[0].value > 0 ? step.value / steps[0].value : 0;
           const isBiggestDrop = index === maxDropIdx;
           
           return (
             <div key={step.name} style={{ 
               display: 'grid', 
               gridTemplateColumns: '180px 1fr 120px 140px 140px', 
               padding: '16px 24px', 
               alignItems: 'center', 
               borderBottom: index < steps.length - 1 ? '1px dashed var(--color-border-light)' : 'none' 
             }}>
               {/* 1. Step Name */}
               <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-text-primary)' }}>
                 <div style={{ fontSize: 11, color: 'var(--color-text-muted)', marginBottom: 2 }}>{index + 1}. Adım</div>
                 {STEP_LABELS[step.name] ?? step.name}
               </div>
               
               {/* 2. Visual Bar */}
               <div style={{ paddingRight: 32 }}>
                  <div style={{
                    width: `${Math.max(widthPct, 0.5)}%`,
                    height: 36,
                    background: `rgba(46, 144, 250, ${1 - index * 0.12})`,
                    borderRadius: 4,
                    transition: 'width 0.5s ease'
                  }} />
               </div>
               
               {/* 3. Count */}
               <div style={{ textAlign: 'right', fontSize: 14, fontWeight: 700, color: 'var(--color-text-primary)' }}>
                 {formatNumber(step.value)}
               </div>
               
               {/* 4. Drop from prev */}
               <div style={{ textAlign: 'right' }}>
                 {index === 0 ? <span style={{ color: 'var(--color-text-muted)' }}>—</span> : (
                   <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
                     <span style={{ 
                       fontSize: 13, 
                       fontWeight: 600, 
                       color: isDrop ? (absRate > 0.5 ? '#D92D20' : '#B54708') : '#027A48',
                       background: isDrop ? (absRate > 0.5 ? '#FEF3F2' : '#FFFAEB') : '#ECFDF3',
                       padding: '2px 8px',
                       borderRadius: 12
                     }}>
                       {isDrop ? '↓' : '↑'} %{(absRate * 100).toFixed(1)}
                     </span>
                     {isBiggestDrop && <span style={{ fontSize: 10, background: '#D92D20', color: '#fff', padding: '2px 6px', borderRadius: 4, fontWeight: 700 }}>KRİTİK KAYIP</span>}
                   </div>
                 )}
               </div>
               
               {/* 5. Total Rate */}
               <div style={{ textAlign: 'right', fontSize: 13, fontWeight: 600, color: 'var(--color-text-secondary)' }}>
                 {index === 0 ? '%100' : `%${(totalRate * 100).toFixed(1)}`}
               </div>
             </div>
           );
        })}
      </div>
    </div>
  );
}
