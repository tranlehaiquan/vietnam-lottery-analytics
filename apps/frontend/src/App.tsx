import React, { useState, useEffect } from 'react';
import { useTranslation, Trans } from 'react-i18next';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  TrendingUp, 
  Calendar, 
  RefreshCw, 
  MapPin, 
  Search, 
  Percent, 
  AlertCircle, 
  ChevronLeft, 
  ChevronRight, 
  Hash, 
  Grid, 
  Award,
  Layers,
  Database,
  SlidersHorizontal,
  ChevronDown
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  Cell
} from 'recharts';

// --- TypeScript Interfaces ---

interface Prize {
  prize_name: string;
  value: string;
}

interface ProvinceItem {
  region: string;
  province: string;
}

interface NumberStat {
  number: string;
  count: number;
  percent: number;
  gap: number;
  isKep: boolean;
  sum: number;
}

interface DigitStat {
  digit: string;
  count: number;
  percent: number;
}

interface SumStat {
  sum: number;
  count: number;
  percent: number;
}

interface AnalyticsData {
  totalDrawings: number;
  totalTailsCount: number;
  numberStats: NumberStat[];
  headStats: DigitStat[];
  tailStats: DigitStat[];
  sumStats: SumStat[];
  kepStats: NumberStat[];
  ganStats: NumberStat[];
}

interface DrawingItem {
  id: number;
  region: string;
  province: string;
  date: string;
  prizes: Prize[];
}

interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

interface DrawingsResponse {
  drawings: DrawingItem[];
  pagination: PaginationInfo;
}

interface CrawlResponse {
  message: string;
  drawingsCount?: number;
  totalDrawingsScraped?: number;
}

interface TabItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}


