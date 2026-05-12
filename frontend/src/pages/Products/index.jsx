import { useEffect, useState, useCallback, useMemo } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  flexRender,
  createColumnHelper,
} from '@tanstack/react-table';
import PageWrapper from '../../components/layout/PageWrapper';
import FilterPanel from '../../components/filters/FilterPanel';
import KpiCard from '../../components/kpi/KpiCard';
import KpiGrid from '../../components/kpi/KpiGrid';
import BarChart from '../../components/charts/BarChart';
import DataTable from '../../components/tables/DataTable';
import { useFilters } from '../../hooks/useFilters';
import { getProductPerformance, getProductBrands, getProductBrandList, getProductCategoryList } from '../../services/api';
import { formatCurrency, formatCurrencyCompact, formatNumber, formatPercent } from '../../utils/format';
import { exportFullReport } from '../../utils/exportExcel';

const TAB_PRODUCTS = 'products';
const TAB_BRANDS   = 'brands';
const TAB_PIVOT    = 'pivot';

const colHelper = createColumnHelper();

// ── Icons (lucide-react FAZ 4'te ekleneceği için inline SVG) ──────────────
function TriangleAlertIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
      style={{ flexShrink: 0 }}>
      <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
      <line x1="12" y1="9" x2="12" y2="13"/>
      <line x1="12" y1="17" x2="12.01" y2="17"/>
    </svg>
  );
}

function TrendingUpIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
      <polyline points="16 7 22 7 22 13" />
    </svg>
  );
}

function TrendingDownIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="22 17 13.5 8.5 8.5 13.5 2 7" />
      <polyline points="16 17 22 17 22 11" />
    </svg>
  );
}

// ── Yardımcı: Önceki dönem parametresi ────────────────────────────────────
function getPrevPeriodParams(dateFrom, dateTo) {
  if (!dateFrom || !dateTo) return null;
  const from = new Date(dateFrom);
  const to   = new Date(dateTo);
  const days = Math.round((to - from) / (1000 * 60 * 60 * 24));
  const prevTo   = new Date(from);
  prevTo.setDate(prevTo.getDate() - 1);
  const prevFrom = new Date(prevTo);
  prevFrom.setDate(prevFrom.getDate() - days);
  return {
    date_from: prevFrom.toISOString().split('T')[0],
    date_to:   prevTo.toISOString().split('T')[0],
  };
}

// ── Okuma kılavuzu şeridi ──────────────────────────────────────────────────
function ReadingGuide({ text }) {
  return (
    <div style={{
      margin: '8px 0 24px',
      padding: '10px 14px',
      background: 'var(--color-info-bg)',
      borderLeft: '3px solid var(--color-info)',
      borderRadius: '0 6px 6px 0',
      fontSize: 12,
      fontWeight: 500,
      color: '#1e4f8b',
      lineHeight: 1.5,
      display: 'flex',
      gap: 10,
      alignItems: 'flex-start'
    }}>
      {/* Lucide Sparkles/Insight İkonu */}
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: 1 }}>
        <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/>
      </svg>
      <div>{text}</div>
    </div>
  );
}

// ── Helper: CVR Color ──────────────────────────────────────────────────────
function getCvrColor(rate) {
  if (rate >= 0.03) return { text: '#027A48', bg: '#ECFDF3' }; // Green
  if (rate >= 0.01) return { text: '#B54708', bg: '#FFFAEB' }; // Yellow
  return { text: '#B42318', bg: '#FEF3F2' }; // Red
}

// ── Excel kolonları ────────────────────────────────────────────────────────
const PRODUCT_EXCEL_COLS = [
  { key: 'item_id',             label: 'SKU' },
  { key: 'product_name',        label: 'Ürün' },
  { key: 'brand',               label: 'Marka' },
  { key: 'category',            label: 'Kategori' },
  { key: 'items_purchased',     label: 'Satış',          format: 'integer' },
  { key: 'orders_count',        label: 'Sipariş',        format: 'integer' },
  { key: 'revenue',             label: 'Ciro (₺)',       format: 'currency' },
  { key: 'items_viewed',        label: 'Görüntüleme',    format: 'integer' },
  { key: 'items_added_to_cart', label: 'Sepete Ekle',    format: 'integer' },
  { key: 'cart_to_view_rate',   label: 'Sepet Oranı',   format: 'percent' },
  { key: 'purchase_rate',       label: 'Satın Al Oranı', format: 'percent' },
];

const CATEGORY_EXCEL_COLS = [
  { key: 'category', label: 'Kategori' },
  { key: 'curr_rev', label: 'Bu Dönem Ciro (₺)',     format: 'currency' },
  { key: 'prev_rev', label: 'Önceki Dönem Ciro (₺)', format: 'currency' },
  { key: 'change',   label: 'Değişim %',              format: 'percent'  },
];

const BRAND_EXCEL_COLS = [
  { key: 'brand',              label: 'Marka' },
  { key: 'product_count',      label: 'Ürün Sayısı',    format: 'integer' },
  { key: 'items_purchased',    label: 'Satış',           format: 'integer' },
  { key: 'orders_count',       label: 'Sipariş',         format: 'integer' },
  { key: 'revenue',            label: 'Ciro (₺)',        format: 'currency' },
  { key: 'prev_revenue',       label: 'Önceki Ciro (₺)', format: 'currency' },
  { key: 'revenue_change_pct', label: 'Değişim %',       format: 'percent' },
];

