import React, { useState, useEffect } from 'react';
import { Outlet, Link, useNavigate, useSearch } from '@tanstack/react-router';
import { useTranslation, Trans } from 'react-i18next';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  TrendingUp, 
  Calendar, 
  RefreshCw, 
  Percent, 
  AlertCircle, 
  Grid, 
  Layers,
  Database,
  SlidersHorizontal,
  ChevronDown
} from 'lucide-react';

interface ProvinceItem {
  region: string;
  province: string;
}

interface CrawlResponse {
  message: string;
  drawingsCount?: number;
  totalDrawingsScraped?: number;
}

export function RootLayout() {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const searchParams = useSearch({ strict: false }) as Record<string, string>;

  const region = searchParams.region || '';
  const province = searchParams.province || '';
  const startDate = searchParams.startDate || '';
  const endDate = searchParams.endDate || '';

  // Dynamic Options (Filtered locally based on current region)
  const [provinces, setProvinces] = useState<ProvinceItem[]>([]);

  // Crawl State
  const [crawlRegion, setCrawlRegion] = useState<string>('mien-bac');
  const [crawlDays, setCrawlDays] = useState<number>(100);
  const [overrideCache, setOverrideCache] = useState<boolean>(false);
  const [crawlLog, setCrawlLog] = useState<string>('');

  // Fetch all provinces from DB
  const { data: provincesList = [] } = useQuery<ProvinceItem[]>({
    queryKey: ['provinces'],
    queryFn: async () => {
      const res = await fetch('/api/provinces');
      if (!res.ok) throw new Error('Failed to fetch provinces');
      return res.json() as Promise<ProvinceItem[]>;
    }
  });

  // Crawl Mutation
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

  const updateFilters = (updates: Record<string, string | undefined>) => {
    navigate({
      search: (old: Record<string, string>) => {
        const next = { ...old, ...updates };
        // Clean up empty fields
        Object.keys(next).forEach(key => {
          if (!next[key]) delete next[key];
        });
        return next;
      }
    });
  };

  const handleResetFilters = () => {
    navigate({
      search: () => ({})
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-bg-dark text-text-primary px-4 md:px-8 py-4 md:py-6 animate-fadeIn">
      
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

        {/* Tab Headers / Links */}
        <nav className="flex flex-wrap gap-1.5 bg-black/20 p-1.5 rounded-xl border border-white/5 w-full lg:w-auto overflow-x-auto">
          {[
            { to: '/', label: t('tab_overview'), icon: TrendingUp },
            { to: '/frequencies', label: t('tab_frequencies'), icon: Percent },
            { to: '/headtail', label: t('tab_headtail'), icon: Grid },
            { to: '/logan', label: t('tab_logan'), icon: AlertCircle },
            { to: '/kepsum', label: t('tab_kepsum'), icon: Layers },
            { to: '/history', label: t('tab_history'), icon: Calendar },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <Link
                key={tab.to}
                to={tab.to}
                search={searchParams}
                activeProps={{
                  className: "bg-gradient-to-r from-neon-cyan to-neon-green text-bg-dark font-bold shadow-lg shadow-neon-cyan/15"
                }}
                inactiveProps={{
                  className: "text-text-secondary hover:text-text-primary hover:bg-white/5"
                }}
                className="flex items-center gap-2 px-3.5 py-2 text-xs md:text-sm font-semibold rounded-lg whitespace-nowrap transition-all duration-300"
              >
                <Icon size={14} />
                {tab.label}
              </Link>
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
                  onChange={(e) => {
                    updateFilters({ region: e.target.value, province: undefined });
                  }}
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
                  onChange={(e) => updateFilters({ province: e.target.value })}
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
                onChange={(e) => updateFilters({ startDate: e.target.value })} 
                className="w-full bg-black/40 border border-white/5 focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan text-text-primary rounded-lg px-3 py-2 text-sm outline-none transition-all duration-200 cursor-pointer"
              />
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-xs text-text-secondary font-semibold">{t('label_to_date')}</label>
              <input 
                type="date" 
                value={endDate} 
                onChange={(e) => updateFilters({ endDate: e.target.value })} 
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

        {/* MAIN PANEL CONTENT OUTLET */}
        <main className="flex flex-col gap-6 w-full min-w-0">
          <Outlet />
        </main>
      </div>

      {/* FOOTER */}
      <footer className="mt-12 border-t border-white/5 py-6 text-center text-xs text-text-muted font-medium tracking-wide">
        <p>{t('footer_text')}</p>
      </footer>
    </div>
  );
}