export default function App() {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();

  // Tabs State
  const [activeTab, setActiveTab] = useState('overview');

  // Filters State
  const [region, setRegion] = useState('');
  const [province, setProvince] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  
  // Dynamic Options (Filtered locally based on current region)
  const [provinces, setProvinces] = useState<ProvinceItem[]>([]);

  // Pagination page state (kept locally to manage React Query keys)
  const [drawingsPage, setDrawingsPage] = useState<number>(1);

  // Crawl State
  const [crawlRegion, setCrawlRegion] = useState<string>('mien-bac');
  const [crawlDays, setCrawlDays] = useState<number>(100);
  const [overrideCache, setOverrideCache] = useState<boolean>(false);
  const [crawlLog, setCrawlLog] = useState<string>('');

  // 1. Fetch all provinces from DB (React Query)
  const { data: provincesList = [] } = useQuery<ProvinceItem[]>({
    queryKey: ['provinces'],
    queryFn: async () => {
      const res = await fetch('/api/provinces');
      if (!res.ok) throw new Error('Failed to fetch provinces');
      return res.json() as Promise<ProvinceItem[]>;
    }
  });

  // 2. Fetch Analytics (React Query)
  const { data: analytics, isLoading: isAnalyticsLoading } = useQuery<AnalyticsData>({
    queryKey: ['analytics', { region, province, startDate, endDate }],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (region) params.append('region', region);
      if (province) params.append('province', province);
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);

      const res = await fetch(`/api/analytics?${params.toString()}`);
      if (!res.ok) throw new Error('Failed to fetch analytics');
      return res.json() as Promise<AnalyticsData>;
    }
  });

  // 3. Fetch Paginated Drawings Results (React Query)
  const { data: drawingsDataObj, isLoading: isDrawingsLoading } = useQuery<DrawingsResponse>({
    queryKey: ['drawings', { region, province, startDate, endDate, page: drawingsPage }],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: drawingsPage.toString(),
        limit: '10'
      });
      if (region) params.append('region', region);
      if (province) params.append('province', province);
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);

      const res = await fetch(`/api/results?${params.toString()}`);
      if (!res.ok) throw new Error('Failed to fetch drawings');
      return res.json() as Promise<DrawingsResponse>;
    }
  });

  const drawingsData: DrawingItem[] = drawingsDataObj?.drawings || [];
  const pagination: PaginationInfo = drawingsDataObj?.pagination || { page: 1, limit: 10, total: 0, pages: 1 };

  // Unified loading spinner trigger
  const loading = isAnalyticsLoading || isDrawingsLoading;

  // 4. Crawl Mutation (React Query)
  const crawlMutation = useMutation<CrawlResponse, Error>({
    mutationFn: async () => {
      setCrawlLog(t('Crawler connected. Initializing...'));
      const res = await fetch('/api/crawl', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ region: crawlRegion, days: crawlDays, override: overrideCache })
      });
      const data = await res.json() as CrawlResponse;
      if (!res.ok) throw new Error((data as unknown as { error?: string }).error || 'Crawl failed');
      return data;
    },
    onSuccess: (data: CrawlResponse) => {
      setCrawlLog(t('Crawl Success! Scraped {{count}} drawings.', { count: data.drawingsCount || 0 }));
      // Invalidate queries to trigger background refetches
      queryClient.invalidateQueries({ queryKey: ['provinces'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      queryClient.invalidateQueries({ queryKey: ['drawings'] });
    },
    onError: (err: Error) => {
      setCrawlLog(`${t('Error')}: ${err.message}`);
    }
  });

  // Update filtered province selection dropdown based on region selection
  useEffect(() => {
    if (!region) {
      setProvinces(provincesList as ProvinceItem[]);
    } else {
      setProvinces((provincesList as ProvinceItem[]).filter((p: ProvinceItem) => p.region === region));
    }
  }, [region, provincesList]);

  // Reset all filters and pages
  const handleResetFilters = () => {
    setRegion('');
    setProvince('');
    setStartDate('');
    setEndDate('');
    setDrawingsPage(1);
  };

  // Helper function to render prize results
  const renderPrizes = (prizes: Prize[]): React.ReactNode => {
    if (!prizes || prizes.length === 0) return null;
    return (
      <div className="flex flex-col gap-2 py-1">
        {prizes.map((p, idx) => {
          const vals = p.value.trim().split(/\s+/);
          return (
            <div key={idx} className="flex justify-between items-center py-1.5 border-b border-white/[0.04] last:border-0 text-xs">
              <span className="text-text-secondary font-semibold min-w-[70px]">
                {p.prize_name === 'DB' ? t('Đặc Biệt') : `${t('Giải')} ${p.prize_name}`}
              </span>
              <div className="flex flex-wrap gap-1.5 justify-end max-w-[220px]">
                {vals.map((v, vidx) => (
                  <span 
                    key={vidx} 
                    className={`font-mono font-bold tracking-wider text-xs ${
                      p.prize_name === 'DB' 
                        ? 'text-neon-pink text-glow-pink text-sm' 
                        : p.prize_name === '1' 
                          ? 'text-neon-gold text-glow-gold' 
                          : 'text-neon-cyan text-glow-cyan'
                    }`}
                  >
                    {v}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const neonPalette = {
    cyan: '#00f0ff',
    green: '#00ff87',
    gold: '#ffd700',
    pink: '#ff0055',
    purple: '#9d4edd'
  };

  return (
    <div className="min-h-screen flex flex-col bg-bg-dark text-text-primary px-4 md:px-8 py-4 md:py-6">
      
      {/* HEADER NAVBAR */}
      <header className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl shadow-xl shadow-black/40 p-4 md:px-6 md:py-5 flex flex-col lg:flex-row justify-between items-center gap-6 mb-6">
        <div className="flex items-center justify-between w-full lg:w-auto gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-neon-cyan to-neon-green flex items-center justify-center font-black text-xl text-bg-dark shadow-lg shadow-neon-cyan/20">
              XS
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-extrabold tracking-tight bg-gradient-to-r from-neon-cyan to-neon-green bg-clip-text text-transparent flex items-center gap-2">
                {t('app_title')}
              </h1>
              <p className="text-xs text-text-secondary font-medium tracking-wide">
                {t('app_subtitle')}
              </p>
            </div>
          </div>

          {/* Language Switcher */}
          <div className="flex bg-black/20 p-1 rounded-xl border border-white/5 gap-1">
            <button
              onClick={() => {
                i18n.changeLanguage('vi');
                localStorage.setItem('vietnam-lottery-lang', 'vi');
              }}
              className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all duration-300 ${
                i18n.language === 'vi'
                  ? 'bg-gradient-to-r from-neon-cyan to-neon-green text-bg-dark font-black shadow-md'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              VI
            </button>
            <button
              onClick={() => {
                i18n.changeLanguage('en');
                localStorage.setItem('vietnam-lottery-lang', 'en');
              }}
              className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all duration-300 ${
                i18n.language === 'en'
                  ? 'bg-gradient-to-r from-neon-cyan to-neon-green text-bg-dark font-black shadow-md'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              EN
            </button>
          </div>
        </div>

        {/* Tab Headers */}
        <nav className="flex flex-wrap gap-1.5 bg-black/20 p-1.5 rounded-xl border border-white/5 w-full lg:w-auto overflow-x-auto">
          {[
            { id: 'overview', label: t('tab_overview'), icon: TrendingUp },
            { id: 'frequencies', label: t('tab_frequencies'), icon: Percent },
            { id: 'headtail', label: t('tab_headtail'), icon: Grid },
            { id: 'logan', label: t('tab_logan'), icon: AlertCircle },
            { id: 'kepsum', label: t('tab_kepsum'), icon: Layers },
            { id: 'history', label: t('tab_history'), icon: Calendar },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-3.5 py-2 text-xs md:text-sm font-semibold rounded-lg whitespace-nowrap transition-all duration-300 ${
                  isActive
                    ? 'bg-gradient-to-r from-neon-cyan to-neon-green text-bg-dark font-bold shadow-lg shadow-neon-cyan/15'
                    : 'text-text-secondary hover:text-text-primary hover:bg-white/5'
                }`}
              >
                <Icon size={14} className={isActive ? 'stroke-[2.5px]' : ''} />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* DASHBOARD GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] flex-1 gap-6 items-start">
        
        {/* SIDEBAR FILTERS & CONTROLS */}
        <aside className="flex flex-col gap-6">
          
          {/* Data Filter Panel */}
          <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl shadow-xl shadow-black/40 p-5 flex flex-col gap-5 hover:border-white/10 transition-all duration-300">
            <h2 className="text-xs font-bold tracking-wider text-text-secondary uppercase flex items-center gap-2 border-b border-white/5 pb-3">
              <SlidersHorizontal size={14} className="text-neon-cyan" /> {t('filter_controls')}
            </h2>
            
            {/* Region Selector */}
            <div className="flex flex-col gap-2">
              <label className="text-xs text-text-secondary font-semibold">{t('label_region')}</label>
              <div className="relative">
                <select 
                  value={region} 
                  onChange={(e) => { setRegion(e.target.value); setProvince(''); setDrawingsPage(1); }}
                  className="w-full bg-black/40 border border-white/5 focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan text-text-primary rounded-lg px-3 py-2 text-sm outline-none transition-all duration-200 appearance-none cursor-pointer"
                >
                  <option value="">{t('option_all_regions')}</option>
                  <option value="MB">{t('option_northern')}</option>
                  <option value="MN">{t('option_southern')}</option>
                  <option value="MT">{t('option_central')}</option>
                </select>
                <ChevronDown size={14} className="absolute right-3 top-3 text-text-secondary pointer-events-none" />
              </div>
            </div>

            {/* Province Selector */}
            <div className="flex flex-col gap-2">
              <label className="text-xs text-text-secondary font-semibold">{t('label_province')}</label>
              <div className="relative">
                <select 
                  value={province} 
                  onChange={(e) => { setProvince(e.target.value); setDrawingsPage(1); }}
                  className="w-full bg-black/40 border border-white/5 focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan text-text-primary rounded-lg px-3 py-2 text-sm outline-none transition-all duration-200 appearance-none cursor-pointer"
                >
                  <option value="">{t('option_all_provinces')}</option>
                  {provinces.map((p, idx) => (
                    <option key={idx} value={p.province}>{p.province} ({p.region})</option>
                  ))}
                </select>
                <ChevronDown size={14} className="absolute right-3 top-3 text-text-secondary pointer-events-none" />
              </div>
            </div>

            {/* Date Filters */}
            <div className="flex flex-col gap-2">
              <label className="text-xs text-text-secondary font-semibold">{t('label_from_date')}</label>
              <input 
                type="date" 
                value={startDate} 
                onChange={(e) => { setStartDate(e.target.value); setDrawingsPage(1); }} 
                className="w-full bg-black/40 border border-white/5 focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan text-text-primary rounded-lg px-3 py-2 text-sm outline-none transition-all duration-200 cursor-pointer"
              />
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-xs text-text-secondary font-semibold">{t('label_to_date')}</label>
              <input 
                type="date" 
                value={endDate} 
                onChange={(e) => { setEndDate(e.target.value); setDrawingsPage(1); }} 
                className="w-full bg-black/40 border border-white/5 focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan text-text-primary rounded-lg px-3 py-2 text-sm outline-none transition-all duration-200 cursor-pointer"
              />
            </div>

            <button 
              onClick={handleResetFilters}
              className="mt-2 w-full text-xs font-semibold py-2.5 bg-white/[0.04] border border-white/10 text-text-primary rounded-lg hover:bg-white/[0.08] hover:border-white/20 transition-all duration-300"
            >
              {t('btn_reset_filters')}
            </button>
          </div>

          {/* Crawler Panel */}
          <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl shadow-xl shadow-black/40 p-5 flex flex-col gap-5 hover:border-white/10 transition-all duration-300">
            <h2 className="text-xs font-bold tracking-wider text-text-secondary uppercase flex items-center gap-2 border-b border-white/5 pb-3">
              <Database size={14} className="text-neon-green" /> {t('crawler_engine')}
            </h2>

            <div className="flex flex-col gap-2">
              <label className="text-xs text-text-secondary font-semibold">{t('label_select_region')}</label>
              <div className="relative">
                <select 
                  value={crawlRegion} 
                  onChange={(e) => setCrawlRegion(e.target.value)}
                  className="w-full bg-black/40 border border-white/5 focus:border-neon-green focus:ring-1 focus:ring-neon-green text-text-primary rounded-lg px-3 py-2 text-sm outline-none transition-all duration-200 appearance-none cursor-pointer"
                >
                  <option value="mien-bac">{t('option_northern_crawl')}</option>
                  <option value="mien-nam">{t('option_southern_crawl')}</option>
                  <option value="mien-trung">{t('option_central_crawl')}</option>
                  <option value="all">{t('option_all_regions_crawl')}</option>
                </select>
                <ChevronDown size={14} className="absolute right-3 top-3 text-text-secondary pointer-events-none" />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-xs text-text-secondary font-semibold">{t('label_depth_range')}</label>
              <div className="relative">
                <select 
                  value={crawlDays} 
                  onChange={(e) => setCrawlDays(parseInt(e.target.value))}
                  className="w-full bg-black/40 border border-white/5 focus:border-neon-green focus:ring-1 focus:ring-neon-green text-text-primary rounded-lg px-3 py-2 text-sm outline-none transition-all duration-200 appearance-none cursor-pointer"
                >
                  <option value={30}>{t('option_depth_30')}</option>
                  <option value={100}>{t('option_depth_100')}</option>
                  <option value={180}>{t('option_depth_180')}</option>
                  <option value={365}>{t('option_depth_365')}</option>
                </select>
                <ChevronDown size={14} className="absolute right-3 top-3 text-text-secondary pointer-events-none" />
              </div>
            </div>

            <div className="flex items-center gap-2 py-1">
              <input 
                id="override-cache"
                type="checkbox" 
                checked={overrideCache} 
                onChange={(e) => setOverrideCache(e.target.checked)}
                className="w-4 h-4 rounded border-white/10 bg-black/40 text-neon-cyan focus:ring-neon-cyan focus:ring-offset-bg-dark accent-neon-cyan cursor-pointer"
              />
              <label htmlFor="override-cache" className="text-xs text-text-secondary font-semibold select-none cursor-pointer hover:text-text-primary transition-colors">
                {t('label_override_cache')}
              </label>
            </div>

            <button
              onClick={() => crawlMutation.mutate()}
              disabled={crawlMutation.isPending}
              className={`w-full py-2.5 px-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all duration-300 shadow-lg ${
                crawlMutation.isPending 
                  ? 'bg-text-muted/20 text-text-muted cursor-not-allowed border border-white/5' 
                  : 'bg-gradient-to-r from-neon-cyan to-neon-green text-bg-dark hover:brightness-110 shadow-neon-cyan/15 hover:shadow-neon-cyan/25'
              }`}
            >
              <RefreshCw size={15} className={crawlMutation.isPending ? 'animate-spin' : ''} />
              {crawlMutation.isPending ? t('btn_crawling') : t('btn_crawl_db')}
            </button>

            {crawlLog && (
              <div className="mt-1 text-[11px] font-mono bg-black/50 border border-white/5 p-3 rounded-lg text-text-secondary whitespace-pre-wrap max-h-36 overflow-y-auto leading-relaxed scrollbar-thin">
                {crawlLog}
              </div>
            )}
          </div>
        </aside>

        {/* MAIN PANEL CONTENT */}
        <main className="flex flex-col gap-6">
          {loading ? (
            <div className="flex-1 flex flex-col items-center justify-center min-h-[450px] bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-8">
              <div className="w-12 h-12 rounded-full border-[3px] border-white/5 border-t-neon-cyan animate-spin"></div>
              <p className="text-sm mt-4 text-text-secondary font-medium animate-pulse-slow">{t('loader_analyzing')}</p>
            </div>
          ) : !analytics || analytics.totalDrawings === 0 ? (
            <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl shadow-xl p-10 text-center flex flex-col items-center justify-center min-h-[450px]">
              <div className="w-16 h-16 bg-neon-pink/10 border border-neon-pink/20 rounded-2xl flex items-center justify-center mb-6">
                <AlertCircle size={32} className="text-neon-pink text-glow-pink" />
              </div>
              <h3 className="text-lg font-bold text-text-primary">{t('no_data_title')}</h3>
              <p className="text-sm text-text-secondary mt-2 max-w-sm leading-relaxed">
                <Trans i18nKey="no_data_desc">
                  Use the <span className="font-semibold text-neon-green">Crawler Engine</span> on the sidebar to fetch results from the past 100 days to begin analysis.
                </Trans>
              </p>
            </div>
          ) : (
            <>
              {/* STATS OVERVIEW CARDS */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                
                <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-5 flex items-center justify-between hover:border-white/10 transition-all duration-300">
                  <div>
                    <span className="text-xs text-text-secondary uppercase tracking-wider font-semibold">{t('stat_total_drawings')}</span>
                    <h3 className="text-3xl font-extrabold text-neon-cyan mt-1.5 text-glow-cyan">{analytics.totalDrawings}</h3>
                  </div>
                  <div className="p-3 bg-cyan-500/5 rounded-xl border border-cyan-500/10">
                    <Calendar size={22} className="text-neon-cyan text-glow-cyan" />
                  </div>
                </div>

                <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-5 flex items-center justify-between hover:border-white/10 transition-all duration-300">
                  <div>
                    <span className="text-xs text-text-secondary uppercase tracking-wider font-semibold">{t('stat_numbers_scanned')}</span>
                    <h3 className="text-3xl font-extrabold text-neon-green mt-1.5 text-glow-green">{analytics.totalTailsCount}</h3>
                  </div>
                  <div className="p-3 bg-green-500/5 rounded-xl border border-green-500/10">
                    <Hash size={22} className="text-neon-green text-glow-green" />
                  </div>
                </div>

                {/* Hottest Number */}
                {(() => {
                  const sorted = [...analytics.numberStats].sort((a, b) => b.count - a.count);
                  const hottest = sorted[0];
                  return (
                    <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-5 flex items-center justify-between hover:border-white/10 transition-all duration-300">
                      <div>
                        <span className="text-xs text-text-secondary uppercase tracking-wider font-semibold">{t('stat_hottest_number')}</span>
                        <h3 className="text-3xl font-extrabold text-neon-gold mt-1.5 text-glow-gold">
                          {hottest?.number} <span className="text-xs font-semibold text-text-secondary">({hottest?.count}x)</span>
                        </h3>
                      </div>
                      <div className="p-3 bg-yellow-500/5 rounded-xl border border-yellow-500/10">
                        <Award size={22} className="text-neon-gold text-glow-gold" />
                      </div>
                    </div>
                  );
                })()}

                {/* Longest Gap (Gan nhất) */}
                {(() => {
                  const gan = analytics.ganStats[0];
                  return (
                    <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-5 flex items-center justify-between hover:border-white/10 transition-all duration-300">
                      <div>
                        <span className="text-xs text-text-secondary uppercase tracking-wider font-semibold">{t('stat_coldest_gap')}</span>
                        <h3 className="text-3xl font-extrabold text-neon-pink mt-1.5 text-glow-pink">
                          {gan?.number} <span className="text-xs font-semibold text-text-secondary">({gan?.gap} {t('table_current_gap').toLowerCase()})</span>
                        </h3>
                      </div>
                      <div className="p-3 bg-red-500/5 rounded-xl border border-red-500/10">
                        <AlertCircle size={22} className="text-neon-pink text-glow-pink" />
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* TAB CONTENT OVERVIEWS */}
              
              {/* 1. OVERVIEW TAB */}
              {activeTab === 'overview' && (
                <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-6">
                  {/* Top 5 Hot & Cold */}
                  <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-6 flex flex-col gap-6 hover:border-white/10 transition-all duration-300">
                    <h3 className="text-base font-bold text-text-primary border-b border-white/5 pb-3">{t('overview_extremes')}</h3>
                    
                    {/* Top 5 Hot */}
                    <div>
                      <h4 className="text-xs font-bold uppercase text-neon-gold tracking-wider mb-3">{t('overview_top_hot')}</h4>
                      <div className="flex flex-col gap-2">
                        {[...analytics.numberStats].sort((a,b) => b.count - a.count).slice(0, 5).map((n, i) => (
                          <div key={i} className="flex justify-between items-center bg-white/[0.02] hover:bg-white/[0.04] border border-white/5 rounded-xl px-4 py-2.5 transition-all duration-200">
                            <span className="font-extrabold text-lg text-neon-gold text-glow-gold">{n.number}</span>
                            <span className="text-xs text-text-secondary font-medium">{n.count} {t('overview_apps')} ({n.percent}%)</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Top 5 Cold */}
                    <div>
                      <h4 className="text-xs font-bold uppercase text-neon-pink tracking-wider mb-3">{t('overview_top_cold')}</h4>
                      <div className="flex flex-col gap-2">
                        {[...analytics.numberStats].sort((a,b) => a.count - b.count).slice(0, 5).map((n, i) => (
                          <div key={i} className="flex justify-between items-center bg-white/[0.02] hover:bg-white/[0.04] border border-white/5 rounded-xl px-4 py-2.5 transition-all duration-200">
                            <span className="font-extrabold text-lg text-neon-pink text-glow-pink">{n.number}</span>
                            <span className="text-xs text-text-secondary font-medium">{n.count} {t('overview_apps')} ({n.percent}%)</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Visual Chart of Number Frequencies (Top 25) */}
                  <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-6 flex flex-col hover:border-white/10 transition-all duration-300">
                    <h3 className="text-base font-bold text-text-primary border-b border-white/5 pb-3 mb-5">
                      {t('overview_chart_title')}
                    </h3>
                    <div className="flex-1 min-h-[320px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={[...analytics.numberStats].sort((a, b) => b.count - a.count).slice(0, 25)}>
                          <XAxis dataKey="number" stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                          <YAxis stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                          <Tooltip 
                            contentStyle={{ backgroundColor: '#0f131f', borderColor: 'rgba(255,255,255,0.08)', borderRadius: 12, boxShadow: '0 10px 25px -5px rgba(0,0,0,0.5)' }}
                            labelStyle={{ color: '#94a3b8', fontWeight: 600 }}
                            itemStyle={{ color: '#00f0ff' }}
                          />
                          <Bar dataKey="count" fill="url(#cyanGreenGrad)" radius={[4, 4, 0, 0]}>
                            {analytics.numberStats.slice(0, 25).map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={index === 0 ? neonPalette.gold : 'url(#cyanGreenGrad)'} />
                            ))}
                          </Bar>
                          <defs>
                            <linearGradient id="cyanGreenGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor={neonPalette.cyan} stopOpacity={0.95}/>
                              <stop offset="100%" stopColor={neonPalette.green} stopOpacity={0.25}/>
                            </linearGradient>
                          </defs>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              )}

              {/* 2. FREQUENCIES TAB (10x10 Heatmap) */}
              {activeTab === 'frequencies' && (
                <div className="flex flex-col gap-6">
                  <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-6 hover:border-white/10 transition-all duration-300">
                    <div className="flex flex-col sm:flex-row justify-between sm:items-center border-b border-white/5 pb-4 mb-6 gap-2">
                      <div>
                        <h3 className="text-base font-bold text-text-primary">
                          {t('freq_heatmap_title')}
                        </h3>
                        <p className="text-xs text-text-secondary mt-1">{t('freq_heatmap_desc')}</p>
                      </div>
                      <span className="text-[11px] font-semibold px-2.5 py-1 bg-yellow-500/10 border border-yellow-500/20 text-neon-gold rounded-full w-fit">
                        {t('freq_double_kép_border')}
                      </span>
                    </div>

                    <div className="grid grid-cols-5 sm:grid-cols-10 gap-2.5">
                      {analytics.numberStats.map((item, idx) => {
                        // Dynamically calculate opacity based on counts
                        const maxCount = Math.max(...analytics.numberStats.map(n => n.count)) || 1;
                        const minCount = Math.min(...analytics.numberStats.map(n => n.count)) || 0;
                        const relativeWeight = (item.count - minCount) / (maxCount - minCount);
                        const alpha = 0.08 + relativeWeight * 0.47; // range between 0.08 and 0.55

                        return (
                          <div 
                            key={idx} 
                            className="aspect-square flex flex-col items-center justify-center rounded-xl border font-semibold transition-all duration-300 cursor-pointer hover:scale-110 hover:z-10 hover:border-neon-cyan hover:shadow-lg hover:shadow-neon-cyan/20"
                            style={{ 
                              backgroundColor: `rgba(0, 240, 255, ${alpha})`,
                              borderColor: item.isKep ? 'rgba(255, 215, 0, 0.45)' : 'rgba(255, 255, 255, 0.05)'
                            }}
                          >
                            <span className={`text-base font-extrabold ${item.isKep ? 'text-neon-gold text-glow-gold' : 'text-text-primary'}`}>
                              {item.number}
                            </span>
                            <span className="text-[10px] text-text-primary/70 mt-1">{item.count}x</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Full Frequencies Table */}
                  <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-6 hover:border-white/10 transition-all duration-300">
                    <h3 className="text-base font-bold text-text-primary border-b border-white/5 pb-4 mb-4">
                      {t('freq_rankings_title')}
                    </h3>
                    <div className="max-h-[500px] overflow-y-auto border border-white/5 rounded-xl scrollbar-thin">
                      <table className="w-full border-collapse text-left">
                        <thead>
                          <tr className="border-b border-white/5 bg-black/20 sticky top-0 backdrop-blur">
                            <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase tracking-wider">{t('table_rank')}</th>
                            <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase tracking-wider">{t('table_number')}</th>
                            <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase tracking-wider">{t('table_appearances')}</th>
                            <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase tracking-wider">{t('table_occurrence_pct')}</th>
                            <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase tracking-wider">{t('table_current_gap')}</th>
                            <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase tracking-wider">{t('table_double')}</th>
                            <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase tracking-wider">{t('table_digit_sum')}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.02] bg-white/[0.01]">
                          {[...analytics.numberStats].sort((a,b) => b.count - a.count).map((item, index) => (
                            <tr key={item.number} className="hover:bg-white/[0.02] transition-colors duration-150">
                              <td className="px-5 py-3.5 text-sm text-text-secondary font-semibold">{index + 1}</td>
                              <td className="px-5 py-3.5 font-black text-neon-cyan text-base text-glow-cyan">{item.number}</td>
                              <td className="px-5 py-3.5 text-sm font-medium">{item.count} {t('val_times')}</td>
                              <td className="px-5 py-3.5 text-sm font-medium">{item.percent}%</td>
                              <td className="px-5 py-3.5 text-sm font-medium text-text-secondary">{item.gap} {t('val_draws_ago')}</td>
                              <td className="px-5 py-3.5">
                                {item.isKep ? (
                                  <span className="px-2.5 py-0.5 rounded bg-yellow-500/10 border border-yellow-500/20 text-neon-gold text-xs font-bold uppercase tracking-wider">
                                    {t('val_yes')}
                                  </span>
                                ) : (
                                  <span className="text-text-muted text-xs font-medium">{t('val_no')}</span>
                                )}
                              </td>
                              <td className="px-5 py-3.5 text-sm text-text-secondary">{item.sum} (Mod 10)</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* 3. HEAD & TAIL TAB */}
              {activeTab === 'headtail' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  
                  {/* Head Frequencies */}
                  <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-6 flex flex-col hover:border-white/10 transition-all duration-300">
                    <h3 className="text-base font-bold text-text-primary border-b border-white/5 pb-3 mb-5">
                      {t('head_distribution_title')}
                    </h3>
                    <div className="h-64 mb-6">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={analytics.headStats}>
                          <XAxis dataKey="digit" stroke="#64748b" tickLine={false} axisLine={false} />
                          <YAxis stroke="#64748b" tickLine={false} axisLine={false} />
                          <Tooltip 
                            contentStyle={{ backgroundColor: '#0f131f', borderColor: 'rgba(255,255,255,0.08)', borderRadius: 12, boxShadow: '0 10px 25px -5px rgba(0,0,0,0.5)' }}
                            labelStyle={{ color: '#94a3b8', fontWeight: 600 }}
                          />
                          <Bar dataKey="count" fill="url(#cyanPurpleGrad)" radius={[4, 4, 0, 0]} />
                          <defs>
                            <linearGradient id="cyanPurpleGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor={neonPalette.cyan} stopOpacity={0.95}/>
                              <stop offset="100%" stopColor={neonPalette.purple} stopOpacity={0.25}/>
                            </linearGradient>
                          </defs>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                    
                    <div className="border border-white/5 rounded-xl overflow-hidden">
                      <table className="w-full border-collapse text-left">
                        <thead>
                          <tr className="border-b border-white/5 bg-black/20">
                            <th className="px-5 py-3 text-xs font-bold text-text-secondary uppercase">{t('table_head_digit')}</th>
                            <th className="px-5 py-3 text-xs font-bold text-text-secondary uppercase">{t('table_count')}</th>
                            <th className="px-5 py-3 text-xs font-bold text-text-secondary uppercase">{t('table_distribution_pct')}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.02] bg-white/[0.01]">
                          {analytics.headStats.map(h => (
                            <tr key={h.digit} className="hover:bg-white/[0.02] transition-colors">
                              <td className="px-5 py-3 font-bold text-neon-cyan text-base text-glow-cyan">{h.digit}</td>
                              <td className="px-5 py-3 text-sm font-medium">{h.count} {t('val_times')}</td>
                              <td className="px-5 py-3 text-sm font-medium text-text-secondary">{h.percent}%</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Tail Frequencies */}
                  <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-6 flex flex-col hover:border-white/10 transition-all duration-300">
                    <h3 className="text-base font-bold text-text-primary border-b border-white/5 pb-3 mb-5">
                      {t('tail_distribution_title')}
                    </h3>
                    <div className="h-64 mb-6">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={analytics.tailStats}>
                          <XAxis dataKey="digit" stroke="#64748b" tickLine={false} axisLine={false} />
                          <YAxis stroke="#64748b" tickLine={false} axisLine={false} />
                          <Tooltip 
                            contentStyle={{ backgroundColor: '#0f131f', borderColor: 'rgba(255,255,255,0.08)', borderRadius: 12, boxShadow: '0 10px 25px -5px rgba(0,0,0,0.5)' }}
                            labelStyle={{ color: '#94a3b8', fontWeight: 600 }}
                          />
                          <Bar dataKey="count" fill="url(#greenPurpleGrad)" radius={[4, 4, 0, 0]} />
                          <defs>
                            <linearGradient id="greenPurpleGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor={neonPalette.green} stopOpacity={0.95}/>
                              <stop offset="100%" stopColor={neonPalette.purple} stopOpacity={0.25}/>
                            </linearGradient>
                          </defs>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                    
                    <div className="border border-white/5 rounded-xl overflow-hidden">
                      <table className="w-full border-collapse text-left">
                        <thead>
                          <tr className="border-b border-white/5 bg-black/20">
                            <th className="px-5 py-3 text-xs font-bold text-text-secondary uppercase">{t('table_tail_digit')}</th>
                            <th className="px-5 py-3 text-xs font-bold text-text-secondary uppercase">{t('table_count')}</th>
                            <th className="px-5 py-3 text-xs font-bold text-text-secondary uppercase">{t('table_distribution_pct')}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.02] bg-white/[0.01]">
                          {analytics.tailStats.map(tailStat => (
                            <tr key={tailStat.digit} className="hover:bg-white/[0.02] transition-colors">
                              <td className="px-5 py-3 font-bold text-neon-green text-base text-glow-green">{tailStat.digit}</td>
                              <td className="px-5 py-3 text-sm font-medium">{tailStat.count} {t('val_times')}</td>
                              <td className="px-5 py-3 text-sm font-medium text-text-secondary">{tailStat.percent}%</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* 4. LÔ GAN TAB */}
              {activeTab === 'logan' && (
                <div className="flex flex-col gap-6">
                  <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-6 hover:border-white/10 transition-all duration-300">
                    <div className="flex flex-col sm:flex-row justify-between sm:items-center border-b border-white/5 pb-4 mb-5 gap-2">
                      <div>
                        <h3 className="text-base font-bold text-text-primary">
                          {t('logan_title')}
                        </h3>
                        <p className="text-xs text-text-secondary mt-1">{t('logan_desc')}</p>
                      </div>
                      <span className="text-xs text-neon-pink font-semibold text-glow-pink">{t('logan_ordered')}</span>
                    </div>

                    <div className="border border-white/5 rounded-xl overflow-hidden">
                      <table className="w-full border-collapse text-left">
                        <thead>
                          <tr className="border-b border-white/5 bg-black/20">
                            <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase">{t('table_rank')}</th>
                            <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase">{t('table_number')}</th>
                            <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase">{t('table_missing_period')}</th>
                            <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase">{t('table_apps_rate')}</th>
                            <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase">{t('table_total_apps')}</th>
                            <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase">{t('table_status_level')}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.02] bg-white/[0.01]">
                          {analytics.ganStats.slice(0, 20).map((item, index) => {
                            let statusClass = 'text-text-secondary';
                            let label = t('status_normal');
                            if (item.gap >= 25) {
                              statusClass = 'text-neon-pink font-bold animate-pulse-slow text-glow-pink';
                              label = t('status_extreme_cold');
                            } else if (item.gap >= 15) {
                              statusClass = 'text-neon-gold font-semibold text-glow-gold';
                              label = t('status_cold');
                            } else if (item.gap >= 8) {
                              statusClass = 'text-neon-cyan font-medium text-glow-cyan';
                              label = t('status_cooling');
                            }

                            return (
                              <tr key={item.number} className="hover:bg-white/[0.015] transition-colors duration-150">
                                <td className="px-5 py-3.5 text-sm text-text-secondary font-semibold">{index + 1}</td>
                                <td className="px-5 py-3.5 font-black text-neon-cyan text-base text-glow-cyan">{item.number}</td>
                                <td className={`px-5 py-3.5 text-sm ${statusClass}`}>{item.gap} {t('tab_history').toLowerCase()}</td>
                                <td className="px-5 py-3.5 text-sm font-medium">{item.percent}%</td>
                                <td className="px-5 py-3.5 text-sm font-medium text-text-secondary">{item.count}x</td>
                                <td className="px-5 py-3.5">
                                  <span className={`px-2.5 py-0.5 rounded text-[11px] font-bold border tracking-wide uppercase ${
                                    item.gap >= 25 ? 'bg-red-500/10 border-red-500/20 text-neon-pink' :
                                    item.gap >= 15 ? 'bg-yellow-500/10 border-yellow-500/20 text-neon-gold' :
                                    'bg-cyan-500/10 border-cyan-500/20 text-neon-cyan'
                                  }`}>
                                    {label}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* 5. KÉP & SUMS TAB */}
              {activeTab === 'kepsum' && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Lô Kép table */}
                  <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-6 flex flex-col lg:col-span-1 hover:border-white/10 transition-all duration-300">
                    <h3 className="text-base font-bold text-text-primary border-b border-white/5 pb-3 mb-4">
                      {t('kep_title')}
                    </h3>
                    <div className="border border-white/5 rounded-xl overflow-hidden">
                      <table className="w-full border-collapse text-left">
                        <thead>
                          <tr className="border-b border-white/5 bg-black/20">
                            <th className="px-4 py-3 text-xs font-bold text-text-secondary uppercase">{t('table_number')}</th>
                            <th className="px-4 py-3 text-xs font-bold text-text-secondary uppercase">{t('table_count')}</th>
                            <th className="px-4 py-3 text-xs font-bold text-text-secondary uppercase">{t('table_distribution_pct').replace('%', '')} %</th>
                            <th className="px-4 py-3 text-xs font-bold text-text-secondary uppercase">{t('table_current_gap')}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.02] bg-white/[0.01]">
                          {analytics.kepStats.map(item => (
                            <tr key={item.number} className="hover:bg-white/[0.02] transition-colors">
                              <td className="px-4 py-3 font-bold text-neon-gold text-base text-glow-gold">{item.number}</td>
                              <td className="px-4 py-3 text-sm font-medium">{item.count}x</td>
                              <td className="px-4 py-3 text-sm font-medium text-text-secondary">{item.percent}%</td>
                              <td className={`px-4 py-3 text-sm font-semibold ${item.gap >= 10 ? 'text-neon-pink text-glow-pink' : 'text-text-secondary'}`}>
                                {item.gap} {t('tab_history').toLowerCase()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Digit Sum Modulo 10 */}
                  <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-6 flex flex-col lg:col-span-2 hover:border-white/10 transition-all duration-300">
                    <h3 className="text-base font-bold text-text-primary border-b border-white/5 pb-3 mb-5">
                      {t('sum_title')}
                    </h3>
                    <div className="h-64 mb-6">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={analytics.sumStats}>
                          <XAxis dataKey="sum" stroke="#64748b" tickLine={false} axisLine={false} />
                          <YAxis stroke="#64748b" tickLine={false} axisLine={false} />
                          <Tooltip 
                            contentStyle={{ backgroundColor: '#0f131f', borderColor: 'rgba(255,255,255,0.08)', borderRadius: 12, boxShadow: '0 10px 25px -5px rgba(0,0,0,0.5)' }}
                            labelStyle={{ color: '#94a3b8', fontWeight: 600 }}
                          />
                          <Bar dataKey="count" fill="url(#pinkGoldGrad)" radius={[4, 4, 0, 0]} />
                          <defs>
                            <linearGradient id="pinkGoldGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor={neonPalette.pink} stopOpacity={0.95}/>
                              <stop offset="100%" stopColor={neonPalette.gold} stopOpacity={0.25}/>
                            </linearGradient>
                          </defs>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="border border-white/5 rounded-xl overflow-hidden">
                      <table className="w-full border-collapse text-left">
                        <thead>
                          <tr className="border-b border-white/5 bg-black/20">
                            <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase">{t('table_total_digit_sum')}</th>
                            <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase">{t('table_match_numbers')}</th>
                            <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase">{t('table_appearances')}</th>
                            <th className="px-5 py-3.5 text-xs font-bold text-text-secondary uppercase">{t('table_distribution_pct')}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.02] bg-white/[0.01]">
                          {analytics.sumStats.map(s => {
                            // Compile example numbers
                            const examples = [];
                            for (let i = 0; i < 100; i++) {
                              const tens = Math.floor(i / 10);
                              const units = i % 10;
                              if ((tens + units) % 10 === s.sum) {
                                examples.push(String(i).padStart(2, '0'));
                              }
                            }
                            return (
                              <tr key={s.sum} className="hover:bg-white/[0.02] transition-colors">
                                <td className="px-5 py-3.5 font-bold text-neon-pink text-base text-glow-pink">{t('Giải')} {s.sum}</td>
                                <td className="px-5 py-3.5 text-xs text-text-secondary truncate max-w-xs">{examples.slice(0, 7).join(', ')}...</td>
                                <td className="px-5 py-3.5 text-sm font-medium">{s.count} {t('val_times')}</td>
                                <td className="px-5 py-3.5 text-sm font-semibold text-text-secondary">{s.percent}%</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* 6. DRAWING HISTORY TAB */}
              {activeTab === 'history' && (
                <div className="bg-bg-surface-glass backdrop-blur-xl border border-white/5 rounded-2xl p-6 flex flex-col gap-6 hover:border-white/10 transition-all duration-300">
                  <div className="flex flex-col sm:flex-row justify-between sm:items-center border-b border-white/5 pb-4 gap-2">
                    <div>
                      <h3 className="text-base font-bold text-text-primary">
                        {t('history_title')}
                      </h3>
                      <p className="text-xs text-text-secondary mt-1">{t('history_desc')}</p>
                    </div>
                    <span className="text-[11px] font-semibold px-3 py-1 bg-white/5 border border-white/10 text-text-secondary rounded-full w-fit">
                      {t('history_showing', {
                        start: (pagination.page - 1) * pagination.limit + 1,
                        end: Math.min(pagination.page * pagination.limit, pagination.total),
                        total: pagination.total
                      })}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                    {drawingsData.map((d, index) => (
                      <div key={d.id} className="bg-white/[0.02] border border-white/5 hover:bg-white/[0.04] hover:border-white/10 hover:-translate-y-0.5 rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all duration-200 shadow-md">
                        <div className="flex flex-col gap-1.5 border-b border-white/5 pb-3">
                          <div className="flex justify-between items-center gap-2">
                            <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-white/5 border border-white/10 text-text-secondary uppercase tracking-wider">
                              {d.region === 'MB' ? 'XSMB' : d.region === 'MN' ? 'XSMN' : 'XSMT'}
                            </span>
                            <span className="text-xs text-text-muted flex items-center gap-1 font-medium">
                              <Calendar size={12} className="text-text-muted" /> {d.date}
                            </span>
                          </div>
                          <h4 className="text-base font-extrabold text-text-primary mt-1">{d.province}</h4>
                        </div>
                        <div className="bg-black/25 p-4 rounded-xl border border-white/[0.02] flex-1">
                          {renderPrizes(d.prizes)}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Pagination Controls */}
                  <div className="flex justify-between items-center mt-4 border-t border-white/5 pt-5">
                    <button 
                      disabled={pagination.page <= 1}
                      onClick={() => {
                        const newPage = pagination.page - 1;
                        setDrawingsPage(newPage);
                      }}
                      className="flex items-center gap-1.5 text-xs font-bold px-4 py-2 bg-white/[0.04] border border-white/10 rounded-lg hover:bg-white/[0.08] transition-all duration-200 disabled:opacity-30 disabled:hover:bg-white/[0.04]"
                    >
                      <ChevronLeft size={14} /> {t('btn_prev')}
                    </button>
                    <span className="text-xs text-text-secondary font-bold">
                      Page {pagination.page} of {pagination.pages}
                    </span>
                    <button 
                      disabled={pagination.page >= pagination.pages}
                      onClick={() => {
                        const newPage = pagination.page + 1;
                        setDrawingsPage(newPage);
                      }}
                      className="flex items-center gap-1.5 text-xs font-bold px-4 py-2 bg-white/[0.04] border border-white/10 rounded-lg hover:bg-white/[0.08] transition-all duration-200 disabled:opacity-30 disabled:hover:bg-white/[0.04]"
                    >
                      {t('btn_next')} <ChevronRight size={14} />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* FOOTER */}
      <footer className="mt-12 border-t border-white/5 py-6 text-center text-xs text-text-muted font-medium tracking-wide">
        <p>{t('footer_text')}</p>
      </footer>
    </div>
  );
}
