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
  ChevronDown,
  Check,
  X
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
  const prizeNames = searchParams.prizeNames ? searchParams.prizeNames.split(',') : [];

  // Dynamic Options (Filtered locally based on current region)
  const [provinces, setProvinces] = useState<ProvinceItem[]>([]);
  const [prizeNameDropdownOpen, setPrizeNameDropdownOpen] = useState(false);

  // Fetch all provinces from DB
  const { data: provincesList = [] } = useQuery<ProvinceItem[]>({
    queryKey: ['provinces'],
    queryFn: async () => {
      const res = await fetch('/api/provinces');
      if (!res.ok) throw new Error('Failed to fetch provinces');
      return res.json() as Promise<ProvinceItem[]>;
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

  // Fetch available prize names based on region
  const { data: availablePrizes = [] } = useQuery<string[]>({
    queryKey: ['prizes', region],
    queryFn: async () => {
      const url = region ? `/api/prizes?region=${region}` : '/api/prizes';
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch prizes');
      return res.json() as Promise<string[]>;
    }
  });

  const togglePrizeName = (prize: string) => {
    const nextPrizes = prizeNames.includes(prize) 
      ? prizeNames.filter(p => p !== prize)
      : [...prizeNames, prize];
    
    updateFilters({ prizeNames: nextPrizes.length > 0 ? nextPrizes.join(',') : undefined });
  };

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
            { to: '/admin', label: t('tab_admin', { defaultValue: 'Admin' }), icon: Database },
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

            {/* Prize Name Selector */}
            <div className="flex flex-col gap-2">
              <label className="text-xs text-text-secondary font-semibold">Target Prizes</label>
              <div className="relative">
                <div 
                  className="w-full bg-black/40 border border-white/5 hover:border-neon-cyan text-text-primary rounded-lg px-3 py-2 text-sm transition-all duration-200 cursor-pointer flex justify-between items-center"
                  onClick={() => setPrizeNameDropdownOpen(!prizeNameDropdownOpen)}
                >
                  <span className="truncate">
                    {prizeNames.length === 0 
                      ? 'All Prizes' 
                      : `${prizeNames.length} prize${prizeNames.length > 1 ? 's' : ''} selected`}
                  </span>
                  <ChevronDown size={14} className="text-text-secondary" />
                </div>
                
                {prizeNameDropdownOpen && (
                  <div className="absolute z-50 mt-1 w-full max-h-60 overflow-y-auto bg-bg-dark border border-white/10 rounded-lg shadow-2xl shadow-black/80 flex flex-col p-2 gap-1 animate-fadeIn">
                    {availablePrizes.length === 0 ? (
                      <div className="px-2 py-2 text-xs text-text-secondary text-center">No prizes found</div>
                    ) : (
                      availablePrizes.map((prize, idx) => {
                        const isSelected = prizeNames.includes(prize);
                        return (
                          <div 
                            key={idx}
                            onClick={() => togglePrizeName(prize)}
                            className="flex items-center gap-3 px-2 py-1.5 rounded-md hover:bg-white/5 cursor-pointer transition-colors"
                          >
                            <div className={`w-4 h-4 rounded-[4px] border flex items-center justify-center transition-colors ${isSelected ? 'bg-neon-cyan border-neon-cyan' : 'border-white/20 bg-transparent'}`}>
                              {isSelected && <Check size={12} className="text-bg-dark font-bold" />}
                            </div>
                            <span className="text-sm font-medium">{prize}</span>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
              
              {/* Selected Pills */}
              {prizeNames.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-1">
                  {prizeNames.map(prize => (
                    <span 
                      key={prize} 
                      className="inline-flex items-center gap-1 px-2 py-1 bg-neon-cyan/10 text-neon-cyan text-[10px] font-bold rounded-md border border-neon-cyan/20"
                    >
                      {prize}
                      <X 
                        size={12} 
                        className="cursor-pointer hover:text-white" 
                        onClick={() => togglePrizeName(prize)} 
                      />
                    </span>
                  ))}
                </div>
              )}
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