const WIDGET_DEFS_BY_TAB = {
  [TAB_PRODUCTS]: [
    { key: 'kpi_cards',     label: 'KPI Kartları' },
    { key: 'insight',       label: 'Analiz Notu' },
    { key: 'bar_chart',     label: 'Sepet Hunisi Grafiği' },
    { key: 'product_table', label: 'Ürün Tablosu' },
  ],
  [TAB_BRANDS]: [
    { key: 'brand_kpi_cards', label: 'KPI Kartları' },
    { key: 'brand_insight',   label: 'Analiz Notu' },
    { key: 'brand_bar_chart', label: 'Marka Ciro Grafiği' },
    { key: 'brand_table',     label: 'Marka Tablosu' },
  ],
  [TAB_PIVOT]: [
    { key: 'cat_kpi_cards', label: 'KPI Kartları' },
    { key: 'cat_bar_chart', label: 'Kategori Trendi' },
    { key: 'cat_pivot',     label: 'Kategori × Marka Tablosu' },
  ],
};

const LS_KEY_BY_TAB = {
  [TAB_PRODUCTS]: 'products_products_hidden_widgets',
  [TAB_BRANDS]:   'products_brands_hidden_widgets',
  [TAB_PIVOT]:    'products_pivot_hidden_widgets',
};

const EyeIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
    <circle cx="12" cy="12" r="3"/>
  </svg>
);

function pivotCellBg(value, colMax) {
  if (!value || !colMax) return 'transparent';
  const ratio = value / colMax;
  const alpha = Math.round(ratio * 0.18 * 255).toString(16).padStart(2, '0');
  return `#2E90FA${alpha}`;
}

// ── Ana Bileşen ─────────────────────────────────────────────────────────────
export default function Products() {
  const { apiParams } = useFilters();

  const [activeTab,     setActiveTab]     = useState(TAB_PRODUCTS);
  const [products,      setProducts]      = useState([]);
  const [prevProducts,  setPrevProducts]  = useState([]);
  const [brands,        setBrands]        = useState([]);
  const [prevBrands,    setPrevBrands]    = useState([]);
  const [brandList,        setBrandList]        = useState([]);
  const [categoryList,     setCategoryList]     = useState([]);
  const [selectedBrand,    setSelectedBrand]    = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [productSearch,    setProductSearch]    = useState('');

  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loadingBrands,   setLoadingBrands]   = useState(true);

  // Pivot için tüm ürünler (marka filtresi yok)
  const [pivotProducts, setPivotProducts] = useState([]);
  const [prevPivotProds, setPrevPivotProds] = useState([]);
  const [loadingPivot,  setLoadingPivot]  = useState(false);
  const [pivotLoaded,   setPivotLoaded]   = useState(false);

  // Marka ve kategori listeleri
  useEffect(() => {
    getProductBrandList()
      .then(res => setBrandList(res.data.data.brands ?? []))
      .catch(() => {});
    getProductCategoryList()
      .then(res => setCategoryList(res.data.data.categories ?? []))
      .catch(() => {});
  }, []);

  const fetchProducts = useCallback(async () => {
    setLoadingProducts(true);
    try {
      const prevParams = getPrevPeriodParams(apiParams.date_from, apiParams.date_to);
      const req = { ...apiParams, brand: selectedBrand || undefined, category: selectedCategory || undefined, limit: 200 };
      const [res, pRes] = await Promise.allSettled([
        getProductPerformance(req),
        prevParams ? getProductPerformance({ ...prevParams, brand: selectedBrand || undefined, category: selectedCategory || undefined, limit: 200 }) : Promise.resolve(null),
      ]);
      setProducts(res.status === 'fulfilled' ? res.value.data.data.rows ?? [] : []);
      setPrevProducts(pRes?.status === 'fulfilled' && pRes.value ? pRes.value.data.data.rows ?? [] : []);
    } catch (_) {}
    setLoadingProducts(false);
  }, [apiParams, selectedBrand, selectedCategory]);

  const fetchBrands = useCallback(async () => {
    setLoadingBrands(true);
    try {
      const prevParams = getPrevPeriodParams(apiParams.date_from, apiParams.date_to);
      const [res, pRes] = await Promise.allSettled([
        getProductBrands(apiParams),
        prevParams ? getProductBrands(prevParams) : Promise.resolve(null),
      ]);
      setBrands(res.status === 'fulfilled' ? res.value.data.data.rows ?? [] : []);
      setPrevBrands(pRes?.status === 'fulfilled' && pRes.value ? pRes.value.data.data.rows ?? [] : []);
    } catch (_) {}
    setLoadingBrands(false);
  }, [apiParams]);

  // Pivot sekmesi ilk açıldığında tüm ürünleri çek
  useEffect(() => {
    if (activeTab !== TAB_PIVOT) return;
    setLoadingPivot(true);
    setPivotLoaded(false);
    
    const fetchPivot = async () => {
      const prevParams = getPrevPeriodParams(apiParams.date_from, apiParams.date_to);
      const [res, pRes] = await Promise.allSettled([
        getProductPerformance({ ...apiParams, limit: 500 }),
        prevParams ? getProductPerformance({ ...prevParams, limit: 500 }) : Promise.resolve(null),
      ]);
      setPivotProducts(res.status === 'fulfilled' ? res.value.data.data.rows ?? [] : []);
      setPrevPivotProds(pRes?.status === 'fulfilled' && pRes.value ? pRes.value.data.data.rows ?? [] : []);
      setPivotLoaded(true);
      setLoadingPivot(false);
    };
    fetchPivot();
  }, [activeTab, apiParams]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);
  useEffect(() => { fetchBrands(); },   [fetchBrands]);

  // ──────────────────────────────────────────────────────────────────────────
  // ── SEKMESEL HESAPLAMALAR ──────────────────────────────────────────────────
  // ──────────────────────────────────────────────────────────────────────────

  /* ── 1. ÜRÜNLER SEKMESİ ── */
  const totalRevenue = products.reduce((s, r) => s + Number(r.revenue), 0);
  const prevTotalRev = prevProducts.reduce((s, r) => s + Number(r.revenue), 0);

  const topSelling = products.length > 0 ? [...products].sort((a, b) => Number(b.items_purchased) - Number(a.items_purchased))[0] : null;
  
  // En yüksek Sepet -> Satış oranı (en az 10 sepete ekleme şartı)
  const cartToPurchaseProducts = products
    .filter(r => Number(r.items_added_to_cart) >= 10)
    .map(r => ({
      ...r,
      cart_to_purchase: Number(r.items_purchased) / Number(r.items_added_to_cart)
    }))
    .sort((a, b) => b.cart_to_purchase - a.cart_to_purchase);
  const topConvProduct = cartToPurchaseProducts[0];

  // Düşük dönüşüm: Görüntüleme ilk 20'de olup, dönüşümü en düşük olan
  const topViewed = [...products].sort((a, b) => Number(b.items_viewed) - Number(a.items_viewed)).slice(0, 20);
  const lowConvProduct = topViewed.length > 0 ? [...topViewed].sort((a, b) => Number(a.purchase_rate) - Number(b.purchase_rate))[0] : null;

  // Yeni Grafik İçin: Sepete en çok eklenen ilk 10
  const topCart10 = [...products].sort((a, b) => Number(b.items_added_to_cart) - Number(a.items_added_to_cart)).slice(0, 10);
  
  // Arama filtresi
  const filteredProducts = useMemo(() => {
    if (!productSearch) return products;
    const q = productSearch.toLowerCase();
    const byId   = products.filter(p => String(p.item_id ?? '').toLowerCase().includes(q));
    const byName = products.filter(p => !String(p.item_id ?? '').toLowerCase().includes(q) && p.product_name.toLowerCase().includes(q));
    return [...byId, ...byName];
  }, [products, productSearch]);

  // Ürünler Tablosu Kolonları
  const PRODUCT_COLS = [
    { key: 'item_id',             label: 'SKU' },
    { key: 'product_name',        label: 'Ürün' },
    { key: 'brand',               label: 'Marka' },
    { key: 'category',            label: 'Kategori' },
    { key: 'items_purchased',     label: 'Satış',          align: 'right', render: v => formatNumber(Number(v)) },
    { key: 'orders_count',        label: 'Sipariş',        align: 'right', render: v => formatNumber(Number(v)) },
    { key: 'revenue',             label: 'Ciro',           align: 'right', render: v => formatCurrency(Number(v)) },
    { key: 'items_viewed',        label: 'Görüntüleme',    align: 'right', render: v => formatNumber(Number(v)) },
    { key: 'items_added_to_cart', label: 'Sepete Ekle',    align: 'right', render: v => formatNumber(Number(v)) },
    { key: 'cart_to_view_rate',   label: 'Sepet Oranı',   align: 'right', render: v => formatPercent(Number(v)) },
    { key: 'purchase_rate',       label: 'Dönüşüm Oranı', align: 'right', render: (v, row) => {
        const rate = Number(v);
        const { text, bg } = getCvrColor(rate);
        
        // Sepet terk uyarısı: sepet oranı > %10 ve dönüşüm < %1 ise
        const cartRate = Number(row.cart_to_view_rate);
        const isCartAbandon = cartRate > 0.10 && rate < 0.01;
        
        return (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 6 }}>
            {isCartAbandon && (
              <span title="Yüksek sepet terk oranı" style={{ color: '#DC2626', display: 'inline-flex' }}>
                <TriangleAlertIcon />
              </span>
            )}
            <span style={{ 
              color: text, 
              backgroundColor: bg, 
              fontWeight: 600, 
              padding: '2px 8px', 
              borderRadius: 6 
            }}>
              {formatPercent(rate)}
            </span>
          </div>
        );
      }
    },
  ];


  /* ── 2. MARKALAR SEKMESİ ── */
  const top10Brands = [...brands].sort((a, b) => Number(b.revenue) - Number(a.revenue)).slice(0, 10);
  const topBrand = top10Brands[0];

  // En Verimli Marka: Ürün başına en yüksek ciro (en az 5 ürün)
  const effBrands = brands.filter(b => Number(b.product_count) >= 5).map(b => ({
    ...b,
    rev_per_product: Number(b.revenue) / Number(b.product_count)
  })).sort((a, b) => b.rev_per_product - a.rev_per_product);
  const topEffBrand = effBrands[0];

  // En Çok Düşen Marka
  const brandDrops = brands.map(b => {
    const prev = prevBrands.find(pb => pb.brand === b.brand);
    if (!prev || Number(prev.revenue) === 0) return { ...b, drop: 0 };
    return {
      ...b,
      drop: (Number(b.revenue) - Number(prev.revenue)) / Number(prev.revenue)
    };
  }).filter(b => b.drop < 0).sort((a, b) => a.drop - b.drop); // en düşük (negatif) ilk
  const worstDropBrand = brandDrops[0];

  const prevBrandRevMap = useMemo(() => {
    const map = {};
    prevBrands.forEach(b => { map[b.brand] = Number(b.revenue); });
    return map;
  }, [prevBrands]);

  // Markalar Tablosu Kolonları
  const BRAND_COLS = [
    { key: 'brand',           label: 'Marka' },
    { key: 'product_count',   label: 'Ürün Sayısı', align: 'right', render: v => formatNumber(Number(v)) },
    { key: 'items_purchased', label: 'Satış',        align: 'right', render: v => formatNumber(Number(v)) },
    { key: 'orders_count',    label: 'Sipariş',      align: 'right', render: v => formatNumber(Number(v)) },
    { key: 'revenue',         label: 'Ciro',         align: 'right', render: v => formatCurrency(Number(v)) },
    { key: 'revenue_change',  label: 'Değişim',      align: 'right', render: (_, row) => {
        const rev = Number(row.revenue);
        const pRev = prevBrandRevMap[row.brand];
        if (!pRev) return <span style={{ color: 'var(--color-text-muted)' }}>—</span>;
        const change = (rev - pRev) / pRev;
        const isUp = change >= 0;
        return (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 4, color: isUp ? '#12B76A' : '#DC2626', fontWeight: 600 }}>
            {isUp ? <TrendingUpIcon /> : <TrendingDownIcon />}
            {formatPercent(Math.abs(change))}
          </div>
        );
      }
    },
  ];


  /* ── 3. KATEGORİ ANALİZİ SEKMESİ ── */
  const { catTotals, prevCatTotals, categoryGrowth } = useMemo(() => {
    const curr = {};
    pivotProducts.forEach(r => {
      const c = r.category || 'Diğer';
      curr[c] = (curr[c] || 0) + Number(r.revenue);
    });
    const prev = {};
    prevPivotProds.forEach(r => {
      const c = r.category || 'Diğer';
      prev[c] = (prev[c] || 0) + Number(r.revenue);
    });

    const growth = Object.keys(curr).map(c => {
      const cRev = curr[c];
      const pRev = prev[c] || 0;
      return {
        category: c,
        curr_rev: cRev,
        prev_rev: pRev,
        change: pRev > 0 ? (cRev - pRev) / pRev : 0,
        isNew: pRev === 0 && cRev > 0
      };
    });

    return { catTotals: curr, prevCatTotals: prev, categoryGrowth: growth };
  }, [pivotProducts, prevPivotProds]);

  const topCategory = [...categoryGrowth].sort((a, b) => b.curr_rev - a.curr_rev)[0];
  
  // En hızlı büyüyen: yüzdesel büyümesi olanı veya tamamen yeni olup en çok ciro yapanı seçer
  const fastestCat = [...categoryGrowth].sort((a, b) => {
    if (a.change > 0 || b.change > 0) return b.change - a.change;
    if (a.isNew && !b.isNew) return -1;
    if (!a.isNew && b.isNew) return 1;
    if (a.isNew && b.isNew) return b.curr_rev - a.curr_rev;
    return 0;
  })[0];
  
  const worstCat = [...categoryGrowth].filter(c => c.change < 0).sort((a, b) => a.change - b.change)[0];

  // Trend bar chart: kategori (alfabetik veya ciroya göre)
  const trendCats = [...categoryGrowth].sort((a, b) => b.curr_rev - a.curr_rev).slice(0, 10);


  const pivotData = useMemo(() => {
    if (!pivotProducts.length) return { categories: [], brands: [], matrix: {}, colMax: {} };

    const catSet = new Set(pivotProducts.map(r => r.category || 'Diğer'));
    const categories = [...catSet].sort();

    // Top 8 marka — ciro bazlı
    const brandTotals = {};
    pivotProducts.forEach(r => {
      const b = r.brand || 'Diğer';
      brandTotals[b] = (brandTotals[b] || 0) + Number(r.revenue);
    });
    const topBrands = Object.entries(brandTotals)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([b]) => b);

    // Matris: kategori → marka → ciro
    const matrix = {};
    categories.forEach(cat => {
      matrix[cat] = { __total: 0 };
      topBrands.forEach(b => { matrix[cat][b] = 0; });
    });
    pivotProducts.forEach(r => {
      const cat   = r.category || 'Diğer';
      const brand = r.brand    || 'Diğer';
      if (!matrix[cat]) return;
      if (topBrands.includes(brand)) matrix[cat][brand] += Number(r.revenue);
      matrix[cat].__total += Number(r.revenue);
    });

    // Her sütunun max değeri (renk skalası için)
    const colMax = {};
    topBrands.forEach(b => {
      colMax[b] = Math.max(...categories.map(cat => matrix[cat]?.[b] || 0), 1);
    });

    return { categories, brands: topBrands, matrix, colMax };
  }, [pivotProducts]);

  const pivotRows = useMemo(() =>
    pivotData.categories.map(cat => ({
      __category: cat,
      ...pivotData.brands.reduce((acc, b) => ({ ...acc, [b]: pivotData.matrix[cat]?.[b] || 0 }), {}),
      __total: pivotData.matrix[cat]?.__total || 0,
    })),
  [pivotData]);

  const pivotColumns = useMemo(() => {
    if (!pivotData.brands.length) return [];
    return [
      colHelper.accessor('__category', {
        header: 'Kategori',
        cell: info => info.getValue(),
        enableSorting: true,
      }),
      ...pivotData.brands.map(brand =>
        colHelper.accessor(brand, {
          header: brand,
          cell: info => {
            const v = info.getValue();
            return v > 0 ? formatCurrency(v) : '—';
          },
          enableSorting: true,
        })
      ),
      colHelper.accessor('__total', {
        header: 'Toplam',
        cell: info => formatCurrency(info.getValue()),
        enableSorting: true,
      }),
    ];
  }, [pivotData.brands]);

  const [allHiddenWidgets, setAllHiddenWidgets] = useState(() => {
    const result = {};
    for (const [tab, lsKey] of Object.entries(LS_KEY_BY_TAB)) {
      try { const s = localStorage.getItem(lsKey); result[tab] = s ? new Set(JSON.parse(s)) : new Set(); }
      catch { result[tab] = new Set(); }
    }
    return result;
  });
  const [showWidgetPanel, setShowWidgetPanel] = useState(false);
  const hiddenWidgets = allHiddenWidgets[activeTab] ?? new Set();
  const toggleWidget = (key) => {
    setAllHiddenWidgets(prev => {
      const next = new Set(prev[activeTab]); if (next.has(key)) next.delete(key); else next.add(key);
      localStorage.setItem(LS_KEY_BY_TAB[activeTab], JSON.stringify([...next]));
      return { ...prev, [activeTab]: next };
    });
  };
  const resetWidgets = () => {
    setAllHiddenWidgets(prev => {
      localStorage.removeItem(LS_KEY_BY_TAB[activeTab]);
      return { ...prev, [activeTab]: new Set() };
    });
  };

  const [pivotSorting, setPivotSorting] = useState([]);
  const pivotTable = useReactTable({
    data: pivotRows,
    columns: pivotColumns,
    state: { sorting: pivotSorting },
    onSortingChange: setPivotSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  /* ── Excel butonu ── */
  const DownloadIcon = () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
      <polyline points="7 10 12 15 17 10"/>
      <line x1="12" y1="15" x2="12" y2="3"/>
    </svg>
  );

  const handleExport = () => {
    if (activeTab === TAB_PRODUCTS) {
      const kpiRows = [
        { label: 'Toplam Ciro',               value: totalRevenue > 0 ? Number(totalRevenue) : null, prevValue: prevTotalRev > 0 ? Number(prevTotalRev) : null, format: 'currency' },
        { label: 'En Çok Satan Ürün',         value: topSelling ? `${topSelling.product_name} (SKU: ${topSelling.item_id})` : '—' },
        { label: 'En Yüksek Dönüşümlü Ürün', value: topConvProduct ? `${topConvProduct.product_name} (SKU: ${topConvProduct.item_id})` : '—' },
      ];
      exportFullReport(
        [{ data: products, columns: PRODUCT_EXCEL_COLS, sheetName: 'Ürün Listesi' }],
        'urunler',
        { filters: apiParams, reportName: 'Ürün Performansı Raporu', kpiRows }
      );
    } else if (activeTab === TAB_BRANDS) {
      const topBrandPrevRev = topBrand ? (prevBrandRevMap[topBrand.brand] ?? null) : null;
      const enrichedBrands = brands.map(b => {
        const prev = prevBrandRevMap[b.brand] ?? null;
        return {
          ...b,
          prev_revenue:       prev,
          revenue_change_pct: prev > 0 ? (Number(b.revenue) - prev) / prev : null,
        };
      });
      const kpiRows = [
        { label: 'En Yüksek Cirolu Marka',        value: topBrand ? topBrand.brand : '—' },
        { label: 'En Yüksek Cirolu Marka — Ciro', value: topBrand ? Number(topBrand.revenue) : null, prevValue: topBrandPrevRev, format: 'currency' },
        { label: 'En Verimli Marka',              value: topEffBrand ? topEffBrand.brand : '—' },
      ];
      exportFullReport(
        [{ data: enrichedBrands, columns: BRAND_EXCEL_COLS, sheetName: 'Marka Listesi' }],
        'markalar',
        { filters: apiParams, reportName: 'Marka Performansı Raporu', kpiRows }
      );
    } else if (activeTab === TAB_PIVOT) {
      const kpiRows = [
        { label: 'En Yüksek Cirolu Kategori',       value: topCategory ? topCategory.category : '—' },
        { label: 'En Yüksek Cirolu Kategori — Ciro', value: topCategory ? Number(topCategory.curr_rev) : null, format: 'currency' },
        { label: 'En Hızlı Büyüyen Kategori',       value: fastestCat ? fastestCat.category : '—' },
        { label: 'En Çok Düşen Kategori',           value: worstCat ? worstCat.category : '—' },
      ];
      exportFullReport(
        [{ data: categoryGrowth, columns: CATEGORY_EXCEL_COLS, sheetName: 'Kategori Analizi' }],
        'kategoriler',
        { filters: apiParams, reportName: 'Kategori Performansı Raporu', kpiRows }
      );
    }
  };

  const productsActions = (
    <div style={{ display: 'flex', gap: 8 }}>
      <button
        className="btn btn-secondary btn-sm"
        style={{ display: 'flex', alignItems: 'center', gap: 6 }}
        onClick={() => setShowWidgetPanel(p => !p)}
      >
        <EyeIcon /> Görünümü Özelleştir
      </button>
      <button
        onClick={handleExport}
        disabled={
          activeTab === TAB_PRODUCTS ? products.length === 0 :
          activeTab === TAB_BRANDS   ? brands.length === 0 :
          categoryGrowth.length === 0
        }
        className="btn btn-secondary btn-sm"
        style={{ display: 'flex', alignItems: 'center', gap: 6 }}
      >
        <DownloadIcon /> Excel İndir
      </button>
    </div>
  );

  const tabStyle = (tab) => ({
    padding: '7px 18px',
    borderRadius: 6,
    cursor: 'pointer',
    fontSize: 13,
    fontWeight: activeTab === tab ? 700 : 400,
    background: activeTab === tab ? 'var(--color-brand)' : 'var(--color-bg-card)',
    color: activeTab === tab ? '#fff' : 'var(--color-text-secondary)',
    border: activeTab === tab ? 'none' : '1px solid var(--color-border)',
    transition: 'background 0.15s, color 0.15s',
  });

  const thStyle = (isCategory) => ({
    padding: '10px 12px',
    fontSize: 11,
    fontWeight: 700,
    color: 'var(--color-text-secondary)',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    background: 'var(--color-bg-page)',
    borderBottom: '1px solid var(--color-border)',
    whiteSpace: 'nowrap',
    textAlign: isCategory ? 'left' : 'right',
    cursor: 'pointer',
    userSelect: 'none',
  });

  // KPI Trend Hesabı (Products)
  const revChange = prevTotalRev > 0 ? (totalRevenue - prevTotalRev) / prevTotalRev : null;

  return (
    <PageWrapper title="Ürünler & Markalar" subtitle="Ürün ve marka bazlı satış ve huni performansı" actions={productsActions}>
      <div style={{ marginBottom: 28 }}><FilterPanel show={['date']} /></div>

      {showWidgetPanel && (
        <div style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)', borderRadius: 10, padding: '14px 18px', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-text-secondary)', marginRight: 4 }}>Bölümler:</span>
          {(WIDGET_DEFS_BY_TAB[activeTab] ?? []).map(w => (
            <button key={w.key} onClick={() => toggleWidget(w.key)}
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '5px 12px', borderRadius: 6, border: '1px solid var(--color-border)', background: hiddenWidgets.has(w.key) ? 'var(--color-bg-page)' : 'var(--color-success-bg)', color: hiddenWidgets.has(w.key) ? 'var(--color-text-muted)' : 'var(--color-success)', fontSize: 12, fontWeight: 500, cursor: 'pointer' }}>
              <EyeIcon /> {w.label}
            </button>
          ))}
          {hiddenWidgets.size > 0 && (
            <button onClick={resetWidgets} style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--color-text-muted)', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline' }}>Tümünü Göster</button>
          )}
        </div>
      )}

      {/* Sekme + filtreler */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 6 }}>
          <button style={tabStyle(TAB_PRODUCTS)} onClick={() => setActiveTab(TAB_PRODUCTS)}>Ürünler</button>
          <button style={tabStyle(TAB_BRANDS)}   onClick={() => setActiveTab(TAB_BRANDS)}>Markalar</button>
          <button style={tabStyle(TAB_PIVOT)}    onClick={() => setActiveTab(TAB_PIVOT)}>Kategori Analizi</button>
        </div>
        {activeTab === TAB_PRODUCTS && (
          <>
            <select value={selectedCategory} onChange={e => setSelectedCategory(e.target.value)}
              style={{ padding: '7px 12px', borderRadius: 7, border: '1px solid var(--color-border)', background: 'var(--color-bg-card)', color: 'var(--color-text-primary)', fontSize: 13, cursor: 'pointer' }}>
              <option value="">Tüm Kategoriler</option>
              {categoryList.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={selectedBrand} onChange={e => setSelectedBrand(e.target.value)}
              style={{ padding: '7px 12px', borderRadius: 7, border: '1px solid var(--color-border)', background: 'var(--color-bg-card)', color: 'var(--color-text-primary)', fontSize: 13, cursor: 'pointer' }}>
              <option value="">Tüm Markalar</option>
              {brandList.map(b => <option key={b} value={b}>{b}</option>)}
            </select>
          </>
        )}
      </div>

      {/* ── ÜRÜNLER SEKMESİ ── */}
      {activeTab === TAB_PRODUCTS && (
        <>
          {!hiddenWidgets.has('kpi_cards') && (
            <KpiGrid title="Ürün Performansı">
              <KpiCard label="Toplam Ciro" value={formatCurrencyCompact(totalRevenue)} trend={revChange} prevLabel={getPrevPeriodParams(apiParams.date_from, apiParams.date_to) ? 'Önceki Dönem' : 'Önceki'} loading={loadingProducts} color="var(--color-data-revenue)" />
              <KpiCard label="En Çok Satan Ürün" value={topSelling ? topSelling.product_name : '—'} skuTag={topSelling ? `SKU: ${topSelling.item_id}` : undefined} subtitle={topSelling ? `${formatNumber(Number(topSelling.items_purchased))} adet satış` : ''} loading={loadingProducts} color="#12B76A" isText />
              <KpiCard label="En Yüksek Sepet→Satış" value={topConvProduct ? topConvProduct.product_name : '—'} skuTag={topConvProduct ? `SKU: ${topConvProduct.item_id}` : undefined} subtitle={topConvProduct ? `%${(topConvProduct.cart_to_purchase * 100).toFixed(1)} dönüşüm` : ''} loading={loadingProducts} color="#12B76A" isText />
              <KpiCard label="Dikkat: Düşük Dönüşüm" value={lowConvProduct ? lowConvProduct.product_name : '—'} skuTag={lowConvProduct ? `SKU: ${lowConvProduct.item_id}` : undefined} subtitle={lowConvProduct ? `Görüntüleme yüksek, dönüşüm %${(Number(lowConvProduct.purchase_rate) * 100).toFixed(1)}` : ''} loading={loadingProducts} color="#DC2626" isText />
            </KpiGrid>
          )}

          {!hiddenWidgets.has('insight') && (
            <ReadingGuide text={
              lowConvProduct
                ? `${lowConvProduct.product_name.slice(0, 35)}${lowConvProduct.product_name.length > 35 ? '…' : ''} en çok görüntülenen ürünlerden biri olmasına rağmen satışa dönüşmüyor. Kampanya, fiyat veya görsel optimizasyonu üzerinde durmak isteyebilirsiniz.`
                : `Tabloda dönüşümü düşük (kırmızı) ama cirosu yüksek olan ürünler en büyük fırsatlarınız olabilir. Bu ürünlerin detay sayfalarını gözden geçirmek faydalı olabilir.`
            } />
          )}

          {!hiddenWidgets.has('bar_chart') && (
            <div style={{ marginBottom: 24 }}>
              <BarChart
                title="Sepete En Çok Eklenen 10 Ürün: Dönüşüm Hunisi"
                subtitle="Bu grafik ciro değil, adet bazlı 'Sepet → Satış' performansını gösterir."
                labels={topCart10.map(r => r.item_id || (r.product_name.length > 20 ? r.product_name.slice(0, 20) + '…' : r.product_name))}
                tooltipLabels={topCart10.map(r => r.product_name)}
                datasets={[
                  { label: 'Sepete Eklenme Adedi', data: topCart10.map(r => Number(r.items_added_to_cart)), color: '#F79009' },
                  { label: 'Satın Alma Adedi',      data: topCart10.map(r => Number(r.items_purchased)),    color: '#12B76A' },
                ]}
                height={360}
                horizontal
                loading={loadingProducts}
              />
            </div>
          )}

          {!hiddenWidgets.has('product_table') && (
            <>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                  <div>
                    <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--color-text-primary)' }}>Tüm Ürünler Performansı</p>
                    <p style={{ fontSize: 12, color: 'var(--color-text-muted)', marginTop: 2 }}>Tablo varsayılan olarak ciroya göre azalan sıralanmıştır. Sütun başlıklarına tıklayarak sıralamayı değiştirebilirsiniz.</p>
                  </div>
                  <input type="text" placeholder="SKU veya Ürün Ara..." value={productSearch} onChange={e => setProductSearch(e.target.value)} className="ds-input" style={{ width: 250 }} />
                </div>
                <div style={{ display: 'flex', gap: 12, fontSize: 11, background: 'var(--color-bg-page)', padding: '6px 12px', borderRadius: 6, border: '1px solid var(--color-border)', width: 'fit-content' }}>
                  <span style={{ fontWeight: 600, color: 'var(--color-text-secondary)' }}>Dönüşüm Lejantı:</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><div style={{ width: 8, height: 8, borderRadius: '50%', background: '#12B76A' }}/> Yüksek (&gt;%3)</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><div style={{ width: 8, height: 8, borderRadius: '50%', background: '#F79009' }}/> Normal</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><div style={{ width: 8, height: 8, borderRadius: '50%', background: '#DC2626' }}/> Düşük (&lt;%1)</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4, marginLeft: 8 }}><TriangleAlertIcon /> Yüksek Sepet Terki</span>
                </div>
              </div>
              <div className="table-scroll">
                <DataTable columns={PRODUCT_COLS} rows={filteredProducts} loading={loadingProducts} pageSize={20} emptyText="Ürün verisi bulunamadı" defaultSortKey="revenue" defaultSortDir="desc" />
              </div>
            </>
          )}
        </>
      )}

      {/* ── MARKALAR SEKMESİ ── */}
      {activeTab === TAB_BRANDS && (
        <>
          {!hiddenWidgets.has('brand_kpi_cards') && (
            <KpiGrid title="Marka Performansı">
              <KpiCard label="En Yüksek Cirolu Marka" value={topBrand ? topBrand.brand : '—'} subtitle={topBrand ? formatCurrency(Number(topBrand.revenue)) : ''} loading={loadingBrands} color="#12B76A" isText />
              <KpiCard label="En Verimli Marka" value={topEffBrand ? topEffBrand.brand : '—'} subtitle={topEffBrand ? `${formatCurrency(topEffBrand.rev_per_product)} / ürün` : ''} loading={loadingBrands} color="#12B76A" isText />
              <KpiCard label="Dikkat: En Çok Düşen" value={worstDropBrand ? worstDropBrand.brand : '—'} subtitle={worstDropBrand ? `↓ %${Math.abs(worstDropBrand.drop * 100).toFixed(1)} ciro düşüşü` : ''} loading={loadingBrands} color={worstDropBrand ? '#DC2626' : 'var(--color-brand)'} isText />
            </KpiGrid>
          )}

          {!hiddenWidgets.has('brand_insight') && (
            <ReadingGuide text={
              topBrand && topEffBrand && topBrand.brand !== topEffBrand.brand
                ? `En çok ciro ${topBrand.brand} markasından gelse de, ürün başına verimlilikte ${topEffBrand.brand} lider. ${topEffBrand.brand} stoklarına ve reklamlarına ağırlık vermek kârlılığınızı artırabilir.`
                : topBrand
                  ? `${topBrand.brand} hem toplam ciroda hem de ürün başına verimlilikte açık ara lider. Bu markanın stoklarını yüksek tutmayı öncelikli tutabilirsiniz.`
                  : `Tablodaki Değişim kolonunu kontrol ederek düşüşteki markalara hızlıca müdahale edebilirsiniz.`
            } />
          )}

          {!hiddenWidgets.has('brand_bar_chart') && (
            <div style={{ marginBottom: 24 }}>
              <BarChart
                title="Top 10 Marka: Önceki Dönem vs Bu Dönem Ciro Karşılaştırması"
                subtitle="Markaya tıklayarak tabloyu filtreleyebilirsiniz"
                labels={top10Brands.map(r => r.brand)}
                datasets={[
                  { label: 'Önceki Dönem Ciro (₺)', data: top10Brands.map(r => prevBrandRevMap[r.brand] || 0), color: '#98A2B3' },
                  { label: 'Bu Dönem Ciro (₺)',      data: top10Brands.map(r => Number(r.revenue)),            color: '#2E90FA' },
                ]}
                height={380}
                horizontal
                loading={loadingBrands}
                onBarClick={(label) => setSelectedBrand(label === selectedBrand ? '' : label)}
              />
            </div>
          )}

          {!hiddenWidgets.has('brand_table') && (
            <div className="table-scroll">
              <DataTable columns={BRAND_COLS} rows={brands} loading={loadingBrands} pageSize={20} emptyText="Marka verisi bulunamadı" defaultSortKey="revenue" defaultSortDir="desc" />
            </div>
          )}
        </>
      )}

      {/* ── KATEGORİ ANALİZİ SEKMESİ ── */}
      {activeTab === TAB_PIVOT && (
        <>
          {!hiddenWidgets.has('cat_kpi_cards') && (
            <KpiGrid title="Kategori Performansı">
              <KpiCard label="En Yüksek Cirolu Kategori" value={topCategory ? topCategory.category : '—'} subtitle={topCategory ? formatCurrency(topCategory.curr_rev) : ''} loading={loadingPivot} color="#12B76A" isText />
              <KpiCard label="En Hızlı Büyüyen" value={fastestCat && (fastestCat.change > 0 || fastestCat.isNew) ? fastestCat.category : '—'} subtitle={fastestCat && fastestCat.change > 0 ? `↑ %${(fastestCat.change * 100).toFixed(1)} büyüme` : (fastestCat && fastestCat.isNew ? 'Yeni Yükseliş' : '')} loading={loadingPivot} color="#12B76A" isText />
              <KpiCard label="Dikkat: En Çok Düşen" value={worstCat ? worstCat.category : '—'} subtitle={worstCat ? `↓ %${Math.abs(worstCat.change * 100).toFixed(1)} düşüş` : ''} loading={loadingPivot} color={worstCat ? '#DC2626' : 'var(--color-brand)'} isText />
            </KpiGrid>
          )}

          {!hiddenWidgets.has('cat_bar_chart') && (
            <div style={{ marginBottom: 24 }}>
              <BarChart
                title="Kategori Trendi"
                subtitle="Önceki Dönem vs Bu Dönem"
                labels={trendCats.map(r => r.category)}
                datasets={[
                  { label: 'Önceki Dönem Ciro', data: trendCats.map(r => r.prev_rev), color: '#98A2B3' },
                  { label: 'Bu Dönem Ciro',      data: trendCats.map(r => r.curr_rev), color: '#2E90FA' },
                ]}
                height={300}
                loading={loadingPivot}
              />
            </div>
          )}

          {!hiddenWidgets.has('cat_pivot') && (
            <div style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)', borderRadius: 12, overflow: 'hidden' }}>
              <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--color-border)' }}>
                <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-text-primary)' }}>Kategori × Marka — Ciro Dağılımı</p>
                <p style={{ fontSize: 12, color: 'var(--color-text-muted)', marginTop: 3 }}>Satır: kategori · Sütun: top 8 marka (ciro bazlı) · Hücre rengi: sütun içindeki göreli yoğunluk</p>
              </div>
              {loadingPivot && (
                <div style={{ padding: 48, textAlign: 'center' }}>
                  <div style={{ width: 32, height: 32, borderRadius: '50%', border: '3px solid var(--color-border)', borderTopColor: 'var(--color-brand)', animation: 'spin 0.8s linear infinite', margin: '0 auto' }} />
                </div>
              )}
              {!loadingPivot && pivotLoaded && !pivotData.categories.length && (
                <div style={{ padding: 48, textAlign: 'center', fontSize: 13, color: 'var(--color-text-muted)' }}>Bu dönem için kategori verisi bulunamadı</div>
              )}
              {!loadingPivot && pivotData.categories.length > 0 && (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                    <thead>
                      {pivotTable.getHeaderGroups().map(hg => (
                        <tr key={hg.id}>
                          {hg.headers.map(h => {
                            const isCat = h.column.id === '__category';
                            const sorted = h.column.getIsSorted();
                            return (
                              <th key={h.id} style={thStyle(isCat)} onClick={h.column.getToggleSortingHandler()}>
                                {flexRender(h.column.columnDef.header, h.getContext())}
                                {sorted === 'asc' ? ' ↑' : sorted === 'desc' ? ' ↓' : ''}
                              </th>
                            );
                          })}
                        </tr>
                      ))}
                    </thead>
                    <tbody>
                      {pivotTable.getRowModel().rows.map((row, ri) => (
                        <tr key={row.id} style={{ background: ri % 2 === 0 ? 'transparent' : 'var(--color-bg-page)' }}>
                          {row.getVisibleCells().map(cell => {
                            const isCat   = cell.column.id === '__category';
                            const isTotal = cell.column.id === '__total';
                            const val = isCat || isTotal ? null : cell.getValue();
                            const bg = val ? pivotCellBg(val, pivotData.colMax[cell.column.id]) : 'transparent';
                            return (
                              <td key={cell.id} style={{ padding: '9px 12px', fontSize: 12, textAlign: isCat ? 'left' : 'right', fontWeight: isCat ? 600 : isTotal ? 700 : 400, color: isCat ? 'var(--color-text-primary)' : isTotal ? 'var(--color-text-primary)' : 'var(--color-text-secondary)', borderBottom: '1px solid var(--color-border-light)', background: bg }}>
                                {flexRender(cell.column.columnDef.cell, cell.getContext())}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </PageWrapper>
  );
}
